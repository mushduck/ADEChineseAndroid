import { DimensionState } from "../../dimensions/dimension";

/**
 * Constants for easily adjusting values
 */

const INTERVAL_COST_MULT = DC.D5;
const POWER_DM_COST_MULT = DC.E1;
const POWER_DE_COST_MULTS = [1.65, 1.6, 1.55, 1.5, 1.45, 1.4, 1.35, 1.3];

const INTERVAL_START_COST = DC.E1;
const POWER_DM_START_COST = DC.E1;
const POWER_DE_START_COST = DC.E1;

const INTERVAL_PER_UPGRADE = 0.92;

// No constant for interval since it's tied to a milestone
export const POWER_DM_PER_ASCENSION = new Decimal(500);
export const POWER_DE_PER_ASCENSION = new Decimal(500);

const COST_MULT_PER_TIER = 1200;

const DM_SOFTCAP = Decimal.pow10(1.25e11);
const DE_SOFTCAP = Decimal.pow10(1.25e9);
const INV_INTERVAL_PER_UPGRADE = DC.D1.div(INTERVAL_PER_UPGRADE);
const SUPERTIER = [1, 1, 1, 1, 1, 5, 12, 54, 252];
const TIER_INTERVAL_FACTORS = Array.range(0, 9).map(t => (t === 0 ? DC.D1 : Decimal.pow(4, t - 1)));
const TIER_DM_DIVISORS = Array.range(0, 9).map(t => (t === 0 ? DC.D1 : Decimal.pow(1e4, Math.sqrt(t - 1))));
const TIER_DE_FACTORS = Array.range(0, 9).map(t => (t === 0 ? DC.D1 : Decimal.pow(15, (t - 1) * SUPERTIER[t]).div(1000)));
const TIER_BASE_COSTS = [null, 0, 2, 5, 13, 108, 360, 1800, 9000]
  .map(p => (p === null ? null : Decimal.pow(COST_MULT_PER_TIER, p).times(10)));
const POWER_DE_COST_MULTS_DEC = POWER_DE_COST_MULTS.map(m => new Decimal(m));

function isOneEffect(val) {
  return val === 1 || (val instanceof Decimal && val.layer === 0 && val.sign === 1 && val.mag === 1);
}

export class DarkMatterDimensionState extends DimensionState {
  constructor(tier) {
    super(() => player.celestials.laitela.dimensions, tier);
  }

  // Does not include DM, only DE per second
  get productionPerSecond() { return this.powerDE.mul(DC.E3.div(this.interval)); }

  get unlockUpgrade() {
    const imaginaryunlock = ((this.tier - 1) % 4) + (Math.floor((this.tier - 1) / 4) * 11) + 15;
    // The 15th Imaginary Upgrade unlocked Laitela and the 1st DMD
    return ImaginaryUpgrade(imaginaryunlock);
  }

  get isUnlocked() {
    if (EndgameMilestone.celestialEarlyUnlock.isReached && this.tier === 1) return true;
    return this.unlockUpgrade.isBought;
  }

  get ascensions() {
    return this.data.ascensionCount;
  }

  get intervalPurchaseCap() {
    return DC.E1;
  }

  _ensureTickCache() {
    const tick = Lazy._tickCounter;
    const epoch = DarkMatterDimensions._cacheEpoch;
    if (this._cTick !== tick || this._cEpoch !== epoch) {
      this._cTick = tick;
      this._cEpoch = epoch;
      this._rawIntervalCache = null;
      this._powerDMCache = null;
      this._powerDECache = null;
      this._intervalCostCache = null;
      this._powerDMCostCache = null;
      this._powerDECostCache = null;
      this._adjCostCache = null;
    }
  }

  get rawInterval() {
    this._ensureTickCache();
    if (this._rawIntervalCache !== null) return this._rawIntervalCache;
    const shared = DarkMatterDimensions._getSharedTick();
    this._rawIntervalCache = DC.E3.mul(TIER_INTERVAL_FACTORS[this.tier])
      .mul(Decimal.pow(INTERVAL_PER_UPGRADE, this.data.intervalUpgrades))
      .mul(Decimal.pow(shared.intervalScale, this.ascensions))
      .mul(shared.intervalReduction);
    return this._rawIntervalCache;
  }

  get interval() {
    return Decimal.clampMin(this.intervalPurchaseCap, this.rawInterval);
  }

  get commonDarkMult() {
    return DarkMatterDimensions._commonDarkMultCache.value;
  }

  _calcCommonDarkMult() {
    return DC.D1.timesEffectsOf(
      SingularityMilestone.darkFromTesseracts,
      SingularityMilestone.darkFromGlyphLevel,
      SingularityMilestone.darkFromTheorems,
      SingularityMilestone.darkFromDM4,
      SingularityMilestone.darkFromGamespeed,
      SingularityMilestone.darkFromDilatedTime,
      SingularityMilestone.darkFromCelestialMatter,
      SingularityMilestone.darkFromGalacticPower
    );
  }

  get powerDMPerAscension() {
    return DarkMatterDimensions._getSharedTick().powerDMPerAsc;
  }

  get powerDEPerAscension() {
    return DarkMatterDimensions._getSharedTick().powerDEPerAsc;
  }

  get powerDM() {
    this._ensureTickCache();
    if (this._powerDMCache !== null) return this._powerDMCache;
    if (!this.isUnlocked) return DC.D0;
    const shared = DarkMatterDimensions._getSharedTick();
    let multi = Decimal.pow(1.15, this.data.powerDMUpgrades).mul(2).add(1)
      .times(shared.powerDMMult)
      .times(Decimal.pow(shared.powerDMPerAsc, this.ascensions))
      .dividedBy(TIER_DM_DIVISORS[this.tier]);
    if (multi.gt(DM_SOFTCAP)) {
      multi = DM_SOFTCAP.times(Decimal.pow10(multi.div(DM_SOFTCAP).log10().pow(0.9)));
    }
    if (!isOneEffect(shared.dmdSingPower)) multi = multi.pow(shared.dmdSingPower);
    if (!isOneEffect(shared.annihilationDMDPower)) multi = multi.pow(shared.annihilationDMDPower);
    this._powerDMCache = multi;
    return this._powerDMCache;
  }

  get powerDE() {
    this._ensureTickCache();
    if (this._powerDECache !== null) return this._powerDECache;
    const shared = DarkMatterDimensions._getSharedTick();
    if (!this.isUnlocked || shared.isDoomedBlocked) return DC.D0;
    let multi = this.data.powerDEUpgrades.div(10).add(1)
      .mul(Decimal.pow(1.005, this.data.powerDEUpgrades))
      .mul(TIER_DE_FACTORS[this.tier])
      .times(shared.powerDEMult)
      .times(Decimal.pow(shared.powerDEPerAsc, this.ascensions));
    if (multi.gt(DE_SOFTCAP)) {
      multi = DE_SOFTCAP.times(Decimal.pow10(multi.div(DE_SOFTCAP).log10().pow(0.9)));
    }
    if (!isOneEffect(shared.dePow1)) multi = multi.pow(shared.dePow1);
    if (!isOneEffect(shared.hadronDEPower)) multi = multi.pow(shared.hadronDEPower);
    this._powerDECache = multi;
    return this._powerDECache;
  }

  get intervalAfterAscension() {
    const purchases = Decimal.affordGeometricSeries(Currency.darkMatter.value, this.rawIntervalCost,
      this.intervalCostIncrease, 0);
    const shared = DarkMatterDimensions._getSharedTick();
    return Decimal.max(shared.intervalScale
      .times(this.rawInterval.times(Decimal.pow(INTERVAL_PER_UPGRADE, purchases))), this.intervalPurchaseCap);
  }

  get adjustedStartingCost() {
    this._ensureTickCache();
    if (this._adjCostCache !== null) return this._adjCostCache;
    this._adjCostCache = TIER_BASE_COSTS[this.tier].times(DarkMatterDimensions._getSharedTick().costReduction);
    return this._adjCostCache;
  }

  get rawIntervalCost() {
    return Decimal.pow(this.intervalCostIncrease, this.data.intervalUpgrades)
      .times(this.adjustedStartingCost).times(INTERVAL_START_COST);
  }

  get intervalCost() {
    this._ensureTickCache();
    if (this._intervalCostCache !== null) return this._intervalCostCache;
    const raw = this.rawIntervalCost;
    this._intervalCostCache = raw.gt(1e300) ? raw : raw.floor();
    return this._intervalCostCache;
  }

  get intervalCostIncrease() {
    return DarkMatterDimensions._getSharedTick().intervalCostInc;
  }

  get rawPowerDMCost() {
    return Decimal.pow(this.powerDMCostIncrease, this.data.powerDMUpgrades)
      .times(this.adjustedStartingCost).times(POWER_DM_START_COST);
  }

  get powerDMCost() {
    this._ensureTickCache();
    if (this._powerDMCostCache !== null) return this._powerDMCostCache;
    const raw = this.rawPowerDMCost;
    this._powerDMCostCache = raw.gt(1e300) ? raw : raw.floor();
    return this._powerDMCostCache;
  }

  get powerDMCostIncrease() {
    return POWER_DM_COST_MULT;
  }

  get rawPowerDECost() {
    return Decimal.pow(this.powerDECostIncrease, this.data.powerDEUpgrades)
      .times(this.adjustedStartingCost).times(POWER_DE_START_COST);
  }

  get powerDECost() {
    this._ensureTickCache();
    if (this._powerDECostCache !== null) return this._powerDECostCache;
    const raw = this.rawPowerDECost;
    this._powerDECostCache = raw.gt(1e300) ? raw : raw.floor();
    return this._powerDECostCache;
  }

  get powerDECostIncrease() {
    return POWER_DE_COST_MULTS_DEC[this.tier - 1];
  }

  get timeSinceLastUpdate() {
    return this.data.timeSinceLastUpdate;
  }

  set timeSinceLastUpdate(ms) {
    this.data.timeSinceLastUpdate = ms;
  }

  get canBuyInterval() {
    return Currency.darkMatter.gte(this.intervalCost);
  }

  get canBuyPowerDM() {
    return Currency.darkMatter.gte(this.powerDMCost);
  }

  get canBuyPowerDE() {
    return Currency.darkMatter.gte(this.powerDECost);
  }

  get maxIntervalPurchases() {
    //return Decimal.ceil(new Decimal(Decimal.log10(this.intervalPurchaseCap.div(this.interval))).div(new Decimal(Decimal.log10(INTERVAL_PER_UPGRADE))));
    return DC.NUMMAX;
  }

  buyManyInterval(x) {
    if (!this.isUnlocked || !this.canBuyInterval || Currency.darkMatter.lte(0)) return;
    const isBought = this.data.intervalUpgrades;
    const adjCost = this.adjustedStartingCost;
    const costInc = this.intervalCostIncrease;
    const canBuyTotal = Currency.darkMatter.value.div(INTERVAL_START_COST).div(adjCost).log(
      costInc).add(1).max(0).floor();
    const gained = new Decimal(x).min(canBuyTotal.sub(isBought)).max(0);
    if (gained.lte(0)) return;
    const cost = INTERVAL_START_COST.times(adjCost).times(
      Decimal.pow(costInc, Decimal.max(isBought.add(gained).sub(1), isBought).max(0))).floor();
    if (Currency.darkMatter.gte(cost)) {
      Currency.unnerfedDarkMatter.purchase(cost);
      this.data.intervalUpgrades = this.data.intervalUpgrades.add(gained);
      this._rawIntervalCache = null;
      this._intervalCostCache = null;
    }
  }

  buyManyPowerDM(x) {
    if (!this.isUnlocked || !this.canBuyPowerDM || Currency.darkMatter.lte(0)) return;
    const isBought = this.data.powerDMUpgrades;
    const adjCost = this.adjustedStartingCost;
    const costInc = this.powerDMCostIncrease;
    const canBuyTotal = Currency.darkMatter.value.div(POWER_DM_START_COST).div(adjCost).log10()
      .add(1).max(0).floor();
    const gained = new Decimal(x).min(canBuyTotal.sub(isBought)).max(0);
    if (gained.lte(0)) return;
    const cost = POWER_DM_START_COST.times(adjCost).times(
      Decimal.pow(costInc, Decimal.max(isBought.add(gained).sub(1), isBought).max(0))).floor();
    if (Currency.darkMatter.gte(cost)) {
      Currency.unnerfedDarkMatter.purchase(cost);
      this.data.powerDMUpgrades = this.data.powerDMUpgrades.add(gained);
      this._powerDMCache = null;
      this._powerDMCostCache = null;
    }
  }

  buyManyPowerDE(x) {
    if (!this.isUnlocked || !this.canBuyPowerDE || Currency.darkMatter.lte(0)) return;
    const isBought = this.data.powerDEUpgrades;
    const adjCost = this.adjustedStartingCost;
    const costInc = this.powerDECostIncrease;
    const canBuyTotal = Currency.darkMatter.value.div(POWER_DE_START_COST).div(adjCost).log(
      costInc).add(1).max(0).floor();
    const gained = new Decimal(x).min(canBuyTotal.sub(isBought)).max(0);
    if (gained.lte(0)) return;
    const cost = POWER_DE_START_COST.times(adjCost).times(
      Decimal.pow(costInc, Decimal.max(isBought.add(gained).sub(1), isBought).max(0))).floor();
    if (Currency.darkMatter.gte(cost)) {
      Currency.unnerfedDarkMatter.purchase(cost);
      this.data.powerDEUpgrades = this.data.powerDEUpgrades.add(gained);
      this._powerDECache = null;
      this._powerDECostCache = null;
      DarkMatterDimensions._totalDECache = null;
    }
  }

  buyInterval() {
    return this.buyManyInterval(1);
  }

  buyPowerDM() {
    return this.buyManyPowerDM(1);
  }

  buyPowerDE() {
    return this.buyManyPowerDE(1);
  }

  get affordableAscensions() {
    const shared = DarkMatterDimensions._getSharedTick();
    const intervalBeyondCap = this.intervalPurchaseCap.div(this.rawInterval);
    const purchasesBeyondCap = Decimal.log(intervalBeyondCap, INV_INTERVAL_PER_UPGRADE);
    const rawAscensions = purchasesBeyondCap.div(shared.purchasesToMax);
    return rawAscensions.add(1).floor();
  }

  ascend() {
    if (this.interval.gt(this.intervalPurchaseCap)) return;
    this.data.ascensionCount = this.data.ascensionCount.add(this.affordableAscensions);
    this._rawIntervalCache = null;
    this._powerDMCache = null;
    this._powerDECache = null;
    DarkMatterDimensions._totalDECache = null;
  }

  static get dimensionCount() { return 8; }

  reset() {
    this.data.amount = DC.D1;
    this.data.intervalUpgrades = DC.D0;
    this.data.powerDMUpgrades = DC.D0;
    this.data.powerDEUpgrades = DC.D0;
    this.data.timeSinceLastUpdate = 0;
    this.data.ascensionCount = DC.D0;
    this._cTick = -1;
    DarkMatterDimensions._totalDECache = null;
  }
}

/**
 * @function
 * @param {number} tier
 * @return {DarkMatterDimensionState}
 */
export const DarkMatterDimension = DarkMatterDimensionState.createAccessor();

export const DarkMatterDimensions = {
  _cacheEpoch: 0,
  _sharedTick: -1,
  _sharedEpoch: -1,
  _sharedDpr: false,
  _sharedCache: null,
  _totalDETick: -1,
  _totalDEEpoch: -1,
  _totalDECache: null,
  invalidateAll() {
    this._cacheEpoch++;
    this._sharedCache = null;
    this._totalDECache = null;
  },
  _getSharedTick() {
    const tick = Lazy._tickCounter;
    const epoch = this._cacheEpoch;
    const dpr = Boolean(player.disablePostReality);
    if (this._sharedCache !== null && this._sharedTick === tick && this._sharedEpoch === epoch && this._sharedDpr === dpr) {
      return this._sharedCache;
    }
    const laitelaPackActive = ExpansionPack.laitelaPack.isBought && !dpr;
    const intervalReduction = laitelaPackActive ? 200 : 0;
    const intervalScale = SingularityMilestone.ascensionIntervalScaling.effectOrDefault(new Decimal(1200)).sub(intervalReduction);
    const intervalReductionMult = SingularityMilestone.darkDimensionIntervalReduction.effectOrDefault(1);
    const intervalCostInc = Decimal.pow(INTERVAL_COST_MULT, SingularityMilestone.intervalCostScalingReduction.effectOrDefault(1));
    const costReduction = SingularityMilestone.darkDimensionCostReduction.effectOrDefault(1);
    const commonDarkMult = this._commonDarkMultCache.value;
    const powerDMPerAsc = SingularityMilestone.improvedAscensionDM.effectOrDefault(DC.D0).add(POWER_DM_PER_ASCENSION);
    const powerDEPerAsc = Hadrons.darkEnergyAscensionBoost.add(POWER_DE_PER_ASCENSION);
    const laitelaPackDM = laitelaPackActive
      ? Decimal.max(Decimal.log10(Decimal.log10(player.antimatter.add(1)).add(1)), Decimal.log10(player.reality.imaginaryMachines.add(1)))
      : 1;
    const powerDMMult = Laitela.realityReward
      .times(Laitela.darkMatterMult)
      .times(commonDarkMult)
      .timesEffectsOf(SingularityMilestone.darkMatterMult, SingularityMilestone.multFromInfinitied)
      .times(laitelaPackDM);
    const dmdSingPower = SingularityMilestone.dmdSingPower.effectOrDefault(1);
    const annihilationDMDPower = SingularityMilestone.annihilationDMDPower.effectOrDefault(1);
    const laitelaPackDE = laitelaPackActive
      ? Decimal.max(1, Decimal.pow(Decimal.log10(player.celestials.laitela.singularities.add(1)), 2))
      : 1;
    const powerDEMult = commonDarkMult
      .times(laitelaPackDE)
      .timesEffectsOf(
        SingularityMilestone.darkEnergyMult,
        SingularityMilestone.realityDEMultiplier,
        SingularityMilestone.multFromInfinitied,
        SingularityMilestone.darkEnergyBoost
      )
      .mul(Laitela.realityRewardDE)
      .times(dpr ? 1 : AlphaUnlocks.timestudy192.effects.buff.effectOrDefault(1));
    const dePow1 = (!dpr && Alpha.currentStage >= 21 && ResurgenceUpgrade.repSurge.isBought) ? ReplicantiMultipliers.dePow : 1;
    const hadronDEPower = SingularityMilestone.hadronDEPower.effectOrDefault(1);
    const isDoomedBlocked = Pelle.isDoomed && !PelleDestructionUpgrade.singularityMilestones.canBeApplied;
    const purchasesToMax = Decimal.log(intervalScale, INV_INTERVAL_PER_UPGRADE);
    this._sharedTick = tick;
    this._sharedEpoch = epoch;
    this._sharedDpr = dpr;
    this._sharedCache = {
      intervalScale,
      intervalReduction: intervalReductionMult,
      intervalCostInc,
      costReduction,
      powerDMPerAsc,
      powerDEPerAsc,
      powerDMMult,
      dmdSingPower,
      annihilationDMDPower,
      powerDEMult,
      dePow1,
      hadronDEPower,
      isDoomedBlocked,
      purchasesToMax
    };
    return this._sharedCache;
  },
  _commonDarkMultCache: new Lazy(() => DarkMatterDimension(1)._calcCommonDarkMult())
    .invalidateEveryTick()
    .invalidateOn(
      GAME_EVENT.SINGULARITY_RESET_AFTER,
      GAME_EVENT.REALITY_RESET_AFTER,
      GAME_EVENT.ENDGAME_RESET_AFTER,
      GAME_EVENT.GAME_LOAD
    ),

  /**
   * @type {DarkMatterDimension[]}
   */
  all: DarkMatterDimension.index.compact(),

  tick(realDiff) {
    if (!Laitela.isUnlocked) return;
    const hasMultBooster = SingularityMilestone.dmdMultBooster.isUnlocked;
    for (let tier = 8; tier >= 1; tier--) {
      const dim = DarkMatterDimension(tier);
      if (!dim.isUnlocked) continue;
      dim.timeSinceLastUpdate += realDiff;
      const interval = dim.interval;
      if (interval.layer === 0 && interval.mag > 1e-100 && interval.mag < 1e300) {
        const intervalNum = interval.mag;
        if (intervalNum < dim.timeSinceLastUpdate) {
          const ticksNum = Math.floor(dim.timeSinceLastUpdate / intervalNum);
          const productionDM = dim.amount.times(ticksNum).times(dim.powerDM);
          if (tier === 1) {
            Currency.unnerfedDarkMatter.add(productionDM);
          } else {
            DarkMatterDimension(tier - 1).amount = DarkMatterDimension(tier - 1).amount.plus(productionDM);
          }
          if (!hasMultBooster) Currency.darkEnergy.add(dim.powerDE.mul(ticksNum));
          dim.timeSinceLastUpdate -= intervalNum * ticksNum;
        }
      } else if (interval.lt(dim.timeSinceLastUpdate)) {
        const ticks = Decimal.floor(new Decimal(dim.timeSinceLastUpdate).div(interval));
        const productionDM = dim.amount.times(ticks).times(dim.powerDM);
        if (tier === 1) {
          Currency.unnerfedDarkMatter.add(productionDM);
        } else {
          DarkMatterDimension(tier - 1).amount = DarkMatterDimension(tier - 1).amount.plus(productionDM);
        }
        if (!hasMultBooster) Currency.darkEnergy.add(ticks.mul(dim.powerDE));
        dim.timeSinceLastUpdate -= interval.times(ticks).toNumber();
      }
    }
    if (hasMultBooster) Currency.darkEnergy.add(DarkMatterDimensions.totalPowerDE.times(realDiff / 1000));
    if (SingularityMilestone.dim4Generation.canBeApplied && Laitela.annihilationUnlocked) {
      const type = DarkMatterDimensions.highestUnlocked;
      DarkMatterDimension(type).amount = DarkMatterDimension(type).amount
        .plus(SingularityMilestone.dim4Generation.effectValue.times(realDiff / 1000));
    }
  },

  get totalPowerDE() {
    const tick = Lazy._tickCounter;
    if (this._totalDECache !== null && this._totalDETick === tick && this._totalDEEpoch === this._cacheEpoch) {
      return this._totalDECache;
    }
    let total = DC.D1;
    for (let de = 1; de < 9; de++) {
      total = total.times(DarkMatterDimension(de).powerDE);
    }
    this._totalDETick = tick;
    this._totalDEEpoch = this._cacheEpoch;
    this._totalDECache = total;
    return total;
  },

  get highestUnlocked() {
    if (DarkMatterDimension(8).isUnlocked) return 8;
    if (DarkMatterDimension(7).isUnlocked) return 7;
    if (DarkMatterDimension(6).isUnlocked) return 6;
    if (DarkMatterDimension(5).isUnlocked) return 5;
    return 4;
  },

  reset() {
    for (const dimension of DarkMatterDimensions.all) {
      dimension.reset();
    }
    Currency.darkMatter.reset();
    this.invalidateAll();
  },
};

for (const ev of [
  GAME_EVENT.SINGULARITY_RESET_AFTER,
  GAME_EVENT.REALITY_RESET_AFTER,
  GAME_EVENT.ENDGAME_RESET_AFTER,
  GAME_EVENT.GAME_LOAD
]) {
  EventHub.logic.on(ev, () => DarkMatterDimensions.invalidateAll());
}
