"""Offline MP3 export of lecture scripts: Windows System.Speech voices (PowerShell) → WAV → MP3 (lameenc).
Text prep (`script_for`) is pure; the two external steps (`list_voices`, `speak_to_wav`) are small functions tests replace."""
from __future__ import annotations

import json
import re
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

from .config import Topic, slugify
from .db import connect
from .lectures import detect_language, lesson_prose_parts, spoken_items

LANG_NAMES = {"en": "English", "ru": "Russian", "he": "Hebrew", "ar": "Arabic"}


class AudioError(RuntimeError):
    pass


# ---------------------------------------------------------------- text

def script_for(conn, lesson_id: str, allow_fallback: bool) -> dict | None:
    """{lesson_id, title, items:[spoken text], language, fallback} or None (no script and no fallback)."""
    lec = conn.execute("SELECT * FROM lectures WHERE lesson_id = ? AND retired = 0", (lesson_id,)).fetchone()
    lesson = conn.execute("SELECT * FROM lessons WHERE id = ? AND retired = 0", (lesson_id,)).fetchone()
    if lesson is None:
        raise AudioError(f"lesson '{lesson_id}' not found")
    if lec:
        parts, title, fallback = json.loads(lec["parts"]), lec["title"], False
    elif allow_fallback:
        parts, title, fallback = lesson_prose_parts(lesson["body_md"]), lesson["title"], True
    else:
        return None
    items = spoken_items(parts)
    if not items:
        return None
    return {"lesson_id": lesson_id, "title": title, "items": items, "fallback": fallback,
            "language": detect_language(" ".join(items))}


def file_name(lesson_id: str, title: str) -> str:
    slug = re.sub(r"[^\w-]+", "-", slugify(title), flags=re.UNICODE).strip("-")[:60].strip("-")
    return f"{lesson_id}-{slug or 'lecture'}.mp3"


# ---------------------------------------------------------------- voices (Windows System.Speech)

def _powershell(script: str, *args: str, timeout: int = 1800) -> str:
    if sys.platform != "win32":
        raise AudioError("lecture-audio needs Windows (System.Speech voices via PowerShell)")
    with tempfile.NamedTemporaryFile("w", suffix=".ps1", delete=False, encoding="utf-8-sig") as f:
        f.write(script)
        path = f.name
    try:
        r = subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", path, *args],
                           capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout)
    finally:
        Path(path).unlink(missing_ok=True)
    if r.returncode != 0:
        raise AudioError(f"PowerShell speech failed: {(r.stderr or r.stdout).strip()[:500]}")
    return r.stdout


def list_voices() -> list[dict]:
    out = _powershell(
        "Add-Type -AssemblyName System.Speech\n"
        "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer\n"
        "$s.GetInstalledVoices() | Where-Object { $_.Enabled } | ForEach-Object { $_.VoiceInfo.Name + '|' + $_.VoiceInfo.Culture.Name }\n",
        timeout=60)
    voices = []
    for line in out.splitlines():
        if "|" in line:
            name, culture = line.strip().split("|", 1)
            voices.append({"name": name, "culture": culture})
    return voices


def pick_voice(voices: list[dict], language: str, requested: str | None = None) -> dict:
    if requested:
        for v in voices:
            if requested.lower() in v["name"].lower():
                return v
        raise AudioError(f"voice '{requested}' is not installed. Installed: {', '.join(v['name'] for v in voices) or 'none'}")
    for v in voices:
        if v["culture"].lower().startswith(language):
            return v
    raise AudioError(f"no installed Windows voice for {LANG_NAMES.get(language, language)} "
                     f"(installed: {', '.join(v['name'] + ' ' + v['culture'] for v in voices) or 'none'}). "
                     f"Add one in Windows Settings > Time & language > Speech.")


SPEAK_PS1 = (
    "param($Voice, $TextFile, $Wav)\n"
    "Add-Type -AssemblyName System.Speech\n"
    "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer\n"
    "$s.SelectVoice($Voice)\n"
    "$s.SetOutputToWaveFile($Wav)\n"
    "$s.Speak([System.IO.File]::ReadAllText($TextFile, [System.Text.Encoding]::UTF8))\n"
    "$s.Dispose()\n")


def speak_to_wav(voice: str, text: str, wav_path: Path) -> None:
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as f:
        f.write(text)
        tf = f.name
    try:
        _powershell(SPEAK_PS1, "-Voice", voice, "-TextFile", tf, "-Wav", str(wav_path))
    finally:
        Path(tf).unlink(missing_ok=True)


def wav_to_mp3(wav_path: Path, mp3_path: Path, bitrate: int = 64) -> None:
    import lameenc
    with wave.open(str(wav_path), "rb") as w:
        if w.getsampwidth() != 2:
            raise AudioError("expected 16-bit PCM from the speech engine")
        enc = lameenc.Encoder()
        enc.set_bit_rate(bitrate)
        enc.set_in_sample_rate(w.getframerate())
        enc.set_channels(w.getnchannels())
        enc.set_quality(2)
        mp3_path.parent.mkdir(parents=True, exist_ok=True)
        with open(mp3_path, "wb") as out:
            while True:
                frames = w.readframes(44100)
                if not frames:
                    break
                out.write(enc.encode(frames))
            out.write(enc.flush())


# ---------------------------------------------------------------- command

def export(topic: Topic, lessons: list[str] | None, out_dir: Path | None, voice: str | None, fallback: bool,
           log=print) -> list[Path]:
    conn = connect(topic.db_path)
    try:
        ids = lessons or [r["id"] for r in conn.execute("SELECT id FROM lessons WHERE retired = 0 ORDER BY id")]
        scripts = []
        for lid in ids:
            sc = script_for(conn, lid, fallback)
            if sc is None:
                log(f"skip {lid}: no lecture script (use --fallback-lesson to read the lesson text)")
            else:
                scripts.append(sc)
    finally:
        conn.close()
    if not scripts:
        raise AudioError("nothing to export: no lesson has a lecture script")
    voices = list_voices()
    target = (out_dir or topic.suite / "audio") / topic.slug
    made = []
    for sc in scripts:
        v = pick_voice(voices, sc["language"], voice)
        mp3 = target / file_name(sc["lesson_id"], sc["title"])
        mp3.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory() as td:
            wav = Path(td) / "lecture.wav"
            speak_to_wav(v["name"], "\n\n".join(sc["items"]), wav)
            wav_to_mp3(wav, mp3)
        log(f"{sc['lesson_id']}: {mp3} ({v['name']}{', lesson text' if sc['fallback'] else ''})")
        made.append(mp3)
    return made
