import {
  LAST_CALL,
  classifyDay,
  formatHours,
  parseSchedule,
  shiftMeta,
  timelinePercent,
  timelineWindow,
} from "./parse.js";

const topEl = document.querySelector(".top");
const weekTitle = document.querySelector("#week-title");
const weekNote = document.querySelector("#week-note");
const legendNames = document.querySelector("#legend-names");
const gridView = document.querySelector("#view-grid");
const daysView = document.querySelector("#view-days");
const tabGrid = document.querySelector("#tab-grid");
const tabDays = document.querySelector("#tab-days");
const printButton = document.querySelector("#print-schedule");
const statusEl = document.querySelector("#status");

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null) continue;
    if (key === "class") node.className = value;
    else node.setAttribute(key, value);
  }
  for (const child of children) {
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

function text(value) {
  return document.createTextNode(value == null ? "" : String(value));
}

function syncHeaderHeight() {
  document.documentElement.style.setProperty("--top-h", `${topEl.offsetHeight}px`);
}

function currentView() {
  const query = new URLSearchParams(location.search).get("view");
  if (query === "days" || query === "grid") return query;
  if (location.hash === "#days") return "days";
  return "grid";
}

function setView(view) {
  const days = view === "days";
  gridView.hidden = days;
  daysView.hidden = !days;
  tabGrid.setAttribute("aria-selected", String(!days));
  tabDays.setAttribute("aria-selected", String(days));
  document.body.dataset.view = view;
  if (location.hash !== `#${view}`) history.replaceState(null, "", `#${view}`);
}

function cellClass(cell) {
  const names = ["cell", `cell--${cell.kind}`];
  if (cell.holiday && cell.kind !== "closed") names.push("cell--holiday");
  if (cell.half && cell.kind === "shift") names.push("cell--half");
  if ((cell.kind === "unparsed" || cell.kind === "partial") && cell.raw.length > 0 && cell.raw.length <= 3) {
    names.push("cell--mark");
  }
  return names.join(" ");
}

function renderLegend(people) {
  legendNames.replaceChildren();
  for (const person of people) {
    legendNames.append(el("li", {}, [
      el("span", { class: "swatch", style: `--who:${person.color}` }),
      text(person.name),
    ]));
  }
}

function renderGrid(schedule) {
  const table = el("table", {});
  table.append(el("caption", { class: "visually-hidden" }, [
    `Dining and kitchen schedule, ${schedule.weekRange}`,
  ]));
  const head = el("thead", {}, [
    el("tr", {}, [
      el("th", { class: "name-col", scope: "col" }, ["Name"]),
      ...schedule.dates.map((day) => el("th", { scope: "col" }, [
        el("span", { class: "dow" }, [day.short]),
        el("span", { class: "date" }, [day.date]),
      ])),
      el("th", { scope: "col" }, [
        el("span", { class: "dow" }, ["WEEK"]),
        el("span", { class: "date" }, ["Hours"]),
      ]),
    ]),
  ]);
  const body = el("tbody", {});
  for (const person of schedule.people) {
    const row = el("tr", {});
    row.append(el("th", { class: "name-col", scope: "row", style: `--who:${person.color}` }, [
      el("span", { class: "who" }, [
        el("span", { class: "swatch", style: `--who:${person.color}` }),
        text(person.name),
      ]),
    ]));
    person.cells.forEach((cell, index) => {
      const td = el("td", { class: cellClass(cell) });
      td.append(el("span", { class: "cell__text" }, [cell.raw || ""]));
      const meta = shiftMeta(cell);
      if (meta && cell.kind !== "off") td.append(el("span", { class: "cell__meta" }, [meta]));
      if (cell.hours == null && cell.kind !== "empty") {
        td.title = `${schedule.dates[index].weekday}: hours were not calculated because this cell has no start and end time.`;
      }
      row.append(td);
    });
    row.append(renderTotal(person));
    body.append(row);
  }
  table.append(head, body);
  const note = el("p", { class: "footnote" }, [
    "Kitchen last call: Wed–Thu about 9:00pm · Fri about 9:30pm · Sat about 8:30pm · Sun about 7:15pm, close 8:00pm.",
  ]);
  gridView.replaceChildren(
    el("p", { class: "scroll-hint" }, ["Swipe sideways for Thursday through Sunday."]),
    el("div", { class: "grid-scroll" }, [table]),
    note,
  );
}

function renderTotal(person) {
  const cell = el("td", { class: `total total--${person.status.key}` });
  const known = person.cells.some((item) => item.hours != null);
  cell.append(el("span", { class: "total__hours" }, [known ? formatHours(person.total) : "—"]));
  cell.append(el("span", { class: "flag" }, [person.status.label]));
  if (person.status.missing) {
    const count = person.unknown;
    cell.append(el("span", { class: "total__detail" }, [
      count === 1 ? "1 cell needs a time" : `${count} cells need a time`,
    ]));
  }
  return cell;
}

function renderDays(schedule) {
  const root = el("div", { class: "days" });
  schedule.dates.forEach((day, index) => {
    const people = schedule.people.map((person) => ({ ...person, cell: person.cells[index] }));
    root.append(renderDay(day, people));
  });
  daysView.replaceChildren(root);
}

function renderDay(day, people) {
  const classified = classifyDay(people);
  const card = el("section", { class: `day day--${classified.mode}`, id: `day-${day.iso}` });
  const last = LAST_CALL[day.mondayIndex];
  card.append(el("header", { class: "day__head" }, [
    el("h2", {}, [
      el("span", { class: "day__weekday" }, [day.weekday]),
      el("span", { class: "day__date" }, [day.date]),
    ]),
    el("p", { class: "day__count" }, [dayCount(classified)]),
  ]));

  if (classified.mode === "working") {
    if (last) card.append(el("p", { class: "callout" }, [last.label]));
    if (classified.closed.length) {
      card.append(el("p", { class: "callout callout--closed" }, [
        classified.closed.map((person) => `${person.name}: ${person.cell.raw}`).join(" · "),
      ]));
    }
    card.append(renderTimeline(classified.working, last));
    if (classified.off.length) card.append(nameLine("OFF", classified.off));
    const letters = classified.needsTime.filter((person) => person.cell.kind !== "partial");
    if (letters.length) {
      card.append(el("p", { class: "check-note" }, [
        "These cells have no start and end time, so the hours were left blank.",
      ]));
      card.append(renderMarks(letters));
    }
    return card;
  }

  if (classified.mode === "closed") {
    const banner = classified.closed.map((person) => person.cell.raw).join(" · ");
    card.append(el("p", { class: "banner" }, [banner]));
    const who = classified.closed.map((person) => person.name).join(", ");
    card.append(el("p", { class: "check-note" }, [
      `${who} marked the day closed, so those hours are 0. Any other cell is shown as written, and its hours were left blank.`,
    ]));
    const letters = classified.needsTime.filter((person) => person.cell.kind !== "partial");
    if (letters.length) card.append(renderMarks(letters));
    if (classified.off.length) card.append(nameLine("OFF", classified.off));
    return card;
  }

  card.append(el("p", { class: "banner banner--quiet" }, ["Everyone is OFF."]));
  card.append(nameLine("OFF", classified.off));
  return card;
}

function dayCount(classified) {
  if (classified.mode === "closed") return "Closed";
  if (classified.mode === "off") return "No shifts";
  const count = classified.working.length;
  return count === 1 ? "1 person on" : `${count} people on`;
}

function renderTimeline(working, last) {
  const window = timelineWindow(working.map((person) => person.cell));
  const wrap = el("div", { class: "timeline" });
  const axis = el("div", { class: "axis" });
  for (let minute = window.start; minute <= window.end; minute += 120) {
    const tick = el("span", { class: "tick", style: `left:${timelinePercent(minute, window)}%` }, [
      formatClock(minute),
    ]);
    axis.append(tick);
  }
  if (last) {
    for (const mark of last.marks) {
      if (mark.minutes < window.start || mark.minutes > window.end) continue;
      axis.append(el("span", {
        class: "tick tick--call",
        style: `left:${timelinePercent(mark.minutes, window)}%`,
      }, [mark.label]));
    }
  }
  wrap.append(axis);

  for (const person of working) {
    const lane = el("div", { class: "lane" });
    lane.append(el("div", { class: "lane__who", style: `--who:${person.color}` }, [
      el("span", { class: "swatch", style: `--who:${person.color}` }),
      text(person.name),
    ]));
    const track = el("div", { class: "track" });
    if (person.cell.end != null) {
      const left = timelinePercent(person.cell.start, window);
      const width = timelinePercent(person.cell.end, window) - left;
      track.append(el("span", {
        class: person.cell.half ? "bar bar--half" : "bar",
        style: `left:${left}%;width:${Math.max(width, 1.2)}%;--who:${person.color}`,
      }));
    } else {
      track.append(el("span", {
        class: "bar bar--open",
        style: `left:${timelinePercent(person.cell.start, window)}%;--who:${person.color}`,
      }, ["Close"]));
    }
    if (last) {
      for (const mark of last.marks) {
        if (mark.minutes < window.start || mark.minutes > window.end) continue;
        track.append(el("span", {
          class: "call-line",
          style: `left:${timelinePercent(mark.minutes, window)}%`,
        }));
      }
    }
    lane.append(track);
    lane.append(el("p", { class: "lane__label" }, [`${person.cell.raw} · ${shiftMeta(person.cell)}`]));
    wrap.append(lane);
  }
  return wrap;
}

function renderMarks(people) {
  const list = el("ol", { class: "marks" });
  for (const person of people) {
    list.append(el("li", {}, [
      el("span", { class: "who who--plain", style: `--who:${person.color}` }, [
        el("span", { class: "swatch", style: `--who:${person.color}` }),
        text(person.name),
      ]),
      el("strong", {}, [person.cell.raw || "Blank"]),
      el("span", { class: "cell__meta" }, ["Check"]),
    ]));
  }
  return list;
}

function nameLine(label, people) {
  const line = el("p", { class: "name-line" });
  line.append(el("span", { class: "name-line__label" }, [label]));
  line.append(text(people.map((person) => person.name).join(", ")));
  return line;
}

function formatClock(minutes) {
  const hour24 = Math.floor(minutes / 60) % 24;
  const mins = minutes % 60;
  const suffix = hour24 >= 12 ? "pm" : "am";
  let hour = hour24 % 12;
  if (hour === 0) hour = 12;
  if (mins === 0) return `${hour}${suffix}`;
  return `${hour}:${String(mins).padStart(2, "0")}${suffix}`;
}

function showError(error) {
  statusEl.hidden = false;
  statusEl.replaceChildren(
    el("p", {}, ["The schedule file could not be read."]),
    el("p", {}, [error.message || "Check data/schedule.csv."]),
  );
  gridView.replaceChildren();
  daysView.replaceChildren();
}

async function load() {
  const response = await fetch(`data/schedule.csv?t=${Date.now()}`, { cache: "no-store" });
  if (!response.ok) throw new Error("data/schedule.csv is missing from the site.");
  const schedule = parseSchedule(await response.text());
  document.title = `WYC Kitchen Schedule · ${schedule.weekRange}`;
  weekTitle.textContent = `Week of ${schedule.weekRange}`;
  weekNote.hidden = schedule.startsOnMonday;
  if (!schedule.startsOnMonday) {
    weekNote.textContent = `week_start ${schedule.weekStart} is a ${schedule.dates[0].weekday}. These seven columns run from that date. Use a Monday when the week should start on Monday.`;
  }
  renderLegend(schedule.people);
  renderGrid(schedule);
  renderDays(schedule);
  statusEl.hidden = true;
  setView(currentView());
  syncHeaderHeight();
}

tabGrid.addEventListener("click", () => setView("grid"));
tabDays.addEventListener("click", () => setView("days"));
printButton.addEventListener("click", () => window.print());
window.addEventListener("hashchange", () => setView(currentView()));
new ResizeObserver(syncHeaderHeight).observe(topEl);

load().catch(showError);
