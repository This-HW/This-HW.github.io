// Mounts the assistant in the page's assistant section. Load it with:
//   <script type="module" src="site.js"></script>
import { App } from "./script.js";

/**
 * Boots the browser runtime in the page's assistant section.
 *
 * This site has no irreversible action: everything the assistant changes on the page
 * (the inputs, the claim letter) is the visitor's to change back, so no confirmation
 * dialog is needed. The settings panel still asks for the visitor's own AI key.
 */
export class AssistantMount {
  /** The first chat message once the visitor has a key. */
  static GREETING =
    "이 페이지의 계산 결과를 설명해 드릴게요. \"주휴수당이 왜 이만큼인지\", \"5인 미만이면 뭐가 달라지는지\", \"청구서 써 줘\"처럼 물어보세요. 금액은 모두 이 페이지의 코드가 계산하고, 저는 그 계산과 근거 조문을 설명합니다.";

  /** No irreversible action on this page. */
  static DIALOGS = {};

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      const needsKey =
        !booted.engine.mockLLM && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      status.textContent = needsKey
        ? "어시스턴트는 방문자의 AI 키가 필요합니다. 아래 AI 모델 설정에서 넣어 주세요."
        : "어시스턴트가 이 페이지에 연결되었습니다.";
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      status.textContent = "어시스턴트를 불러오지 못했습니다. 계산기는 그대로 쓸 수 있습니다.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /** Replace the runtime's first bot message with this site's greeting. */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  /**
   * No action here needs a special dialog, so the runtime's own confirmation is used
   * for anything a partner site or a future action asks for.
   */
  static async review(items) {
    const confirmed = AssistantMount.defaultReview
      ? await AssistantMount.defaultReview(items)
      : window.confirm("이 동작을 실행할까요?");
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
    return confirmed;
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
