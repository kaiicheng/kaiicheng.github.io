"""Public-site consistency checks. No inference, network or simulator execution."""
import hashlib
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET

PROJECT = Path(__file__).resolve().parents[1]
ROOT = PROJECT.parents[1]


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids, self.links, self.h1 = set(), [], 0
        self.feed(path.read_text(encoding="utf8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            assert attrs["id"] not in self.ids, "Duplicate HTML ID"
            self.ids.add(attrs["id"])
        if tag == "h1":
            self.h1 += 1
        if tag == "img":
            assert attrs.get("alt"), "Missing image description"
        for key in ("href", "src"):
            if key in attrs:
                self.links.append(attrs[key])
        if "srcset" in attrs:
            self.links.extend(candidate.strip().split()[0] for candidate in attrs["srcset"].split(","))


pages = [PROJECT / "index.html", PROJECT / "demo/index.html"]
references = 0
for path in pages:
    parsed = Page(path)
    assert parsed.h1 == 1
    for link in parsed.links:
        url = urlsplit(link)
        if url.scheme or url.netloc:
            continue
        target = ROOT / unquote(url.path).lstrip("/") if url.path.startswith("/") else path.parent / unquote(url.path)
        if not url.path:
            target = path
        if target.is_dir():
            target /= "index.html"
        assert target.is_file(), (path.name, link)
        if url.fragment:
            assert url.fragment in Page(target).ids, (path.name, link)
        references += 1

for filename in ("workflow-desktop.svg", "workflow-mobile.svg"):
    diagram = ET.parse(PROJECT / "assets" / filename).getroot()
    ns = {"svg": "http://www.w3.org/2000/svg"}
    assert diagram.find("svg:title", ns) is not None
    assert diagram.find("svg:desc", ns) is not None
    assert diagram.get("viewBox") and diagram.get("aria-labelledby")
    assert not diagram.findall(".//svg:script", ns)

data = json.loads((PROJECT / "demo/replay-data.json").read_text())
original_js = (PROJECT / "demo/replay-data.js").read_text()
assert data == json.loads(original_js.split("=", 1)[1].strip().rstrip(";"))
manifest = json.loads((PROJECT / "demo/frame-manifest.json").read_text())
assert data["duration"] == len(data["steps"]) * data["secondsPerStep"]
assert len(manifest["frames"]) == 10
for frame in manifest["frames"]:
    record = next(r for r in data["steps"][frame["step"] - 1]["arms"] if r["arm"] == frame["policy"])
    assert (frame["image"], frame["sha256"]) == (record["image"], record["sha256"])
    assert hashlib.sha256((PROJECT / "demo" / frame["image"]).read_bytes()).hexdigest() == frame["sha256"]

# Public content must not accidentally acquire private paths, provider keys or private research links.
for path in PROJECT.rglob("*"):
    if path.suffix in {".html", ".js", ".json", ".css", ".md"}:
        text = path.read_text(encoding="utf8")
        assert not re.search(r"[A-Z]:\\|sk-[A-Za-z0-9]{20,}|github\.com/[^/]+/tgwm-research", text)
        assert "\ufffd" not in text

print(json.dumps({"status": "PASS", "pages": len(pages), "local_references": references,
                  "original_frame_hashes": 10, "download_matches_player_data": True,
                  "scope": "Static consistency, not scientific replication or browser rendering"}))
