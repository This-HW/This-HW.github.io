// The page's own code: state, rendering, the letter, and the DOM wiring.
//
// site-actions.js wraps the methods on App.page, so the assistant and the visitor go
// through the same functions. Everything numeric comes from rights.js.
//
// The DOM code runs only in a browser. Node tests import this module for App.page and
// the same functions run there without a page.

import { assess, buildClaimLetter, formatWon, MIN_WAGE } from "./rights.js";

/** The fields the page holds, with the defaults the form starts with. */
export const DEFAULT_CASE = {
  hourlyWage: 10000,
  workDate: "2026-11-15",
  weeklyHours: 20,
  dailyHours: 4,
  fullAttendance: true,
  fiveOrMore: true,
  probation: false,
  paidAmount: 860000,
  weeksPerMonth: 4.345,
  startDate: "2025-03-02",
  endDate: "2026-11-30",
  last3MonthsWage: 2700000,
  last3MonthsDays: 91,
  usedLeaveDays: 3,
  overtimeHours: 6,
  nightHours: 4,
  holidayHours: 0,
  employerName: "",
  workerName: "",
};

/** The fields an action may change, with how to read each one. */
export const EDITABLE_FIELDS = {
  hourlyWage: "number",
  workDate: "date",
  weeklyHours: "number",
  dailyHours: "number",
  fullAttendance: "boolean",
  fiveOrMore: "boolean",
  probation: "boolean",
  paidAmount: "number",
  weeksPerMonth: "number",
  startDate: "date",
  endDate: "date",
  last3MonthsWage: "number",
  last3MonthsDays: "number",
  usedLeaveDays: "number",
  overtimeHours: "number",
  nightHours: "number",
  holidayHours: "number",
  employerName: "text",
  workerName: "text",
};

/** An example that shows the desk finding money: below minimum wage, holiday pay missing. */
export const EXAMPLE_CASE = {
  hourlyWage: 10000,
  workDate: "2026-11-15",
  weeklyHours: 20,
  dailyHours: 4,
  fullAttendance: true,
  fiveOrMore: true,
  probation: false,
  paidAmount: 860000,
  weeksPerMonth: 4.345,
  startDate: "2025-03-02",
  endDate: "2026-11-30",
  last3MonthsWage: 2700000,
  last3MonthsDays: 91,
  usedLeaveDays: 3,
  overtimeHours: 6,
  nightHours: 4,
  holidayHours: 0,
  employerName: "마포구 ○○편의점",
  workerName: "김하늘",
};

/** One page object, shared by the visitor's form and the assistant's actions. */
export class Page {
  constructor() {
    this.state = { ...DEFAULT_CASE };
    this.letter = "";
    this.version = 1;
  }

  /** The current case, with the computed findings. */
  snapshot() {
    const { findings, total, missing } = assess(this.state);
    return {
      version: this.version,
      case: { ...this.state },
      findings: findings.map(({ detail, ...rest }) => rest),
      total,
      totalText: formatWon(total),
      missing,
      note: "금액은 입력한 계약 조건으로 계산한 추정치이며 법률 자문이 아닙니다.",
    };
  }

  /** The computed findings for the page. */
  assessment() {
    return assess(this.state);
  }

  /**
   * Change one field.
   *
   * :param name: A field in EDITABLE_FIELDS.
   * :param value: The new value, as text, number or boolean.
   * :return: {ok: true, state} or {ok: false, reason} before anything changes.
   */
  setField(name, value) {
    if (!Object.hasOwn(EDITABLE_FIELDS, name)) {
      return { ok: false, reason: `이 페이지에는 '${name}' 항목이 없습니다.` };
    }
    const kind = EDITABLE_FIELDS[name];
    let next = value;
    if (kind === "number") {
      next = Number(value);
      if (!Number.isFinite(next) || next < 0) {
        return { ok: false, reason: `${name}에는 0 이상의 숫자를 넣어 주세요.` };
      }
    } else if (kind === "boolean") {
      next = value === true || value === "true" || value === "예" || value === "yes";
    } else if (kind === "date") {
      const text = String(value ?? "").trim();
      if (text && !/^\d{4}-\d{2}-\d{2}$/.test(text)) {
        return { ok: false, reason: `${name}은 YYYY-MM-DD 형식의 날짜여야 합니다.` };
      }
      next = text;
    } else {
      next = String(value ?? "").slice(0, 80);
    }
    if (name === "weeklyHours" && next > 68) {
      return { ok: false, reason: "주 소정근로시간은 68시간을 넘을 수 없습니다." };
    }
    this.state[name] = next;
    this.version += 1;
    this.render();
    return { ok: true, field: name, value: next, state: this.snapshot() };
  }

  /** Change several fields at once, stopping at the first refusal. */
  setFields(updates) {
    for (const [name, value] of Object.entries(updates || {})) {
      const result = this.setField(name, value);
      if (!result.ok) {
        return result;
      }
    }
    return { ok: true, state: this.snapshot() };
  }

  /** Build the claim letter from the current case. */
  draftClaim(overrides = {}) {
    for (const [name, value] of Object.entries(overrides || {})) {
      if (!Object.hasOwn(EDITABLE_FIELDS, name)) {
        continue;
      }
      this.setField(name, value);
    }
    const { findings, total } = assess(this.state);
    this.letter = buildClaimLetter({
      workerName: this.state.workerName,
      employerName: this.state.employerName,
      findings,
      today: new Date().toISOString().slice(0, 10),
    });
    this.render();
    return { ok: true, letter: this.letter, total, totalText: formatWon(total) };
  }

  /** Replace the whole case, for the "fill with an example" button. */
  loadExample() {
    this.state = { ...EXAMPLE_CASE };
    this.version += 1;
    this.render(true);
    return this.snapshot();
  }

  /** Paint the computed results and the fields. No-op without a page. */
  render(paintFields = false) {
    if (typeof document === "undefined") {
      return;
    }
    const { findings, total, missing } = assess(this.state);
    const list = document.querySelector("#findings");
    if (list) {
      list.replaceChildren(
        ...findings.map((finding) => {
          const item = document.createElement("li");
          item.className = `finding ${finding.status}`;
          const top = document.createElement("div");
          top.className = "finding-top";
          const title = document.createElement("h3");
          title.textContent = finding.title;
          const pill = document.createElement("span");
          pill.className = "pill";
          pill.textContent =
            finding.status === "violation" ? "확인 필요" : finding.status === "ok" ? "이상 없음" : "해당 없음";
          top.append(title, pill);
          const head = document.createElement("p");
          head.className = "finding-head";
          head.textContent = finding.headline;
          item.append(top, head);
          if (finding.note) {
            const note = document.createElement("p");
            note.className = "finding-note";
            note.textContent = finding.note;
            item.append(note);
          }
          const basis = document.createElement("p");
          basis.className = "finding-basis";
          basis.textContent = finding.basis.join(" · ");
          item.append(basis);
          return item;
        }),
      );
    }
    const totalEl = document.querySelector("#total-amount");
    if (totalEl) {
      totalEl.textContent = formatWon(total);
    }
    const missingEl = document.querySelector("#missing");
    if (missingEl) {
      missingEl.textContent = missing.length ? `아직 비어 있는 값: ${missing.join(", ")}` : "";
    }
    const letterEl = document.querySelector("#letter-out");
    if (letterEl && this.letter) {
      letterEl.textContent = this.letter;
    }
    if (paintFields) {
      for (const [name, kind] of Object.entries(EDITABLE_FIELDS)) {
        const input = document.querySelector(`#${name}`);
        if (!input) {
          continue;
        }
        if (kind === "boolean") {
          input.checked = Boolean(this.state[name]);
        } else {
          input.value = this.state[name];
        }
      }
    }
  }
}

/** The one page object this site uses. */
export const App = { page: new Page() };

/** Wire the form, the buttons and the letter to the page object. Browser only. */
function initDom() {
  const page = App.page;

  for (const [name, kind] of Object.entries(EDITABLE_FIELDS)) {
    const input = document.querySelector(`#${name}`);
    if (!input) {
      continue;
    }
    if (name === "employerName" || name === "workerName") {
      continue;
    }
    const event = kind === "boolean" ? "change" : "input";
    input.addEventListener(event, () => {
      const value = kind === "boolean" ? input.checked : input.value;
      page.setField(name, value);
    });
  }

  for (const name of ["employerName", "workerName"]) {
    const input = document.querySelector(`#${name}`);
    if (input) {
      input.addEventListener("input", () => {
        page.state[name] = input.value.slice(0, 80);
        page.version += 1;
      });
    }
  }

  document.querySelector("#load-example")?.addEventListener("click", () => {
    page.loadExample();
    page.render(true);
  });

  document.querySelector("#build-letter")?.addEventListener("click", () => {
    page.draftClaim();
    const out = document.querySelector("#letter-out");
    out?.scrollIntoView({ block: "nearest" });
  });

  const note = (text) => {
    const el = document.querySelector("#copy-note");
    if (el) {
      el.textContent = text;
      window.setTimeout(() => {
        el.textContent = "";
      }, 2400);
    }
  };

  document.querySelector("#copy-letter")?.addEventListener("click", async () => {
    if (!page.letter) {
      page.draftClaim();
    }
    try {
      await navigator.clipboard.writeText(page.letter);
      note("복사했습니다.");
    } catch {
      note("복사가 막혔습니다. 청구서를 선택해 직접 복사해 주세요.");
    }
  });

  document.querySelector("#download-letter")?.addEventListener("click", () => {
    page.draftClaim();
    const blob = new Blob([page.letter], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "청구서.txt";
    link.click();
    URL.revokeObjectURL(url);
  });

  page.render();
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDom);
  } else {
    initDom();
  }
}
