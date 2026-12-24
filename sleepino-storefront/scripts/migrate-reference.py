"""One-time migration of the public Sleepino catalog and policy content.
Requires requests, beautifulsoup4, lxml and Pillow. Run from the project root.
Downloaded files are cached so interrupted runs can be resumed.
"""
import concurrent.futures as futures
import hashlib
import html
import io
import json
import re
import sys
import tempfile
import threading
import time
from pathlib import Path
from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup
from PIL import Image

ROOT = Path.cwd()
CACHE = Path(tempfile.gettempdir()) / "sleepino-reference-migration"
CACHE.mkdir(exist_ok=True)
MEDIA = ROOT / "public" / "products"
MEDIA.mkdir(parents=True, exist_ok=True)
local = threading.local()
BASE = "https://sleepino.in"

def fetch(url):
    if not hasattr(local, "session"):
        local.session = requests.Session()
        local.session.headers["User-Agent"] = "SleepinoStorefrontMigration/1.0"
    for attempt in range(3):
        try:
            r = local.session.get(url, timeout=18)
            r.raise_for_status()
            return r.content
        except requests.RequestException as exc:
            if attempt == 2 or (exc.response is not None and exc.response.status_code < 500 and exc.response.status_code != 429):
                raise
            time.sleep(1 + attempt * 2)

def state(page):
    match = re.search(r'window\.__SERVER_APP_STATE__\s*=\s*', page)
    if not match:
        raise ValueError("No server state")
    return page[match.end():]

def read_field(source, key):
    match = re.search(r'"' + re.escape(key) + r'"\s*:\s*', source)
    if not match:
        return None
    return json.JSONDecoder().raw_decode(source[match.end():])[0]

def category(title, kind):
    t = (title + " " + kind).lower()
    if "fitted" in t: return "fitted"
    if "pillow" in t: return "pillows" if "cover" in t or "case" in t else "more"
    if "skirt" in t: return "skirts"
    if any(w in t for w in ("comforter", "dohar", "quilt", "blanket")): return "comforters"
    if any(w in t for w in ("bed sheet", "bedsheet", "bed-sheet", "bedsheets")): return "sheets"
    return "more"

def collections(title, cat):
    t = title.lower()
    result = {
        "sheets": ["2E5ecGB6"], "comforters": ["DhVF0OLZ"],
        "fitted": ["IZDVAUlQ"], "pillows": ["BB-D7Sle"],
        "skirts": ["mkSPuM6O"], "more": ["rqLEV_7s"]
    }[cat][:]
    rules = {
        "sheets": [("cotton", "4Uy-31_1"), ("microfiber", "iGFMvJQU"), ("round", "pU8D1y96"), ("printed", "gRwJ9y9N"), ("satin", "LYjSsmB1")],
        "fitted": [("cotton", "2VX9ANvB"), ("microfiber", "KHu-4D-o"), ("printed", "oBx-CpO1"), ("satin", "rV45gcyI")],
        "pillows": [("body", "O4E5wzMC"), ("cotton", "JHrnYezW"), ("microfiber", "18fqvSQj")],
        "skirts": [("wrap", "YGnNcXnT"), ("pleat", "pGXtjY0R")],
        "comforters": [("dohar", "vRjEZ2Mp")],
        "more": [("duvet", "7YLfNiKQ"), ("curtain", "bJfe2pje"), ("pillow", "Mq2WEovS")]
    }
    for word, ident in rules[cat]:
        if word in t: result.append(ident)
    if cat == "comforters" and "dohar" not in t:
        for gsm, ident in [(600,"ZFEdTnUb"),(500,"Kxk1mjLH"),(400,"EEH4oo8u"),(300,"zAaaFAxp"),(200,"inDrHa6g"),(100,"DhVF0OLZ")]:
            if re.search(r'\b' + str(gsm) + r'\s*gsm', t): result.append(ident)
    if "satin" in t: result.append("LYjSsmB1")
    return list(dict.fromkeys(result))

def material(title, facts):
    value = facts.get("Fabric", "")
    if value: return value
    for name in ["Microfiber", "Cotton", "Satin", "Silk", "Polyester", "Velvet", "Linen"]:
        if name.lower() in title.lower(): return name
    return ""

def save_image(url):
    url = html.unescape(url)
    url = re.sub(r'([,])w-80(?:,h-80)?', r'\1w-600', url)
    key = hashlib.sha256(url.encode()).hexdigest()[:24]
    target = MEDIA / (key + ".webp")
    if not target.exists():
        content = fetch(url)
        with Image.open(io.BytesIO(content)) as image:
            image = image.convert("RGB")
            image.thumbnail((900, 900))
            temp = MEDIA / (key + "." + str(threading.get_ident()) + ".tmp")
            image.save(temp, "WEBP", quality=80, method=4)
            temp.replace(target)
    return "/products/" + target.name

def migrate_product(url, previous):
    ident = url.split("/catalogue/")[1].split("/")[0]
    cache = CACHE / (ident + ".json")
    if cache.exists():
        return json.loads(cache.read_text(encoding="utf-8"))
    page = fetch(url).decode("utf-8")
    source = state(page)
    content = read_field(source, "content") or {}
    sku_data = read_field(source, "sku_data") or {}
    skus = read_field(source, "customer_skus") or [sku_data]
    kind = read_field(source, "product_type") or ""
    title = content.get("title") or previous.get(ident, {}).get("title")
    if not title or not skus:
        raise ValueError("Missing title or variants")
    facts, label = {}, None
    pairs = re.findall(r'<p[^>]*class="(css-1ur1gdj|css-yzwd5u)"[^>]*>(.*?)</p>', page, re.S)
    for kind, value in pairs:
        value = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", value)).split())
        if kind == "css-1ur1gdj": label = value
        elif label and value: facts[label] = value; label = None
    # Product gallery images use the title as alt text. Colour swatches use the colour name.
    gallery, swatches = [], {}
    for tag in re.findall(r'<img\b[^>]*>', page, re.I):
        attrs = dict(re.findall(r'([\w-]+)="([^"]*)"', tag))
        src, alt = html.unescape(attrs.get("src", "")), html.unescape(attrs.get("alt", ""))
        if "/NushopCatalogue/" not in src or not src.startswith("https://"): continue
        if "w-600" in src and src not in gallery: gallery.append(src)
        elif "w-80" in src and alt: swatches[alt.lower()] = src
    images = []
    for src in gallery:
        try:
            images.append(save_image(src))
        except (OSError, ValueError) as exc:
            print(f"Non-image media for {ident}: {src} ({exc})", flush=True)
    colour = sku_data.get("colour") or (skus[0].get("colour") or "")
    cat = previous.get(ident, {}).get("category") or category(title, kind)
    variants = []
    for sku in skus:
        vid = sku.get("short_id")
        if not vid: continue
        price = float(sku.get("effective_price") or sku.get("selling_price") or 0)
        mrp = float(sku.get("mrp") or price)
        qty = max(0, int(sku.get("quantity") or 0))
        color = sku.get("colour") or colour
        v = {"id": vid, "sku": sku.get("sku_id") or vid, "size": sku.get("size") or "One size",
             "color": color, "price": price, "compareAt": max(mrp, price), "stock": qty,
             "available": bool(sku.get("is_active", True) and qty), "url": ""}
        if color and color.lower() in swatches and color != colour:
            v["image"] = save_image(swatches[color.lower()])
        variants.append(v)
    if not variants: raise ValueError("No usable variants")
    old = previous.get(ident, {})
    prod = {"id": ident, "sku": "REF-" + ident, "title": title, "category": cat,
            "collections": list(dict.fromkeys(old.get("collections", []) + collections(title, cat))),
            "price": variants[0]["price"], "compareAt": variants[0]["compareAt"],
            "color": colour, "material": material(title, facts), "url": "", "variants": variants,
            "available": any(v["available"] for v in variants), "brand": facts.get("Brand", "Sleepino"),
            "description": content.get("description") or "", "images": images, "facts": facts}
    cache.write_text(json.dumps(prod, ensure_ascii=False), encoding="utf-8")
    return prod

def policies():
    out = {}
    for slug in ["privacy-policy", "return-policy", "shipping-policy", "terms-and-conditions", "about-us"]:
        source = state(fetch(BASE + "/" + slug).decode("utf-8"))
        body = read_field(source, "policyText")
        soup = BeautifulSoup(body, "html.parser")
        blocks = []
        def flush():
            if pending:
                text = " ".join(" ".join(pending).split())
                if text: blocks.append({"type": "p", "text": text})
                pending.clear()
        pending = []
        for node in soup.children:
            if getattr(node, "name", None) == "h1": flush(); continue
            if getattr(node, "name", None) in ("h2", "h3", "h4"):
                flush(); blocks.append({"type": "h2", "text": node.get_text(" ", strip=True)}); continue
            if getattr(node, "name", None) in ("ul", "ol"):
                flush(); blocks.append({"type": node.name, "items": [li.get_text(" ", strip=True) for li in node.find_all("li", recursive=False)]}); continue
            if getattr(node, "name", None) == "p":
                flush()
                val = node.get_text(" ", strip=True)
                if val: blocks.append({"type": "p", "text": val})
            else: pending.append(node.get_text(" ", strip=True) if getattr(node, "name", None) else str(node))
        flush()
        # Remove obsolete platform references and keep contact navigation on this site.
        for block in blocks:
            for k, v in list(block.items()):
                def clean(s):
                    return s.replace("https://sleepino.in/", "the Contact page").replace("https://sleepino.in", "this website").replace("We have hosted our store on Nushop.store.", "")
                if isinstance(v, str): block[k] = clean(v).strip()
                elif isinstance(v, list): block[k] = [clean(s) for s in v]
        out[slug] = blocks
    (ROOT / "src" / "data" / "policyContent.json").write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")

def main():
    current = json.loads((ROOT / "public" / "catalog.json").read_text(encoding="utf-8"))
    previous = {p["id"]: p for p in current["products"]}
    sitemap = BeautifulSoup(fetch(BASE + "/sitemap.xml"), "xml")
    urls = [x.get_text() for x in sitemap.find_all("loc") if "/catalogue/" in x.get_text()]
    urls = list(dict.fromkeys(urls))
    policies()
    products, failed = {}, []
    with futures.ThreadPoolExecutor(max_workers=8) as pool:
        tasks = {pool.submit(migrate_product, url, previous): url for url in urls}
        for index, task in enumerate(futures.as_completed(tasks), 1):
            try:
                p = task.result()
                products[p["id"]] = p
            except Exception as exc:
                failed.append((tasks[task], str(exc)))
                print(f'FAILED {tasks[task]}: {exc}', flush=True)
            if index % 50 == 0: print(f"{index}/{len(urls)} processed, {len(failed)} failed", flush=True)
    report = CACHE / "failures.json"
    report.write_text(json.dumps(failed, indent=2), encoding="utf-8")
    if failed:
        print(f"Migration incomplete. See {report}. Retry to resume.", flush=True)
        sys.exit(1)
    ordered = [products[i] for i in previous if i in products]
    ordered += [p for i, p in products.items() if i not in previous]
    current["products"] = ordered
    (ROOT / "public" / "catalog.json").write_text(json.dumps(current, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Migrated {len(ordered)} products and {len(list(MEDIA.glob('*.webp')))} images.", flush=True)

if __name__ == "__main__":
    main()
