import concurrent.futures as futures
import html
import importlib.util
import json
import re
from pathlib import Path

spec = importlib.util.spec_from_file_location("migration", "scripts/migrate-reference.py")
migration = importlib.util.module_from_spec(spec)
spec.loader.exec_module(migration)
catalog_path = Path("public/catalog.json")
catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
sitemap = migration.BeautifulSoup(migration.fetch(migration.BASE + "/sitemap.xml"), "xml")
urls = {u.get_text().split("/catalogue/")[1].split("/")[0]: u.get_text()
        for u in sitemap.find_all("loc") if "/catalogue/" in u.get_text()}

def refresh(product):
    url = urls.get(product["id"])
    if not url: return
    page = migration.fetch(url).decode("utf-8")
    pairs = re.findall(r'<p[^>]*class="(css-1ur1gdj|css-yzwd5u)"[^>]*>(.*?)</p>', page, re.S)
    facts, label = {}, None
    for kind, value in pairs:
        value = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", value)).split())
        if kind == "css-1ur1gdj": label = value
        elif label and value: facts[label] = value; label = None
    if facts:
        product["facts"] = facts
        product["brand"] = facts.get("Brand") or facts.get("Brand Name") or "Sleepino"
        product["material"] = migration.material(product["title"], facts)

failures = []
with futures.ThreadPoolExecutor(max_workers=8) as pool:
    tasks = {pool.submit(refresh, p): p["id"] for p in catalog["products"]}
    for task in futures.as_completed(tasks):
        try: task.result()
        except Exception as exc: failures.append((tasks[task], str(exc)))
if failures:
    print("Refresh failed", failures[:10])
    raise SystemExit(1)
catalog_path.write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
featured_path = Path("src/data/featured.json")
featured = json.loads(featured_path.read_text(encoding="utf-8"))
by_id = {p["id"]: p for p in catalog["products"]}
featured_path.write_text(json.dumps([by_id.get(p["id"], p) for p in featured], ensure_ascii=False, indent=2), encoding="utf-8")
print("Refreshed specifications for", len(catalog["products"]), "products.")
