"""Render trusted, static HTML without retaining recipient addresses."""

import json
import re
from importlib.resources import files

_catalog = json.loads(files(__name__).joinpath("catalog.json").read_text(encoding="utf-8"))
stylesheet = _catalog["css"]


def button(email, lang="en"):
    """Return a static inbox button or a fallback hint."""
    locale = int(str(lang).partition("-")[0].lower() == "ru")
    match = re.fullmatch(r"[^@\s]+@([^@\s]+)", email.strip()) if isinstance(email, str) else None
    index = _catalog["domains"].get(match[1].lower()) if match else None
    if index is None:
        return _catalog["unknown"][locale]
    return _catalog["buttons"][index][locale]
