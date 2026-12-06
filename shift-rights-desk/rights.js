// Shift Rights Desk — the deterministic part of the site.
//
// Every number a visitor sees is computed here, from the values on the page, by the
// statutory formulas below. The assistant never does this arithmetic: it calls the page's
// actions, and those call these functions. That is on purpose. A language model that is
// asked to multiply 4.345 weeks by an hourly wage will sometimes be wrong by a few won,
// and a wrong number in a wage claim is worse than no number.
//
// Sources (checked 2026-12-06):
// - 2026 minimum wage: 고용노동부 고시 제2025-47호, 10,320원/시간, 월 2,156,880원
//   (209시간 = 주 40시간 + 유급주휴 8시간).
// - 근로기준법 제55조 제1항 (주휴일), 제18조 제3항 (4주 평균 15시간),
//   근로기준법 시행령 제30조 제1항 (개근), 시행령 별표 2 (단시간 근로자의 주휴시간).
// - 근로기준법 제60조 (연차 유급휴가), 제56조 (연장·야간·휴일 가산수당),
//   제43조 (임금 전액 지급), 제11조 제1항과 시행령 별표 1 (5인 미만 적용 범위).
// - 근로자퇴직급여 보장법 제8조 제1항 (퇴직금).
// - 최저임금법 제5조 제2항 (수습 3개월 90%), 제6조 제1항 (최저임금의 효력).

/** Legal hourly minimum wage by year, in won. Only years we have the notice for. */
export const MIN_WAGE = {
  2025: 10030,
  2026: 10320,
  2027: 10700,
};

/** The notice behind each year's figure. */
export const MIN_WAGE_SOURCE = {
  2025: "고용노동부 고시 (2025년 적용) 10,030원",
  2026: "고용노동부 고시 제2025-47호 (2026년 적용) 10,320원",
  2027: "고용노동부 고시 (2027년 적용) 10,700원",
};

/** Weeks in an average month: 365 days / 12 months / 7 days. */
export const WEEKS_PER_MONTH = 4.345;

/** Hours a month at a 40-hour week, including the paid weekly holiday (the "209 hours"). */
export const MONTHLY_STANDARD_HOURS = 209;

/**
 * The statute text the assistant may quote, keyed by a short id.
 *
 * The model is allowed to explain these, not to remember them: a rule it recites from
 * memory is a rule nobody can check.
 */
export const RULES = {
  weekly_holiday: {
    title: "주휴수당 (paid weekly holiday)",
    articles: [
      "근로기준법 제55조 제1항",
      "근로기준법 제18조 제3항",
      "근로기준법 시행령 제30조 제1항",
      "근로기준법 시행령 별표 2",
    ],
    summary:
      "4주 동안을 평균해 1주 소정근로시간이 15시간 이상인 근로자가 그 주의 소정근로일을 개근하면, 1주에 1회 이상의 유급휴일을 주어야 하고 그 하루치 임금이 주휴수당입니다. 상시 5인 미만 사업장에도 적용됩니다(시행령 별표 1). 주휴시간은 1주 소정근로시간을 40으로 나눠 8을 곱한 시간이고, 8시간이 상한입니다.",
    applies: "주 15시간 이상 + 그 주 개근",
    caveat: "실제로 일한 시간이 아니라 근로계약에서 정한 소정근로시간으로 계산합니다. 연장근로는 넣지 않습니다.",
  },
  minimum_wage: {
    title: "최저임금 (minimum wage)",
    articles: ["최저임금법 제6조 제1항", "최저임금법 제5조 제2항"],
    summary:
      "사용자는 최저임금액 이상의 임금을 지급해야 하고, 그에 못 미치는 임금을 정한 근로계약 부분은 무효이며 못 미치는 부분은 최저임금액과 같은 임금을 지급하기로 한 것으로 봅니다(제6조 제1항). 수습 근로자로서 3개월 이내인 사람은 최저임금의 90%까지 정할 수 있습니다(제5조 제2항).",
    applies: "모든 사업장",
    caveat: "주휴수당은 최저임금에 산입하지 않습니다. 비교할 때는 기본급 시급과 최저임금을 맞대어 봅니다.",
  },
  severance: {
    title: "퇴직금 (severance pay)",
    articles: ["근로자퇴직급여 보장법 제4조", "근로자퇴직급여 보장법 제8조 제1항"],
    summary:
      "1주 소정근로시간이 15시간 이상이고 1년 이상 계속 근로한 근로자가 퇴직하면 사용자는 30일분 이상의 평균임금을 퇴직금으로 지급해야 합니다. 퇴직금은 '1일 평균임금 × 30 × (재직일수 ÷ 365)'로 계산합니다.",
    applies: "1년 이상 계속근로 + 주 15시간 이상",
    caveat: "1일 평균임금은 퇴직 전 3개월 임금총액을 그 3개월의 총일수(89~92일)로 나눈 값입니다. 3개월 총일수를 직접 넣어야 정확합니다.",
  },
  annual_leave: {
    title: "연차 유급휴가와 연차수당 (annual leave)",
    articles: ["근로기준법 제60조 제1항", "근로기준법 제60조 제2항", "근로기준법 제60조 제4항"],
    summary:
      "1년 미만 근로자는 1개월 개근마다 1일(최대 11일), 1년 이상 80% 이상 출근한 근로자는 15일의 유급휴가를 받습니다. 3년 이상 근무하면 최초 1년을 넘는 매 2년마다 1일씩 더해 최대 25일이 됩니다. 사용하지 않은 휴가는 연차수당으로 청구할 수 있습니다(제60조 제4항).",
    applies: "상시 5인 이상 사업장",
    caveat: "5인 미만 사업장에는 제60조가 적용되지 않습니다(시행령 별표 1). 연차수당은 통상시급 × 1일 소정근로시간으로 계산합니다.",
  },
  premium: {
    title: "연장·야간·휴일 가산수당 (overtime premiums)",
    articles: ["근로기준법 제56조 제1항", "근로기준법 제56조 제2항"],
    summary:
      "연장근로와 야간근로(22시~06시)에는 통상임금의 50% 이상을, 휴일근로에는 8시간 이내는 50% 이상, 8시간을 넘는 부분은 100% 이상을 가산해 지급해야 합니다.",
    applies: "상시 5인 이상 사업장",
    caveat: "5인 미만 사업장에는 제56조가 적용되지 않습니다. 여기서는 8시간 이내 휴일근로만 계산합니다.",
  },
  five_or_more: {
    title: "5인 미만 사업장에 적용되는 범위 (small workplaces)",
    articles: ["근로기준법 제11조 제1항", "근로기준법 시행령 별표 1"],
    summary:
      "상시 4명 이하 사업장에는 근로기준법의 일부 조문만 적용됩니다. 제55조 제1항(주휴일)과 제18조(15시간 기준)는 적용되어 주휴수당은 받을 수 있지만, 제56조(가산수당)와 제60조(연차)는 적용되지 않습니다.",
    applies: "상시 4명 이하 사업장",
    caveat: "상시 근로자 수는 사업장 전체의 근로자 수로 판단합니다.",
  },
  wage_payment: {
    title: "임금 전액 지급 (full payment of wages)",
    articles: ["근로기준법 제43조 제1항"],
    summary:
      "임금은 통화로 직접 근로자에게 그 전액을 지급해야 합니다. 일부를 떼어 두거나 다른 물건으로 대신할 수 없습니다.",
    applies: "모든 사업장",
    caveat: "이 사이트는 법률 자문이 아니며, 청구의 성패를 보장하지 않습니다.",
  },
};

/** Parse a YYYY-MM-DD string as a UTC date, so a timezone cannot move it a day. */
export function parseDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || "").trim());
  if (!match) {
    return null;
  }
  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (date.getUTCFullYear() !== Number(year) || date.getUTCMonth() !== Number(month) - 1 || date.getUTCDate() !== Number(day)) {
    return null;
  }
  return date;
}

/** Whole days from one date to another, inclusive of both days. */
export function daysBetween(start, end) {
  const first = typeof start === "string" ? parseDate(start) : start;
  const last = typeof end === "string" ? parseDate(end) : end;
  if (!first || !last) {
    return null;
  }
  return Math.round((last.getTime() - first.getTime()) / 86400000) + 1;
}

/** Round down to whole won: a claim should never overstate by rounding up. */
export function won(value) {
  return Math.floor(value + 1e-6);
}

/** The paid weekly-holiday hours for a contract, capped at 8. */
export function holidayHours(weeklyHours) {
  return Math.min(8, (weeklyHours / 40) * 8);
}

/**
 * 주휴수당 for one contract.
 *
 * :param input.hourlyWage: The contractual hourly wage in won.
 * :param input.weeklyHours: The contractual weekly scheduled hours (4-week average).
 * :param input.fullAttendance: Whether every scheduled day that week was worked.
 * :param input.weeks: How many weeks to total (default 4).
 * :return: The weekly hours and amounts, or ok false when the contract is outside the rule.
 */
export function weeklyHoliday(input) {
  const wage = Number(input.hourlyWage);
  const weeklyHours = Number(input.weeklyHours);
  const weeks = Number(input.weeks ?? 4);
  if (!Number.isFinite(wage) || wage <= 0) {
    return { ok: false, reason: "시급을 먼저 넣어 주세요." };
  }
  if (!Number.isFinite(weeklyHours) || weeklyHours < 0) {
    return { ok: false, reason: "계약상 주 소정근로시간을 넣어 주세요." };
  }
  if (weeklyHours < 15) {
    return {
      ok: false,
      reason: "4주 평균 1주 소정근로시간이 15시간 미만이면 주휴수당 대상이 아닙니다(근로기준법 제18조 제3항).",
      eligible: false,
    };
  }
  if (!input.fullAttendance) {
    return {
      ok: false,
      reason: "그 주의 소정근로일을 모두 나오지 않으면 그 주의 주휴수당은 발생하지 않습니다(근로기준법 시행령 제30조 제1항).",
      eligible: true,
    };
  }
  const hours = holidayHours(weeklyHours);
  const perWeek = won(hours * wage);
  return {
    ok: true,
    hours: Math.round(hours * 100) / 100,
    perWeek,
    weeks,
    total: perWeek * weeks,
    eligible: true,
  };
}

/**
 * Compare a wage with the legal minimum for the year the work is done.
 *
 * :param input.hourlyWage: The wage on the contract.
 * :param input.workDate: A date inside the work period, YYYY-MM-DD.
 * :param input.probation: True in the first three months of a probation period.
 * :return: The legal minimum, the gap, and the monthly shortfall at 209 hours.
 */
export function minimumWageCheck(input) {
  const wage = Number(input.hourlyWage);
  const date = parseDate(input.workDate);
  if (!Number.isFinite(wage) || wage <= 0) {
    return { ok: false, reason: "시급을 먼저 넣어 주세요." };
  }
  if (!date) {
    return { ok: false, reason: "최저임금을 비교할 근무 날짜를 넣어 주세요." };
  }
  const year = date.getUTCFullYear();
  const base = MIN_WAGE[year];
  if (!base) {
    return {
      ok: false,
      reason: `${year}년 적용 최저임금 고시를 이 사이트가 확인하지 못했습니다(확인된 연도: ${Object.keys(MIN_WAGE).join(", ")}).`,
    };
  }
  const floor = input.probation ? won(base * 0.9) : base;
  const gap = wage - floor;
  const below = gap < 0;
  return {
    ok: true,
    year,
    legalMinimum: base,
    appliedMinimum: floor,
    probation: Boolean(input.probation),
    gapPerHour: gap,
    below,
    monthlyShortfall: below ? won(-gap * MONTHLY_STANDARD_HOURS) : 0,
    source: MIN_WAGE_SOURCE[year],
  };
}

/**
 * Expected pay for a month against what was actually paid.
 *
 * :param input.hourlyWage: Hourly wage.
 * :param input.weeklyHours: Contractual weekly hours.
 * :param input.weeks: Weeks in the month (default 4.345).
 * :param input.paidAmount: What the employer paid for the month.
 * :return: Expected pay with holiday hours, and the difference.
 */
export function monthlyPayCheck(input) {
  const wage = Number(input.hourlyWage);
  const weeklyHours = Number(input.weeklyHours);
  const weeks = Number(input.weeks ?? WEEKS_PER_MONTH);
  const paid = Number(input.paidAmount);
  if (!Number.isFinite(wage) || wage <= 0) {
    return { ok: false, reason: "시급을 먼저 넣어 주세요." };
  }
  if (!Number.isFinite(weeklyHours) || weeklyHours <= 0) {
    return { ok: false, reason: "계약상 주 소정근로시간을 넣어 주세요." };
  }
  if (!Number.isFinite(paid) || paid < 0) {
    return { ok: false, reason: "이번 달에 실제로 받은 금액을 넣어 주세요." };
  }
  const holiday = weeklyHours >= 15 ? holidayHours(weeklyHours) : 0;
  const expected = won((weeklyHours + holiday) * weeks * wage);
  const difference = won(paid - expected);
  return {
    ok: true,
    holidayHours: Math.round(holiday * 100) / 100,
    weeks: Math.round(weeks * 1000) / 1000,
    expected,
    paid,
    difference,
    short: difference < 0,
  };
}

/**
 * 퇴직금 under 근로자퇴직급여 보장법 제8조.
 *
 * :param input.startDate: First day of work, YYYY-MM-DD.
 * :param input.endDate: Last day of work, YYYY-MM-DD.
 * :param input.weeklyHours: Contractual weekly hours.
 * :param input.last3MonthsWage: Total wages for the last three months.
 * :param input.last3MonthsDays: Calendar days in those three months (89~92).
 * :return: Eligibility, average daily wage and the severance amount.
 */
export function severance(input) {
  const start = parseDate(input.startDate);
  const end = parseDate(input.endDate);
  const weeklyHours = Number(input.weeklyHours);
  const total = Number(input.last3MonthsWage);
  const window = Number(input.last3MonthsDays ?? 91);
  if (!start || !end) {
    return { ok: false, reason: "입사일과 마지막 근무일을 넣어 주세요." };
  }
  const days = daysBetween(start, end);
  if (days <= 0) {
    return { ok: false, reason: "마지막 근무일이 입사일보다 앞섭니다." };
  }
  if (days < 365) {
    return {
      ok: false,
      reason: `계속근로가 ${days}일이라 1년(365일)에 못 미칩니다. 1년 이상이어야 퇴직금이 발생합니다(근로자퇴직급여 보장법 제8조 제1항).`,
      days,
      eligible: false,
    };
  }
  if (!Number.isFinite(weeklyHours) || weeklyHours < 15) {
    return {
      ok: false,
      reason: "1주 소정근로시간이 15시간 미만이면 퇴직금 대상이 아닙니다.",
      days,
      eligible: false,
    };
  }
  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(window) || window <= 0) {
    return { ok: false, reason: "퇴직 전 3개월 임금총액과 그 기간의 총일수를 넣어 주세요.", days };
  }
  const averageDaily = total / window;
  const amount = won(averageDaily * 30 * (days / 365));
  return {
    ok: true,
    days,
    averageDaily: won(averageDaily),
    amount,
    eligible: true,
  };
}

/**
 * 연차 일수 and the unused-leave allowance.
 *
 * :param input.startDate: First day of work, YYYY-MM-DD.
 * :param input.asOfDate: The day the entitlement is counted to, YYYY-MM-DD.
 * :param input.usedDays: Days of leave already used.
 * :param input.hourlyWage: Ordinary hourly wage.
 * :param input.dailyHours: Contractual hours in one working day (default 8).
 * :param input.fiveOrMore: Whether the workplace has five or more employees.
 * :return: Entitlement, unused days and the allowance.
 */
export function annualLeave(input) {
  const start = parseDate(input.startDate);
  const asOf = parseDate(input.asOfDate);
  if (!start || !asOf) {
    return { ok: false, reason: "입사일과 기준일을 넣어 주세요." };
  }
  const days = daysBetween(start, asOf);
  if (days <= 0) {
    return { ok: false, reason: "기준일이 입사일보다 앞섭니다." };
  }
  if (input.fiveOrMore === false) {
    return {
      ok: false,
      reason: "상시 5인 미만 사업장에는 연차 유급휴가(제60조)가 적용되지 않습니다(시행령 별표 1).",
      eligible: false,
    };
  }
  const months = Math.floor(days / 30.4375);
  const years = Math.floor(days / 365);
  let entitlement;
  let basis;
  if (days < 365) {
    entitlement = Math.min(11, months);
    basis = "1년 미만: 1개월 개근마다 1일 (최대 11일)";
  } else {
    entitlement = Math.min(25, 15 + Math.floor((years - 1) / 2));
    basis = "1년 이상: 15일 + 3년 이상부터 2년마다 1일 (최대 25일)";
  }
  const used = Number(input.usedDays ?? 0);
  if (!Number.isFinite(used) || used < 0) {
    return { ok: false, reason: "사용한 연차 일수를 0 이상으로 넣어 주세요." };
  }
  const unused = Math.max(0, entitlement - used);
  const dailyHours = Number(input.dailyHours ?? 8);
  const wage = Number(input.hourlyWage);
  const amount = Number.isFinite(wage) && wage > 0 ? won(unused * dailyHours * wage) : null;
  return {
    ok: true,
    days,
    years,
    months,
    entitlement,
    basis,
    used,
    unused,
    dailyHours,
    amount,
  };
}

/**
 * Extra pay for overtime, night work and holiday work (5 employees or more only).
 *
 * :param input.hourlyWage: Ordinary hourly wage.
 * :param input.overtimeHours: Overtime hours in the month.
 * :param input.nightHours: Hours worked between 22:00 and 06:00.
 * :param input.holidayHours: Hours worked on a holiday, within 8 hours.
 * :param input.fiveOrMore: Whether the workplace has five or more employees.
 * :return: The extra amount by kind.
 */
export function premiumPay(input) {
  const wage = Number(input.hourlyWage);
  if (input.fiveOrMore === false) {
    return {
      ok: false,
      reason: "상시 5인 미만 사업장에는 가산수당(제56조)이 적용되지 않습니다(시행령 별표 1).",
      eligible: false,
    };
  }
  if (!Number.isFinite(wage) || wage <= 0) {
    return { ok: false, reason: "시급을 먼저 넣어 주세요." };
  }
  const overtime = Number(input.overtimeHours ?? 0);
  const night = Number(input.nightHours ?? 0);
  const holiday = Math.min(8, Number(input.holidayHours ?? 0));
  const parts = {
    overtime: won(overtime * wage * 0.5),
    night: won(night * wage * 0.5),
    holiday: won(holiday * wage * 0.5),
  };
  const total = parts.overtime + parts.night + parts.holiday;
  return {
    ok: true,
    hours: { overtime, night, holiday },
    parts,
    total,
  };
}

/**
 * Build the claim letter from the case on the page.
 *
 * :param input.case: The values on the page.
 * :param input.findings: The findings list from assess().
 * :return: The letter as plain text.
 */
export function buildClaimLetter(input) {
  const person = input.workerName?.trim() || "(근로자 이름)";
  const employer = input.employerName?.trim() || "(사업장 이름)";
  const today = input.today || new Date().toISOString().slice(0, 10);
  const lines = [];
  lines.push("임금 등 지급 청구서");
  lines.push("");
  lines.push(`수신: ${employer} 대표님`);
  lines.push(`발신: ${person}`);
  lines.push(`작성일: ${today}`);
  lines.push("");
  lines.push("아래 금액은 근로계약서에 적힌 조건으로 계산한 것이며, 근거 조문을 함께 적었습니다.");
  lines.push("");
  const claims = (input.findings || []).filter((finding) => finding.status === "violation" && finding.amount > 0);
  if (!claims.length) {
    lines.push("- 현재 입력값으로는 청구할 금액이 확인되지 않았습니다.");
  }
  claims.forEach((finding, index) => {
    lines.push(`${index + 1}. ${finding.title}: ${formatWon(finding.amount)}`);
    lines.push(`   근거: ${finding.basis.join(", ")}`);
    if (finding.note) {
      lines.push(`   계산: ${finding.note}`);
    }
  });
  const total = claims.reduce((sum, finding) => sum + finding.amount, 0);
  if (total > 0) {
    lines.push("");
    lines.push(`합계: ${formatWon(total)}`);
  }
  lines.push("");
  lines.push("위 금액을 확인하시고 지급 일정을 알려 주시기 바랍니다. 이 문서는 법률 자문이 아니며,");
  lines.push("지급 여부와 금액은 근로계약, 실제 근무 기록, 사업장 규모에 따라 달라질 수 있습니다.");
  lines.push("");
  lines.push("참고: 근로기준법 제43조 제1항(임금 전액 지급)");
  return lines.join("\n");
}

/** Format a number as Korean won with thousands separators. */
export function formatWon(value) {
  if (!Number.isFinite(Number(value))) {
    return "-";
  }
  return `${Number(value).toLocaleString("ko-KR")}원`;
}

/**
 * Turn the page's case into findings the page, the assistant and the letter all use.
 *
 * A finding is one entitlement: what it is, whether it applies, the amount, the
 * articles behind it, and the arithmetic in one line so a reader can check it.
 *
 * :param input.case: Every value on the page.
 * :return: The findings, the total, and the values that are still missing.
 */
export function assess(input) {
  const data = input || {};
  const findings = [];
  const missing = [];

  const wage = Number(data.hourlyWage);
  if (!Number.isFinite(wage) || wage <= 0) {
    missing.push("시급");
  }

  if (data.workDate) {
    const check = minimumWageCheck({
      hourlyWage: wage,
      workDate: data.workDate,
      probation: Boolean(data.probation),
    });
    if (check.ok) {
      findings.push({
        id: "minimum_wage",
        title: check.below ? "최저임금 미달" : "최저임금",
        status: check.below ? "violation" : "ok",
        amount: check.monthlyShortfall,
        headline: check.below
          ? `시급이 법정 최저임금보다 ${formatWon(-check.gapPerHour)} 낮습니다`
          : `법정 최저임금(${formatWon(check.appliedMinimum)}) 이상입니다`,
        basis: RULES.minimum_wage.articles,
        note: check.below
          ? `(${formatWon(check.appliedMinimum)} - ${formatWon(wage)}) × ${MONTHLY_STANDARD_HOURS}시간 = ${formatWon(check.monthlyShortfall)}`
          : `${check.source}${check.probation ? " · 수습 3개월 90% 적용" : ""}`,
        detail: check,
      });
    } else {
      missing.push("최저임금 비교용 근무 날짜(확인된 연도)");
    }
  } else {
    missing.push("근무 날짜");
  }

  if (Number.isFinite(wage) && wage > 0 && data.weeklyHours !== "" && data.weeklyHours !== undefined) {
    const holiday = weeklyHoliday({
      hourlyWage: wage,
      weeklyHours: Number(data.weeklyHours),
      fullAttendance: data.fullAttendance !== false,
      weeks: 4,
    });
    if (holiday.ok) {
      findings.push({
        id: "weekly_holiday",
        title: "주휴수당 (4주)",
        status: "violation",
        amount: holiday.total,
        headline: `주 ${holiday.hours}시간분, 4주 ${formatWon(holiday.total)}`,
        basis: RULES.weekly_holiday.articles,
        note: `(${Number(data.weeklyHours)} ÷ 40 × 8)시간 × ${formatWon(wage)} × 4주 = ${formatWon(holiday.total)}`,
        detail: holiday,
      });
    } else {
      findings.push({
        id: "weekly_holiday",
        title: "주휴수당",
        status: holiday.eligible === false ? "not_applicable" : "needs_input",
        amount: 0,
        headline: holiday.reason,
        basis: RULES.weekly_holiday.articles,
        note: "",
        detail: holiday,
      });
    }
  }

  if (Number.isFinite(wage) && wage > 0 && Number.isFinite(Number(data.paidAmount)) && data.paidAmount !== "") {
    const monthly = monthlyPayCheck({
      hourlyWage: wage,
      weeklyHours: Number(data.weeklyHours),
      paidAmount: Number(data.paidAmount),
      weeks: Number(data.weeksPerMonth || WEEKS_PER_MONTH),
    });
    if (monthly.ok) {
      findings.push({
        id: "monthly_pay",
        title: "이번 달 급여",
        status: monthly.short ? "violation" : "ok",
        amount: monthly.short ? -monthly.difference : 0,
        headline: monthly.short
          ? `${formatWon(-monthly.difference)} 부족합니다`
          : `${formatWon(monthly.difference)} 더 받았습니다`,
        basis: [...RULES.weekly_holiday.articles, ...RULES.wage_payment.articles],
        note: `(주 ${Number(data.weeklyHours)}시간 + 주휴 ${monthly.holidayHours}시간) × ${monthly.weeks}주 × ${formatWon(wage)} = ${formatWon(monthly.expected)} · 받은 금액 ${formatWon(monthly.paid)}`,
        detail: monthly,
      });
    }
  }

  if (data.startDate && data.endDate) {
    const exit = severance({
      startDate: data.startDate,
      endDate: data.endDate,
      weeklyHours: Number(data.weeklyHours),
      last3MonthsWage: Number(data.last3MonthsWage),
      last3MonthsDays: Number(data.last3MonthsDays || 91),
    });
    if (exit.ok) {
      findings.push({
        id: "severance",
        title: "퇴직금",
        status: "violation",
        amount: exit.amount,
        headline: `${formatWon(exit.amount)} (${exit.days}일 근속)`,
        basis: RULES.severance.articles,
        note: `1일 평균임금 ${formatWon(exit.averageDaily)} × 30 × (${exit.days} ÷ 365) = ${formatWon(exit.amount)}`,
        detail: exit,
      });
    } else if (exit.eligible === false) {
      findings.push({
        id: "severance",
        title: "퇴직금",
        status: "not_applicable",
        amount: 0,
        headline: exit.reason,
        basis: RULES.severance.articles,
        note: "",
        detail: exit,
      });
    }
  } else {
    missing.push("입사일·마지막 근무일");
  }

  if (data.startDate) {
    const leave = annualLeave({
      startDate: data.startDate,
      asOfDate: data.endDate || data.workDate,
      usedDays: Number(data.usedLeaveDays || 0),
      hourlyWage: wage,
      dailyHours: Number(data.dailyHours || 8),
      fiveOrMore: data.fiveOrMore !== false,
    });
    if (leave.ok) {
      findings.push({
        id: "annual_leave",
        title: "연차수당",
        status: leave.unused > 0 ? "violation" : "ok",
        amount: leave.amount || 0,
        headline:
          leave.unused > 0
            ? `총 ${leave.entitlement}일 중 ${leave.unused}일 미사용 — ${formatWon(leave.amount)}`
            : `총 ${leave.entitlement}일, 모두 사용했습니다`,
        basis: RULES.annual_leave.articles,
        note: `${leave.basis} · 미사용 ${leave.unused}일 × ${leave.dailyHours}시간 × ${formatWon(wage)} = ${formatWon(leave.amount)}`,
        detail: leave,
      });
    } else if (leave.eligible === false) {
      findings.push({
        id: "annual_leave",
        title: "연차수당",
        status: "not_applicable",
        amount: 0,
        headline: leave.reason,
        basis: RULES.annual_leave.articles,
        note: "",
        detail: leave,
      });
    }
  }

  const premiumHours = Number(data.overtimeHours || 0) + Number(data.nightHours || 0) + Number(data.holidayHours || 0);
  if (premiumHours > 0) {
    const premium = premiumPay({
      hourlyWage: wage,
      overtimeHours: Number(data.overtimeHours || 0),
      nightHours: Number(data.nightHours || 0),
      holidayHours: Number(data.holidayHours || 0),
      fiveOrMore: data.fiveOrMore !== false,
    });
    if (premium.ok) {
      findings.push({
        id: "premium",
        title: "가산수당",
        status: "violation",
        amount: premium.total,
        headline: `${formatWon(premium.total)}`,
        basis: RULES.premium.articles,
        note: `연장 ${premium.parts.overtime} + 야간 ${premium.parts.night} + 휴일 ${premium.parts.holiday}`,
        detail: premium,
      });
    } else if (premium.eligible === false) {
      findings.push({
        id: "premium",
        title: "가산수당",
        status: "not_applicable",
        amount: 0,
        headline: premium.reason,
        basis: RULES.premium.articles,
        note: "",
        detail: premium,
      });
    }
  }

  const total = findings
    .filter((finding) => finding.status === "violation")
    .reduce((sum, finding) => sum + (Number(finding.amount) || 0), 0);

  return { findings, total, missing };
}
