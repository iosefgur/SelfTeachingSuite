"""Topic → filesystem paths, plus access to tools/progress.py (the single metrics implementation)."""
from __future__ import annotations

import importlib.util
import os
import re
import sys
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
LOCAL_ONLY_MARKER = ".local-only"


def topics_root() -> Path:
    return Path(os.environ.get("STUDYAPP_TOPICS_ROOT", PROJECT_ROOT / "topics"))


def library_root() -> Path:
    """User-supplied books (library/), opened from source citations; read-only."""
    return Path(os.environ.get("STUDYAPP_LIBRARY", PROJECT_ROOT / "library"))


def slugify(name: str) -> str:
    s = re.sub(r"[^\w\s-]", "", name.strip().lower(), flags=re.UNICODE)
    s = re.sub(r"[\s_]+", "-", s).strip("-")
    return s or "student"


@dataclass(frozen=True)
class Topic:
    slug: str
    root: Path

    @classmethod
    def get(cls, slug: str, root: Path | None = None) -> "Topic":
        return cls(slug, Path(root) if root else topics_root())

    @property
    def collection(self) -> Path:
        return self.root / f"{self.slug}_collection"

    @property
    def plan(self) -> Path:
        return self.collection / "plan"

    @property
    def suite(self) -> Path:
        return self.collection / "suite"

    @property
    def db_path(self) -> Path:
        return self.suite / "study.db"

    @property
    def students(self) -> Path:
        return self.collection / "students"

    def student_dir(self, student_slug: str) -> Path:
        return self.students / student_slug

    @property
    def local_only(self) -> bool:
        """A `.local-only` file in the collection keeps the course on this PC: never published to the
        Drive folder, never synced, no feedback/teacher files (bundling into a local APK build is allowed)."""
        return (self.collection / LOCAL_ONLY_MARKER).is_file()


@lru_cache(maxsize=1)
def progress_module():
    """Load tools/progress.py by path so the app reuses its formulas instead of copying them."""
    path = PROJECT_ROOT / "tools" / "progress.py"
    spec = importlib.util.spec_from_file_location("suite_progress", path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules["suite_progress"] = mod
    spec.loader.exec_module(mod)
    return mod
