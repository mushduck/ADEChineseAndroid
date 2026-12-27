// 移动端长按连买（低侵入事件委托层）：
// 仅对明确白名单中的可重复购买按钮生效；已使用 upgradeLongPressMixin / v-repeating-click
// 或开关/标签/重置/研究树节点类按钮全部排除。正常短按不干预，只有真正触发过连点后
// 才吞掉松手时紧随的那一次合成 click，防止重复购买多扣一次。

const BUY_SELECTOR = [
  ".o-primary-btn--buy-dim",
  ".o-primary-btn--buy-id",
  ".o-primary-btn--buy-td",
  ".o-primary-btn--buy-cd",
  ".o-primary-btn--buy-dd",
  ".o-primary-btn--buy-tickspeed",
  ".o-primary-btn--buy-10",
  ".o-primary-btn--buy-max",
  ".o-primary-btn--new",
  ".o-dark-matter-dimension-button",
  ".o-dark-matter-dimension-ascend",
  ".c-tt-buy-button",
  ".c-es-buy-button",
  ".o-eternity-upgrade",
  ".o-ra-upgrade-btn",
  ".c-ra-pet-upgrade",
  ".o-celestial-btn"
].join(", ");

const EXCLUDE_SELF_SELECTOR = [
  ".o-dilation-upgrade",
  ".o-infinity-upgrade-btn",
  ".o-reality-upgrade-btn",
  ".o-imaginary-upgrade-btn",
  ".o-duality-upgrade-btn",
  ".o-endgame-upgrade-btn",
  ".o-pelle-upgrade",
  ".o-primary-btn--replicanti-upgrade",
  ".o-black-hole-upgrade-btn",
  ".o-break-eternity-upgrade-btn",
  ".o-compression-upgrade-btn",
  ".c-plus-minus-btn",
  ".o-primary-btn--option",
  ".o-primary-btn--subtab-option",
  ".o-tab-btn",
  ".o-subtab-btn",
  ".o-prestige-button",
  ".c-mobile-ts-btn-auto",
  ".l-tt-save-load-btn",
  ".l-es-save-load-btn",
  ".l--spoon-btn-group__little-spoon",
  "[disabled]",
  ".o-primary-btn--disabled",
  ".c-tt-buy-button--locked",
  ".c-es-buy-button--locked",
  ".o-eternity-upgrade--bought",
  ".o-eternity-upgrade--unavailable"
].join(", ");

const EXCLUDE_ANCESTOR_SELECTOR = [
  ".l-time-study-tree",
  ".l-endgame-mastery-tree",
  ".c-glyph-component",
  ".c-modal"
].join(", ");

const INITIAL_DELAY_MS = 500;
const REPEAT_INTERVAL_MS = 80;
const MOVE_THRESHOLD_PX = 12;
const SUPPRESS_WINDOW_MS = 120;

let initialized = false;

export function initMobileHoldRepeat() {
  if (initialized || typeof document === "undefined") return;
  initialized = true;

  let activeState = null;
  let suppressClick = null;

  function clearActive() {
    if (!activeState) return;
    if (activeState.delayTimer !== null) {
      clearTimeout(activeState.delayTimer);
    }
    if (activeState.repeatTimer !== null) {
      clearInterval(activeState.repeatTimer);
    }
    if (activeState.repeatCount > 0) {
      suppressClick = {
        target: activeState.btn,
        until: performance.now() + SUPPRESS_WINDOW_MS
      };
    }
    activeState = null;
  }

  function isButtonBlocked(btn) {
    if (!btn || !btn.isConnected || btn.disabled) return true;
    if (typeof ui !== "undefined" && ui.view?.modal?.current) return true;
    return btn.matches(EXCLUDE_SELF_SELECTOR);
  }

  document.addEventListener("pointerdown", e => {
    clearActive();
    if (e.pointerType === "mouse" || !e.isPrimary) return;
    const rawTarget = e.target;
    if (!(rawTarget instanceof Element)) return;
    if (rawTarget.closest("input, select, textarea")) return;
    if (rawTarget.closest(EXCLUDE_ANCESTOR_SELECTOR)) return;
    const btn = rawTarget.closest(BUY_SELECTOR);
    if (!btn || isButtonBlocked(btn)) return;

    const state = {
      pointerId: e.pointerId,
      btn,
      startX: e.clientX,
      startY: e.clientY,
      repeatCount: 0,
      delayTimer: null,
      repeatTimer: null
    };
    activeState = state;

    state.delayTimer = setTimeout(() => {
      state.delayTimer = null;
      if (activeState !== state || isButtonBlocked(state.btn)) {
        clearActive();
        return;
      }
      state.repeatCount += 1;
      state.btn.click();
      state.repeatTimer = setInterval(() => {
        if (activeState !== state || isButtonBlocked(state.btn)) {
          clearActive();
          return;
        }
        state.repeatCount += 1;
        state.btn.click();
      }, REPEAT_INTERVAL_MS);
    }, INITIAL_DELAY_MS);
  }, { passive: true });

  document.addEventListener("pointermove", e => {
    if (!activeState || e.pointerId !== activeState.pointerId) return;
    const dist = Math.hypot(e.clientX - activeState.startX, e.clientY - activeState.startY);
    if (dist >= MOVE_THRESHOLD_PX) {
      clearActive();
    }
  }, { passive: true });

  document.addEventListener("pointerup", e => {
    if (activeState && e.pointerId === activeState.pointerId) {
      clearActive();
    }
  }, { passive: true });

  document.addEventListener("pointercancel", e => {
    if (activeState && e.pointerId === activeState.pointerId) {
      clearActive();
    }
  }, { passive: true });

  document.addEventListener("scroll", () => {
    if (activeState) clearActive();
  }, { capture: true, passive: true });

  window.addEventListener("blur", () => {
    if (activeState) clearActive();
  });

  document.addEventListener("click", e => {
    if (!suppressClick || !e.isTrusted) return;
    const now = performance.now();
    const { target, until } = suppressClick;
    if (now > until) {
      suppressClick = null;
      return;
    }
    if (target && (e.target === target || target.contains(e.target))) {
      e.preventDefault();
      e.stopImmediatePropagation();
      suppressClick = null;
    }
  }, true);
}
