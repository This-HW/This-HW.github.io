// The actions this site shares with other agent sites, through its action bridge.
// Only public facts are shared: the statute text and the minimum-wage table. The
// visitor's own case stays on the visitor's page and is never shared.
//
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. rights.js touches no DOM, so it loads there.

import { RULES, MIN_WAGE, MIN_WAGE_SOURCE } from "../rights.js";

class BridgeActions {
  /** Every site on the web may read the statutes and the rate table: both are public. */
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.getRuleAction());
    actions.register(BridgeActions.getRatesAction());
  }

  /** One rule's articles and summary, for another site's agent. */
  static getRuleAction() {
    return {
      name: "get_rule",
      description:
        "주휴수당·최저임금·퇴직금·연차·가산수당 중 하나의 근거 조문 이름, 요약, 적용 조건, 주의점을 돌려줍니다. 이 사이트가 공개한 조문 묶음이며 방문자의 입력값은 포함하지 않습니다. 조문 인용이나 5인 미만 예외를 확인할 때 호출하세요.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: { type: "string", enum: Object.keys(RULES), description: "조문 묶음의 id." },
        },
      },
      execute: BridgeActions.getRule,
    };
  }

  static getRule(args) {
    const rule = RULES[args.id];
    if (!rule) {
      return { ok: false, reason: `'${args.id}' 조문 묶음이 없습니다.` };
    }
    return { ok: true, id: args.id, ...rule };
  }

  /** The minimum-wage table this site has verified, for another site's agent. */
  static getRatesAction() {
    return {
      name: "get_minimum_wage_rates",
      description:
        "이 사이트가 고시로 확인한 연도별 최저임금 표(연도, 시간급, 출처)를 돌려줍니다. 공개 정보만 담고 있습니다. 다른 사이트의 계산을 검증할 때 호출하세요.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: BridgeActions.getRates,
    };
  }

  static getRates() {
    return {
      ok: true,
      rates: Object.entries(MIN_WAGE).map(([year, wage]) => ({
        year: Number(year),
        hourlyWon: wage,
        source: MIN_WAGE_SOURCE[year],
      })),
      note: "확인되지 않은 연도는 계산하지 않습니다.",
    };
  }
}

export const registerActions = BridgeActions.registerActions;
