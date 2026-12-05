"""Check local page links and ensure the transit table matches its CSV."""

import csv
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.references = []
        self.transit_rows = []
        self.in_transit_table = False
        self.cell = None
        self.feed(path.read_text(encoding="utf-8-sig"))
        self.close()

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if "id" in attrs:
            self.ids.add(attrs["id"])
        for name in ("href", "src"):
            if attrs.get(name):
                self.references.append(attrs[name])

        if tag == "table" and attrs.get("id") == "transit-data":
            self.in_transit_table = True
        if self.in_transit_table:
            if tag == "tr":
                self.transit_rows.append([])
            elif tag in ("th", "td"):
                self.cell = []

    def handle_data(self, text):
        if self.cell is not None:
            self.cell.append(text)

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.transit_rows[-1].append("".join(self.cell).strip())
            self.cell = None
        elif tag == "table":
            self.in_transit_table = False


def main():
    pages = {path: Page(path) for path in sorted(ROOT.glob("*.html"))}
    for path, page in pages.items():
        for reference in page.references:
            url = urlsplit(reference)
            if url.scheme or url.netloc:
                continue
            target = (path.parent / unquote(url.path)).resolve() if url.path else path
            if not target.is_relative_to(ROOT) or not target.is_file():
                raise SystemExit(f"{path.name}: broken local link {reference}")
            if url.fragment and target in pages and unquote(url.fragment) not in pages[target].ids:
                raise SystemExit(f"{path.name}: missing anchor {reference}")

    header, *metros = pages[ROOT / "transit.html"].transit_rows
    table_values = [
        (metro, year, value)
        for metro, *values in metros
        for year, value in zip(header[1:], values, strict=True)
    ]
    with (ROOT / "transit.csv").open(encoding="utf-8-sig", newline="") as file:
        csv_values = [
            (row["metro"], row["year"], row["transit_share_pct"])
            for row in csv.DictReader(file)
        ]
    if table_values != csv_values:
        raise SystemExit("Transit table and CSV differ.")
    print("Local links, anchors, and transit data are consistent.")


if __name__ == "__main__":
    main()
