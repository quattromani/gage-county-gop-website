"""Extract public text from rendered pages, assigning each block to its closest destination."""
from html.parser import HTMLParser
import json
import re
import sys

VOID = set("area base br col embed hr img input link meta param source track wbr".split())
IGNORE = set("style script svg template select noscript iframe".split())
BLOCK = set("p li tr dt dd summary legend h1 h2 h3 h4 h5 h6 figcaption blockquote section article div".split())


class Page(HTMLParser):
    def __init__(self, path, title, directory, historical=False):
        super().__init__()
        self.path = path
        self.title = title
        self.directory = directory
        self.historical = historical
        self.records = {}
        self.stack = []
        self.buffer = []
        self.reference_depth = 0
        self.current = self.record(path)

    def record(self, href):
        if href not in self.records:
            label, group, keywords = self.directory.get(href, ("", "", []))
            self.records[href] = dict(href=href, title=label or self.title,
                                      context=self.title, keywords=keywords,
                                      lines=[], historical=self.historical)
            if "#" in href and group and group != label and group != self.title and not href.endswith("#run-for-office"):
                self.records[href]["context"] += " / " + group
        return self.records[href]

    def flush(self):
        line = re.sub(r" +([.,;!?])", r"\1", " ".join("".join(self.buffer).split()))
        self.buffer.clear()
        if self.reference_depth and self.current and line:
            self.current.setdefault("references", []).append(line)
        elif line and self.current and line not in self.current["lines"]:
            self.current["lines"].append(line)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in VOID:
            if tag == "img" and self.current and a.get("alt"):
                self.buffer.append(" " + a["alt"] + " ")
            if tag == "br":
                self.buffer.append(" ")
            return
        self.stack.append((tag, self.current))
        if not self.current:
            return
        href = self.path + "#" + a.get("id", "")
        board = "board-profile" in a.get("class", "").split()
        card = self.historical and tag == "section" and "id" in a
        if tag in BLOCK or href in self.directory or tag in IGNORE:
            self.flush()
        if tag == "details" and "board-sources" in a.get("class", ""):
            self.reference_depth = len(self.stack)
        if tag in IGNORE or "data-board-index" in a or "data-board-controls" in a:
            self.current = None
        elif href in self.directory or board or card:
            self.current = self.record(href)
            if board or card:
                self.current["board"] = board
                self.current["context"] = self.title if card else self.title + " / Local boards"
        if tag in ("td", "th", "a", "span", "strong", "small"):
            self.buffer.append(" ")

    def handle_data(self, text):
        if self.current:
            self.buffer.append(text)

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        while self.stack:
            opened, parent = self.stack.pop()
            if opened in BLOCK or parent is not self.current:
                self.flush()
            if self.reference_depth > len(self.stack):
                self.reference_depth = 0
            self.current = parent
            if opened == tag:
                break
        if tag in ("td", "th", "a", "span", "strong", "small"):
            self.buffer.append(" ")

    def extract(self, html):
        self.feed(html)
        self.close()
        self.flush()
        for href, record in self.records.items():
            if href != self.path and href not in self.directory and record["lines"]:
                record["title"] = record["lines"][0]
        return self.records


def build(groups, pages, card, calendar, mapGuide):
    directory = {}
    for group in groups:
        for section in group["sections"]:
            for item in [section, *section["links"]]:
                directory[item["href"]] = (item["label"], section["label"], item.get("keywords", []))
    records = {}
    for file, title, body, *_ in pages:
        if file == "sitemap.html":
            # Give the directory a single result without repeating every link.
            route = "./sitemap.html#explore"
            records[route] = dict(href=route, title=title, context="Website information",
                                  keywords=["search", "sitemap", "site map", "browse"],
                                  lines=["Explore the site"], historical=False)
        else:
            records.update(Page("./" if file == "index.html" else "./" + file, title, directory).extract(body))
    # The map has its own document, but visitors should arrive at the guide's lookup.
    map_text = Page("map", "Map", {}).extract(mapGuide)["map"]["lines"]
    records["./government.html#government-map"]["lines"].extend(map_text)
    records.update(Page("./vote-2026/", "2026 voter card", directory, True).extract(card))
    missing = directory.keys() - records.keys()
    if missing:
        raise ValueError(f"Missing search destinations: {missing}")
    records["./events.html#local-meetings"]["keywords"].extend(calendar)
    return list(records.values())


json.dump(build(**json.load(sys.stdin)), sys.stdout, ensure_ascii=False, separators=(",", ":"))
