window.EventHub = class EventHub {
  constructor() {
    this._handlers = {};
    this._targetHandlers = new Map();
    this._dirtyEvents = new Set();
    this._pausedTargets = new Set();
    this._activeUpdateHandlers = [];
    this._updateDirty = false;
  }

  on(event, fn, target) {
    let handlers = this._handlers[event];
    if (handlers === undefined) {
      handlers = [];
      this._handlers[event] = handlers;
    }
    const entry = { fn, target, event, removed: false };
    handlers.push(entry);
    if (target !== undefined && target !== null) {
      let list = this._targetHandlers.get(target);
      if (list === undefined) {
        list = [];
        this._targetHandlers.set(target, list);
      }
      list.push(entry);
    }
    if (event === GAME_EVENT.UPDATE) this._updateDirty = true;
  }

  pauseUpdate(target) {
    if (!target || this._pausedTargets.has(target)) return;
    this._pausedTargets.add(target);
    this._updateDirty = true;
  }

  resumeUpdate(target) {
    if (!target || !this._pausedTargets.delete(target)) return;
    this._updateDirty = true;
  }

  offAll(target) {
    if (this._pausedTargets.delete(target)) {
      this._updateDirty = true;
    }
    const entries = this._targetHandlers.get(target);
    if (entries === undefined) return;
    this._targetHandlers.delete(target);
    for (let i = 0, len = entries.length; i < len; i++) {
      const entry = entries[i];
      if (entry.removed) continue;
      entry.removed = true;
      entry.fn = null;
      entry.target = null;
      const event = entry.event;
      this._dirtyEvents.add(event);
      if (event === GAME_EVENT.UPDATE) this._updateDirty = true;
    }
  }

  _compactEvent(event) {
    if (!this._dirtyEvents.delete(event)) return;
    const handlers = this._handlers[event];
    if (handlers === undefined) return;
    const compacted = [];
    for (let i = 0, len = handlers.length; i < len; i++) {
      const handler = handlers[i];
      if (!handler.removed) compacted.push(handler);
    }
    this._handlers[event] = compacted;
  }

  _rebuildActiveUpdates() {
    this._compactEvent(GAME_EVENT.UPDATE);
    const handlers = this._handlers[GAME_EVENT.UPDATE];
    const active = [];
    if (handlers !== undefined) {
      const paused = this._pausedTargets;
      for (let i = 0, len = handlers.length; i < len; i++) {
        const handler = handlers[i];
        if (!handler.removed && (!handler.target || !paused.has(handler.target))) {
          active.push(handler);
        }
      }
    }
    this._activeUpdateHandlers = active;
    this._updateDirty = false;
  }

  hasHandlers(event) {
    if (this._dirtyEvents.has(event)) this._compactEvent(event);
    const handlers = this._handlers[event];
    return handlers !== undefined && handlers.length > 0;
  }

  dispatch(event, args) {
    if (event === GAME_EVENT.UPDATE) {
      if (this._updateDirty) this._rebuildActiveUpdates();
      const handlers = this._activeUpdateHandlers;
      for (let i = 0, len = handlers.length; i < len; i++) {
        const handler = handlers[i];
        if (handler.removed || (handler.target && handler.target._inactive)) continue;
        handler.fn(args);
      }
      return;
    }
    if (this._dirtyEvents.has(event)) this._compactEvent(event);
    const handlers = this._handlers[event];
    if (handlers === undefined) return;
    for (let i = 0, len = handlers.length; i < len; i++) {
      const handler = handlers[i];
      if (handler.removed) continue;
      handler.fn(args);
    }
  }

  static dispatch(event, ...args) {
    EventHub.logic.dispatch(event, args);
    GameUI.dispatch(event, args);
  }

  static get stats() {
    // For debug/profiling purposes
    function countHandlers(eventHub) {
      for (const event of Array.from(eventHub._dirtyEvents)) {
        eventHub._compactEvent(event);
      }
      return Object.values(eventHub._handlers)
        .map(handlers => handlers.length)
        .sum();
    }
    const uiTotal = countHandlers(EventHub.ui);
    const logicTotal = countHandlers(EventHub.logic);
    const uiUpdate = EventHub.ui._handlers[GAME_EVENT.UPDATE]?.length ?? 0;
    return `UI(UPDATE/Total): ${uiUpdate}/${uiTotal}; ` +
      `Logic(Total): ${logicTotal}`;
  }
};

EventHub.logic = new EventHub();
EventHub.ui = new EventHub();

window.GAME_EVENT = {
  // Ticks
  GAME_TICK_BEFORE: "GAME_TICK_BEFORE",
  GAME_TICK_AFTER: "GAME_TICK_AFTER",
  REPLICANTI_TICK_BEFORE: "REPLICANTI_TICK_BEFORE",
  REPLICANTI_TICK_AFTER: "REPLICANTI_TICK_AFTER",

  // Resets
  DIMBOOST_BEFORE: "DIMBOOST_BEFORE",
  DIMBOOST_AFTER: "DIMBOOST_AFTER",
  CELESTIAL_DIMBOOST_BEFORE: "CELESTIAL_DIMBOOST_BEFORE",
  CELESTIAL_DIMBOOST_AFTER: "CELESTIAL_DIMBOOST_AFTER",
  GALAXY_RESET_BEFORE: "GALAXY_RESET_BEFORE",
  GALAXY_RESET_AFTER: "GALAXY_RESET_AFTER",
  CELESTIAL_GALAXY_RESET_BEFORE: "CELESTIAL_GALAXY_RESET_BEFORE",
  CELESTIAL_GALAXY_RESET_AFTER: "CELESTIAL_GALAXY_RESET_AFTER",
  SACRIFICE_RESET_BEFORE: "SACRIFICE_RESET_BEFORE",
  SACRIFICE_RESET_AFTER: "SACRIFICE_RESET_AFTER",
  BIG_CRUNCH_BEFORE: "BIG_CRUNCH_BEFORE",
  BIG_CRUNCH_AFTER: "BIG_CRUNCH_AFTER",
  CELESTIAL_CRUNCH_BEFORE: "CELESTIAL_CRUNCH_BEFORE",
  CELESTIAL_CRUNCH_AFTER: "CELESTIAL_CRUNCH_AFTER",
  ETERNITY_RESET_BEFORE: "ETERNITY_RESET_BEFORE",
  ETERNITY_RESET_AFTER: "ETERNITY_RESET_AFTER",
  CELESTIAL_ETERNITY_RESET_BEFORE: "CELESTIAL_ETERNITY_RESET_BEFORE",
  CELESTIAL_ETERNITY_RESET_AFTER: "CELESTIAL_ETERNITY_RESET_AFTER",
  REALITY_RESET_BEFORE: "REALITY_RESET_BEFORE",
  REALITY_RESET_AFTER: "REALITY_RESET_AFTER",
  SINGULARITY_RESET_BEFORE: "SINGULARITY_RESET_BEFORE",
  SINGULARITY_RESET_AFTER: "SINGULARITY_RESET_AFTER",
  DOOM_REALITY_BEFORE: "DOOM_REALITY_BEFORE",
  DOOM_REALITY_AFTER: "DOOM_REALITY_AFTER",
  ARMAGEDDON_BEFORE: "ARMAGEDDON_BEFORE",
  ARMAGEDDON_AFTER: "ARMAGEDDON_AFTER",
  ENDGAME_RESET_BEFORE: "ENDGAME_RESET_BEFORE",
  ENDGAME_RESET_AFTER: "ENDGAME_RESET_AFTER",
  CONDENSE_RESET_BEFORE: "CONDENSE_RESET_BEFORE",
  CONDENSE_RESET_AFTER: "CONDENSE_RESET_AFTER",
  SUPERNOVA_RESET_BEFORE: "SUPERNOVA_RESET_BEFORE",
  SUPERNOVA_RESET_AFTER: "SUPERNOVA_RESET_AFTER",

  // Glyphs
  GLYPHS_EQUIPPED_CHANGED: "GLYPHS_EQUIPPED_CHANGED",
  GLYPHS_CHANGED: "GLYPHS_CHANGED",
  GLYPH_SACRIFICED: "GLYPH_SACRIFICED",
  GLYPH_SET_SAVE_CHANGE: "GLYPH_SET_SAVE_CHANGE",
  GLYPH_VISUAL_CHANGE: "GLYPH_VISUAL_CHANGE",

  // Break Infinity
  BREAK_INFINITY: "BREAK_INFINITY",
  FIX_INFINITY: "FIX_INFINITY",

  // Other
  INFINITY_DIMENSION_UNLOCKED: "INFINITY_DIMENSION_UNLOCKED",
  INFINITY_CHALLENGE_COMPLETED: "INFINITY_CHALLENGE_COMPLETED",
  INFINITY_UPGRADE_BOUGHT: "INFINITY_UPGRADE_BOUGHT",
  INFINITY_UPGRADE_CHARGED: "INFINITY_UPGRADE_CHARGED",
  INFINITY_UPGRADES_DISCHARGED: "INFINITY_UPGRADES_DISCHARGED",
  ACHIEVEMENT_UNLOCKED: "ACHIEVEMENT_UNLOCKED",
  CHALLENGE_FAILED: "CHALLENGE_FAILED",
  REALITY_UPGRADE_BOUGHT: "REALITY_UPGRADE_BOUGHT",
  REALITY_UPGRADE_TEN_BOUGHT: "REALITY_UPGRADE_TEN_BOUGHT",
  PERK_BOUGHT: "PERK_BOUGHT",
  BLACK_HOLE_UNLOCKED: "BLACK_HOLE_UNLOCKED",
  BLACK_HOLE_UPGRADE_BOUGHT: "BLACK_HOLE_UPGRADE_BOUGHT",
  GAME_LOAD: "GAME_LOAD",
  OFFLINE_CURRENCY_GAINED: "OFFLINE_CURRENCY_GAINED",
  SAVE_CONVERTED_FROM_PREVIOUS_VERSION: "SAVE_CONVERTED_FROM_PREVIOUS_VERSION",
  REALITY_FIRST_UNLOCKED: "REALITY_FIRST_UNLOCKED",
  AUTOMATOR_TYPE_CHANGED: "AUTOMATOR_TYPE_CHANGED",
  AUTOMATOR_SAVE_CHANGED: "AUTOMATOR_SAVE_CHANGED",
  AUTOMATOR_CONSTANT_CHANGED: "AUTOMATOR_CONSTANT_CHANGED",
  PELLE_STRIKE_UNLOCKED: "PELLE_STRIKE_UNLOCKED",

  // Used by events to signify that they are triggered by a particular
  // event, not handled by the event hub
  ACHIEVEMENT_EVENT_OTHER: "ACHIEVEMENT_EVENT_OTHER",

  ENTER_PRESSED: "ENTER_PRESSED",
  ARROW_KEY_PRESSED: "ARROW_KEY_PRESSED",

  // UI Events
  UPDATE: "UPDATE",
  TAB_CHANGED: "TAB_CHANGED",
  CLOSE_MODAL: "CLOSE_MODAL",
};
