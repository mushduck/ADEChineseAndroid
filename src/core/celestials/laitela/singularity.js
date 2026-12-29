import { GameMechanicState } from "../../game-mechanics";

import { deepmergeAll } from "@/utility/deepmerge";

let _smEffectEpoch = 0;
let _logSingS = 0;
let _logSingL = -1;
let _logSingM = -1;
let _logSingVal = DC.D0;

function getLog10Singularities() {
  const s = Currency.singularities.value;
  if (_logSingS === s.sign && _logSingL === s.layer && _logSingM === s.mag) {
    return _logSingVal;
  }
  _logSingVal = Decimal.log10(s.max(1));
  _logSingS = s.sign;
  _logSingL = s.layer;
  _logSingM = s.mag;
  return _logSingVal;
}

class SingularityMilestoneState extends GameMechanicState {
  constructor(config) {
    const effect = config.effect;
    const isPureByCompletions = effect.length > 0 && config.description !== "基于莱特拉内禁用维度数量的暗能量倍率";
    const configCopy = deepmergeAll([{}, config]);
    configCopy.effect = () => {
      const comp = this.completions;
      if (isPureByCompletions) {
        if (this._evValid && this._evCSign === comp.sign && this._evCLayer === comp.layer && this._evCMag === comp.mag) {
          return this._evCache;
        }
        const val = effect(comp);
        this._evValid = true;
        this._evCSign = comp.sign;
        this._evCLayer = comp.layer;
        this._evCMag = comp.mag;
        this._evCache = val;
        return val;
      }
      const tick = Lazy._tickCounter;
      const epoch = _smEffectEpoch;
      if (this._evValid && this._evTick === tick && this._evEpoch === epoch &&
        this._evCSign === comp.sign && this._evCLayer === comp.layer && this._evCMag === comp.mag) {
        return this._evCache;
      }
      const val = effect(comp);
      this._evValid = true;
      this._evTick = tick;
      this._evEpoch = epoch;
      this._evCSign = comp.sign;
      this._evCLayer = comp.layer;
      this._evCMag = comp.mag;
      this._evCache = val;
      return val;
    };
    super(configCopy);
    this._rawEffect = effect;
    this._isUnique = config.repeat.eq(0);
    this._requiresUnl2 = config.start.gt(DC.E1000);
    this._logStart = this._isUnique ? null : Decimal.log10(config.start);
    this._logRepeat = this._isUnique ? null : Decimal.log10(config.repeat);
  }

  get start() {
    return this.config.start;
  }

  get repeat() {
    return this.config.repeat;
  }

  get limit() {
    return this.config.limit;
  }

  get isUnique() {
    return this._isUnique;
  }

  get isUnlocked() {
    if (this._requiresUnl2 && !ResurgenceUpgrade.unl2.isBought) return false;
    const s = Currency.singularities.value;
    if (this._unlCache !== undefined && this._unlSign === s.sign && this._unlLayer === s.layer && this._unlMag === s.mag) {
      return this._unlCache;
    }
    const res = s.gte(this.start);
    this._unlSign = s.sign;
    this._unlLayer = s.layer;
    this._unlMag = s.mag;
    this._unlCache = res;
    return res;
  }

  get increaseThreshold() {
    return this.config.increaseThreshold;
  }

  get majorIncreaseThreshold() {
    return this.config.majorIncreaseThreshold;
  }

  nerfCompletions(completions) {
    const softcap = this.increaseThreshold;
    const bigSoftcap = this.majorIncreaseThreshold;
    if (!softcap || (completions.lt(softcap))) return completions;
    if (!bigSoftcap || ((completions.sub(softcap)).div(3).add(softcap).lt(bigSoftcap))) return (completions.sub(softcap)).div(3).add(softcap);
    return ((completions.sub(softcap)).div(3).add(softcap).sub(bigSoftcap)).cbrt().add(bigSoftcap);
  }

  unnerfCompletions(completions) {
    const softcap = this.increaseThreshold;
    const bigSoftcap = this.majorIncreaseThreshold;
    if (!softcap || (completions.lt(softcap))) return completions;
    if (!bigSoftcap || ((completions.sub(softcap)).mul(3).add(softcap).lt(bigSoftcap))) return (completions.sub(softcap)).mul(3).add(softcap);
    return ((completions.sub(bigSoftcap)).cube().add(bigSoftcap).sub(softcap)).mul(3).add(softcap);
  }

  get previousGoal() {
    if (this.isUnique) return new Decimal(1);
    if (!this.isUnlocked) return new Decimal(0);
    return Decimal.pow(this.repeat, this.unnerfCompletions(this.completions).sub(1)).times(this.start);
  }

  get nextGoal() {
    if (this.isUnique) return new Decimal(this.start);
    return Decimal.pow(this.repeat, this.unnerfCompletions(this.completions.plus(1)).sub(1)).times(this.start);
  }

  get rawCompletions() {
    if (this._isUnique) return this.isUnlocked ? DC.D1 : DC.D0;
    if (!this.isUnlocked) return DC.D0;
    return getLog10Singularities().sub(this._logStart).div(this._logRepeat).add(1);
  }

  get completions() {
    const unl = this.isUnlocked;
    if (this._isUnique) return unl ? DC.D1 : DC.D0;
    if (!unl) return DC.D0;
    const s = Currency.singularities.value;
    if (this._compCache &&
      this._compSign === s.sign && this._compLayer === s.layer && this._compMag === s.mag) {
      return this._compCache;
    }
    const res = Decimal.min(Decimal.floor(this.nerfCompletions(this.rawCompletions)), this.limit);
    this._compSign = s.sign;
    this._compLayer = s.layer;
    this._compMag = s.mag;
    if (!this._compCache ||
      this._compCache.sign !== res.sign || this._compCache.layer !== res.layer || this._compCache.mag !== res.mag) {
      this._compCache = res;
    }
    return this._compCache;
  }

  get remainingSingularities() {
    return this.nextGoal.sub(Currency.singularities.value);
  }

  get progressToNext() {
    const prog = (Currency.singularities.value.sub(this.previousGoal)).div(this.nextGoal);
    return formatDecimalPercents(Decimal.clampMax(prog, 1));
  }

  get isMaxed() {
    return (this.isUnique && this.isUnlocked) || (this.completions.gte(this.limit));
  }

  get effectDisplay() {
    if (Decimal.isFinite(this.effectValue)) return this.config.effectFormat(this.effectValue);
    return "N/A";
  }

  get nextEffectDisplay() {
    return this.config.effectFormat(this._rawEffect(this.completions.add(1)));
  }

  get description() {
    return typeof this.config.description === "function" ? this.config.description() : this.config.description;
  }

  get canBeApplied() {
    if (player.disablePostReality || player.universes.current === 2) return false;
    if (!this.isUnlocked) return false;
    return !Pelle.isDoomed || PelleDestructionUpgrade.singularityMilestones.canBeApplied;
  }
}

export const SingularityMilestone = mapGameDataToObject(
  GameDatabase.celestials.singularityMilestones,
  config => new SingularityMilestoneState(config)
);

export const SingularityMilestones = {
  invalidateEffectCache() {
    _smEffectEpoch++;
  },
  get all() {
    if (player.celestials.pelle.resurgenceUpgrades.has("unl2")) return SingularityMilestone.all;
    if (!this._preUnl2All) {
      this._preUnl2All = SingularityMilestone.all.filter(m => m.start.lte(DC.E1000));
    }
    return this._preUnl2All;
  },
  lastNotified: player.celestials.laitela.lastCheckedMilestones,

  get sorted() {
    return this.all.sort((a, b) => Decimal.compare(a.remainingSingularities, b.remainingSingularities));
  },

  sortedForCompletions(moveNewToTop) {
    const options = player.celestials.laitela.singularitySorting;

    // Sorting functions for singularity milestones, values are generally around 0 to 2ish. Should generally attempt
    // to return unique values for all milestones for the sake of stable sorting
    let sortFn;
    switch (options.sortResource) {
      case SINGULARITY_MILESTONE_SORT.SINGULARITIES_TO_NEXT:
        sortFn = m => {
          // If it's maxed, we order based on the final goal value - higher goals are sorted later
          if (m.isMaxed) return new Decimal(Decimal.log10((m.isUnique ? m.nextGoal : m.previousGoal).max(1))).div(1000).add(1);
          return new Decimal(Decimal.log10(m.remainingSingularities.max(1))).div(100);
        };
        break;
      case SINGULARITY_MILESTONE_SORT.CURRENT_COMPLETIONS:
        // Also counts partial completion on the current step
        sortFn = m => {
          // For never-completed repeatable milestones, this is zero and will cause NaN bugs if we don't set it to 1
          const prev = Decimal.clampMin(m.previousGoal, 1);
          const denom = Decimal.log10(m.nextGoal.div(prev).max(1));
          const part = denom.lte(0)
            ? DC.D0
            : Decimal.clamp(Decimal.log10(Currency.singularities.value.div(prev).max(1)).div(denom), 0, 1);
          return m.completions.add(part).div(20);
        };
        break;
      case SINGULARITY_MILESTONE_SORT.PERCENT_COMPLETIONS:
        // Orders infinite milestones based on completion count, putting them after all limited ones even if
        // they're completed
        sortFn = m => {
          const limit = Number.isFinite(m.limit) ? m.limit : 100;
          const prev = Decimal.clampMin(m.previousGoal, 1);
          const denom = Decimal.log10(m.nextGoal.div(prev).max(1));
          const currComp = denom.lte(0)
            ? DC.D0
            : Decimal.clamp(Decimal.log10(Currency.singularities.value.div(prev).max(1)).div(denom), 0, 1);
          return Decimal.clampMax((m.completions.add(currComp)).div(limit), 1).add(Number.isFinite(m.limit) ? 0 : 1);
        };
        break;
      case SINGULARITY_MILESTONE_SORT.FINAL_COMPLETION:
        // Sorts infinite milestones as if they end at 50 steps; for any given number of completions, this
        // treats infinite milestones with larger steps as if they complete at a higher value
        sortFn = m => {
          const limit = Number.isFinite(m.limit) ? m.limit : 50;
          return new Decimal(Decimal.log10(m.config.start.times(Decimal.pow(m.config.repeat, limit - 1)))).div(100);
        };
        break;
      case SINGULARITY_MILESTONE_SORT.MOST_RECENT:
        sortFn = m => {
          if (!m.isUnlocked) return new Decimal(Decimal.log10(m.start)).div(1000).add(1);
          // For unique milestones, previousGoal is actually 1 and nextGoal contains the completion amount
          return new Decimal(Decimal.log10(m.isUnique ? m.nextGoal : m.previousGoal)).div(100);
        };
        break;
      default:
        throw new Error("Unrecognized Singularity Milestone sorting option (order)");
    }

    // Shift the fully completed milestones to the front or back with a constant offset which should be larger
    // than the value that the sort function should ever evaluate to
    let completedVal;
    switch (options.showCompleted) {
      case COMPLETED_MILESTONES.FIRST:
        completedVal = 10;
        break;
      case COMPLETED_MILESTONES.LAST:
        completedVal = -10;
        break;
      case COMPLETED_MILESTONES.IGNORED:
        completedVal = 0;
        break;
      default:
        throw new Error("Unrecognized Singularity Milestone sorting option (completed milestones)");
    }

    // Compose the functions together; possibly reverse the final order and bring new milestones to the top
    const isNew = m => ((m.previousGoal.gt(player.celestials.laitela.lastCheckedMilestones) && moveNewToTop) ? 20 : 0);
    const compFn = m => Decimal.add(options.sortOrder ? sortFn(m).neg() : sortFn(m), isNew(m) + (m.isMaxed ? completedVal : 0));
    const entries = this.sorted.map(m => ({ m, v: compFn(m) }));
    entries.sort((a, b) => Decimal.compare(a.v, b.v));
    return entries.map(e => e.m);
  },

  get nextMilestoneGroup() {
    const s = Currency.singularities.value;
    const opts = player.celestials.laitela.singularitySorting;
    const unl2 = player.celestials.pelle.resurgenceUpgrades.has("unl2");
    const last = player.celestials.laitela.lastCheckedMilestones;
    const lastKey = `${last.sign}|${last.layer}|${last.mag}`;
    if (this._nmgCache &&
      this._nmgSign === s.sign && this._nmgLayer === s.layer && this._nmgMag === s.mag &&
      this._nmgSort === opts.sortResource && this._nmgShow === opts.showCompleted &&
      this._nmgOrder === opts.sortOrder && this._nmgUnl2 === unl2 && this._nmgLast === lastKey) {
      return this._nmgCache;
    }
    const res = this.sortedForCompletions(false).filter(m => !m.isMaxed).slice(0, 6);
    this._nmgSign = s.sign;
    this._nmgLayer = s.layer;
    this._nmgMag = s.mag;
    this._nmgSort = opts.sortResource;
    this._nmgShow = opts.showCompleted;
    this._nmgOrder = opts.sortOrder;
    this._nmgUnl2 = unl2;
    this._nmgLast = lastKey;
    this._nmgCache = res;
    return res;
  },

  get unseenMilestones() {
    const laitela = player.celestials.laitela;
    if (laitela.lastCheckedMilestones.gte(MAX_SINGULARITY_MILESTONE_THRESHOLD)) return [];
    return SingularityMilestoneThresholds
      .filter(s => laitela.lastCheckedMilestones.lt(s) && Currency.singularities.gte(s));
  },

  get unnotifiedMilestones() {
    const last = this.lastNotified;
    if (Decimal.gte(last, MAX_SINGULARITY_MILESTONE_THRESHOLD)) return [];
    return SingularityMilestoneThresholds.filter(s => s.gt(last) && Currency.singularities.gte(s));
  }
};

// Sorted list of all the values where a singularity milestone exists, used for "new milestone" styling
const SingularityMilestoneThresholds = (function() {
  return SingularityMilestones.all
    .map(m => Array.range(0, Math.min(50, m.limit))
      .filter(r => !m.increaseThreshold || new Decimal(r).lte(m.increaseThreshold) ||
        (new Decimal(r).gt(m.increaseThreshold) && ((new Decimal(r).sub(m.increaseThreshold)).toNumber() % 3) === 2))
      .map(r => m.start.times(Decimal.pow(m.repeat, r))))
    .flat(Infinity)
    .filter(n => new Decimal(n).lt(1e100))
    .sort((a, b) => Decimal.compare(new Decimal(a), new Decimal(b)));
}());

const MAX_SINGULARITY_MILESTONE_THRESHOLD = SingularityMilestoneThresholds.length > 0
  ? SingularityMilestoneThresholds[SingularityMilestoneThresholds.length - 1]
  : DC.D0;

export const Singularity = {
  _cacheTick: -1,
  _capCache: null,
  _gainPerStepCache: null,
  _gainsCache: null,
  _timePerCache: null,
  _timeUntilCache: null,
  _timeDelayCache: null,

  _checkCache() {
    const tick = Lazy._tickCounter;
    if (this._cacheTick !== tick) {
      this.invalidateCache();
      this._cacheTick = tick;
    }
  },

  invalidateCache() {
    this._capCache = null;
    this._gainPerStepCache = null;
    this._gainsCache = null;
    this._timePerCache = null;
    this._timeUntilCache = null;
    this._timeDelayCache = null;
  },

  get cap() {
    this._checkCache();
    if (this._capCache !== null) return this._capCache;
    this._capCache = Decimal.pow(10, player.celestials.laitela.singularityCapIncreases).times(200);
    return this._capCache;
  },

  get gainPerCapIncrease() {
    this._checkCache();
    if (this._gainPerStepCache !== null) return this._gainPerStepCache;
    this._gainPerStepCache = SingularityMilestone.improvedSingularityCap.effectOrDefault(new Decimal(11)).plusEffectsOf(
      EndgameMastery(161), SingularityMilestone.singCostStepIncrease);
    return this._gainPerStepCache;
  },

  get singularitiesGained() {
    this._checkCache();
    if (this._gainsCache !== null) return this._gainsCache;
    const entropicCondensing = (EndgameMastery(131).isBought && !player.disablePostReality)
      ? Decimal.pow(new Decimal(ImaginaryUpgrade(10).effectOrDefault(1)).add(1), Decimal.max(new Decimal(ImaginaryUpgrade(10).effectOrDefault(1)), 1))
      : new Decimal(ImaginaryUpgrade(10).effectOrDefault(0)).add(1);
    this._gainsCache = Decimal.floor(Decimal.pow(this.gainPerCapIncrease, player.celestials.laitela.singularityCapIncreases).times(
      SingularityMilestone.singularityMult.effectOrDefault(new Decimal(1)).times(entropicCondensing).times(
      DualityUpgrade(10).effectOrDefault(1)))).times(Hadrons.singularityMultiplier).powEffectsOf(
      SingularityMilestone.divinitySingPower, SingularityMilestone.hadronEffect1Improvement, Achievement(277)).pow(
      DivinityMilestone.powerBurst.isReached ? player.records.bestEndgame.galaxies.max(10).log10().log10().sub(4).max(0).div(5).add(1).pow(3) : 1).pow(
      DivinityMilestone.serpentPower.isReached ? 2 : 1);
    return this._gainsCache;
  },

  // Time (in seconds) to go from 0 DE to the condensing requirement
  get timePerCondense() {
    this._checkCache();
    if (this._timePerCache !== null) return this._timePerCache;
    const prod = Currency.darkEnergy.productionPerSecond;
    this._timePerCache = prod.lte(0) ? Decimal.dInf : this.cap.div(prod);
    return this._timePerCache;
  },

  // Time (in seconds) to reach the condensing requirement from *current* DE
  get timeUntilCap() {
    this._checkCache();
    if (this._timeUntilCache !== null) return this._timeUntilCache;
    const prod = Currency.darkEnergy.productionPerSecond;
    this._timeUntilCache = prod.lte(0)
      ? (this.cap.lte(Currency.darkEnergy.value) ? DC.D0 : Decimal.dInf)
      : (this.cap.sub(Currency.darkEnergy.value)).div(prod);
    return this._timeUntilCache;
  },

  // Total additional time auto-condense will wait after reaching the condensing requirement
  get timeDelayFromAuto() {
    this._checkCache();
    if (this._timeDelayCache !== null) return this._timeDelayCache;
    const autoMult = SingularityMilestone.autoCondense.effectOrDefault(Infinity) - 1;
    this._timeDelayCache = !Number.isFinite(autoMult)
      ? Decimal.dInf
      : (autoMult <= 0 ? DC.D0 : this.timePerCondense.times(autoMult));
    return this._timeDelayCache;
  },

  get capIsReached() {
    return DivinityMilestone.hadronEmpowerment.isReached ? true : Currency.darkEnergy.gte(this.cap);
  },

  increaseCap() {
    if (player.celestials.laitela.singularityCapIncreases.gt(5e11)) {
      player.celestials.laitela.singularityCapIncreases = player.celestials.laitela.singularityCapIncreases
        .add(Decimal.pow10(new Decimal(player.celestials.laitela.singularityCapIncreases.log(10)).sub(10).floor()));
    }
    player.celestials.laitela.singularityCapIncreases = player.celestials.laitela.singularityCapIncreases.add(1);
    this.invalidateCache();
  },

  decreaseCap() {
    if (player.celestials.laitela.singularityCapIncreases.eq(0)) return;
    if (player.celestials.laitela.singularityCapIncreases.gt(5e11)) {
      player.celestials.laitela.singularityCapIncreases = player.celestials.laitela.singularityCapIncreases
        .sub(Decimal.pow10(new Decimal(player.celestials.laitela.singularityCapIncreases.log(10)).sub(10).floor()));
    }
    player.celestials.laitela.singularityCapIncreases = player.celestials.laitela.singularityCapIncreases.sub(1);
    this.invalidateCache();
  },

  perform() {
    if (!this.capIsReached || (Pelle.isDoomed && !PelleDestructionUpgrade.singularityMilestones.canBeApplied)) return;

    EventHub.dispatch(GAME_EVENT.SINGULARITY_RESET_BEFORE);

    if (!DivinityMilestone.hadronEmpowerment.isReached) Currency.darkEnergy.reset();
    Currency.singularities.add(this.singularitiesGained);

    /*for (const quote of Laitela.quotes.all) {
      if (quote.requirement) {
        quote.show();
      }
    }*/

    this.invalidateCache();
    EventHub.dispatch(GAME_EVENT.SINGULARITY_RESET_AFTER);
  }
};

EventHub.logic.on(GAME_EVENT.GAME_LOAD, () => {
  SingularityMilestones.lastNotified = Currency.singularities.value;
  SingularityMilestones._nmgCache = null;
  SingularityMilestones.invalidateEffectCache();
  Singularity.invalidateCache();
});

for (const ev of [
  GAME_EVENT.REALITY_RESET_AFTER,
  GAME_EVENT.ENDGAME_RESET_AFTER,
  GAME_EVENT.GLYPHS_CHANGED
]) {
  EventHub.logic.on(ev, () => {
    SingularityMilestones.invalidateEffectCache();
    Singularity.invalidateCache();
  });
}

EventHub.logic.on(GAME_EVENT.SINGULARITY_RESET_AFTER, () => {
  SingularityMilestones._nmgCache = null;
  SingularityMilestones.invalidateEffectCache();
  Singularity.invalidateCache();
  const newMilestones = SingularityMilestones.unnotifiedMilestones.length;
  if (newMilestones === 0) return;
  if (newMilestones === 1) GameUI.notify.blackHole(`你解锁了一个奇点里程碑！`);
  else if (newMilestones > 100) GameUI.notify.blackHole(`你解锁了超过一百个奇点里程碑！`);
  else GameUI.notify.blackHole(`你解锁了 ${formatInt(newMilestones)} 个奇点里程碑！`);
  SingularityMilestones.lastNotified = Currency.singularities.value;
});