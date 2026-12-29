import VTooltip from "v-tooltip";

import { DEV } from "@/env";

import { useLongPress, useRepeatingClick } from "./longpress";
import { notify } from "./notify";
import { state } from "./ui.init";

import GameUIComponent from "@/components/GameUIComponent";

const DEFAULT_UPDATE_PERIODS = {
  ModernTabButton: 4, ModernSidebar: 4, NewsTicker: 4,
  MobileToolbar: 6, MobileNavDrawer: 6, MobileBottomNav: 6, MobileUpgradeNotification: 6,
  HeaderBlackHole: 4, HeaderBlackHoleStatusText: 4,
  HeaderChallengeDisplay: 4, HeaderChallengeEffects: 4,
  HeaderTickspeedInfo: 3, GameSpeedDisplay: 3,
  PerkPointLabel: 4,
  TimeStudyButton: 4, TimeStudySaveLoadButton: 6, DilationTimeStudy: 4,
  EndgameMasteryButton: 4, EffectDisplay: 4, DescriptionDisplay: 4,
  RealityUpgradeButton: 4, ImaginaryUpgradeButton: 4, DualityUpgradeButton: 4, EndgameUpgradeButton: 4,
  CelestialNavigationTab: 6, NodeOverlay: 6,
  TeresaTab: 4, PerkShopUpgradeButton: 4,
  EffarigTab: 4, EffarigUnlockButton: 4,
  EnslavedTab: 4,
  VTab: 4, VUpgradeButton: 4,
  RaTab: 4, RaPet: 4, RaPetLevelBar: 4, RaUpgradeIcon: 8,
  LaitelaTab: 4, LaitelaRunButton: 4, DarkMatterDimensionRow: 3, SingularityPane: 4,
  SingularityMilestonePane: 6, SingularityMilestoneComponent: 8,
  LaitelaAutobuyerPane: 4, HadronsPane: 4,
  PelleTab: 4, PelleUpgradePanel: 4, PelleUpgrade: 4, PelleRift: 4, PelleRiftBar: 4,
  PelleDestructionTab: 6, PelleDestructionUpgrade: 6, PelleAchievementUpgrade: 6,
  PelleRealityUpgrade: 6, PelleImaginaryUpgrade: 6, PelleCelestialUpgrade: 6,
  PellePerkUpgrade: 6, PelleAlchemyUpgrade: 6, PelleStrikeUpgrade: 6,
  AlphaTab: 4, SlabdrillTab: 4, SlabdrillStrike: 6,
  GlyphsTab: 4, EquippedGlyphs: 4, GlyphInventory: 4, GlyphComponent: 6,
  GlyphSetPreview: 8, GlyphSetName: 8,
  CurrentGlyphEffects: 4, SacrificedGlyphs: 4, RealityReminder: 6, GlyphPeek: 4,
  NormalAchievementsTab: 6, NormalAchievementRow: 8, NormalAchievement: 8,
  SecretAchievementTab: 6, SecretAchievementRow: 8, SecretAchievement: 8
};

Vue.mixin({
  computed: {
    $viewModel() {
      return state.view;
    }
  },
  created() {
    // Only wrap computed watchers for components whose options actually call $recompute
    const watchers = this._computedWatchers;
    if (watchers && needsRecompute(this.$options)) {
      const recomputed = Object.create(null);
      for (const key in watchers) makeRecomputable(watchers[key], key, recomputed);

      this.$recompute = key => recomputed[key] = !recomputed[key];
      Vue.observable(recomputed);
    }

    if (this.update) {
      const tag = this.$options && this.$options.name;
      const period = this.updateEveryTick ? 1 : ((tag && DEFAULT_UPDATE_PERIODS[tag]) || 1);
      if (period <= 1) {
        this.on$(GAME_EVENT.UPDATE, () => this.update());
      } else {
        const phase = (this._uid || 0) % period;
        let ran = false;
        this.on$(GAME_EVENT.UPDATE, () => {
          if (ran && (GameUI._uiTick + phase) % period !== 0) return;
          ran = true;
          this.update();
        });
      }
      if (GameUI.initialized) {
        this.update();
      }
    }
  },
  deactivated() {
    EventHub.ui.pauseUpdate(this);
  },
  activated() {
    EventHub.ui.resumeUpdate(this);
    if (this.update && GameUI.initialized) {
      this.update();
    }
  },
  destroyed() {
    EventHub.ui.offAll(this);
  },
  methods: {
    emitClick() {
      this.$emit("click");
    },
    emitInput(val) {
      this.$emit("input", val);
    },
    emitClose() {
      this.$emit("close");
    },
    on$(event, fn) {
      EventHub.ui.on(event, fn, this);
    },
    _defaultUpdateGate() {
      if (this.updateEveryTick) return true;
      const tag = this.$options && this.$options.name;
      const period = (tag && DEFAULT_UPDATE_PERIODS[tag]) || 1;
      if (period <= 1) return true;
      if (this._gatePhase === undefined) this._gatePhase = (this._uid || 0) % period;
      if ((GameUI._uiTick + this._gatePhase) % period !== 0 && this._gateRan) return false;
      this._gateRan = true;
      return true;
    },
    format(value, places, placesUnder1000) {
      return format(value, places, placesUnder1000);
    },
    formatInt(value) {
      return formatInt(value);
    },
    formatPercents(value, places) {
      return formatPercents(value, places);
    },
    formatDecimalPercents(value, places) {
      return formatDecimalPercents(value, places);
    },
    formatRarity(value) {
      return formatRarity(value);
    },
    formatX(value, places, placesUnder1000) {
      return formatX(value, places, placesUnder1000);
    },
    formatPow(value, places, placesUnder1000) {
      return formatPow(value, places, placesUnder1000);
    },
    formatPostBreak(value, places, placesUnder1000) {
      return formatPostBreak(value, places, placesUnder1000);
    },
    formatHybridSmall(value, places, placesUnder1000) {
      return formatHybridSmall(value, places, placesUnder1000);
    },
    formatHybridLarge(value, places, placesUnder1000) {
      return formatHybridLarge(value, places, placesUnder1000);
    },
    formatDimboostParts(value, places, placesUnder1000) {
      return formatDimboostParts(value, places, placesUnder1000);
    },
    formatHybridFloat(value, places) {
      return formatHybridFloat(value, places);
    },
    pluralize,
    quantify,
    quantifyInt,
    quantifyHybridSmall,
    quantifyHybridLarge
  }
});

// This function is also from the fiddle above
function makeRecomputable(watcher, key, recomputed) {
  const original = watcher.getter;
  recomputed[key] = true;

  // eslint-disable-next-line no-sequences
  watcher.getter = vm => (recomputed[key], original.call(vm, vm));
}

const ReactivityComplainer = {
  complain() {
    this.checkReactivity(player, "player");
  },
  checkReactivity(obj, path) {
    if (obj === undefined || obj === null) {
      return;
    }
    // If you are not a developer just ignore it. I guess it's used to tell devs there may be lagging when pressing buttons
    if (obj.__ob__ !== undefined && player.DEV) throw new Error(`Boi you fukked up - ${path} became REACTIVE (oh shite)`);
    for (const key in obj) {
      if (!Object.prototype.hasOwnProperty.call(obj, key)) continue;
      const prop = obj[key];
      if (typeof prop === "object") {
        this.checkReactivity(prop, `${path}.${key}`);
      }
    }
  }
};

const recomputeFlagCache = new WeakMap();
function needsRecompute(options) {
  if (!options) return false;
  if (recomputeFlagCache.has(options)) return recomputeFlagCache.get(options);
  let needed = false;
  const checkMap = obj => {
    if (!obj || needed) return;
    for (const k in obj) {
      const v = obj[k];
      const fn = typeof v === "function" ? v : (v && typeof v.handler === "function" ? v.handler : null);
      if (fn && Function.prototype.toString.call(fn).includes("$recompute")) {
        needed = true;
        return;
      }
    }
  };
  checkMap(options.methods);
  checkMap(options.watch);
  if (!needed && typeof options.created === "function" &&
    Function.prototype.toString.call(options.created).includes("$recompute")) {
    needed = true;
  } else if (!needed && Array.isArray(options.created)) {
    for (let i = 0; i < options.created.length; i++) {
      if (Function.prototype.toString.call(options.created[i]).includes("$recompute")) {
        needed = true;
        break;
      }
    }
  }
  recomputeFlagCache.set(options, needed);
  return needed;
}

export const GameUI = {
  notify,
  _uiTick: 0,
  events: [],
  flushPromise: undefined,
  _flushRafId: undefined,
  _boundFlushEvents: undefined,
  initialized: false,
  globalClickListener: null,
  touchDevice: ("ontouchstart" in window ||
    window.navigator.maxTouchPoints > 0 || window.navigator.msMaxTouchPoints > 0 ||
    (window.DocumentTouch && document instanceof DocumentTouch)),
  dispatch(event, args) {
    if (this.suppressUpdates && event !== GAME_EVENT.GAME_LOAD) return;
    if (event !== GAME_EVENT.UPDATE) {
      if (!EventHub.ui.hasHandlers(event)) return;
      const index = this.events.findIndex(e => e[0] === event);
      if (index !== -1) {
        this.events.splice(index, 1);
      }
      this.events.push([event, args]);
    }
    if (this.suppressUpdates) return;
    const useRaf = event !== GAME_EVENT.GAME_LOAD &&
      typeof requestAnimationFrame === "function" &&
      document.visibilityState !== "hidden";
    if (useRaf) {
      if (this.flushPromise || this._flushRafId !== undefined) return;
      this._flushRafId = requestAnimationFrame(() => {
        this._flushRafId = undefined;
        this.flushEvents();
      });
      return;
    }
    if (this._flushRafId !== undefined) {
      cancelAnimationFrame(this._flushRafId);
      this._flushRafId = undefined;
    }
    if (this.flushPromise) return;
    if (!this._boundFlushEvents) this._boundFlushEvents = this.flushEvents.bind(this);
    this.flushPromise = Promise.resolve()
      .then(this._boundFlushEvents);
  },
  flushEvents() {
    this.flushPromise = undefined;
    this._flushRafId = undefined;
    if (this.suppressUpdates) return;
    const queuedEvents = this.events;
    this.events = [];
    if (DEV) {
      if (PerformanceStats.isOn && PerformanceStats.currentBlocks.length > 0) {
        Vue.nextTick(() => PerformanceStats.start("Vue Render"));
        PerformanceStats.start("Vue Update");
      }
    }
    for (let i = 0; i < queuedEvents.length; i++) {
      EventHub.ui.dispatch(queuedEvents[i][0], queuedEvents[i][1]);
    }
    this._uiTick++;
    EventHub.ui.dispatch(GAME_EVENT.UPDATE);
    if (DEV) {
      
      if (PerformanceStats.isOn && PerformanceStats.currentBlocks.length > 0) {
        PerformanceStats.end();
        Vue.nextTick(() => {
          PerformanceStats.end("Vue Render");
          PerformanceStats.end("Frame Time");
          PerformanceStats.render();
        });
      }
    }
  },
  suppressUpdates: false,
  update() {
    if (this.suppressUpdates) return;
    this.dispatch(GAME_EVENT.UPDATE);
  }
};

export const UIID = (function() {
  let id = 0;
  return { next: () => id++ };
}());

Vue.use(VTooltip);
VTooltip.options.defaultClass = "general-tooltip";
VTooltip.options.popover.defaultBaseClass = "general-tooltip";
VTooltip.options.defaultTemplate =
  '<div role="tooltip"><div class="tooltip-arrow"></div><div class="tooltip-inner"></div></div>';

(function() {
  const methodStrategy = Vue.config.optionMergeStrategies.methods;
  // eslint-disable-next-line max-params
  Vue.config.optionMergeStrategies.methods = (parentVal, childVal, vm, key) => {
    const result = methodStrategy(parentVal, childVal, vm, key);
    const hasUpdate = val => val && val.update;
    if (!hasUpdate(parentVal) || !hasUpdate(childVal)) return result;
    result.update = function() {
      parentVal.update.call(this);
      childVal.update.call(this);
    };
    return result;
  };
}());

useLongPress(Vue);
useRepeatingClick(Vue);

Vue.config.errorHandler = (err, vm, info) => {
  // eslint-disable-next-line no-console
  console.error("[Vue error]", err, info);
  if (window.GlobalErrorHandler) {
    GlobalErrorHandler.onerror(err);
  }
};

export const ui = new Vue({
  el: "#ui",
  components: {
    GameUIComponent
  },
  data: state,
  computed: {
    notation() {
      return Notations.find(this.notationName);
    },
    lnotation() {
      return LNotations.find(this.lnotationName);
    },
    currentGlyphTooltip() {
      return this.view.tabs.reality.currentGlyphTooltip;
    },
    scrollWindow() {
      return this.view.scrollWindow;
    },
    newUI() {
      return this.view.newUI;
    },
  },
  watch: {
    currentGlyphTooltip(newVal) {
      clearTimeout(GameUI._tooltipClickTimer);
      if (GameUI.globalClickListener) {
        document.removeEventListener("click", GameUI.globalClickListener);
        GameUI.globalClickListener = null;
      }
      if (newVal !== -1) {
        GameUI.globalClickListener = ev => {
          if (ev?.target?.closest?.(".l-glyph-component, .c-glyph-tooltip")) return;
          this.view.tabs.reality.currentGlyphTooltip = -1;
          document.removeEventListener("click", GameUI.globalClickListener);
          GameUI.globalClickListener = null;
        };
        GameUI._tooltipClickTimer = setTimeout(() => {
          if (this.view.tabs.reality.currentGlyphTooltip !== -1 && GameUI.globalClickListener) {
            document.addEventListener("click", GameUI.globalClickListener);
          }
        }, 0);
      }
    },
    scrollWindow(newVal, oldVal) {
      if (newVal !== 0 && oldVal === 0) {
        this.scroll(Date.now());
      }
    },
  },
  methods: {
    scroll(t) {
      const now = Date.now();
      if (this.view.scrollWindow) {
        window.scrollBy(0, this.view.scrollWindow * (now - t) / 2);
        setTimeout(() => this.scroll(now), 20);
      }
    }
  },
  render: h => h(GameUIComponent)
});

