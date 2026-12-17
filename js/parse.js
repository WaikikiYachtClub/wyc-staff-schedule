/**
 * Schedule rules for the dining and kitchen page.
 *
 * Hours come only from a start time and an end time.
 * OFF is 0. A close or holiday note with no start time is 0.
 * "Close" as the end of a shift (5:00pm-Close) is not a clock time,
 * so those hours stay blank. Short letter cells stay blank too.
 * Nothing here fills in a missing time.
 */

export const HALF_DAY_MAX_MINUTES = 5 * 60;

export const NAME_COLORS = [
  "#1c2d5a",
  "#c25f08",
  "#0f5f63",
  "#7a3e6d",
  "#1f6b45",
  "#9a3412",
  "#1d4e89",
  "#4d5a12",
  "#8d1d1d",
  "#3d3a8c",
  "#8a4b08",
  "#0e7490",
  "#6b3f1f",
  "#3f4c6b",
  "#1f4d3a",
  "#7c2d12",
];

const ASSIGNED_COLORS = {
  BELLA: "#1c2d5a",
  JR: "#c25f08",
  BRIAN: "#0f5f63",
  KIERA: "#7a3e6d",
  JOMARI: "#1f6b45",
  DRA: "#9a3412",
  TONI: "#1d4e89",
  MORGAN: "#4d5a12",
  SNUKA: "#8d1d1d",
  ROLAND: "#3d3a8c",
  ALOHA: "#8a4b08",
  NOKU: "#0e7490",
};

/** Kitchen last call by Monday-first weekday index. Notes only — never used as a shift end. */
export const LAST_CALL = [
  null,
  null,
  { label: "Kitchen last call about 9:00pm.", marks: [{ label: "9:00pm", minutes: 21 * 60 }] },
  { label: "Kitchen last call about 9:00pm.", marks: [{ label: "9:00pm", minutes: 21 * 60 }] },
  { label: "Kitchen last call about 9:30pm.", marks: [{ label: "9:30pm", minutes: 21 * 60 + 30 }] },
  { label: "Kitchen last call about 8:30pm.", marks: [{ label: "8:30pm", minutes: 20 * 60 + 30 }] },
  {
    label: "Kitchen last call about 7:15pm. Close 8:00pm.",
    marks: [
      { label: "7:15pm", minutes: 19 * 60 + 15 },
      { label: "Close 8:00pm", minutes: 20 * 60 },
    ],
  },
];

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const TIME_SRC = String.raw`(\d{1,2})(?::([0-5]\d))?\s*(a\.?m\.?|p\.?m\.?|[ap])(?![a-z])`;
const RANGE_SRC = `${TIME_SRC}\\s*(?:-|–|—|to)\\s*(?:${TIME_SRC}|(close[d]?))\\b`;
const HOLIDAY_RE = /x[\s-]*mas|christmas|holiday/i;
const OFF_RE = /^off\b/i;
const CLOSURE_RE = /\b(?:close[d]?|x[\s-]*mas|christmas|holiday)\b/i;
const HALF_WORD_RE = /\bhalf(?:\s|-)?day\b|\bhalf\b/i;

export function parseCsv(text) {
  const src = String(text).replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
          continue;
        }
        quoted = false;
        continue;
      }
      cell += ch;
      continue;
    }
    if (ch === '"') {
      quoted = true;
      continue;
    }
    if (ch === ",") {
      row.push(cell);
      cell = "";
      continue;
    }
    if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      continue;
    }
    cell += ch;
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export function normalizeDate(value) {
  const v = String(value ?? "").trim();
  let match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (match) return validDate(match[1], match[2], match[3]);
  match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v);
  if (match) return validDate(match[3], match[1], match[2]);
  return null;
}

function validDate(year, month, day) {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return isoFromParts(y, m, d);
}

function isoFromParts(y, m, d) {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function addDays(iso, count) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d + count);
  return isoFromParts(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}

export function dateParts(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return {
    year: y,
    month: m,
    day: d,
    weekday: WEEKDAYS[dt.getDay()],
    weekdayShort: WEEKDAYS_SHORT[dt.getDay()],
    monthName: MONTHS[m - 1],
    monthShort: MONTHS_SHORT[m - 1],
    mondayIndex: (dt.getDay() + 6) % 7,
  };
}

export function isMonday(iso) {
  return dateParts(iso).mondayIndex === 0;
}

export function formatWeekRange(startIso) {
  const endIso = addDays(startIso, 6);
  const start = dateParts(startIso);
  const end = dateParts(endIso);
  if (start.year === end.year && start.month === end.month) {
    return `${start.monthName} ${start.day}–${end.day}, ${start.year}`;
  }
  if (start.year === end.year) {
    return `${start.monthName} ${start.day} – ${end.monthName} ${end.day}, ${start.year}`;
  }
  return `${start.monthName} ${start.day}, ${start.year} – ${end.monthName} ${end.day}, ${end.year}`;
}

export function formatDayHeading(iso) {
  const part = dateParts(iso);
  return {
    weekday: part.weekday,
    short: part.weekdayShort.toUpperCase(),
    date: `${part.monthShort} ${part.day}`,
    iso,
    mondayIndex: part.mondayIndex,
  };
}

function toMinutes(hourText, minuteText, meridian) {
  let hour = Number(hourText);
  const minute = minuteText ? Number(minuteText) : 0;
  if (!Number.isInteger(hour) || hour < 1 || hour > 12 || minute > 59) return null;
  const mer = String(meridian).toLowerCase().replace(/\./g, "");
  const pm = mer.startsWith("p");
  if (hour === 12) hour = 0;
  if (pm) hour += 12;
  return hour * 60 + minute;
}

function matchRanges(text) {
  return [...text.matchAll(new RegExp(RANGE_SRC, "gi"))];
}

export function parseShift(rawValue) {
  const raw = String(rawValue ?? "").trim().replace(/\s+/g, " ");
  const base = {
    raw,
    kind: "empty",
    hours: null,
    start: null,
    end: null,
    half: false,
    holiday: false,
  };
  if (!raw) return base;

  const holiday = HOLIDAY_RE.test(raw);
  const ranges = matchRanges(raw);
  if (ranges.length > 1) {
    return { ...base, kind: "unparsed", holiday, half: HALF_WORD_RE.test(raw) };
  }

  if (ranges.length === 0) {
    if (OFF_RE.test(raw)) {
      return { ...base, kind: "off", hours: 0, holiday };
    }
    if (CLOSURE_RE.test(raw)) {
      return { ...base, kind: "closed", hours: 0, holiday };
    }
    return { ...base, kind: "unparsed", holiday, half: HALF_WORD_RE.test(raw) };
  }

  const match = ranges[0];
  const start = toMinutes(match[1], match[2], match[3]);
  const closeWord = match[7];
  if (start == null) {
    return { ...base, kind: "unparsed", holiday };
  }
  if (closeWord) {
    return {
      ...base,
      kind: "partial",
      start,
      holiday,
      half: HALF_WORD_RE.test(raw),
    };
  }
  const end = toMinutes(match[4], match[5], match[6]);
  if (end == null) {
    return { ...base, kind: "unparsed", holiday, start };
  }
  let minutes = end - start;
  if (minutes <= 0) minutes += 24 * 60;
  const hours = minutes / 60;
  const half = minutes <= HALF_DAY_MAX_MINUTES || HALF_WORD_RE.test(raw);
  return {
    ...base,
    kind: "shift",
    hours,
    start,
    end,
    half,
    holiday,
  };
}

export function formatHours(hours) {
  if (hours == null || Number.isNaN(hours)) return "";
  const rounded = Math.round(hours * 100) / 100;
  const text = Number.isInteger(rounded)
    ? String(rounded)
    : String(rounded).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
  return `${text}h`;
}

export function weekStatus(total, unknownCount) {
  const over = total > 40;
  if (unknownCount > 0 && over) {
    return { key: "over", label: "Over 40", missing: true };
  }
  if (unknownCount > 0) {
    return { key: "incomplete", label: "Hours missing", missing: true };
  }
  if (total < 36) return { key: "under", label: "Under 36", missing: false };
  if (total <= 40) return { key: "mid", label: "36–40", missing: false };
  return { key: "over", label: "Over 40", missing: false };
}

export function colorForName(name) {
  const s = String(name).trim().toUpperCase();
  if (ASSIGNED_COLORS[s]) return ASSIGNED_COLORS[s];
  let hash = 2166136261;
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return NAME_COLORS[(hash >>> 0) % NAME_COLORS.length];
}

function assignUniqueColors(people) {
  const used = new Set();
  for (const person of people) {
    const assigned = ASSIGNED_COLORS[person.name.trim().toUpperCase()];
    if (!assigned) continue;
    person.color = assigned;
    used.add(assigned);
  }
  for (const person of people) {
    if (ASSIGNED_COLORS[person.name.trim().toUpperCase()]) continue;
    if (!used.has(person.color)) {
      used.add(person.color);
      continue;
    }
    const free = NAME_COLORS.find((color) => !used.has(color));
    if (free) person.color = free;
    used.add(person.color);
  }
}

export function peopleOnDuty(people) {
  return people
    .filter((person) => person.cell.start != null && person.cell.kind !== "off" && person.cell.kind !== "closed")
    .slice()
    .sort((a, b) => a.cell.start - b.cell.start || a.index - b.index);
}

export function classifyDay(people) {
  const working = peopleOnDuty(people);
  const off = people.filter((person) => person.cell.kind === "off");
  const closed = people.filter((person) => person.cell.kind === "closed");
  const needsTime = people.filter((person) => person.cell.kind === "unparsed" || person.cell.kind === "empty" || person.cell.kind === "partial");
  let mode = "off";
  if (working.length) mode = "working";
  else if (closed.length) mode = "closed";
  return { mode, working, off, closed, needsTime };
}

export function timelineWindow(cells) {
  let start = 6 * 60;
  let end = 22 * 60;
  for (const cell of cells) {
    if (cell.start != null) start = Math.min(start, Math.floor(cell.start / 60) * 60);
    if (cell.end != null) end = Math.max(end, Math.ceil(cell.end / 60) * 60);
  }
  if (end <= start) end = start + 60;
  return { start, end };
}

export function timelinePercent(minutes, window) {
  return ((minutes - window.start) / (window.end - window.start)) * 100;
}

export function parseSchedule(text) {
  const rows = parseCsv(text);
  let weekStart = null;
  let headerIndex = -1;
  for (let i = 0; i < rows.length; i++) {
    const label = (rows[i][0] || "").trim().toLowerCase().replace(/\s+/g, "_");
    if (label === "week_start" || label === "weekstart" || label === "week") {
      weekStart = normalizeDate(rows[i][1]);
      if (!weekStart) {
        throw new Error("The week_start line needs a date like 2026-12-21.");
      }
      continue;
    }
    if ((rows[i][0] || "").trim().toLowerCase() === "name") {
      headerIndex = i;
      break;
    }
  }
  if (headerIndex < 0) {
    throw new Error("Add a header row: Name, Mon, Tue, Wed, Thu, Fri, Sat, Sun.");
  }

  const header = rows[headerIndex];
  const headerDates = [];
  for (let col = 1; col <= 7; col++) headerDates.push(normalizeDate(header[col] || ""));
  if (!weekStart && headerDates.every(Boolean)) weekStart = headerDates[0];
  if (!weekStart) {
    throw new Error("Add week_start,YYYY-MM-DD as the first line. Use the Monday of the week.");
  }

  const dates = [];
  for (let i = 0; i < 7; i++) dates.push(addDays(weekStart, i));

  const people = [];
  for (let r = headerIndex + 1; r < rows.length; r++) {
    const name = (rows[r][0] || "").trim().replace(/\s+/g, " ");
    if (!name) continue;
    const cells = [];
    for (let c = 0; c < 7; c++) cells.push(parseShift(rows[r][c + 1] || ""));
    const unknown = cells.filter((cell) => cell.hours == null).length;
    const total = cells.reduce((sum, cell) => sum + (cell.hours == null ? 0 : cell.hours), 0);
    people.push({
      name,
      index: people.length,
      color: colorForName(name),
      cells,
      total,
      unknown,
      status: weekStatus(total, unknown),
    });
  }
  assignUniqueColors(people);

  return {
    weekStart,
    weekRange: formatWeekRange(weekStart),
    startsOnMonday: isMonday(weekStart),
    dates: dates.map(formatDayHeading),
    people,
  };
}

export function shiftMeta(cell) {
  if (cell.kind === "off") return "0h";
  if (cell.kind === "closed") return "0h · Closed";
  if (cell.kind === "partial" || cell.kind === "unparsed" || cell.kind === "empty") return "Check";
  const tags = [formatHours(cell.hours)];
  if (cell.half) tags.push("Half day");
  if (cell.holiday) tags.push("Holiday");
  return tags.filter(Boolean).join(" · ");
}
