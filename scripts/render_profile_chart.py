#!/usr/bin/env python3
"""Render the verified public accepted-submission calendar for GitHub README."""
import calendar
import datetime as dt
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
data = json.loads((ROOT / "assets/codeforces.json").read_text())
output = ROOT.parent / "github-profile/assets/codeforces-activity.png"
output.parent.mkdir(parents=True, exist_ok=True)
image = Image.new("RGB", (1200, 540), "#131922")
draw = ImageDraw.Draw(image)

def font(size, bold=False):
    try:
        return ImageFont.truetype("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf", size)
    except OSError:
        font_path = "/System/Library/Fonts/Avenir Next.ttc"
        try:
            return ImageFont.truetype(font_path, size, index=2 if bold else 7)
        except OSError:
            return ImageFont.load_default(size=size)

base = "#eaf2f9"
muted = "#a3b0bf"
accent = "#79d6b2"
colors = ["#293542", "#285847", "#327c60", "#49a87d", "#82d9a8"]
as_of = dt.date.fromisoformat(data["asOf"])
counts = data["dailyAccepted"]

def level(value):
    if value == 0:
        return 0
    if value <= 2:
        return 1
    if value <= 5:
        return 2
    if value <= 9:
        return 3
    return 4

draw.text((38, 26), "CODEFORCES  /  ACCEPTED SUBMISSIONS", font=font(20, True), fill=accent)
draw.text((38, 61), f'{data["streak"]["length"]} consecutive days', font=font(40, True), fill=base)
start_streak = dt.date.fromisoformat(data["streak"]["start"])
end_streak = dt.date.fromisoformat(data["streak"]["end"])
draw.text((40, 112), f"Longest UTC streak · {start_streak:%b} {start_streak.day}, {start_streak.year} – {end_streak:%b} {end_streak.day}, {end_streak.year}", font=font(19), fill=muted)
left = 94
step = 20
for i, year in enumerate((as_of.year - 1, as_of.year)):
    top = 190 + i * 177
    draw.text((15, top + 48), str(year), font=font(20, True), fill=base)
    first = dt.date(year, 1, 1)
    start = first - dt.timedelta(days=(first.weekday()+1) % 7)
    last = min(dt.date(year, 12, 31), as_of)
    for month in range(1, 13):
        date = dt.date(year, month, 1)
        if date > as_of:
            break
        x = left + ((date-start).days // 7) * step
        draw.text((x, top-26), calendar.month_abbr[month], font=font(15), fill=muted)
    for j in range((last-first).days + 1):
        day = first + dt.timedelta(days=j)
        offset = (day-start).days
        x, y = left + (offset // 7) * step, top + (offset % 7) * step
        draw.rounded_rectangle((x, y, x+16, y+16), radius=3, fill=colors[level(counts.get(day.isoformat(), 0))])
draw.text((38, 518), f"Source: public Codeforces API • snapshot {as_of.day} {as_of:%b %Y} • day boundaries UTC", font=font(14), fill=muted)
draw.text((883, 518), "Fewer", font=font(13), fill=muted)
for i, c in enumerate(colors):
    draw.rounded_rectangle((925 + i*20, 519, 941+i*20, 535), radius=3, fill=c)
draw.text((1030, 518), "More", font=font(13), fill=muted)
image.save(output)
print(output)
