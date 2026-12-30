"""Import reviews from the owner's official Google export (Takeout zip or folder).

    python scripts/import-google-reviews.py <takeout.zip | folder>

Every written review is kept, whatever its rating. Reviews with stars but no words are skipped.
"""
import json, pathlib, re, sys, zipfile

OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "data" / "googleReviewsExport.json"
STARS = {"ONE": 1, "TWO": 2, "THREE": 3, "FOUR": 4, "FIVE": 5}

def documents(source):
    if source.is_dir():
        for path in source.rglob("*.json"):
            yield path.read_bytes()
    else:
        with zipfile.ZipFile(source) as archive:
            for name in archive.namelist():
                if name.lower().endswith(".json"):
                    yield archive.read(name)

def shorten(text, limit=320):
    if len(text) <= limit:
        return text
    cut = text[:limit]
    end = max(cut.rfind(mark) for mark in ".!?")
    return cut[:end + 1] if end > 80 else cut.rsplit(" ", 1)[0] + "…"

def reviews(source):
    found = {}
    for raw in documents(source):
        data = json.loads(raw.decode("utf-8-sig"))
        items = data.get("reviews", [data] if "starRating" in data else []) if isinstance(data, dict) else []
        for item in items:
            comment = item.get("comment") or ""
            # Google adds a machine translation around the original; keep the customer's own words.
            comment = comment.split("(Original)")[-1].split("(Translated by Google)")[0]
            text = re.sub(r"\s+", " ", comment).strip()
            rating = STARS.get(item.get("starRating"))
            if text and rating:
                name = (item.get("reviewer") or {}).get("displayName") or "Google user"
                found[text.lower()] = (item.get("createTime", ""), {"name": name, "rating": rating, "text": shorten(text)})
    return [entry for _, entry in sorted(found.values(), key=lambda pair: pair[0], reverse=True)]

if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    result = reviews(pathlib.Path(sys.argv[1]))
    if not result:
        sys.exit("No written reviews found in that export; nothing changed.")
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(len(result), "reviews saved;", sum(r["rating"] < 4 for r in result), "rated below 4 stars")
