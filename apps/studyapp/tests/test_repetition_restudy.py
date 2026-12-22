"""Student control over repetitions, restudy / lecture mode, lecture import and MP3 text prep."""
import json
import wave
from datetime import date, timedelta

import pytest

from apps.studyapp import __main__ as cli
from apps.studyapp import audio
from apps.studyapp import sessions as ss
from apps.studyapp.config import Topic
from apps.studyapp.db import connect
from apps.studyapp.importer import import_topic
from apps.studyapp.lectures import detect_language, lesson_prose_parts, parse_lecture, restudy_md, spoken_text

from .conftest import new_student, start, wrong_for
from .test_flow import walk

GOOD_LECTURE = """---
id: L01
title: "Graphs and degree, spoken"   # shown on screen
minutes: 3     # about 140 spoken words per minute
sources: [S001, S002]
---
## What a graph is
A graph is a set of vertices joined by edges [S001]. Think of **cities** and `roads` between them.

Every edge joins exactly two vertices. See [the docs](http://x.example) for more.

## Recap
Graphs have vertices and edges. The degree counts the edges at a vertex. Add up all degrees and you get twice the edges.
"""


def items(conn, sid, **where):
    sql = "SELECT * FROM session_items WHERE session_id = ?" + "".join(f" AND {k} = ?" for k in where)
    return conn.execute(sql, (sid, *where.values())).fetchall()


def struggling_student(client, conn, name="Ann Lee"):
    """A student who answered everything wrong in session 1 (all touched subtopics struggling and due)."""
    slug = new_student(client, name)
    sid = start(client, slug)["session_id"]
    walk(client, conn, sid, answer=wrong_for)
    client.post(f"/api/sessions/{sid}/finish")
    return slug


def set_settings(client, slug, **body):
    r = client.put(f"/api/students/{slug}/settings", json=body)
    assert r.status_code == 200, r.text
    return r.json()


# ------------------------------------------------------------------ repetition settings

def test_defaults_and_validation(client):
    slug = new_student(client)
    d = client.get(f"/api/students/{slug}").json()
    assert d["repetition"] == {"repetition_mode": "normal", "session_repetition_cap": 8,
                               "block_new_when_struggling": False, "snoozed": []}
    r = set_settings(client, slug, repetition_mode="light", session_repetition_cap=3, block_new_when_struggling=True)
    assert (r["repetition_mode"], r["session_repetition_cap"], r["block_new_when_struggling"]) == ("light", 3, True)
    assert r["self_teaching"] is True                              # untouched
    assert client.put(f"/api/students/{slug}/settings", json={"repetition_mode": "lots"}).status_code == 400
    assert client.put(f"/api/students/{slug}/settings", json={"session_repetition_cap": -1}).status_code == 400


def test_off_serves_no_repetitions(client, conn):
    slug = struggling_student(client, conn)
    set_settings(client, slug, repetition_mode="off")
    d = client.get(f"/api/students/{slug}").json()
    assert d["due"] == []
    sid = start(client, slug, ahead=True)["session_id"]
    assert not items(conn, sid, origin="repetition")
    assert items(conn, sid, kind="lesson_chunk")


def test_session_cap_weakest_first(client, conn):
    slug = struggling_student(client, conn)
    base = start(client, slug, ahead=True)["session_id"]
    n_default = len(items(conn, base, origin="repetition", kind="question"))
    assert n_default == 8                                              # the default cap
    client.post(f"/api/sessions/{base}/finish")
    set_settings(client, slug, session_repetition_cap=2)
    sid = start(client, slug, ahead=True)["session_id"]
    assert len(items(conn, sid, origin="repetition", kind="question")) == 2
    client.post(f"/api/sessions/{sid}/finish")
    set_settings(client, slug, session_repetition_cap=0)                # 0 = no cap
    sid = start(client, slug, ahead=True)["session_id"]
    assert len(items(conn, sid, origin="repetition", kind="question")) > n_default


def test_light_mode_pure_functions():
    P = ss.P
    sub = lambda level, last, w=1: {"level": level, "last_attempt": last, "weight": w, "recent_accuracy": .3, "due": True}
    today = date(2026, 3, 10)
    d = lambda n: (today - timedelta(days=n)).isoformat()
    prog = {"subtopics": {"A": sub("struggling", d(1)), "B": sub("struggling", d(2)), "C": sub("developing", d(1)),
                          "D": sub("developing", d(2)), "E": sub("proficient", d(5)), "F": sub("proficient", d(6)),
                          "G": {**sub("not-started", None)}}}
    assert [k for k, _ in ss.due_for_mode(prog, "light", today)] == ["B", "D", "F"]
    assert [k for k, _ in ss.due_for_mode(prog, "normal", today)] == [k for k, _ in P.due_list(prog)]
    assert ss.due_for_mode(prog, "off", today) == []
    assert ss.questions_for(5, "light", None) == 2 and ss.questions_for(5, "normal", None) == 5
    assert ss.questions_for(5, "normal", 3) == 3 and ss.questions_for(None, "normal", 8) == 1
    assert ss.questions_for(4, "normal", 0) == 0


def test_light_mode_in_session(client, conn, topic):
    slug = struggling_student(client, conn)
    set_settings(client, slug, repetition_mode="light")
    # struggling every 2nd day: answered today, so nothing yet
    assert client.get(f"/api/students/{slug}").json()["due"] == []
    # two days later they come back, at most 2 questions per subtopic
    old = (date.today() - timedelta(days=2)).isoformat() + "T09:00:00"
    with conn:
        conn.execute("UPDATE answers SET answered_at = ?", (old,))
    log = topic.student_dir(slug) / "answers.jsonl"                    # progress is derived from this file
    recs = [json.loads(l) for l in log.read_text(encoding="utf-8").splitlines() if l.strip()]
    for r in recs:
        r["ts"] = old
    log.write_text("\n".join(json.dumps(r) for r in recs) + "\n", encoding="utf-8")
    sid_row = start(client, slug, ahead=True)["session_id"]
    per_sub = {}
    for it in items(conn, sid_row, origin="repetition", kind="question"):
        sub = conn.execute("SELECT subtopic_id FROM questions WHERE id = ?", (it["ref_id"],)).fetchone()[0]
        per_sub[sub] = per_sub.get(sub, 0) + 1
    assert per_sub and max(per_sub.values()) <= 2


def test_new_lessons_not_blocked_by_default(client, conn, monkeypatch):
    slug = struggling_student(client, conn)
    monkeypatch.setattr(ss, "MAX_STRUGGLING_FOR_NEW", 0)
    sid = start(client, slug, ahead=True)["session_id"]
    assert items(conn, sid, kind="lesson_chunk")                      # default: not blocked
    client.post(f"/api/sessions/{sid}/finish")
    set_settings(client, slug, block_new_when_struggling=True)
    sid = start(client, slug, ahead=True)["session_id"]
    assert not items(conn, sid, kind="lesson_chunk")


def test_snooze_skips_and_drops_active_items(client, conn):
    slug = struggling_student(client, conn)
    sid = start(client, slug, ahead=True)["session_id"]
    intros = items(conn, sid, kind="repetition_intro", origin="repetition")
    assert len(intros) >= 2
    target = intros[0]["ref_id"]
    n_answers = conn.execute("SELECT COUNT(*) FROM answers").fetchone()[0]
    r = client.post(f"/api/students/{slug}/snooze", json={"subtopic_id": target, "days": 1})
    assert r.status_code == 200 and r.json()["until"] == (date.today() + timedelta(days=1)).isoformat()
    assert r.json()["skipped_items"] >= 2                             # the intro + its questions
    left = [it for it in items(conn, sid, status="todo", origin="repetition")
            if it["kind"] == "repetition_intro" and it["ref_id"] == target]
    assert left == []
    for it in items(conn, sid, kind="question", origin="repetition"):
        q = conn.execute("SELECT subtopic_id FROM questions WHERE id = ?", (it["ref_id"],)).fetchone()
        if q[0] == target:
            assert it["status"] == "skipped"
    other = intros[1]["ref_id"]
    assert [i for i in items(conn, sid, kind="repetition_intro") if i["ref_id"] == other][0]["status"] == "todo"
    assert conn.execute("SELECT COUNT(*) FROM answers").fetchone()[0] == n_answers      # nothing deleted
    nxt = client.get(f"/api/sessions/{sid}/next").json()
    assert not (nxt["kind"] == "repetition_intro" and nxt["subtopic_id"] == target)
    d = client.get(f"/api/students/{slug}").json()
    assert target not in [x["id"] for x in d["due"]]
    assert [z["subtopic_id"] for z in d["repetition"]["snoozed"]] == [target]
    # later sessions skip it too, until the date passes
    client.post(f"/api/sessions/{sid}/finish")
    s2 = start(client, slug, ahead=True)["session_id"]
    assert target not in [i["ref_id"] for i in items(conn, s2, kind="repetition_intro")]
    client.post(f"/api/sessions/{s2}/finish")
    with conn:
        conn.execute("UPDATE repetition_snooze SET until = ?", (date.today().isoformat(),))
    s3 = start(client, slug, ahead=True)["session_id"]
    assert target in [i["ref_id"] for i in items(conn, s3, kind="repetition_intro")]


def test_snooze_days_unsnooze_and_unknown(client, conn):
    slug = struggling_student(client, conn)
    assert client.post(f"/api/students/{slug}/snooze", json={"subtopic_id": "ST99", "days": 1}).status_code == 404
    assert client.post(f"/api/students/{slug}/snooze", json={"subtopic_id": "ST01", "days": 0}).status_code == 400
    assert client.post(f"/api/students/{slug}/snooze", json={"subtopic_id": "ST01", "days": 7}).json()["until"] == \
        (date.today() + timedelta(days=7)).isoformat()
    assert client.delete(f"/api/students/{slug}/snooze/ST01").status_code == 200
    assert client.get(f"/api/students/{slug}").json()["repetition"]["snoozed"] == []


def test_repetition_intro_offers_snooze(client, conn):
    slug = struggling_student(client, conn)
    sid = start(client, slug, ahead=True)["session_id"]
    nxt = client.get(f"/api/sessions/{sid}/next").json()
    assert nxt["kind"] == "repetition_intro" and nxt["can_snooze"] and nxt["snooze_days"] == [1, 3, 7]


# ------------------------------------------------------------------ restudy

@pytest.fixture
def lecture_topic(topic):
    (topic.plan / "lectures").mkdir()
    (topic.plan / "lectures" / "L01-lecture.md").write_text(GOOD_LECTURE, encoding="utf-8")
    res = import_topic(topic)
    assert res.problems == [], res.problems
    return topic


@pytest.fixture
def lclient(lecture_topic):
    from fastapi.testclient import TestClient
    from apps.studyapp.server import create_app
    with TestClient(create_app(lecture_topic, allowed_hosts={"testserver", "127.0.0.1", "localhost"})) as c:
        yield c


def test_restudy_is_read_only_and_leaks_nothing(lclient, lecture_topic):
    conn = connect(lecture_topic.db_path)
    slug = new_student(lclient)
    sd = lecture_topic.student_dir(slug)
    snap = lambda: ((sd / "answers.jsonl").read_text(encoding="utf-8"), (sd / "progress.json").read_text(encoding="utf-8"),
                    [tuple(r) for r in conn.execute("SELECT COUNT(*) FROM answers UNION ALL SELECT COUNT(*) FROM sessions "
                                                   "UNION ALL SELECT COUNT(*) FROM exam_attempts")])
    before = snap()
    lst = lclient.get("/api/restudy/lessons", params={"student": slug}).json()
    assert [l["id"] for l in lst][:2] == ["L01", "L02"] and lst[-1]["remedial"]
    l1 = next(l for l in lst if l["id"] == "L01")
    assert l1["has_lecture"] and l1["lecture_minutes"] == 3 and l1["minutes"] == 30 and l1["done"] is False
    assert not next(l for l in lst if l["id"] == "L02")["has_lecture"]
    texts = []
    for l in lst:
        v = lclient.get(f"/api/restudy/lessons/{l['id']}").json()
        texts.append(json.dumps(v))
        assert "checklink" not in v["html"] and "Check:" not in v["html"] and "▶" not in v["html"]
        assert "Check questions" not in v["html"] and v["html"].strip()
        lclient.get(f"/api/restudy/lessons/{l['id']}/lecture")
    blob = "\n".join(texts) + json.dumps(lclient.get("/api/restudy/lessons").json())
    for q in conn.execute("SELECT id, answer_key, grading_notes FROM questions WHERE lesson_id IS NOT NULL"):
        assert q["id"] not in blob                                  # no question prompts / IDs reach the restudy view
        if len(q["grading_notes"]) > 25:
            assert q["grading_notes"] not in blob
    assert snap() == before                                          # no answers, sessions or progress change
    assert lclient.get("/api/restudy/lessons/L99").status_code == 404
    conn.close()


def test_lecture_view_script_and_fallback(lclient):
    lec = lclient.get("/api/restudy/lessons/L01/lecture").json()
    assert lec["fallback"] is False and lec["minutes"] == 3 and lec["sources"] == ["S001", "S002"]
    assert [p["heading"] for p in lec["parts"]] == ["What a graph is", "Recap"]
    first = lec["parts"][0]["paragraphs"][0]
    assert "[S001]" not in first["text"] and "**" not in first["text"] and "`" not in first["text"]
    assert first["text"].startswith("A graph is a set of vertices joined by edges. Think of cities and roads")
    fb = lclient.get("/api/restudy/lessons/L02/lecture").json()
    assert fb["fallback"] is True and "No lecture script" in fb["note"] and fb["parts"]
    for p in fb["parts"]:
        for para in p["paragraphs"]:
            assert "```" not in para["text"] and "|" not in para["text"] and "[S" not in para["text"]


# ------------------------------------------------------------------ lecture import / validate

def test_lecture_import_is_idempotent_and_keeps_students(lecture_topic):
    conn = connect(lecture_topic.db_path)
    with conn:
        conn.execute("INSERT INTO students (name, slug, start_date, profile, created_at) VALUES ('A','a','2026-01-01','{}','x')")
    res = import_topic(lecture_topic)
    assert res.counts["lectures"] == 1 and conn.execute("SELECT COUNT(*) FROM students").fetchone()[0] == 1
    assert conn.execute("SELECT COUNT(*) FROM lectures WHERE retired = 0").fetchone()[0] == 1
    (lecture_topic.plan / "lectures" / "L01-lecture.md").unlink()
    import_topic(lecture_topic)
    assert conn.execute("SELECT COUNT(*) FROM lectures WHERE retired = 0").fetchone()[0] == 0
    assert conn.execute("SELECT COUNT(*) FROM students").fetchone()[0] == 1
    conn.close()


def run_parse(tmp_path, text, name="L01-lecture.md", lessons=("L01", "L02")):
    f = tmp_path / name
    f.write_text(text, encoding="utf-8")
    probs = []
    lec = parse_lecture(f, lambda file, line, msg: probs.append(msg), set(lessons), {})
    return lec, probs


def test_lecture_validation_problems(tmp_path):
    lec, p = run_parse(tmp_path, GOOD_LECTURE)
    assert lec and p == []
    assert run_parse(tmp_path, "## Only text\nhello\n")[1][0].startswith("lecture has no front matter")
    lec, p = run_parse(tmp_path, GOOD_LECTURE.replace("id: L01", "id: L77"))
    assert lec is None and any("no lesson with this ID" in m for m in p)
    lec, p = run_parse(tmp_path, GOOD_LECTURE.replace("id: L01\n", ""))
    assert lec is None and any("no id" in m for m in p)
    lec, p = run_parse(tmp_path, GOOD_LECTURE.replace("minutes: 3", "minutes: soon"))
    assert lec is None and any("minutes" in m for m in p)
    lec, p = run_parse(tmp_path, GOOD_LECTURE.replace("[S001, S002]", "[S1]"))
    assert any("bad source ID" in m for m in p)
    lec, p = run_parse(tmp_path, GOOD_LECTURE.replace("## Recap", "## Wrap up"))
    assert any("## Recap" in m for m in p)
    lec, p = run_parse(tmp_path, GOOD_LECTURE.replace("Every edge", "```c\nint x;\n```\n\n| a | b |\n|---|---|\n\nAs shown above, every edge"))
    assert any("code block" in m for m in p) and any("table" in m for m in p) and any("above/below" in m for m in p)
    bullets = "\n".join(f"- item {i}" for i in range(5))
    lec, p = run_parse(tmp_path, GOOD_LECTURE.replace("Every edge", bullets + "\n\nEvery edge"))
    assert any("longer than 4" in m for m in p)
    lec, p = run_parse(tmp_path, GOOD_LECTURE, name="L02-lecture.md")
    assert any("file name says L02" in m for m in p)


def test_validate_command_reports_lecture_problems(lecture_topic, capsys):
    (lecture_topic.plan / "lectures" / "L02-lecture.md").write_text(GOOD_LECTURE.replace("id: L01", "id: L42"), encoding="utf-8")
    assert cli.main(["validate", "--topic", "demo"]) == 1
    out = capsys.readouterr().out
    assert "L02-lecture.md" in out and "L42" in out
    assert cli.main(["validate", "--topic", "demo", "--files", "L01-lecture.md"]) == 0


# ------------------------------------------------------------------ text prep + audio

def test_spoken_text_and_helpers():
    assert spoken_text("Use **bold** and `git add` here [S001, S004]. Also [link](http://x) done [S002 p.3].") == \
        "Use bold and git add here. Also link done."
    assert spoken_text('<a class="cite" data-x="1">S001</a>') == "S001"        # only [S###] groups are citations
    assert spoken_text("[<a class=\"cite\">S001</a>] ends.") == "ends."
    assert spoken_text("- one\n- two\n1. three") == "one two three"
    assert detect_language("Привет, мир") == "ru" and detect_language("Hello") == "en" and detect_language("שלום") == "he"
    md = "## Check questions\n### Q1\nx\n\n## Theory\nText.\n▶ Check: L01-Q1\n```python\nprint('▶ keep')\n```\n"
    out = restudy_md(md)
    assert "Check questions" not in out and "L01-Q1" not in out and "▶ keep" in out and "Text." in out
    parts = lesson_prose_parts("## Theory\n### A\nProse here [S001].\n\n```c\nint x;\n```\n\n| t | u |\n|---|---|\n\n- bullet one\n- bullet two\n")
    assert [p["heading"] for p in parts] == ["A"]
    assert [q["text"] for q in parts[0]["paragraphs"]] == ["Prose here.", "bullet one", "bullet two"]


def write_wav(path, seconds=0.2, rate=22050):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
        w.writeframes(b"\x00\x10" * int(rate * seconds))


@pytest.fixture
def fake_speech(monkeypatch):
    calls = []
    monkeypatch.setattr(audio, "list_voices", lambda: [{"name": "Microsoft David Desktop", "culture": "en-US"},
                                                       {"name": "Microsoft Irina Desktop", "culture": "ru-RU"}])
    def speak(voice, text, wav):
        calls.append((voice, text))
        write_wav(wav)
    monkeypatch.setattr(audio, "speak_to_wav", speak)
    return calls


def test_script_for_and_file_name(lecture_topic):
    conn = connect(lecture_topic.db_path)
    sc = audio.script_for(conn, "L01", False)
    assert sc["items"][0] == "What a graph is." and sc["language"] == "en" and not sc["fallback"]
    assert all("[S" not in i and "**" not in i for i in sc["items"])
    assert audio.script_for(conn, "L02", False) is None
    fb = audio.script_for(conn, "L02", True)
    assert fb["fallback"] and fb["items"]
    assert audio.file_name("L01", "Graphs: vertices & edges!") == "L01-graphs-vertices-edges.mp3"
    conn.close()


def test_lecture_audio_command(lecture_topic, fake_speech, tmp_path, capsys):
    out = tmp_path / "audio"
    assert cli.main(["lecture-audio", "--topic", "demo", "--out", str(out)]) == 0
    files = sorted((out / "demo").glob("*.mp3"))
    assert [f.name for f in files] == ["L01-graphs-and-degree-spoken.mp3"]          # L02 has no script: skipped
    data = files[0].read_bytes()
    assert len(data) > 100 and (data[:3] == b"ID3" or data[0] == 0xFF)
    assert "skip L02" in capsys.readouterr().out
    voice, text = fake_speech[0]
    assert voice == "Microsoft David Desktop" and "[S001]" not in text and "roads between them" in text
    # --fallback-lesson reads lessons without a script; --lessons / --voice select
    out2 = tmp_path / "audio2"
    assert cli.main(["lecture-audio", "--topic", "demo", "--out", str(out2), "--fallback-lesson", "--lessons", "L02",
                     "--voice", "david"]) == 0
    assert len(list((out2 / "demo").glob("L02-*.mp3"))) == 1


def test_lecture_audio_default_dir_and_errors(lecture_topic, fake_speech, capsys, monkeypatch):
    assert cli.main(["lecture-audio", "--topic", "demo"]) == 0
    assert list((lecture_topic.suite / "audio" / "demo").glob("L01-*.mp3"))
    assert cli.main(["lecture-audio", "--topic", "demo", "--voice", "nobody"]) == 1
    assert "not installed" in capsys.readouterr().err
    # a course in a language without an installed voice fails clearly, naming the language
    monkeypatch.setattr(audio, "list_voices", lambda: [{"name": "Microsoft David Desktop", "culture": "en-US"}])
    conn = connect(lecture_topic.db_path)
    with conn:
        conn.execute("UPDATE lectures SET parts = ? WHERE lesson_id = 'L01'",
                     (json.dumps([{"heading": "Привет", "paragraphs": [{"html": "", "text": "Это лекция о графах."}]}], ensure_ascii=False),))
    conn.close()
    assert cli.main(["lecture-audio", "--topic", "demo"]) == 1
    assert "Russian" in capsys.readouterr().err
    assert cli.main(["lecture-audio", "--topic", "demo", "--lessons", "L02"]) == 1          # nothing to export
