import json

from apps.studyapp import __main__ as cli
from apps.studyapp import progress_bridge as pb
from apps.studyapp import sessions as ss
from apps.studyapp.config import progress_module

from .conftest import key_for, new_student, start, wrong_for

SECRET_FIELDS = ("answer_key", "grading_notes", "accept", '"hint"')


def assert_no_secrets(conn, payload: dict):
    text = json.dumps(payload)
    for f in SECRET_FIELDS:
        assert f not in text, f"{f} leaked: {text[:300]}"
    # the grading notes' actual wording must not appear either
    for (notes,) in conn.execute("SELECT grading_notes FROM questions WHERE grading_notes != ''"):
        assert notes not in text


def walk(client, conn, sid, answer=key_for, stop_at_exam=False):
    """Run through a whole session, answering questions with `answer`. Returns the kinds seen."""
    seen = []
    for _ in range(200):
        item = client.get(f"/api/sessions/{sid}/next").json()
        seen.append((item["kind"], item.get("origin")))
        if item["kind"] == "done":
            return seen
        if item["kind"] in ("lesson_chunk", "repetition_intro", "tutor_note"):
            assert client.post(f"/api/sessions/{sid}/items/{item['item_id']}/done").status_code == 200
        elif item["kind"] == "question":
            assert_no_secrets(conn, item)
            q = item["question"]
            r = client.post(f"/api/questions/{q['id']}/answer",
                            json={"session_id": sid, "item_id": item["item_id"], "response": answer(conn, q["id"])})
            assert r.status_code == 200, r.text
        elif item["kind"] == "exam":
            if stop_at_exam:
                return seen
            run_exam(client, conn, sid, item["exam"]["id"], answer)
    raise AssertionError("session did not end")


def run_exam(client, conn, sid, exam_id, answer=key_for):
    slug = conn.execute("SELECT st.slug FROM sessions s JOIN students st ON st.id = s.student_id WHERE s.id = ?", (sid,)).fetchone()[0]
    a = client.post(f"/api/exams/{exam_id}/attempts", json={"session_id": sid, "student": slug}).json()
    assert_no_secrets(conn, a)
    for q in a["questions"]:
        r = client.put(f"/api/exam-attempts/{a['attempt_id']}/answers/{q['id']}", json={"response": answer(conn, q["id"])})
        assert r.json() == {"saved": True}
    assert client.get(f"/api/exam-attempts/{a['attempt_id']}/results").status_code == 400   # nothing before submit
    res = client.post(f"/api/exam-attempts/{a['attempt_id']}/submit", json={}).json()
    return res


# ------------------------------------------------------------------ start / continue

def test_start_and_continue(client, topic):
    r1 = client.post("/api/students", json={"name": "  Ann   Lee "}).json()
    r2 = client.post("/api/students", json={"name": "ann lee"}).json()
    assert r1 == {"slug": "ann-lee", "name": "Ann Lee", "created": True}
    assert r2["created"] is False and r2["slug"] == "ann-lee"
    sd = topic.student_dir("ann-lee")
    assert (sd / "profile.md").exists() and (sd / "answers.jsonl").exists() and (sd / "sessions").is_dir()
    s1, s2 = start(client, "ann-lee"), start(client, "ann-lee")
    assert s1["session_id"] == s2["session_id"] and s2["resumed"] is True
    assert [s["name"] for s in client.get("/api/students").json()] == ["Ann Lee"]


def test_resume_continues_at_first_todo(client):
    slug = new_student(client)
    sid = start(client, slug)["session_id"]
    first = client.get(f"/api/sessions/{sid}/next").json()
    client.post(f"/api/sessions/{sid}/items/{first['item_id']}/done")
    again = start(client, slug)
    assert again["resumed"] and again["session_id"] == sid
    nxt = client.get(f"/api/sessions/{sid}/next").json()
    assert nxt["item_id"] != first["item_id"] and nxt["progress"]["done"] == 1


# ------------------------------------------------------------------ grading

def test_auto_grading_pending_and_hint_cap(client, conn, topic):
    slug = new_student(client)
    sid = start(client, slug)["session_id"]

    def answer(qid, response):
        item = conn.execute("SELECT id FROM session_items WHERE session_id = ? AND ref_id = ?", (sid, qid)).fetchone()
        return client.post(f"/api/questions/{qid}/answer", json={"session_id": sid, "item_id": item["id"], "response": response}).json()

    assert answer("L01-Q1", "C")["score"] == 1.0                       # mcq right
    r = answer("L01-Q2", "three")                                       # short, not in accept → wrong? no: pending
    assert r["status"] == "pending" and r["score"] is None
    assert r["answer_html"]                                             # key revealed only after submitting
    h = client.get(f"/api/questions/L01-Q3/hint?session_id={sid}").json()
    assert h["available"] and "Count the edges" in h["hint_html"]
    assert answer("L01-Q3", " Three. ")["score"] == 0.5                # accepted, but hint caps at 0.5
    assert answer("L01-Q4", "because 2|E|")["status"] == "pending"      # explain → teacher
    assert client.post("/api/questions/L01-Q1/answer", json={"session_id": sid, "response": "C"}).status_code == 400  # no double answer


def test_teacher_grades_via_cli(client, conn, topic, capsys):
    slug = new_student(client)
    client.put(f"/api/students/{slug}/settings", json={"self_teaching": False})   # a teacher grades
    sid = start(client, slug)["session_id"]
    item = conn.execute("SELECT id FROM session_items WHERE session_id = ? AND ref_id = 'L01-Q4'", (sid,)).fetchone()
    r = client.post("/api/questions/L01-Q4/answer", json={"session_id": sid, "item_id": item["id"], "response": "sum is 2E"}).json()
    assert cli.main(["pending", "--topic", "demo"]) == 0
    assert f"answer_id {r['answer_id']}" in capsys.readouterr().out
    assert cli.main(["grade", "--topic", "demo", str(r["answer_id"]), "--score", "0.5", "--feedback", "Add the parity step."]) == 0
    st = client.get(f"/api/answers/{r['answer_id']}").json()
    assert st["status"] == "graded" and st["score"] == 0.5 and st["grader"] == "teacher"
    dash = client.get(f"/api/students/{slug}").json()
    assert dash["feedback"][0]["feedback"] == "Add the parity step." and dash["pending_grading"] == 0
    lines = (topic.student_dir(slug) / "answers.jsonl").read_text(encoding="utf-8").splitlines()
    assert json.loads(lines[-1])["question_id"] == "L01-Q4"
    assert cli.main(["status", "--topic", "demo"]) == 0


def test_tutor_note_shown_next(client, conn):
    slug = new_student(client, "Cy")
    sid = start(client, slug)["session_id"]
    assert cli.main(["note", "--topic", "demo", "--student", "Cy", "--subtopic", "ST02", "--text", "Think of **edge ends**."]) == 0
    item = client.get(f"/api/sessions/{sid}/next").json()
    assert item["kind"] == "tutor_note" and "<strong>edge ends</strong>" in item["html"]
    client.post(f"/api/sessions/{sid}/items/{item['item_id']}/done")
    assert conn.execute("SELECT seen_at FROM tutor_notes").fetchone()[0] is not None


# ------------------------------------------------------------------ sessions, exams, progress

def test_full_first_session_quiz_and_finish(client, conn, topic):
    slug = new_student(client)
    sid = start(client, slug)["session_id"]
    kinds = walk(client, conn, sid)
    assert ("lesson_chunk", "plan") in kinds and ("exam", "plan") in kinds and kinds[-1][0] == "done"
    att = conn.execute("SELECT * FROM exam_attempts").fetchone()
    assert att["exam_id"] == "Q-L01" and att["score"] == 1.0
    fin = client.post(f"/api/sessions/{sid}/finish").json()
    assert fin["lessons_completed"] == ["L01"]
    files = list((topic.student_dir(slug) / "sessions").glob("*-s01.md"))
    assert files and "Q-L01" in files[0].read_text(encoding="utf-8")
    # next session on day 1: no new lesson left for today, only repetitions (none due: mastered/proficient)
    dash = client.get(f"/api/students/{slug}").json()
    assert dash["can_go_ahead"] is True


def test_exam_results_only_after_submit_and_hidden_feedback(client, conn):
    slug = new_student(client)
    sid = start(client, slug)["session_id"]
    walk(client, conn, sid, stop_at_exam=True)
    a = client.post("/api/exams/Q-L01/attempts", json={"session_id": sid, "student": slug}).json()
    put = client.put(f"/api/exam-attempts/{a['attempt_id']}/answers/Q-L01-2", json={"response": "B"}).json()
    assert put == {"saved": True}
    assert client.get(f"/api/exam-attempts/{a['attempt_id']}/results").status_code == 400
    resumed = client.post("/api/exams/Q-L01/attempts", json={"session_id": sid, "student": slug}).json()
    assert resumed["attempt_id"] == a["attempt_id"] and resumed["saved"] == {"Q-L01-2": "B"}
    res = client.post(f"/api/exam-attempts/{a['attempt_id']}/submit", json={"responses": {"Q-L01-1": "true"}}).json()
    assert res["score"] == 0.4 and res["passed"] is False                 # 2 of 5 correct, 3 unanswered = 0
    assert all(i["answer_html"] for i in res["items"])
    assert client.put(f"/api/exam-attempts/{a['attempt_id']}/answers/Q-L01-3", json={"response": "x"}).status_code == 400


def test_repetitions_come_before_new_material(client, conn, topic):
    slug = new_student(client)
    sid = start(client, slug)["session_id"]
    walk(client, conn, sid, answer=wrong_for)        # everything wrong → struggling
    client.post(f"/api/sessions/{sid}/finish")
    sid2 = start(client, slug, ahead=True)["session_id"]
    kinds = [r["kind"] + ":" + r["origin"] for r in conn.execute(
        "SELECT kind, origin FROM session_items WHERE session_id = ? ORDER BY seq", (sid2,))]
    first_lesson = next(i for i, k in enumerate(kinds) if k == "lesson_chunk:plan")
    assert kinds[0] == "repetition_intro:repetition"
    assert all(k.endswith(":repetition") for k in kinds[:first_lesson])
    # struggling subtopics get up to 5 repetition questions each
    prog = pb.progress(topic, slug)
    assert any(v["level"] == "struggling" for v in prog["subtopics"].values())
    assert all(v["repetitions_required"] >= 4 for k, v in prog["subtopics"].items() if v["level"] == "struggling")


def test_too_many_struggling_skips_new_material(client, conn, monkeypatch):
    slug = new_student(client)
    sid = start(client, slug)["session_id"]
    walk(client, conn, sid, answer=wrong_for)
    client.post(f"/api/sessions/{sid}/finish")
    monkeypatch.setattr(ss, "MAX_STRUGGLING_FOR_NEW", 0)
    client.put(f"/api/students/{slug}/settings", json={"block_new_when_struggling": True})   # off by default
    sid2 = start(client, slug, ahead=True)["session_id"]
    kinds = {r[0] for r in conn.execute("SELECT kind FROM session_items WHERE session_id = ?", (sid2,))}
    assert "lesson_chunk" not in kinds and "repetition_intro" in kinds


def test_two_misses_insert_remedial(client, conn):
    slug = new_student(client)
    sid = start(client, slug)["session_id"]
    # put two auto-gradable ST02 questions at the front of the session
    with conn:
        ids = [conn.execute("INSERT INTO session_items (session_id, seq, kind, ref_id, origin) VALUES (?,?,?,?,?)",
                            (sid, seq, "question", qid, "repetition")).lastrowid
               for seq, qid in ((0.1, "Q-L01-4"), (0.2, "Q-L01-5"))]
    r1 = client.post("/api/questions/Q-L01-4/answer", json={"session_id": sid, "item_id": ids[0], "response": "A"}).json()
    assert r1["score"] == 0 and r1["reteach"] is False
    r2 = client.post("/api/questions/Q-L01-5/answer", json={"session_id": sid, "item_id": ids[1], "response": "true"}).json()
    assert r2["score"] == 0 and r2["reteach"] is True
    nxt = client.get(f"/api/sessions/{sid}/next").json()
    assert nxt["kind"] == "repetition_intro" and nxt["origin"] == "remedial" and nxt["subtopic_id"] == "ST02"
    inserted = [f"{k}:{r}" for k, r in conn.execute(
        "SELECT kind, ref_id FROM session_items WHERE session_id = ? AND origin = 'remedial' ORDER BY seq", (sid,))]
    assert any(x.startswith("lesson_chunk:L01R#") for x in inserted)
    assert inserted[-1].startswith("question:")                       # followed by an easier question
    # all inserted items come before the original first item
    first_plan_seq = conn.execute("SELECT MIN(seq) FROM session_items WHERE session_id = ? AND origin = 'plan'", (sid,)).fetchone()[0]
    assert conn.execute("SELECT MAX(seq) FROM session_items WHERE session_id = ? AND origin = 'remedial'", (sid,)).fetchone()[0] < first_plan_seq


def test_progress_parity_with_tools_progress(client, conn, topic):
    slug = new_student(client)
    sid = start(client, slug)["session_id"]
    walk(client, conn, sid, answer=lambda c, qid: key_for(c, qid) if hash(qid) % 2 else wrong_for(c, qid))
    sd = topic.student_dir(slug)
    P = progress_module()
    expected = P.compute(sd)
    actual = client.get(f"/api/students/{slug}/progress").json()
    assert actual["subtopics"] == expected["subtopics"]
    scored = conn.execute("SELECT COUNT(*) FROM answers WHERE score IS NOT NULL").fetchone()[0]
    lines = [l for l in (sd / "answers.jsonl").read_text(encoding="utf-8").splitlines() if l.strip()]
    assert len(lines) == scored > 0
    assert json.loads((sd / "progress.json").read_text(encoding="utf-8"))["summary"]["answers"] == scored


def test_health_and_index(client):
    h = client.get("/api/health").json()
    assert h["ok"] and h["plan_changed"] is False
    page = client.get("/")
    assert page.status_code == 200 and "app.js" in page.text
    assert client.get("/static/app.js").status_code == 200
