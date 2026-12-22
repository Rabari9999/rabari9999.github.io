"use strict";

const calendar = document.getElementById("calendar");
const detail = document.getElementById("activity-detail");
const selector = document.querySelector(".year-selector");
const chart = document.getElementById("rating-chart");
const formatDate = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const dayMs = 86400000;

function level(value) {
  if (!value) return 0;
  if (value <= 2) return 1;
  if (value <= 5) return 2;
  if (value <= 9) return 3;
  return 4;
}

function renderCalendar(snapshot, year) {
  calendar.replaceChildren();
  let selected = null;
  const activeCells = [];
  const first = Date.UTC(year, 0, 1);
  const asOf = Date.parse(snapshot.asOf);
  const last = Math.min(Date.UTC(year, 11, 31), asOf);
  const offset = new Date(first).getUTCDay();

  for (let month = 0; month < 12; month += 1) {
    const monthDate = Date.UTC(year, month, 1);
    if (monthDate > last) break;
    const week = Math.floor(((monthDate - first) / dayMs + offset) / 7);
    const item = document.createElement("span");
    item.className = "month-label";
    item.textContent = new Date(monthDate).toLocaleString("en", { month: "short", timeZone: "UTC" });
    item.style.gridRow = "1";
    item.style.gridColumn = String(week + 2);
    calendar.append(item);
  }

  for (const [row, label] of [[1, "Mon"], [3, "Wed"], [5, "Fri"]]) {
    const item = document.createElement("span");
    item.className = "day-label";
    item.textContent = label;
    item.style.gridColumn = "1";
    item.style.gridRow = String(row + 2);
    calendar.append(item);
  }

  function select(cell, index, focus) {
    if (selected) selected.tabIndex = -1;
    selected = cell;
    cell.tabIndex = 0;
    detail.textContent = cell.getAttribute("aria-label");
    if (focus) activeCells[index].focus();
  }

  for (let time = first, index = 0; time <= last; time += dayMs, index += 1) {
    const date = new Date(time);
    const iso = date.toISOString().slice(0, 10);
    const accepted = snapshot.calendars["Asia/Kolkata"].dailyAccepted[iso] || 0;
    const dayOffset = index + offset;
    const row = dayOffset % 7;
    const week = Math.floor(dayOffset / 7);
    const button = document.createElement("button");
    const label = `${formatDate.format(date)} — ${accepted} accepted submission${accepted === 1 ? "" : "s"}`;
    button.type = "button";
    button.className = "date-cell";
    button.style.gridRow = String(row + 2);
    button.style.gridColumn = String(week + 2);
    button.dataset.level = String(level(accepted));
    button.tabIndex = index === 0 ? 0 : -1;
    button.title = label;
    button.setAttribute("aria-label", label);
    button.addEventListener("pointerenter", () => { detail.textContent = label; });
    button.addEventListener("focus", () => select(button, index, false));
    button.addEventListener("click", () => select(button, index, true));
    button.addEventListener("keydown", event => {
      const offsets = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1, Home: -index, End: activeCells.length - index - 1 };
      if (!Object.hasOwn(offsets, event.key)) return;
      event.preventDefault();
      const next = Math.min(activeCells.length - 1, Math.max(0, index + offsets[event.key]));
      select(activeCells[next], next, true);
    });
    activeCells.push(button);
    calendar.append(button);
  }
  selected = activeCells[0] || null;
  detail.textContent = "Hover or select a day to inspect its accepted submissions.";
  for (const button of selector.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(Number(button.dataset.year) === year));
  }
}

function drawRating(snapshot) {
  const rect = chart.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  chart.width = Math.round(rect.width * dpr);
  chart.height = Math.round(rect.height * dpr);
  const context = chart.getContext("2d");
  context.scale(dpr, dpr);
  const width = rect.width;
  const height = rect.height;
  const left = 38, right = 14, top = 12, bottom = height - 27;
  const data = snapshot.ratingHistory;
  const dates = data.map(contest => Date.parse(contest.date));
  const minTime = dates[0], maxTime = dates[dates.length - 1];
  const maxRating = Math.ceil(snapshot.peakRating / 200) * 200;
  const x = time => left + (time - minTime) / (maxTime - minTime) * (width - left - right);
  const y = value => bottom - value / maxRating * (bottom - top);

  context.font = '10px Menlo, monospace';
  context.textAlign = "right";
  context.textBaseline = "middle";
  for (let rating = 0; rating <= maxRating; rating += 400) {
    context.strokeStyle = "#e0e7e1";
    context.beginPath();
    context.moveTo(left, y(rating));
    context.lineTo(width - right, y(rating));
    context.stroke();
    context.fillStyle = "#53656c";
    context.fillText(String(rating), left - 6, y(rating));
  }
  const monthAndYear = new Intl.DateTimeFormat("en", { month: "short", year: "2-digit", timeZone: "UTC" });
  for (let index = 0; index < 4; index += 1) {
    const time = minTime + (maxTime - minTime) * index / 3;
    context.textAlign = index === 0 ? "left" : index === 3 ? "right" : "center";
    context.fillStyle = "#53656c";
    context.fillText(monthAndYear.format(new Date(time)), x(time), height - 10);
  }
  context.beginPath();
  data.forEach((entry, index) => {
    const px = x(dates[index]), py = y(entry.rating);
    if (index === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  });
  context.lineTo(x(maxTime), bottom);
  context.lineTo(x(minTime), bottom);
  context.closePath();
  const gradient = context.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, "#72c09f60");
  gradient.addColorStop(1, "#72c09f0a");
  context.fillStyle = gradient;
  context.fill();
  context.strokeStyle = "#17634d";
  context.lineWidth = 2.1;
  context.beginPath();
  data.forEach((entry, index) => {
    if (index === 0) context.moveTo(x(dates[index]), y(entry.rating));
    else context.lineTo(x(dates[index]), y(entry.rating));
  });
  context.stroke();
  const peakIndex = data.findIndex(entry => entry.rating === snapshot.peakRating);
  if (peakIndex !== -1) {
    context.beginPath();
    context.fillStyle = "#17634d";
    context.arc(x(dates[peakIndex]), y(data[peakIndex].rating), 4, 0, Math.PI * 2);
    context.fill();
  }
}

fetch("assets/codeforces.json")
  .then(response => {
    if (!response.ok) throw new Error("Snapshot unavailable");
    return response.json();
  })
  .then(snapshot => {
    const latestYear = Number(snapshot.asOf.slice(0, 4));
    const years = [latestYear - 1, latestYear];
    selector.querySelectorAll("button").forEach((button, index) => {
      button.dataset.year = String(years[index]);
      button.textContent = String(years[index]);
      button.addEventListener("click", () => renderCalendar(snapshot, years[index]));
    });
    selector.hidden = false;
    renderCalendar(snapshot, latestYear);
    drawRating(snapshot);
    if ("ResizeObserver" in window) {
      new ResizeObserver(() => drawRating(snapshot)).observe(chart.parentElement);
    } else {
      window.addEventListener("resize", () => drawRating(snapshot));
    }
  })
  .catch(() => {
    detail.textContent = "Activity snapshot could not load. The statistics above and Codeforces profile remain available.";
  });
