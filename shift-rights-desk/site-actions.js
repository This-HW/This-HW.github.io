// Registers this website's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// The business rules live in rights.js and script.js; this file only wraps them.

import { App, EDITABLE_FIELDS } from "./script.js";
import { RULES, MIN_WAGE, MIN_WAGE_SOURCE } from "./rights.js";

/** The field names the assistant may set, as an enum, so it cannot invent one. */
const FIELD_NAMES = Object.keys(EDITABLE_FIELDS);

/** One property per editable field, with the type the page expects. */
function caseProperties() {
  const properties = {};
  for (const [name, kind] of Object.entries(EDITABLE_FIELDS)) {
    const type = kind === "number" ? "number" : kind === "boolean" ? "boolean" : "string";
    properties[name] = {
      type,
      description:
        kind === "date"
          ? "YYYY-MM-DD 날짜."
          : kind === "boolean"
            ? "true 또는 false."
            : kind === "number"
              ? "0 이상의 숫자."
              : "짧은 글.",
    };
    if (kind === "date") {
      properties[name].format = "date";
    }
  }
  return properties;
}

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getCaseAction());
    actions.register(SiteActions.setCaseAction());
    actions.register(SiteActions.draftClaimAction());
    actions.register(SiteActions.getRuleAction());
    actions.register(SiteActions.getRatesAction());
  }

  /** Read the case and every computed finding. */
  static getCaseAction() {
    return {
      name: "get_case",
      description:
        "이 페이지의 입력값(시급·주 소정근로시간·근무기간 등)과, 그 값으로 코드가 계산한 결과(주휴수당·최저임금·퇴직금·연차수당·가산수당, 청구 가능액, 근거 조문, 계산식)를 그대로 읽습니다. 금액이나 조건을 말하기 전에 반드시 먼저 호출하세요. 방문자가 페이지에서 값을 바꿀 수 있으므로, 같은 대화에서 값을 다시 말할 때도 매번 새로 읽으세요.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.getCase,
    };
  }

  static getCase() {
    return App.page.snapshot();
  }

  /** Change the page's inputs, then return the recomputed findings. */
  static setCaseAction() {
    return {
      name: "set_case",
      description:
        "이 페이지의 입력값을 바꾸고 다시 계산합니다. 방문자가 '시급 10,500원으로 바꿔 봐', '주 30시간으로 해 줘'처럼 조건을 바꿔 달라고 할 때만 호출하세요. 바꾸려는 항목만 넣으면 되고, 나머지는 그대로 둡니다. 바꾼 뒤의 계산 결과를 돌려주며, 방문자가 페이지에서 되돌릴 수 있습니다. 값을 지어내지 말고 방문자가 말한 값만 넣으세요.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: caseProperties(),
      },
      execute: SiteActions.setCase,
    };
  }

  static setCase(args) {
    const result = App.page.setFields(args);
    if (!result.ok) {
      return result;
    }
    return result.state;
  }

  /** Build the claim letter from the current case. */
  static draftClaimAction() {
    return {
      name: "draft_claim",
      description:
        "현재 계산 결과에서 청구할 금액만 모아 청구서 문장을 만들어 페이지의 '청구서' 칸에 넣습니다. 방문자가 청구서를 만들어 달라고 할 때 호출하세요. 사업장 이름과 방문자 이름은 방문자가 말했을 때만 함께 넣으세요. 만든 문장을 그대로 돌려주며, 방문자가 페이지에서 고치거나 지울 수 있습니다.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          employerName: { type: "string", maxLength: 60, description: "방문자가 말한 사업장 이름. 모르면 넣지 마세요." },
          workerName: { type: "string", maxLength: 40, description: "방문자가 말한 자기 이름. 모르면 넣지 마세요." },
        },
      },
      execute: SiteActions.draftClaim,
    };
  }

  static draftClaim(args) {
    return App.page.draftClaim(args || {});
  }

  /** Read the statute text behind one rule. */
  static getRuleAction() {
    return {
      name: "get_rule",
      description:
        "권리 하나의 근거 조문과 요약을 읽습니다. '무슨 법 때문에 그래?', '조문 보여 줘', '5인 미만이면 왜 달라?'처럼 근거를 물을 때 호출하세요. 기억으로 조문을 외우지 말고 이 도구의 결과만 인용하세요.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: {
            type: "string",
            enum: Object.keys(RULES),
            description: "조문 묶음의 id.",
          },
        },
      },
      execute: SiteActions.getRule,
    };
  }

  static getRule(args) {
    const rule = RULES[args.id];
    if (!rule) {
      return { ok: false, reason: `'${args.id}' 조문 묶음이 없습니다.` };
    }
    return { ok: true, id: args.id, ...rule };
  }

  /** Read the minimum-wage table this site knows. */
  static getRatesAction() {
    return {
      name: "get_minimum_wage_rates",
      description:
        "이 사이트가 확인한 연도별 최저임금 표를 읽습니다. 어느 해 최저임금이 얼마인지, 이 사이트가 모르는 연도인지 물을 때 호출하세요.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.getRates,
    };
  }

  static getRates() {
    return {
      ok: true,
      rates: Object.entries(MIN_WAGE).map(([year, wage]) => ({ year: Number(year), hourlyWon: wage, source: MIN_WAGE_SOURCE[year] })),
      note: "확인되지 않은 연도는 계산하지 않습니다.",
    };
  }
}

export const registerActions = SiteActions.registerActions;
export { SiteActions, FIELD_NAMES };
