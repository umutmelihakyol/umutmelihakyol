#!/usr/bin/env python3
"""Import a complete game record from IGDB using Twitch secrets."""
from __future__ import annotations

import difflib
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FILE = ROOT / "data" / "games.json"


def request(url: str, data: bytes | None = None, headers: dict | None = None):
    req = urllib.request.Request(url, data=data, headers=headers or {})
    with urllib.request.urlopen(req, timeout=45) as response:
        return json.loads(response.read().decode("utf-8"))


def clean_name(value: str) -> str:
    value = (value or "").casefold()
    return re.sub(r"[^a-z0-9]+", "", value)


def igdb_image(image_id: str, size: str) -> str:
    if not image_id:
        return ""
    return f"https://images.igdb.com/igdb/image/upload/{size}/{image_id}.jpg"


def normalise_image(url: str, size: str = "t_cover_big") -> str:
    if not url:
        return ""
    if url.startswith("//"):
        url = "https:" + url
    if url.startswith("http://"):
        url = "https://" + url[7:]
    url = url.replace("t_thumb", size)
    return url


def names(items: list[dict], key: str = "name") -> list[str]:
    return list(dict.fromkeys(item.get(key) for item in items if item.get(key)))


def unique_people(companies: list[dict], flag: str) -> list[str]:
    values = []
    for company in companies:
        if company.get(flag):
            name = company.get("company", {}).get("name")
            if name and name not in values:
                values.append(name)
    return values


def main() -> int:
    client_id = os.getenv("TWITCH_CLIENT_ID", "").strip()
    client_secret = os.getenv("TWITCH_CLIENT_SECRET", "").strip()
    query = os.getenv("GAME_QUERY", "").strip()
    if not all((client_id, client_secret, query)):
        print("Missing IGDB credentials or game title.", file=sys.stderr)
        return 2

    token_response = request(
        "https://id.twitch.tv/oauth2/token",
        urllib.parse.urlencode({
            "client_id": client_id,
            "client_secret": client_secret,
            "grant_type": "client_credentials",
        }).encode(),
        {"Content-Type": "application/x-www-form-urlencoded"},
    )
    access_token = token_response.get("access_token")
    if not access_token:
        raise RuntimeError("Twitch access token was not returned.")

    escaped_query = query.replace("\\", "\\\\").replace('"', '\\"')
    fields = (
        "id,name,slug,summary,storyline,first_release_date,"
        "genres.name,platforms.name,cover.url,cover.image_id,"
        "artworks.image_id,screenshots.image_id,videos.name,videos.video_id,"
        "websites.url,websites.category,"
        "involved_companies.company.name,involved_companies.developer,involved_companies.publisher,"
        "game_modes.name,player_perspectives.name,themes.name,franchises.name,game_engines.name,"
        "aggregated_rating,aggregated_rating_count,rating,rating_count,total_rating,total_rating_count"
    )
    body = f'search "{escaped_query}"; fields {fields}; limit 10;'
    results = request(
        "https://api.igdb.com/v4/games",
        body.encode(),
        {
            "Client-ID": client_id,
            "Authorization": "Bearer " + access_token,
            "Content-Type": "text/plain",
            "Accept": "application/json",
        },
    )
    if not results:
        print(f"No IGDB result found for: {query}", file=sys.stderr)
        return 3

    # IGDB search is relevance-ranked; prefer an exact case-insensitive title
    # match, otherwise retain the API's top-ranked result.
    exact = [item for item in results if clean_name(item.get("name", "")) == clean_name(query)]
    if exact:
        game = exact[0]
    else:
        game = max(
            results,
            key=lambda item: difflib.SequenceMatcher(
                None, clean_name(query), clean_name(item.get("name", ""))
            ).ratio(),
        )

    game_id = str(game["id"])
    title = game.get("name") or query
    slug = re.sub(r"[^a-z0-9]+", "-", title.casefold()).strip("-") or game_id
    timestamp = game.get("first_release_date")
    release_date = (
        datetime.fromtimestamp(timestamp, timezone.utc).date().isoformat()
        if timestamp else ""
    )

    companies = game.get("involved_companies", [])
    cover = game.get("cover", {})
    artworks = game.get("artworks", [])
    screenshots = game.get("screenshots", [])
    videos = game.get("videos", [])
    websites = game.get("websites", [])
    poster = normalise_image(cover.get("url", "")) or igdb_image(cover.get("image_id", ""), "t_cover_big")
    backdrop = (
        igdb_image(artworks[0].get("image_id", ""), "t_1080p")
        if artworks else
        igdb_image(screenshots[0].get("image_id", ""), "t_screenshot_big")
        if screenshots else ""
    )
    trailer = (
        "https://www.youtube.com/watch?v=" + videos[0]["video_id"]
        if videos and videos[0].get("video_id") else ""
    )
    official_website = next(
        (site.get("url") for site in websites if site.get("category") == 1 and site.get("url")),
        "",
    )
    rating = game.get("total_rating")
    if rating is None:
        rating = game.get("aggregated_rating")
    if rating is None:
        rating = game.get("rating")

    item = {
        "id": f"game-{slug}-{game_id}",
        "type": "games",
        "title": title,
        "originalTitle": title,
        "description": game.get("summary") or game.get("storyline") or "",
        "storyline": game.get("storyline", ""),
        "releaseDate": release_date,
        "poster": poster,
        "backdrop": backdrop,
        "screenshots": [
            igdb_image(image.get("image_id", ""), "t_screenshot_big")
            for image in screenshots if image.get("image_id")
        ],
        "artworks": [
            igdb_image(image.get("image_id", ""), "t_1080p")
            for image in artworks if image.get("image_id")
        ],
        "genres": names(game.get("genres", [])),
        "platforms": names(game.get("platforms", [])),
        "developer": unique_people(companies, "developer"),
        "studio": unique_people(companies, "developer"),
        "publisher": unique_people(companies, "publisher"),
        "gameModes": names(game.get("game_modes", [])),
        "playerPerspectives": names(game.get("player_perspectives", [])),
        "themes": names(game.get("themes", [])),
        "franchises": names(game.get("franchises", [])),
        "gameEngines": names(game.get("game_engines", [])),
        "trailer": trailer,
        "officialWebsite": official_website,
        "websites": [site.get("url") for site in websites if site.get("url")],
        "ratings": {
            "igdb": rating,
            "igdbUser": game.get("rating"),
            "igdbCritics": game.get("aggregated_rating"),
        },
        "ratingCount": game.get("total_rating_count") or game.get("rating_count") or 0,
        "source": {"provider": "igdb", "id": game_id, "query": query},
        "manualFields": [],
    }

    data = json.loads(FILE.read_text(encoding="utf-8"))
    items = data.setdefault("items", [])
    existing = next(
        (
            record for record in items
            if record.get("source", {}).get("provider") == "igdb"
            and str(record.get("source", {}).get("id")) == game_id
        ),
        None,
    )
    if existing:
        print(json.dumps({
            "status": "already_imported",
            "id": existing.get("id"),
            "title": existing.get("title"),
            "query": query,
        }, ensure_ascii=False))
        return 0

    items.append(item)
    data["updatedAt"] = datetime.now(timezone.utc).isoformat()
    FILE.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(json.dumps({
        "status": "imported",
        "id": item["id"],
        "title": title,
        "query": query,
    }, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
