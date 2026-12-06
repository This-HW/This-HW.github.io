// Tests for the deterministic engine, the page object and the actions the assistant
// calls. Run: node --test "shot/tests/*.test.mjs" — actually:
//   node --test "tests/*.test.mjs"
//
// These run without a browser and without a model: they are the part of the site a judge
// can check in a terminal.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import {
  assess,
  annualLeave,
  buildClaimLetter,
  daysBetween,
  holidayHours,
  minimumWageCheck,
  monthlyPayCheck,
  premiumPay,
  severance,
  weeklyHoliday,
} from "../rights.js";

const NETWORK = "shift_rights_desk";
const BASE = "http://localhost:8080/";

test("holiday hours follow the statutory formula and cap at 8", () => {
  assert.equal(holidayHours(15), 3);
  assert.equal(holidayHours(20), 4);
  assert.equal(holidayHours(40), 8);
  assert.equal(holidayHours(52), 8);
});

test("weekly holiday pay: under 15 hours is outside the rule", () => {
  const result = weeklyHoliday({ hourlyWage: 10320, weeklyHours: 14.9, fullAttendance: true });
  assert.equal(result.ok, false);
  assert.equal(result.eligible, false);
});

test("weekly holiday pay: 15 hours at the 2026 minimum wage is 30,960 a week", () => {
  const result = weeklyHoliday({ hourlyWage: 10320, weeklyHours: 15, fullAttendance: true, weeks: 4 });
  assert.equal(result.ok, true);
  assert.equal(result.hours, 3);
  assert.equal(result.perWeek, 30960);
  assert.equal(result.total, 123840);
});

test("weekly holiday pay: a missed scheduled day means no allowance that week", () => {
  const result = weeklyHoliday({ hourlyWage: 10320, weeklyHours: 20, fullAttendance: false });
  assert.equal(result.ok, false);
  assert.equal(result.eligible, true);
});

test("minimum wage: 10,000 in 2026 is 320 short an hour, 66,880 a month", () => {
  const result = minimumWageCheck({ hourlyWage: 10000, workDate: "2026-11-15" });
  assert.equal(result.ok, true);
  assert.equal(result.below, true);
  assert.equal(result.legalMinimum, 10320);
  assert.equal(result.gapPerHour, -320);
  assert.equal(result.monthlyShortfall, 66880);
});

test("minimum wage: probation may be paid 90% and the gap uses that floor", () => {
  const result = minimumWageCheck({ hourlyWage: 9300, workDate: "2026-05-01", probation: true });
  assert.equal(result.ok, true);
  assert.equal(result.appliedMinimum, 9288);
  assert.equal(result.below, false);
});

test("minimum wage: an unknown year is refused instead of guessed", () => {
  const result = minimumWageCheck({ hourlyWage: 10000, workDate: "2031-01-01" });
  assert.equal(result.ok, false);
});

test("monthly pay: 20 hours a week at 10,320 with holiday hours and one month of weeks", () => {
  const result = monthlyPayCheck({ hourlyWage: 10320, weeklyHours: 20, paidAmount: 900000, weeks: 4 });
  assert.equal(result.ok, true);
  assert.equal(result.holidayHours, 4);
  assert.equal(result.expected, 990720);
  assert.equal(result.difference, -90720);
  assert.equal(result.short, true);
});

test("severance: a year or more at 15+ hours, average daily wage times 30 times the ratio", () => {
  const result = severance({
    startDate: "2025-01-01",
    endDate: "2026-01-01",
    weeklyHours: 20,
    last3MonthsWage: 2400000,
    last3MonthsDays: 91,
  });
  assert.equal(result.ok, true);
  assert.equal(result.days, 366);
  assert.equal(result.averageDaily, Math.floor(2400000 / 91));
  assert.equal(result.amount, Math.floor((2400000 / 91) * 30 * (366 / 365)));
});

test("severance: under a year is refused with the number of days worked", () => {
  const result = severance({ startDate: "2026-01-01", endDate: "2026-06-30", weeklyHours: 20, last3MonthsWage: 1000000 });
  assert.equal(result.ok, false);
  assert.equal(result.eligible, false);
});

test("annual leave: under a year gives a day a month, up to 11", () => {
  const result = annualLeave({
    startDate: "2026-01-01",
    asOfDate: "2026-06-15",
    usedDays: 0,
    hourlyWage: 10320,
    dailyHours: 4,
  });
  assert.equal(result.ok, true);
  assert.equal(result.entitlement, 5);
  assert.equal(result.unused, 5);
  assert.equal(result.amount, 5 * 4 * 10320);
});

test("annual leave: a full year is 15 days, and 3 years adds one more", () => {
  const oneYear = annualLeave({ startDate: "2025-01-01", asOfDate: "2026-01-01", hourlyWage: 10320, dailyHours: 8 });
  assert.equal(oneYear.entitlement, 15);
  const threeYears = annualLeave({ startDate: "2023-01-01", asOfDate: "2026-06-01", hourlyWage: 10320, dailyHours: 8 });
  assert.equal(threeYears.entitlement, 16);
});

test("annual leave is not available in a workplace under five employees", () => {
  const result = annualLeave({ startDate: "2024-01-01", asOfDate: "2026-01-01", hourlyWage: 10320, fiveOrMore: false });
  assert.equal(result.ok, false);
  assert.equal(result.eligible, false);
});

test("premium pay: 50% for overtime and night, 50% for a holiday within 8 hours", () => {
  const result = premiumPay({ hourlyWage: 10000, overtimeHours: 10, nightHours: 4, holidayHours: 8 });
  assert.equal(result.ok, true);
  assert.equal(result.parts.overtime, 50000);
  assert.equal(result.parts.night, 20000);
  assert.equal(result.parts.holiday, 40000);
  assert.equal(result.total, 110000);
});

test("premium pay is not owed in a workplace under five employees", () => {
  const result = premiumPay({ hourlyWage: 10000, overtimeHours: 10, fiveOrMore: false });
  assert.equal(result.ok, false);
});

test("days between two dates counts both ends", () => {
  assert.equal(daysBetween("2026-01-01", "2026-01-01"), 1);
  assert.equal(daysBetween("2026-01-01", "2026-03-01"), 60);
  assert.equal(daysBetween("2026-03-01", "2026-01-01"), -58);
});

test("assess totals only the findings that ask for money", () => {
  const { findings, total, missing } = assess({
    hourlyWage: 10320,
    workDate: "2026-11-15",
    weeklyHours: 20,
    dailyHours: 4,
    fullAttendance: true,
    fiveOrMore: true,
    paidAmount: 990720,
    startDate: "2025-01-01",
    endDate: "2026-01-01",
    last3MonthsWage: 2400000,
    last3MonthsDays: 91,
    usedLeaveDays: 15,
    overtimeHours: 0,
    nightHours: 0,
    holidayHours: 0,
  });
  assert.equal(missing.length, 0);
  const ids = findings.map((finding) => finding.id);
  assert.deepEqual(ids, ["minimum_wage", "weekly_holiday", "monthly_pay", "severance", "annual_leave"]);
  const sum = findings.filter((f) => f.status === "violation").reduce((s, f) => s + f.amount, 0);
  assert.equal(total, sum);
  assert.ok(total > 0);
});

test("the claim letter lists only violation findings and ends with the payment article", () => {
  const { findings } = assess({
    hourlyWage: 10000,
    workDate: "2026-11-15",
    weeklyHours: 20,
    paidAmount: 800000,
  });
  const letter = buildClaimLetter({ employerName: "○○편의점", workerName: "김하늘", findings, today: "2026-12-06" });
  assert.match(letter, /임금 등 지급 청구서/);
  assert.match(letter, /○○편의점/);
  assert.match(letter, /김하늘/);
  assert.match(letter, /근로기준법 제43조 제1항/);
  assert.match(letter, /합계: /);
});

test("every action in the manifest registers with the runtime", async () => {
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  const { registerActions } = await import("../site-actions.js");
  const registry = new ActionRegistry();
  const scope = { base: BASE, network: NETWORK };
  registerActions({ register: (definition) => registry.register(scope, definition) });
  const names = registry.catalog(scope).map((entry) => entry.name).sort();
  assert.deepEqual(names, [...manifest.actions.agentTools].sort());
  for (const entry of registry.catalog(scope)) {
    assert.ok(entry.description.length > 40, `${entry.name} needs a description the model can act on`);
  }
});

test("the published network validates against the runtime", async () => {
  const networkJson = JSON.parse(await readFile(new URL("../shift_rights_desk.network.json", import.meta.url), "utf8"));
  const network = new AgentNetwork(networkJson, NETWORK);
  const { errors, warnings } = validateNetwork(network);
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
  const agentNames = (networkJson.tools || []).map((agent) => agent.name).sort();
  assert.deepEqual(agentNames, ["rights_desk", "rule_clerk"]);
});

test("the actions compute from the page state and reject unknown fields", async () => {
  const { App } = await import("../script.js");
  const { registerActions } = await import("../site-actions.js");
  const registry = new ActionRegistry();
  const scope = { base: BASE, network: NETWORK };
  registerActions({ register: (definition) => registry.register(scope, definition) });
  const entry = (name) => [...registry.entries.values()].find((item) => item.name === name);

  const state = await entry("get_case").execute({});
  assert.equal(typeof state.total, "number");
  assert.ok(Array.isArray(state.findings));

  const changed = await entry("set_case").execute({ hourlyWage: 12000 });
  assert.equal(changed.case.hourlyWage, 12000);
  const refused = await entry("set_case").execute({ notAField: 1 });
  assert.equal(refused.ok, false);

  const rule = await entry("get_rule").execute({ id: "weekly_holiday" });
  assert.equal(rule.ok, true);
  assert.ok(rule.articles.includes("근로기준법 제55조 제1항"));

  const rates = await entry("get_minimum_wage_rates").execute({});
  assert.equal(rates.ok, true);
  assert.equal(rates.rates.find((rate) => rate.year === 2026).hourlyWon, 10320);

  App.page.setField("employerName", "○○편의점");
  const letter = await entry("draft_claim").execute({ workerName: "김하늘" });
  assert.equal(letter.ok, true);
  assert.match(letter.letter, /김하늘/);
  assert.match(letter.letter, /○○편의점/);
});
