#!/usr/bin/env python3
"""Validate the uploaded Günlüğüm static-site structure and JSON catalogues."""
from __future__ import annotations

import json
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
REQUIRED_PAGES = {
    "index.html",
    "admin/index.html",
    "oyun/index.html",
    "film/index.html",
    "dizi/index.html",
    "anime/index.html",
    "icerik/index.html",
    "ara/index.html",
    "istatistik/index.html",
}
CATALOGS = {"games.json", "movies.json", "series.json", "anime.json"}


class PageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: set[str] = set()
        self.references: list[tuple[str, str]] = []
        self.language = ""
        self.title = False
        self.viewport = False

    def handle_starttag(self, tag: str, attrs) -> None:
        values = dict(attrs)
        if values.get("id"):
            self.ids.add(values["id"])
        if tag == "html":
            self.language = values.get("lang", "")
        if tag == "title":
            self.title = True
        if tag == "meta" and values.get("name", "").lower() == "viewport":
            self.viewport = True
        for attr in ("href", "src"):
            value = values.get(attr)
            if value:
                self.references.append((attr, value))


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []
    pages = sorted(ROOT.rglob("*.html"))
    known = {str(path.relative_to(ROOT)) for path in pages}
    parsed: dict[Path, PageParser] = {}

    for missing in sorted(REQUIRED_PAGES - known):
        errors.append(f"Missing required page: {missing}")

    for page in pages:
        parser = PageParser()
        try:
            parser.feed(page.read_text(encoding="utf-8"))
            parser.close()
        except Exception as exc:
            errors.append(f"{page.relative_to(ROOT)} HTML parse error: {exc}")
            continue
        relative = page.relative_to(ROOT).as_posix()
        if not parser.language:
            errors.append(f"{relative} is missing html lang")
        if not parser.title:
            warnings.append(f"{relative} is missing a title")
        if not parser.viewport:
            warnings.append(f"{relative} is missing a viewport meta")
        parsed[page.resolve()] = parser

    for page, parser in parsed.items():
        for attr, reference in parser.references:
            value = reference.strip()
            if not value or value.startswith("#"):
                continue
            url = urlsplit(value)
            if url.scheme or url.netloc or value.startswith(("mailto:", "tel:", "javascript:", "data:")):
                continue
            raw_path = unquote(url.path)
            if not raw_path:
                target = page
            elif raw_path.startswith("/"):
                target = (ROOT / raw_path.lstrip("/")).resolve()
            else:
                target = (page.parent / raw_path).resolve()
            if target.is_dir():
                target = (target / "index.html").resolve()
            relative_source = page.relative_to(ROOT).as_posix()
            try:
                target.relative_to(ROOT.resolve())
            except ValueError:
                errors.append(f"{relative_source} {attr} escapes project root: {value}")
                continue
            if raw_path and not target.is_file():
                errors.append(f"{relative_source} {attr} target missing: {value}")
                continue
            if url.fragment and target.is_file():
                other = parsed.get(target.resolve())
                if other and unquote(url.fragment) not in other.ids:
                    # Dynamic IDs and JS-created panels are not required to be present in source HTML.
                    warnings.append(f"{relative_source} fragment not found in static HTML: {value}")

    data_dir = ROOT / "data"
    for name in sorted(CATALOGS):
        path = data_dir / name
        if not path.is_file():
            errors.append(f"Missing catalogue file: data/{name}")
            continue
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            if not isinstance(data, list):
                errors.append(f"data/{name} must remain a JSON array")
        except Exception as exc:
            errors.append(f"data/{name} is invalid JSON: {exc}")

    settings_path = data_dir / "site-settings.json"
    if settings_path.is_file():
        try:
            settings = json.loads(settings_path.read_text(encoding="utf-8"))
            if not isinstance(settings, dict):
                errors.append("data/site-settings.json must be a JSON object")
        except Exception as exc:
            errors.append(f"data/site-settings.json is invalid JSON: {exc}")
    else:
        errors.append("Missing data/site-settings.json")

    for required_file in ("scripts/config.js", "scripts/categories.js", "scripts/app.js", "scripts/content-detail.js", "CNAME"):
        if not (ROOT / required_file).is_file():
            errors.append(f"Missing core site file: {required_file}")

    if errors:
        print("\n".join("ERROR: " + item for item in errors), file=sys.stderr)
        return 1

    print(f"Validation passed: {len(pages)} HTML pages, {len(list(data_dir.glob('*.json')))} JSON files, and {sum(1 for _ in (ROOT/'scripts').glob('*.js'))} site scripts.")
    if warnings:
        print(f"Warnings: {len(warnings)} (non-blocking).")
        for warning in warnings[:20]:
            print("WARN:", warning)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
