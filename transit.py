"""Summarize Statistics Canada Table 2 transit shares in transit.csv.

Save both files in one folder and run: python transit.py
Source: https://www150.statcan.gc.ca/n1/daily-quotidien/250826/t002a-eng.htm
"""

import csv
from decimal import Decimal
from pathlib import Path

source = Path(__file__).with_name("transit.csv")
shares_by_metro = {}
with source.open(encoding="utf-8-sig", newline="") as file:
    for row in csv.DictReader(file):
        shares = shares_by_metro.setdefault(row["metro"], {})
        shares[int(row["year"])] = Decimal(row["transit_share_pct"])

changes = [
    (shares[2025] - shares[2021], metro, shares)
    for metro, shares in shares_by_metro.items()
]
for change, metro, shares in sorted(changes, reverse=True):
    peak_year = max(shares, key=shares.get)
    print(
        f"{metro}: {shares[2021]}% to {shares[2025]}%, "
        f"{change:+.1f} percentage points. "
        f"Peak: {shares[peak_year]}% in May {peak_year}."
    )
