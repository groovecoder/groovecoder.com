#!/usr/bin/env python3
"""Fetch the feeds in feeds.json. Standard library and curl only.

  feeds.py new [--days N]   posts not shown before (default: last 14 days, or since the last mark)
  feeds.py mark             remember the posts the last `new` printed
  feeds.py check URL...     test possible feeds and show their recent posts
"""
import argparse
import html
import json
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STATE = ROOT / ".state.json"
QUIET_DAYS = 180
NOW = datetime.now(timezone.utc)


def fetch(url):
    if not url.startswith("https://"):
        raise ValueError("only https URLs are supported")
    r = subprocess.run(
        ["curl", "-sSfL", "--proto", "=https", "--compressed", "-m", "20",
         "--max-filesize", "30000000", "-A", "Mozilla/5.0 (feed reader)", "--", url],
        capture_output=True)
    if r.returncode:
        raise ValueError(r.stderr.decode("utf8", "replace").strip() or f"curl exit {r.returncode}")
    return r.stdout


def clean(text):
    text = re.sub(r"<[^>]+>", " ", html.unescape(text or ""))
    return " ".join("".join(c if c.isprintable() else " " for c in text).split())


def parse_date(text):
    text = (text or "").strip()
    for parse in (lambda t: datetime.fromisoformat(t.replace("Z", "+00:00")),
                  parsedate_to_datetime,
                  lambda t: datetime.strptime(t, "%B %d, %Y")):
        try:
            d = parse(text)
            return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
        except (ValueError, TypeError):
            pass
    return None


def parse_feed(data):
    posts = []
    root = ET.fromstring(data.strip())
    for node in root.iter():
        if node.tag.rsplit("}", 1)[-1] not in ("item", "entry"):
            continue
        fields, link = {}, ""
        for child in node:
            tag = child.tag.rsplit("}", 1)[-1]
            if tag == "link":
                if child.get("rel", "alternate") == "alternate":
                    link = link or child.get("href") or (child.text or "").strip()
            else:
                fields.setdefault(tag, "".join(child.itertext()))
        date = next((d for d in (parse_date(fields.get(k)) for k in
                    ("pubDate", "published", "date", "updated")) if d), None)
        link = link or fields.get("guid", "") or fields.get("id", "")
        posts.append({"title": clean(fields.get("title")) or "(untitled)", "url": clean(link), "date": date})
    return posts


def parse_cyberwire(data):
    posts = []
    for block in data.decode("utf8", "replace").split('class="PagePromo-title"')[1:]:
        link = re.search(r'href="(https://thecyberwire\.com/newsletters/daily-briefing/\d+/\d+)"[^>]*>(.*?)</a>', block, re.S)
        date = re.search(r'class="PagePromo-date">([^<]+)<', block)
        more = re.search(r'class="PagePromo-description">(.*?)</div>', block, re.S)
        if link and date:
            title = clean(link[2]) + (" " + clean(more[1]) if more else "")
            posts.append({"title": title, "url": link[1], "date": parse_date(date[1])})
    return posts


def load(source):
    """Return (posts, errors); one bad URL doesn't hide the source's other posts."""
    posts, errors = {}, []
    parse = {"feed": parse_feed, "cyberwire": parse_cyberwire}[source["kind"]]
    for url in source["urls"]:
        try:
            found = [p for p in parse(fetch(url)) if p["date"] and p["url"]]
            if not found:
                raise ValueError("no dated posts found; the page or feed may have changed")
            posts.update((p["url"], p) for p in found)
        except (ValueError, ET.ParseError) as e:
            errors.append(f"{url}: {e}")
    return sorted(posts.values(), key=lambda p: p["date"], reverse=True), errors


def load_all(sources):
    with ThreadPoolExecutor(8) as pool:
        return list(zip(sources, pool.map(load, sources)))


def read_state():
    return json.loads(STATE.read_text()) if STATE.exists() else {"marked": None, "seen": [], "pending": []}


def write_state(state):
    tmp = STATE.with_suffix(".tmp")
    tmp.write_text(json.dumps(state, indent=1))
    tmp.replace(STATE)


def show(post):
    print(f"  {post['date']:%Y-%m-%d}  {post['title']}\n              {post['url']}")


def cmd_new(days):
    state = read_state()
    if days is None:
        days = 14
        if state["marked"]:
            days = max(days, (NOW - datetime.fromisoformat(state["marked"])).days + 2)
    cutoff, seen, shown = NOW - timedelta(days=days), set(state["seen"]), []
    print(f"Unseen posts from the last {days} days\n")
    for source, (posts, errors) in load_all(json.loads((ROOT / "feeds.json").read_text())["sources"]):
        fresh = [p for p in posts if p["date"] >= cutoff and p["url"] not in seen]
        status = f"{len(fresh)} new"
        if posts:
            age = (NOW - posts[0]["date"]).days
            status += f", latest {posts[0]['date']:%Y-%m-%d}" + (" QUIET" if age > QUIET_DAYS else "")
        print(f"{source['name']} [{source['pace']}] {status}")
        for e in errors:
            print(f"  ERROR {e}")
        for p in fresh:
            show(p)
        shown += [p["url"] for p in fresh]
    state["pending"] = shown
    write_state(state)


def cmd_mark():
    state = read_state()
    count = len(state["pending"])
    state["seen"] = sorted(set(state["seen"]) | set(state["pending"]))
    state["pending"], state["marked"] = [], NOW.isoformat()
    write_state(state)
    print(f"Marked {count} posts as shown")


def cmd_check(urls):
    failed = False
    for source, (posts, errors) in load_all([{"kind": "feed", "urls": [u]} for u in urls]):
        print(source["urls"][0])
        for e in errors:
            failed = True
            print(f"  ERROR {e}")
        if posts:
            recent = sum(p["date"] >= NOW - timedelta(days=60) for p in posts)
            print(f"  {recent} posts in the last 60 days (feed holds {len(posts)})")
        for p in posts[:8]:
            show(p)
    return failed


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("new").add_argument("--days", type=int)
    sub.add_parser("mark")
    sub.add_parser("check").add_argument("urls", nargs="+")
    a = ap.parse_args()
    if a.cmd == "new":
        cmd_new(a.days)
    elif a.cmd == "mark":
        cmd_mark()
    else:
        sys.exit(cmd_check(a.urls))
