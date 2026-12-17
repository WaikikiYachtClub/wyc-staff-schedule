import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  LAST_CALL,
  addDays,
  classifyDay,
  colorForName,
  formatWeekRange,
  parseSchedule,
  parseShift,
  timelinePercent,
  timelineWindow,
  weekStatus,
} from "../js/parse.js";

const csv = readFileSync(new URL("../data/schedule.csv", import.meta.url), "utf8");

test("week of December 21, 2026 runs Monday through Sunday", () => {
  const schedule = parseSchedule(csv);
  assert.equal(schedule.weekStart, "2026-12-21");
  assert.equal(schedule.startsOnMonday, true);
  assert.equal(schedule.weekRange, "December 21–27, 2026");
  assert.deepEqual(schedule.dates.map((day) => day.iso), [
    "2026-12-21",
    "2026-12-22",
    "2026-12-23",
    "2026-12-24",
    "2026-12-25",
    "2026-12-26",
    "2026-12-27",
  ]);
  assert.deepEqual(schedule.dates.map((day) => day.weekday), [
    "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
  ]);
});

test("the page uses only the dated roster", () => {
  const schedule = parseSchedule(csv);
  assert.deepEqual(schedule.people.map((person) => person.name), [
    "BELLA", "JR", "BRIAN", "KIERA", "JOMARI", "DRA",
    "TONI", "MORGAN", "SNUKA", "ROLAND", "ALOHA", "NOKU",
  ]);
  assert.equal(csv.includes("Patty"), false);
  assert.equal(csv.toLowerCase().includes("pay"), false);
  assert.equal(csv.includes("$"), false);
});

const expected = {
  BELLA: ["off", "off", "shift", "shift", "closed", "shift", "shift"],
  JR: ["off", "off", "shift", "shift", "unparsed", "shift", "shift"],
  BRIAN: ["off", "off", "shift", "shift", "unparsed", "off", "off"],
  KIERA: ["off", "off", "shift", "shift", "unparsed", "shift", "shift"],
  JOMARI: ["off", "off", "shift", "off", "unparsed", "shift", "shift"],
  DRA: ["off", "off", "shift", "off", "unparsed", "shift", "shift"],
  TONI: ["off", "off", "shift", "off", "unparsed", "shift", "shift"],
  MORGAN: ["off", "off", "off", "off", "unparsed", "off", "off"],
  SNUKA: ["off", "off", "shift", "shift", "unparsed", "shift", "shift"],
  ROLAND: ["off", "off", "partial", "off", "unparsed", "partial", "partial"],
  ALOHA: ["off", "off", "partial", "off", "unparsed", "partial", "off"],
  NOKU: ["off", "off", "off", "off", "unparsed", "off", "partial"],
};

const expectedHours = {
  BELLA: [0, 0, 9, 6, 0, 9, 6],
  JR: [0, 0, 8, 8, null, 8, 8],
  BRIAN: [0, 0, 5, 7, null, 0, 0],
  KIERA: [0, 0, 6, 7, null, 6, 6],
  JOMARI: [0, 0, 8, 0, null, 7, 6],
  DRA: [0, 0, 8, 0, null, 6, 7],
  TONI: [0, 0, 8, 0, null, 7, 7],
  MORGAN: [0, 0, 0, 0, null, 0, 0],
  SNUKA: [0, 0, 7, 7, null, 7, 7],
  ROLAND: [0, 0, null, 0, null, null, null],
  ALOHA: [0, 0, null, 0, null, null, 0],
  NOKU: [0, 0, 0, 0, null, 0, null],
};

test("every real shift keeps its text, kind, and hours", () => {
  const schedule = parseSchedule(csv);
  for (const person of schedule.people) {
    assert.deepEqual(person.cells.map((cell) => cell.kind), expected[person.name], person.name);
    assert.deepEqual(person.cells.map((cell) => cell.hours), expectedHours[person.name], person.name);
  }
  const bella = schedule.people[0];
  assert.equal(bella.cells[3].holiday, true);
  assert.equal(bella.cells[3].half, false);
  assert.equal(bella.cells[4].raw, "XMAS DAY CLOSE");
  assert.equal(bella.cells[4].holiday, true);
  assert.equal(bella.total, 30);
  assert.equal(bella.unknown, 0);
  assert.equal(bella.status.key, "under");

  const brian = schedule.people.find((person) => person.name === "BRIAN");
  assert.equal(brian.cells[2].half, true);
  assert.equal(brian.cells[2].raw, "9:00am-2pm FRYER");
  assert.equal(brian.cells[3].half, false);

  const kiera = schedule.people.find((person) => person.name === "KIERA");
  assert.equal(kiera.cells[6].raw, "9:00am-3pm BRUNCH");
  assert.equal(kiera.cells[6].half, false);

  const roland = schedule.people.find((person) => person.name === "ROLAND");
  assert.equal(roland.cells[2].start, 17 * 60);
  assert.equal(roland.cells[2].end, null);
  assert.equal(roland.cells[6].raw, "5:00PM-CLOSE SALAD");
  assert.equal(roland.status.key, "incomplete");

  const friday = schedule.people.map((person) => person.cells[4].raw);
  assert.deepEqual(friday, [
    "XMAS DAY CLOSE", "ME", "RR", "Y", "CH", "R", "I", "S", "T", "M", "A", "S",
  ]);
});

test("clock formats from the sheet and from a later export", () => {
  assert.equal(parseShift("10:00am-7pm").hours, 9);
  assert.equal(parseShift("6am-2pm").hours, 8);
  assert.equal(parseShift("9:00am-4PM").hours, 7);
  assert.equal(parseShift("9:00am-2pm FRYER").hours, 5);
  assert.equal(parseShift("12p - 10p").hours, 10);
  assert.equal(parseShift("8a - 4p").hours, 8);
  assert.equal(parseShift("10:00 a.m.-7:00 p.m.").hours, 9);
  assert.equal(parseShift("10pm-6am").hours, 8);
  assert.equal(parseShift("9:00am-2:30pm").hours, 5.5);
  assert.equal(parseShift("9:00am-2:30pm").half, false);
  assert.equal(parseShift("1:00pm-6:00pm").half, true);
  assert.equal(parseShift("9am-5pm half day").half, true);
  assert.equal(parseShift("9am-5pm half day").hours, 8);
});

test("OFF and close notes are zero, and unknown cells stay blank", () => {
  for (const value of ["OFF", "off", "Off", "  OFF  "]) {
    const cell = parseShift(value);
    assert.equal(cell.kind, "off");
    assert.equal(cell.hours, 0);
  }
  for (const value of ["XMAS DAY CLOSE", "xmas day close", "CLOSED", "HOLIDAY", "Christmas"]) {
    const cell = parseShift(value);
    assert.equal(cell.kind, "closed");
    assert.equal(cell.hours, 0);
  }
  for (const value of ["ME", "RR", "Y", "CH", "S", "T"]) {
    const cell = parseShift(value);
    assert.equal(cell.kind, "unparsed");
    assert.equal(cell.hours, null);
    assert.equal(cell.start, null);
  }
  const untilClose = parseShift("5:00pm-Close SALAD");
  assert.equal(untilClose.kind, "partial");
  assert.equal(untilClose.hours, null);
  assert.equal(untilClose.start, 17 * 60);
  assert.equal(parseShift("9am-2pm and 5pm-10pm").kind, "unparsed");
  assert.equal(parseShift("").kind, "empty");
});

test("last-call notes are not used as an end time", () => {
  const cell = parseShift("5:00pm-Close");
  assert.equal(cell.hours, null);
  assert.equal(LAST_CALL[2].marks[0].minutes, 21 * 60);
  assert.equal(LAST_CALL[6].label.includes("8:00pm"), true);
  assert.equal(LAST_CALL[0], null);
  assert.equal(LAST_CALL[4].marks[0].minutes, 21 * 60 + 30);
});

test("weekly flags", () => {
  assert.deepEqual(weekStatus(30, 0), { key: "under", label: "Under 36", missing: false });
  assert.equal(weekStatus(35.99, 0).key, "under");
  assert.equal(weekStatus(36, 0).key, "mid");
  assert.equal(weekStatus(40, 0).key, "mid");
  assert.equal(weekStatus(40.01, 0).key, "over");
  assert.equal(weekStatus(32, 1).key, "incomplete");
  assert.equal(weekStatus(41, 1).key, "over");
  assert.equal(weekStatus(41, 1).missing, true);
});

test("Wednesday on-duty order follows start time, then the sheet", () => {
  const schedule = parseSchedule(csv);
  const wednesday = schedule.people.map((person) => ({ ...person, cell: person.cells[2] }));
  const day = classifyDay(wednesday);
  assert.equal(day.mode, "working");
  assert.deepEqual(day.working.map((person) => person.name), [
    "JR", "BRIAN", "KIERA", "BELLA", "SNUKA", "JOMARI", "DRA", "TONI", "ROLAND", "ALOHA",
  ]);
  assert.deepEqual(day.off.map((person) => person.name), ["MORGAN", "NOKU"]);
});

test("Friday is a closure and Monday is everyone off", () => {
  const schedule = parseSchedule(csv);
  const friday = classifyDay(schedule.people.map((person) => ({ ...person, cell: person.cells[4] })));
  assert.equal(friday.mode, "closed");
  assert.deepEqual(friday.closed.map((person) => person.name), ["BELLA"]);
  assert.equal(friday.working.length, 0);
  assert.equal(friday.needsTime.length, 11);

  const monday = classifyDay(schedule.people.map((person) => ({ ...person, cell: person.cells[0] })));
  assert.equal(monday.mode, "off");
  assert.equal(monday.off.length, 12);
});

test("name colors stay put when the row order changes", () => {
  const forward = ["BELLA", "JR", "BRIAN", "KIERA", "JOMARI", "DRA", "TONI", "MORGAN", "SNUKA", "ROLAND", "ALOHA", "NOKU"];
  const colors = forward.map(colorForName);
  assert.equal(new Set(colors).size, colors.length);
  assert.equal(colorForName("BELLA"), "#1c2d5a");
  assert.deepEqual([...forward].reverse().map(colorForName), [...colors].reverse());
  const withPatty = parseSchedule(`${csv}\nPATTY,OFF,OFF,OFF,OFF,OFF,OFF,OFF\n`);
  const pattyColors = withPatty.people.map((person) => person.color);
  assert.equal(new Set(pattyColors).size, pattyColors.length);
  assert.equal(withPatty.people[0].color, "#1c2d5a");
});

test("a dated export without week_start still opens on that Monday", () => {
  const text = [
    "Name,12/21/2026,12/22/2026,12/23/2026,12/24/2026,12/25/2026,12/26/2026,12/27/2026",
    ",MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY,SATURDAY,SUNDAY",
    "BELLA,OFF,OFF,10:00am-7pm,10:00am-4PM X-MAS EVE,XMAS DAY CLOSE,10:00am-7pm,9:00am-3pm",
  ].join("\n");
  const schedule = parseSchedule(text);
  assert.equal(schedule.weekStart, "2026-12-21");
  assert.equal(schedule.people.length, 1);
  assert.equal(schedule.people[0].total, 30);
});

test("week_start wins over date headings, and a quoted comma stays in the cell", () => {
  const text = [
    "week_start,2026-12-28",
    "Name,12/21/2026,Tue,Wed,Thu,Fri,Sat,Sun",
    'JR,"6am-2pm, prep",OFF,OFF,OFF,OFF,OFF,OFF',
  ].join("\n");
  const schedule = parseSchedule(text);
  assert.equal(schedule.weekStart, "2026-12-28");
  assert.equal(schedule.dates[0].weekday, "Monday");
  assert.equal(addDays(schedule.weekStart, 6), "2027-01-03");
  assert.equal(formatWeekRange(schedule.weekStart), "December 28, 2026 – January 3, 2027");
  assert.equal(schedule.people[0].cells[0].raw, "6am-2pm, prep");
  assert.equal(schedule.people[0].cells[0].hours, 8);
});

test("timeline window stays 6am to 10pm unless a shift falls outside it", () => {
  const window = timelineWindow([{ start: 6 * 60, end: 14 * 60 }, { start: 17 * 60, end: null }]);
  assert.deepEqual(window, { start: 6 * 60, end: 22 * 60 });
  assert.equal(timelinePercent(6 * 60, window), 0);
  assert.equal(timelinePercent(22 * 60, window), 100);
  assert.equal(timelinePercent(17 * 60, window), ((17 - 6) / 16) * 100);
  const late = timelineWindow([{ start: 5 * 60, end: 23 * 60 }]);
  assert.deepEqual(late, { start: 5 * 60, end: 23 * 60 });
});
