#!/usr/bin/env python3
"""Generate a small, public Codeforces snapshot for the portfolio.

Pass --input-dir to reproduce from downloaded API responses instead of using
the network. Public accepted submissions are grouped by UTC calendar date.
"""
import argparse
import collections
import datetime as dt
import json
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
HANDLE = "Rabari_9999"
parser = argparse.ArgumentParser()
parser.add_argument("--input-dir", type=Path)
parser.add_argument("--as-of", type=dt.date.fromisoformat, default=dt.datetime.now(dt.UTC).date())
args = parser.parse_args()

def read(name, method):
    if args.input_dir:
        response = json.loads((args.input_dir / f"rabari-cf-{name}.json").read_text())
    else:
        with urlopen(f"https://codeforces.com/api/{method}", timeout=30) as body:
            response = json.load(body)
    if response["status"] != "OK":
        raise RuntimeError(f"Codeforces API failed: {method}")
    return response["result"]

def date(timestamp):
    return dt.datetime.fromtimestamp(timestamp, dt.UTC).date()

profile = read("profile", f"user.info?handles={HANDLE}")[0]
rating = read("rating", f"user.rating?handle={HANDLE}")
submissions = read("submissions", f"user.status?handle={HANDLE}&from=1&count=10000")
if len(submissions) == 10000:
    raise RuntimeError("Fetch all remaining submission pages before generating a full snapshot")
accepted = [entry for entry in submissions if entry.get("verdict") == "OK"]
counts = collections.Counter(date(entry["creationTimeSeconds"]) for entry in accepted)
days = sorted(counts)
best_length = length = 0
previous = start = best_start = best_end = None
for day in days:
    if previous is not None and (day - previous).days == 1:
        length += 1
    else:
        start, length = day, 1
    if length > best_length:
        best_length, best_start, best_end = length, start, day
    previous = day
unique = {(entry["problem"].get("contestId"), entry["problem"]["index"], entry["problem"]["name"]) for entry in accepted}
snapshot = {
    "handle": HANDLE,
    "asOf": args.as_of.isoformat(),
    "source": "Codeforces API user.status, user.rating, user.info",
    "currentRating": profile["rating"],
    "peakRating": profile["maxRating"],
    "peakRank": profile["maxRank"],
    "ratedContests": len(rating),
    "publicAcceptedProblems": len(unique),
    "acceptedDays": len(days),
    "streak": {"length": best_length, "start": best_start.isoformat(), "end": best_end.isoformat()},
    "dailyAccepted": {day.isoformat(): counts[day] for day in days},
    "ratingHistory": [
        {"date": date(entry["ratingUpdateTimeSeconds"]).isoformat(), "rating": entry["newRating"]}
        for entry in rating
    ],
}
(ROOT / "assets" / "codeforces.json").write_text(json.dumps(snapshot, indent=2) + "\n")
print(f"Public accepted problems: {len(unique)} | streak: {best_length} days | {len(rating)} rated contests")
