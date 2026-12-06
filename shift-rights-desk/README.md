# Shift Rights Desk · 알바 권리 데스크

An **open agentic website** for part-time workers in Korea. You put your contract's
numbers in the page; the page's own code computes what the contract should have paid —
주휴수당 (paid weekly holiday), the minimum wage, severance, unused annual leave, and
overtime premiums — and the assistant explains each number, cites the article behind it,
and drafts the claim letter with its own AI key. Not the site's: the visitor brings theirs.

- Live site: https://this-hw.github.io/shift-rights-desk/
- Network: https://this-hw.github.io/shift-rights-desk/shift_rights_desk.network.json
- Manifest: https://this-hw.github.io/shift-rights-desk/agent-manifest.json
- Built on the [Open Agentic Web MVP Profile 0.3](https://github.com/cognizant-ai-labs/agentic-web)
  (Cognizant AI Lab) and the `agentify-website` skill in that repository.

## Why

Roughly one in six Korean wage workers is part-time, and the money quietly lost is
almost never a wrong hourly rate. It is the paid weekly holiday nobody mentions, the
minutes of overtime that were never counted, the leave that expired without a payment.
Every calculator for this asks the worker to type numbers they cannot prove, then shows
a number with no article behind it.

This site does three things differently:

1. **Code decides, the model explains.** Every amount is computed in `rights.js` from the
   contract's numbers by the statutory formula, and each finding carries its arithmetic
   in one line and the articles behind it. The assistant calls the page's actions; it
   never does the arithmetic and never recites an article from memory.
2. **The exception is part of the answer.** Whether the workplace has five employees or
   more changes which rights exist. The page asks, and the finding says which rule the
   workplace is outside of, instead of quietly computing a number that does not apply.
3. **The output is a letter, not a dashboard.** The desk assembles only the amounts it
   can defend, with their articles, into a claim the worker can copy or download and send.

## What's in the bundle

| Path | What it is |
| --- | --- |
| `index.html` | The page: inputs, findings, the claim letter, the assistant |
| `rights.js` | The deterministic engine and the statute text (no DOM) |
| `script.js` | The page object (`App.page`), rendering, the letter |
| `site-actions.js` | The page's operations as `website_*` tools for the assistant |
| `site.js` | Mounts the browser runtime and the greeting |
| `shift_rights_desk.hocon` | The agent network's source: two agents, `rights_desk` and `rule_clerk` |
| `shift_rights_desk.network.json` | The resolved, public network the browser runs |
| `agent-manifest.json` | The public index: network, router, actions, link exports |
| `bridge/bridge-actions.js` | The two public reads other agent sites may call |
| `runtime/` | The reference browser runtime (nsdeploy, Apache-2.0), unchanged |
| `tests/rights.test.mjs` | 21 Node tests: the formulas, the actions, the network |

## The network

- **`rights_desk`** (front agent) — reads the case, explains the amounts, changes a
  condition when the visitor asks, drafts the claim.
- **`rule_clerk`** (specialist) — owns the statute text. The front agent delegates a
  question about the legal basis to it, so the articles come from the published rule
  bundle rather than from the model's memory.

Website tools the runtime adds from `actions.agentTools`:

| Action | Effect | What it does |
| --- | --- | --- |
| `website_get_case` | read | The inputs and every computed finding, with amounts, arithmetic and articles |
| `website_set_case` | write | Changes the fields the visitor names and recomputes |
| `website_draft_claim` | write | Builds the claim letter into the page |
| `website_get_rule` | read | One rule's articles, summary, conditions and caveat |
| `website_get_minimum_wage_rates` | read | The years this site has verified, with the notice behind each |

Other agent sites may call two reads through the action bridge — `get_rule` and
`get_minimum_wage_rates` — because both are public facts. The visitor's own case is never
shared, and this site calls no other site's network.

## Run it

```shell
node ../repo/skills/agentify-website/scripts/build_network.mjs shift_rights_desk.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"
node ../repo/skills/agentify-website/scripts/serve_site.mjs . --port 8080
```

Open `http://localhost:8080/`, expand **⚙ AI 모델 설정**, and paste your own key
(hosted Otari, Google AI Studio, OpenRouter or any OpenAI-compatible endpoint). On
`localhost` the runtime also keeps the key in a cookie any local site can read, so use a
key with a low limit and delete the saved setup afterwards.

## Where the numbers come from

- 2026 minimum wage: 고용노동부 고시 제2025-47호, **10,320원/시간**, 월 2,156,880원
  (209시간 = 주 40시간 + 유급주휴 8시간). 2025: 10,030원. 2027: 10,700원.
- 주휴수당: 근로기준법 제55조 제1항, 제18조 제3항, 시행령 제30조 제1항, 시행령 별표 2.
  (주 소정근로시간 ÷ 40 × 8)시간, 8시간 상한, 주 15시간 이상 + 개근.
- 연차: 근로기준법 제60조 (1년 미만 월 1일·최대 11일, 1년 이상 15일, 3년 이상 2년마다
  1일, 최대 25일), 5인 이상 사업장.
- 퇴직금: 근로자퇴직급여 보장법 제8조 제1항. 1일 평균임금 × 30 × (재직일수 ÷ 365),
  1년 이상·주 15시간 이상.
- 가산수당: 근로기준법 제56조. 연장·야간 50%, 휴일 8시간 이내 50%, 5인 이상 사업장.
- 5인 미만: 근로기준법 제11조 제1항, 시행령 별표 1 (주휴는 적용, 가산·연차는 미적용).
- 수습 3개월: 최저임금법 제5조 제2항 (최저임금의 90%까지).
- 임금 전액 지급: 근로기준법 제43조 제1항.

## Limits

- This is **not legal advice**. Amounts are estimates from the values the visitor enters;
  the outcome of a claim depends on the actual work record, the workplace's size, and the
  employer's response.
- The site cannot file a complaint, contact an employer, or guarantee payment. It gives the
  worker the number, the article, and the letter.
- The average daily wage for severance needs the calendar days of the last three months
  (89–92). The page asks for them; the default 91 is an assumption the visitor can change.
- Only years with a verified notice are computed; any other year is refused, not guessed.
- The network file, including its instructions, is public by design, as the profile requires.
- The assistant sends the visitor's messages and the page data it reads to the visitor's own
  model provider.

## Licence

MIT for this site's code. `runtime/` is nsdeploy's browser runtime, Apache-2.0; see
`runtime/LICENSE.txt`.
