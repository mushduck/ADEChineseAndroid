import { DimensionState } from "./dimension";

const AD_THRESH_1E150 = Decimal.pow10(1e150);
const AD_THRESH_1E225 = Decimal.pow10(1e225);
const AD_THRESH_9E15 = Decimal.pow10(9e15);
const AD_THRESH_1E200 = Decimal.pow10(1e200);
const AD_THRESH_1E260 = Decimal.pow10(1e260);
const AD_THRESH_1E280 = Decimal.pow10(1e280);
const AD_THRESH_2E99 = Decimal.pow10(2e99);
const AD_THRESH_1E25 = Decimal.pow10(1e25);

// Multiplier applied to all Antimatter Dimensions, regardless of tier. This is cached using a Lazy
// and invalidated every update.
export function antimatterDimensionCommonMultiplier() {
  let multiplier = DC.D1;

  multiplier = multiplier.times(Achievements.power);
  multiplier = multiplier.times(ShopPurchase.dimPurchases.currentMult);
  multiplier = multiplier.times(ShopPurchase.allDimPurchases.currentMult);

  if (!EternityChallenge(9).isRunning) {
    multiplier = multiplier.times(Currency.infinityPower.value.pow(InfinityDimensions.powerConversionRate).max(1));
  }
  multiplier = multiplier.timesEffectsOf(
    BreakInfinityUpgrade.totalAMMult,
    BreakInfinityUpgrade.currentAMMult,
    BreakInfinityUpgrade.achievementMult,
    BreakInfinityUpgrade.slowestChallengeMult,
    InfinityUpgrade.totalTimeMult,
    InfinityUpgrade.thisInfinityTimeMult,
    Achievement(18),
    Achievement(48),
    Achievement(56),
    Achievement(65),
    Achievement(72),
    Achievement(73),
    Achievement(74),
    Achievement(76),
    Achievement(84),
    Achievement(91),
    Achievement(92),
    TimeStudy(91),
    TimeStudy(101),
    TimeStudy(161),
    TimeStudy(193),
    InfinityChallenge(3),
    InfinityChallenge(3).reward,
    InfinityChallenge(8),
    EternityChallenge(10),
    AlchemyResource.dimensionality,
    PelleUpgrade.antimatterDimensionMult
  );

  multiplier = multiplier.dividedByEffectOf(InfinityChallenge(6));
  multiplier = multiplier.times(getAdjustedGlyphEffect("powermult"));
  multiplier = multiplier.times(Currency.realityMachines.value.powEffectOf(AlchemyResource.force));

  if (Pelle.isDoomed && !PelleDestructionUpgrade.disableADNerf.canBeApplied) multiplier = multiplier.dividedBy(Currency.antimatter.value.add(1).log10().times(50).max(1));
  if (Alpha.isRunning) multiplier = multiplier.div(Currency.antimatter.value.add(1).log10().times(125).max(1));
  if (Slabdrill.isCursed) multiplier = multiplier.div(Currency.antimatter.value.add(1).log10().times(1666).max(1));
  if (Slabdrill.isCursed) multiplier = multiplier.times(Decimal.pow(6.66, NormalChallenges.all.countWhere(c => c.id <= 9 && c.isCompleted)));

  if (LHC.voidRunning) multiplier = multiplier.timesEffectOf(NullUpgrade.antimatterDimensionMult);

  return multiplier;
}

export function getDimensionFinalMultiplierUncached(tier) {
  if (tier < 1 || tier > 9) throw new Error(`Invalid Antimatter Dimension tier ${tier}`);
  const extras = AntimatterDimensions._commonPostFinalExtrasCache.value;
  if (extras.slabCursed && tier > extras.slabMaxTier) return DC.D1;
  if (extras.nc10Running && tier > 6) return DC.D1;

  if (extras.slabCore) return DC.D1.times(extras.slabCoreMult);

  let multiplier = DC.D1;

  if (extras.ec11Running) {
    multiplier = Currency.infinityPower.value.pow(InfinityDimensions.powerConversionRate).max(1).times(DimBoost.multiplierToNDTier(tier));
  } else {
    multiplier = applyNDMultipliers(multiplier, tier);
    multiplier = applyNDPowers(multiplier, tier);
  }

  if (extras.isDilated) {
    multiplier = dilatedValueOf(multiplier.pow(extras.dilationPow));
  } else if (extras.enslavedRunning) {
    multiplier = dilatedValueOf(multiplier);
  }
  if (!extras.ndMultDTIsOne) multiplier = multiplier.times(extras.ndMultDT);

  if (extras.effarigRunning) {
    multiplier = Effarig.multiplier(multiplier);
  } else if (extras.vRunning) {
    multiplier = multiplier.pow(0.5);
  }

  // This power effect goes intentionally after all the nerf effects and shouldn't be moved before them
  if (extras.inflationThreshold !== null && multiplier.gte(extras.inflationThreshold)) {
    multiplier = multiplier.pow(1.05);
  }

  let postPow = AntimatterDimensions._commonPostFinalPowCache.value;
  if ((tier & 1) === 0 && extras.nc12Charged !== 1) {
    postPow = Effects.mulFactor(postPow, extras.nc12Charged);
  }
  multiplier = Effects.applyPow(multiplier, postPow);

  const dilExp = tier === 1 && extras.nc3Charged !== 1
    ? Effects.mulFactor(extras.combinedDilate, extras.nc3Charged)
    : extras.combinedDilate;
  multiplier = dilateMultiplier(multiplier, dilExp);

  if (extras.compressionActive) {
    multiplier = compressedMultiplier(multiplier);
  }

  if (!extras.compMultIsOne) multiplier = multiplier.times(extras.compMult);

  if (extras.u1Active) multiplier = dilateMultiplier(multiplier, extras.u1Exp);

  if (tier === 9) {
    multiplier = multiplier.max(10).log10();
    multiplier = multiplier.timesEffectsOf(DualityUpgrade(30));
    if (extras.slabCursed) multiplier = multiplier.pow(Math.max(((player.celestials.slabdrill.goodbyeTick - 120000) / 30000) + 1, 1));
  }

  return multiplier;
}

function applyNDMultipliers(mult, tier) {
  const ndExtras = AntimatterDimensions._commonNDExtrasCache.value;
  let multiplier = mult.times(GameCache.antimatterDimensionCommonMultiplier.value);

  let buy10Value;
  if (ndExtras.continuumActive && tier !== 9) {
    buy10Value = AntimatterDimension(tier).continuumValue;
  } else {
    buy10Value = Decimal.floor(AntimatterDimension(tier).bought.div(10));
  }

  if (!ndExtras.b10mA && buy10Value.gt(0)) multiplier = multiplier.times(Decimal.pow(ndExtras.buy10Mult, buy10Value));
  multiplier = multiplier.times(DimBoost.multiplierToNDTier(tier));

  let infinitiedMult = ndExtras.breakInfMult;
  if (tier !== 9) infinitiedMult = infinitiedMult.timesEffectOf(AntimatterDimension(tier).infinityUpgrade);
  if (ndExtras.ts31 !== 1) infinitiedMult = infinitiedMult.pow(ndExtras.ts31);
  if (!(infinitiedMult.layer === 0 && infinitiedMult.mag === 1 && infinitiedMult.sign === 1)) {
    multiplier = multiplier.times(infinitiedMult);
  }

  if (tier === 1) {
    multiplier = multiplier
      .timesEffectsOf(
        InfinityUpgrade.unspentIPMult,
        InfinityUpgrade.unspentIPMult.chargedEffect,
        Achievement(11),
        Achievement(28),
        Achievement(31),
        Achievement(68),
        Achievement(71),
        !ndExtras.sacA ? TimeStudy(234) : null
      );
  }
  if ((tier === 8 && !ndExtras.sacA) || (tier === 1 && ndExtras.slabCursed)) {
    multiplier = multiplier.times(Sacrifice.totalBoost);
  }

  const tierExtra = ndExtras.tierMults[tier];
  if (tierExtra !== 1) multiplier = multiplier.times(tierExtra);
  if (tier > 1 && tier < 8 && !ndExtras.slabCursed) {
    const ic8 = AntimatterDimensions._ic8RewardCache.value;
    if (ic8 !== 1) multiplier = multiplier.times(ic8);
  }
  if (ndExtras.ach43) {
    multiplier = multiplier.times(1 + tier / 100);
  }

  if (ndExtras.slabCursed) multiplier = multiplier.times(ndExtras.slabAdMult);

  multiplier = multiplier.clampMin(1);

  return multiplier;
}

function applyNDPowers(mult, tier) {
  const ndExtras = AntimatterDimensions._commonNDExtrasCache.value;
  let exp = AntimatterDimensions._commonNDPowCache.value;

  if (ndExtras.ic4Running && (player.postC4Tier !== tier || ndExtras.slabCursed)) {
    exp = Effects.mulFactor(exp, ndExtras.ic4Val);
  }

  const infUpgrade = AntimatterDimension(tier).infinityUpgrade;
  const infUpg = infUpgrade ? infUpgrade.chargedEffect : null;
  if (infUpg && infUpg.canBeApplied) {
    exp = Effects.mulFactor(exp, infUpg.effectValue);
  }

  if (ndExtras.b10mA) {
    let OoMValue;
    if (ndExtras.continuumActive && tier !== 9) {
      OoMValue = AntimatterDimension(tier).continuumValue.max(1).log10();
    } else {
      OoMValue = Decimal.floor(AntimatterDimension(tier).bought.div(10)).max(1).log10();
    }
    exp = Effects.mulFactor(exp, ndExtras.buyOoMPower.times(OoMValue).add(1));
  }

  if (ndExtras.sacA) {
    if (tier === 8) {
      exp = Effects.mulFactor(exp, ndExtras.sacTotalPower);
      if (ndExtras.ts214Pow !== 1) exp = Effects.mulFactor(exp, ndExtras.ts214Pow);
    } else if (tier < 8) {
      if (ndExtras.ts71Pow !== 1) exp = Effects.mulFactor(exp, ndExtras.ts71Pow);
      if (tier === 1 && ndExtras.ts234Pow !== 1) exp = Effects.mulFactor(exp, ndExtras.ts234Pow);
    }
  }

  return Effects.applyPow(mult, exp);
}

function onBuyDimension(tier) {
  GameCache.antimatterDimensionFinalMultipliers[tier].invalidate();
  if (tier === 1) Tutorial.turnOffEffect(TUTORIAL_STATE.DIM1);
  if (tier === 2) Tutorial.turnOffEffect(TUTORIAL_STATE.DIM2);
  if (tier !== 9) Achievement(10 + tier).unlock();
  Achievement(23).tryUnlock();

  if (player.speedrun.isActive && !player.speedrun.hasStarted) Speedrun.startTimer();

  if (NormalChallenge(2).isRunning) player.chall2Pow = 0;
  if (NormalChallenge(4).isRunning || InfinityChallenge(1).isRunning) {
    AntimatterDimensions.resetAmountUpToTier(tier - 1);
    if (Slabdrill.isCursed) Currency.antimatter.reset();
  }

  player.postC4Tier = tier;
  player.records.thisInfinity.lastBuyTime = player.records.thisInfinity.time;
  if (tier !== 8) player.requirementChecks.eternity.onlyAD8 = false;
  if (tier !== 1) player.requirementChecks.eternity.onlyAD1 = false;
  if (tier === 8) player.requirementChecks.infinity.noAD8 = false;
  if (tier === 1) player.requirementChecks.eternity.noAD1 = false;
  if (tier === 9 && Slabdrill.isDestroyed) {
    player.celestials.slabdrill.hasBoughtNinthDimension = true;
    GameEnd.creditsEverClosed = false;
  }
}

export function buyOneDimension(tier) {
  const dimension = AntimatterDimension(tier);
  if ((Laitela.continuumActive && tier !== 9) || !dimension.isAvailableForPurchase || !dimension.isAffordable) return false;

  const cost = dimension.cost;

  if (tier === 8 && DualityUpgrade(15).isLockingMechanics) {
    const lockString = `purchase an 8th ${player.universes.current === 2 ? "Matter" : "Antimatter"} Dimension`;
    DualityUpgrade(15).tryShowWarningModal(lockString);
    return false;
  }

  if (tier === 8 && Enslaved.isRunning && AntimatterDimension(8).bought.gte(1)) return false;
  if (tier === 9 && true && Slabdrill.isDestroyed && AntimatterDimension(9).bought.gte(1)) return false;

  if (cost.lt(DC.E9E15)) dimension.currencyAmount = dimension.currencyAmount.minus(cost);

  if (dimension.boughtBefore10 === 9) {
    dimension.challengeCostBump();
  }

  dimension.amount = dimension.amount.plus(1);
  dimension.bought = dimension.bought.plus(1);

  if (tier === 1) {
    Achievement(28).tryUnlock();
  }

  onBuyDimension(tier);

  return true;
}

export function buyManyDimension(tier) {
  const dimension = AntimatterDimension(tier);
  if ((Laitela.continuumActive && tier !== 9) || !dimension.isAvailableForPurchase || !dimension.isAffordableUntil10) return false;
  const cost = tier === 9 ? dimension.cost.pow(10) : dimension.costUntil10;

  if (tier === 8 && DualityUpgrade(15).isLockingMechanics) {
    const lockString = `purchase an 8th ${player.universes.current === 2 ? "Matter" : "Antimatter"} Dimension`;
    DualityUpgrade(15).tryShowWarningModal(lockString);
    return false;
  }

  if (tier === 8 && Enslaved.isRunning) return buyOneDimension(8);
  if (tier === 9 && true && Slabdrill.isDestroyed) return buyOneDimension(9);

  if (cost.lt(DC.E9E15)) dimension.currencyAmount = dimension.currencyAmount.minus(cost);
  dimension.challengeCostBump();
  dimension.amount = dimension.amount.plus(dimension.remainingUntil10);
  dimension.bought = dimension.bought.plus(dimension.remainingUntil10);

  onBuyDimension(tier);

  return true;
}

export function buyAsManyAsYouCanBuy(tier) {
  const dimension = AntimatterDimension(tier);
  if ((Laitela.continuumActive && tier !== 9) || !dimension.isAvailableForPurchase || !dimension.isAffordable) return false;
  const howMany = dimension.howManyCanBuy;
  const cost = tier === 9 ? dimension.cost.pow(howMany + dimension.boughtBefore10) : dimension.cost.times(howMany);

  if (tier === 8 && DualityUpgrade(15).isLockingMechanics) {
    const lockString = `purchase an 8th ${player.universes.current === 2 ? "Matter" : "Antimatter"} Dimension`;
    DualityUpgrade(15).tryShowWarningModal(lockString);
    return false;
  }

  if (tier === 8 && Enslaved.isRunning) return buyOneDimension(8);
  if (tier === 9 && true && Slabdrill.isDestroyed) return buyOneDimension(9);

  if (cost.lt(DC.E9E15)) dimension.currencyAmount = dimension.currencyAmount.minus(cost);
  dimension.challengeCostBump();
  dimension.amount = dimension.amount.plus(howMany);
  dimension.bought = dimension.bought.plus(howMany);

  onBuyDimension(tier);

  return true;
}

// This function doesn't do cost checking as challenges generally modify costs, it just buys and updates dimensions
function buyUntilTen(tier) {
  if (Laitela.continuumActive && tier !== 9) return;
  const dimension = AntimatterDimension(tier);
  dimension.challengeCostBump();
  dimension.amount = Decimal.round(dimension.amount.plus(dimension.remainingUntil10));
  dimension.bought = Decimal.round(dimension.bought.plus(dimension.remainingUntil10));
  onBuyDimension(tier);
}

export function maxAll() {
  if (Laitela.continuumActive) {
    buyMaxDimension(9);
    return;
  }

  player.requirementChecks.infinity.maxAll = true;

  for (let tier = 1; tier < 10; tier++) {
    buyMaxDimension(tier);
  }

  // Do this here because tickspeed might not have been unlocked before
  // (and maxAll might have unlocked it by buying dimensions).
  buyMaxTickSpeed();
}

export function buyMaxDimension(tier, bulk = Infinity) {
  const dimension = AntimatterDimension(tier);
  if ((Laitela.continuumActive && tier !== 9) || !dimension.isAvailableForPurchase || !dimension.isAffordableUntil10) return;
  const cost = tier === 9 ? dimension.cost.pow(10) : dimension.costUntil10;
  let bulkLeft = bulk;
  const goal = Player.infinityGoal;
  if (dimension.cost.gt(goal) && Player.isInAntimatterChallenge) return;

  if (tier === 8 && DualityUpgrade(15).isLockingMechanics) {
    const lockString = `purchase an 8th ${player.universes.current === 2 ? "Matter" : "Antimatter"} Dimension`;
    DualityUpgrade(15).tryShowWarningModal(lockString);
    return false;
  }

  if (tier === 8 && Enslaved.isRunning) {
    buyOneDimension(8);
    return;
  }

  if (tier === 9 && true && Slabdrill.isDestroyed) {
    buyOneDimension(9);
    return;
  }

  // Buy any remaining until 10 before attempting to bulk-buy
  if (dimension.currencyAmount.gte(cost)) {
    if (cost.lt(DC.E9E15)) dimension.currencyAmount = dimension.currencyAmount.minus(cost);
    buyUntilTen(tier);
    bulkLeft--;
  }

  if (bulkLeft <= 0) return;

  // Buy in a while loop in order to properly trigger abnormal price increases
  if (NormalChallenge(9).isRunning || (InfinityChallenge(5).isRunning && !Slabdrill.isCursed)) {
    while (dimension.isAffordableUntil10 && dimension.cost.lt(goal) && bulkLeft > 0) {
      // We can use dimension.currencyAmount or Currency.antimatter here, they're the same,
      // but it seems safest to use dimension.currencyAmount for consistency.
      if (cost.lt(DC.E9E15)) dimension.currencyAmount = dimension.currencyAmount.minus(dimension.costUntil10);
      buyUntilTen(tier);
      bulkLeft--;
    }
    return;
  }

  // This is the bulk-buy math, explicitly ignored if abnormal cost increases are active
  let maxBought = dimension.costScale.getMaxBoughtDecimal(
    Decimal.floor(dimension.bought.div(10)).add(dimension.costBumps), dimension.currencyAmount, 10
  );
  if (tier === 9) {
    maxBought = dimension.costScale.getMaxBoughtDecimal(
      Decimal.floor(dimension.bought.div(10)).add(dimension.costBumps), dimension.currencyAmount.max(1).log10(), 10
    );
  }
  if (maxBought === null) {
    return;
  }
  let buying = maxBought.quantity;
  if (buying.gt(bulkLeft)) buying = new Decimal(bulkLeft);
  if (dimension.currencyAmount.gte(Decimal.pow10(maxBought.logPrice))) {
    dimension.amount = dimension.amount.plus(buying.times(10)).round();
    dimension.bought = dimension.bought.plus(buying.times(10)).round();
    if (cost.lt(DC.E9E15)) dimension.currencyAmount = dimension.currencyAmount.minus(Decimal.pow10(maxBought.logPrice));
  }
}

class AntimatterDimensionState extends DimensionState {
  constructor(tier) {
    super(() => player.dimensions.antimatter, tier);
    const BASE_COSTS = [null, 10, 100, 1e4, 1e6, 1e9, 1e13, 1e18, 1e24, 1e100];
    this._baseCost = BASE_COSTS[tier];
    const BASE_COST_MULTIPLIERS = [null, 1e3, 1e4, 1e5, 1e6, 1e8, 1e10, 1e12, 1e15, 1e10];
    this._baseCostMultiplier = BASE_COST_MULTIPLIERS[tier];
    const C6_BASE_COSTS = [null, 10, 100, 100, 500, 2500, 2e4, 2e5, 4e6, 1e100];
    this._c6BaseCost = C6_BASE_COSTS[tier];
    const C6_BASE_COST_MULTIPLIERS = [null, 1e3, 5e3, 1e4, 1.2e4, 1.8e4, 2.6e4, 3.2e4, 4.2e4, 1e10];
    this._c6BaseCostMultiplier = C6_BASE_COST_MULTIPLIERS[tier];
  }

  /**
   * @returns {ExponentialCostScaling}
   */
  get costScale() {
    const isC6 = NormalChallenge(6).isRunning;
    const baseCost = isC6 ? this._c6BaseCost : this._baseCost;
    const baseIncrease = Slabdrill.isCursed
      ? (InfinityChallenge(5).isRunning ? 1e15 : (isC6 ? 1000 : 100))
      : (isC6 ? this._c6BaseCostMultiplier : this._baseCostMultiplier);
    const costScale = Player.dimensionMultDecrease;
    if (this._cachedCostScale &&
      this._cachedCostScaleBase === baseCost &&
      this._cachedCostScaleInc === baseIncrease &&
      this._cachedCostScaleMult === costScale) {
      return this._cachedCostScale;
    }
    this._cachedCostScaleBase = baseCost;
    this._cachedCostScaleInc = baseIncrease;
    this._cachedCostScaleMult = costScale;
    this._cachedCostScale = new ExponentialCostScaling({
      baseCost,
      baseIncrease,
      costScale,
      scalingCostThreshold: Number.MAX_VALUE
    });
    return this._cachedCostScale;
  }

  /**
   * @returns {Decimal}
   */
  get cost() {
    if (this.tier === 9) return Decimal.pow10(this.costScale.calculateCostDecimal(Decimal.floor(this.bought.div(10)).add(this.costBumps)));
    return this.costScale.calculateCostDecimal(Decimal.floor(this.bought.div(10)).add(this.costBumps));
  }

  /** @returns {number} */
  get costBumps() { return this.data.costBumps; }
  /** @param {number} value */
  set costBumps(value) { this.data.costBumps = value; }

  /**
   * @returns {number}
   */
  get boughtBefore10() {
    return Decimal.modulo(this.bought, 10).toNumber();
  }

  /**
   * @returns {number}
   */
  get remainingUntil10() {
    return 10 - this.boughtBefore10;
  }

  /**
   * @returns {Decimal}
   */
  get costUntil10() {
    if (this.tier === 9) return this.cost.pow(this.boughtBefore10 + Math.max(this.howManyCanBuy, 1));
    return this.cost.times(this.remainingUntil10);
  }

  get howManyCanBuy() {
    let ratio = this.currencyAmount.dividedBy(this.cost);
    if (this.tier === 9) {
      if (!Slabdrill.isCursed && true) ratio = this.currencyAmount.gte(this.cost) ? DC.D1.sub(this.bought) : DC.D0;
      else ratio = this.currencyAmount.max(1).log10().div(this.cost.max(1).log10()).sub(this.boughtBefore10);
    }
    return Decimal.floor(Decimal.max(Decimal.min(ratio, 10 - this.boughtBefore10), 0)).toNumber();
  }

  /**
   * @returns {InfinityUpgrade}
   */
  get infinityUpgrade() {
    switch (this.tier) {
      case 1:
      case 8:
        return InfinityUpgrade.dim18mult;
      case 2:
      case 7:
        return InfinityUpgrade.dim27mult;
      case 3:
      case 6:
        return InfinityUpgrade.dim36mult;
      case 4:
      case 5:
        return InfinityUpgrade.dim45mult;
    }
    return false;
  }

  _prevAmount = DC.D0;

  get prevAmount() {
    return this._prevAmount ?? DC.D0;
  }

  set prevAmount(value) {
    this._prevAmount = value;
  }

  /**
   * @returns {Decimal}
   */
  get rateOfChange() {
    const now = performance.now();
    const elapsedMs = this._prevRateTime === undefined
      ? Decimal.max(1, Time.unscaledDeltaTime._ms)
      : Math.max(1, now - this._prevRateTime);
    this._prevRateTime = now;
    const currentAmount = this.amount;
    const gained = this.prevAmount.lte(0)
      ? DC.D0
      : currentAmount.div(this.prevAmount).pow(DC.E3.div(elapsedMs)).sub(1).times(100);
    this.prevAmount = currentAmount;
    return gained;
  }

  /**
   * @returns {boolean}
   */
  get isProducing() {
    const tier = this.tier;
    if ((Slabdrill.isCursed && tier > (Math.max(Math.min(Math.floor((player.celestials.slabdrill.goodbyeTick - 30000) / 1000), 10), 2) - 1)) ||
      (EternityChallenge(3).isRunning && tier > 4) ||
      (NormalChallenge(10).isRunning && tier > 6) ||
      (Laitela.isRunning && tier > Laitela.maxAllowedDimension)) {
      return false;
    }
    return this.totalAmount.gt(0);
  }

  /**
   * @returns {Decimal}
   */
  get currencyAmount() {
    return this.tier >= 3 && NormalChallenge(6).isRunning
      ? AntimatterDimension(this.tier - 2).amount
      : Currency.antimatter.value;
  }

  /**
   * @param {Decimal} value
   */
  set currencyAmount(value) {
    if (this.tier >= 3 && NormalChallenge(6).isRunning) AntimatterDimension(this.tier - 2).amount = value;
    else Currency.antimatter.value = value;
  }

  /**
   * @returns {number}
   */
  get continuumValue() {
    if (!this.isAvailableForPurchase) return DC.D0;
    // Nameless limits dim 8 purchases to 1 only
    // Continuum should be no different
    if (this.tier === 8 && Enslaved.isRunning) return DC.D1;
    const currency = this.currencyAmount;
    const factor = Laitela.matterExtraPurchaseFactor;
    const tick = Lazy._tickCounter;
    if (this._contCache &&
      this._contCacheTick === tick &&
      this._contCacheSign === currency.sign &&
      this._contCacheLayer === currency.layer &&
      this._contCacheMag === currency.mag &&
      this._contCacheFactor === factor) {
      return this._contCache;
    }
    // It's safe to use dimension.currencyAmount because this is
    // a dimension-only method (so don't just copy it over to tickspeed).
    // We need to use dimension.currencyAmount here because of different costs in NC6.
    const val = this.costScale.getContinuumValue(currency, 10).times(factor);
    this._contCacheTick = tick;
    this._contCacheSign = currency.sign;
    this._contCacheLayer = currency.layer;
    this._contCacheMag = currency.mag;
    this._contCacheFactor = factor;
    this._contCache = val;
    return val;
  }

  /**
   * @returns {number}
   */
  get continuumAmount() {
    if (!Laitela.continuumActive || this.tier === 9) return DC.D0;
    return Decimal.floor(this.continuumValue.times(10));
  }

  /**
   * Continuum doesn't continually update dimension amount because that would require making the code
   * significantly messier to handle it properly. Instead an effective amount is calculated here, which
   * is only used for production and checking for boost/galaxy. Doesn't affect achievements.
   * Taking the max is kind of a hack but it seems to work in all cases. Obviously it works if
   * continuum isn't unlocked. If the dimension is being produced and the continuum is unlocked,
   * the dimension will be being produced in large numbers (since the save is endgame), so the amount
   * will be larger than the continuum and so the continuum is insignificant, which is fine.
   * If the dimension isn't being produced, the continuum will be at least the amount, so
   * the continuum will be used and that's fine. Note that when continuum is first unlocked,
   * both 8d amount and 8d continuum will be nonzero until the next infinity, so taking the sum
   * doesn't work.
   * @param {Decimal} value
   */
  get totalAmount() {
    return this.amount.max(this.continuumAmount);
  }

  /**
    * @returns {boolean}
    */
  get isAffordable() {
    if (Laitela.continuumActive && this.tier !== 9) return false;
    if (!player.break && this.cost.gt(DC.NUMMAX)) return false;
    return this.tier === 9 ? this.cost.pow(this.boughtBefore10 + 1).lte(this.currencyAmount) : this.cost.lte(this.currencyAmount);
  }

  /**
   * @returns {boolean}
   */
  get isAffordableUntil10() {
    if (!player.break && this.cost.gt(DC.NUMMAX)) return false;
    if (this.tier === 9) return this.cost.pow(10).lte(this.currencyAmount);
    return this.costUntil10.lte(this.currencyAmount);
  }

  get isAvailableForPurchase() {
    // 短个路
    if (!EternityMilestone.unlockAllND.isReached) {
      if (this.tier > DimBoost.totalBoosts.plus(4).toNumber()) return false;
      const prev = this.tier > 1 ? AntimatterDimension(this.tier - 1) : null;
      const hasPrevTier = this.tier === 1 || prev.amount.gt(0) || prev.totalAmount.gt(0);
      if (!hasPrevTier) return false;
    }
    if (Slabdrill.isCursed) return this.tier < Math.max(Math.min(Math.floor((player.celestials.slabdrill.goodbyeTick - 30000) / 1000), 10), 2);
    return this.tier < 7 || !NormalChallenge(10).isRunning;
  }

  reset() {
    this.amount = DC.D0;
    this.bought = DC.D0;
    this.costBumps = DC.D0;
  }

  resetAmount() {
    this.amount = DC.D0;
  }

  challengeCostBump() {
    if (InfinityChallenge(5).isRunning && !Slabdrill.isCursed) this.multiplyIC5Costs();
    else if (NormalChallenge(9).isRunning) this.multiplySameCosts();
  }

  multiplySameCosts() {
    for (const dimension of AntimatterDimensions.all.filter(dim => dim.tier !== this.tier)) {
      if (dimension.cost.max(1).log10().floor().eq(this.cost.max(1).log10().floor())) {
        dimension.costBumps = dimension.costBumps.add(1);
      }
    }
    if (Tickspeed.cost.max(1).log10().floor().eq(this.cost.max(1).log10().floor())) player.chall9TickspeedCostBumps = player.chall9TickspeedCostBumps.add(1);
  }

  multiplyIC5Costs() {
    for (const dimension of AntimatterDimensions.all.filter(dim => dim.tier !== this.tier)) {
      if (this.tier <= 4 && dimension.cost.lt(this.cost)) {
        dimension.costBumps = dimension.costBumps.add(1);
      } else if (this.tier >= 5 && dimension.cost.gt(this.cost)) {
        dimension.costBumps = dimension.costBumps.add(1);
      }
    }
  }

  get multiplier() {
    return GameCache.antimatterDimensionFinalMultipliers[this.tier].value;
  }

  get cappedProductionInNormalChallenges() {
    if (Alpha.isRunning && Alpha.currentStage < 3) return DC.E300;
    const postBreak = (player.break && !NormalChallenge.isRunning) ||
      InfinityChallenge.isRunning ||
      Enslaved.isRunning;
    const trueHardcap = player.break2 ? (Pelle.isDoomed ? DC.ENUMMAX : LHC.breakingPoint) : DC.E9E15;
    return postBreak ? trueHardcap : DC.E315;
  }

  get productionPerSecond() {
    const tier = this.tier;
    if (Laitela.isRunning && tier > Laitela.maxAllowedDimension) return DC.D0;
    const rawAmount = this.totalAmount;
    if (rawAmount.eq(0)) return DC.D0;
    const tick = Lazy._tickCounter;
    const epoch = AntimatterDimensions._prodEpoch;
    const ts = tier === 9 ? DC.D1 : Tickspeed.perSecond;
    const mult = this.multiplier;
    if (this._prodCache &&
      this._prodTick === tick &&
      this._prodEpoch === epoch &&
      this._prodAmtSign === rawAmount.sign &&
      this._prodAmtLayer === rawAmount.layer &&
      this._prodAmtMag === rawAmount.mag &&
      this._prodMultLayer === mult.layer &&
      this._prodMultMag === mult.mag &&
      this._prodTsLayer === ts.layer &&
      this._prodTsMag === ts.mag) {
      return this._prodCache;
    }
    const res = this._calcProductionPerSecond(tier, rawAmount, mult, ts);
    this._prodTick = tick;
    this._prodEpoch = epoch;
    this._prodAmtSign = rawAmount.sign;
    this._prodAmtLayer = rawAmount.layer;
    this._prodAmtMag = rawAmount.mag;
    this._prodMultLayer = mult.layer;
    this._prodMultMag = mult.mag;
    this._prodTsLayer = ts.layer;
    this._prodTsMag = ts.mag;
    this._prodCache = res;
    return res;
  }

  _calcProductionPerSecond(tier, amount, mult, ts) {
    if (NormalChallenge(12).isRunning) {
      if (tier === 2) amount = amount.pow(1.6);
      if (tier === 4) amount = amount.pow(1.4);
      if (tier === 6) amount = amount.pow(1.2);
    }
    if (Slabdrill.coreActive) return amount.times(mult);
    let production = (tier === 1 || (tier === 2 && NormalChallenge(12).isRunning))
      ? CMilestones.antimatterEqualizer(amount.times(mult), ts)
      : amount.times(mult).times(ts);
    if (NormalChallenge(2).isRunning) {
      production = production.times(player.chall2Pow);
    }
    if ((tier === 1 || (tier === 2 && NormalChallenge(12).isRunning)) && !player.compression.active) {
      if (NormalChallenge(3).isRunning) {
        production = production.times(player.chall3Pow);
      }
      if (production.gt(1)) {
        production = production.pow(Accelerators.potency.effectValue1);
      }
      if (production.gt(1)) {
        production = production.powEffectOf(ResurgenceUpgrade.synergy5);
      }
      if (production.gt(10)) {
        const log10 = production.log10();
        const eg = Currency.endgames.value;
        const endgameMult = Pelle.isDoomed ? 1 + (Math.log10(Math.min(eg, 1e6) * Math.max(Math.log2(eg + 1) - Math.log2(5e5), 1) + 1) / 80) : 1 + (Math.log10(Math.min(eg, 1e6) * Math.max(Math.log2(eg + 1) - Math.log2(5e5), 1) + 1) / 200);
        const endgameMultValue = (EndgameMilestone.endgameAntimatter.isReached && !player.disablePostReality) ? endgameMult : 1;
        const singDoomEffect = SingularityMilestone.singAMDoomDilation.effectOrDefault(1);
        const singDoomMult = singDoomEffect instanceof Decimal ? singDoomEffect.toNumber() : singDoomEffect;
        const pelleOnly = Pelle.isDoomed ? DivineDimensions.conversionFormula2 * Accelerators.cosmic.effectValue2 * EndgameMastery(222).effectOrDefault(1) * singDoomMult * EndgameMastery(301).effectOrDefault(DC.D1).toNumber() : 1;
        production = Decimal.pow10(Decimal.pow(log10, getAdjustedGlyphEffect("effarigantimatter") * Effects.product(EndgameMastery(101), EndgameUpgrade(15), SingularityMilestone.antimatterExponentPower, Achievement(233)) * endgameMultValue * EtherealStars.black.reward.toNumber() * pelleOnly));
      }
      if (production.gt(AD_THRESH_1E150) && Pelle.isDoomed && player.celestials.pelle.divinities < 1) {
        const log10 = production.log10();
        production = Decimal.pow10(Decimal.pow(log10.div(1e150), 0.5).times(1e150));
      }
      if (production.gt(AD_THRESH_1E225) && Pelle.isDoomed && player.celestials.pelle.divinities < 1) {
        const log10 = production.log10();
        production = Decimal.pow10(Decimal.pow(log10.div(1e225), 0.1).times(1e225));
      }
      if (production.gt(AD_THRESH_9E15) && Pelle.isDoomed && player.celestials.pelle.divinities >= 1) {
        const log10 = production.log10();
        production = Decimal.pow10(Decimal.pow(log10.div(9e15), 0.16 / Math.pow(2, player.celestials.pelle.divinities)).times(9e15));
      }
      if (production.gt(1e10) && Pelle.isDoomed) {
        const log10 = production.log10().log10();
        production = Decimal.pow10(Decimal.pow10(Decimal.pow(log10, DivinityUpgrade.divineL1U4.effectOrDefault(1) * Accelerators.cosmic.effectValue3)));
      }
      if (ResurgenceUpgrade.ipSurge.isBought && !player.disablePostReality) {
        production = production.times(gainedInfinityPoints().max(1));
      }
      if (ResurgenceUpgrade.epSurge.isBought && !player.disablePostReality) {
        production = production.times(gainedEternityPoints().max(1));
      }
      if (production.gt(AD_THRESH_1E200) && !Pelle.isDoomed && !player.endgame.overcharge.isRunning && !Slabdrill.isCursed) {
        const log10 = production.log10();
        production = Decimal.pow10(Decimal.pow(log10.div(1e200), 1 / Accelerators.emptiness.effectValue3).times(1e200));
      }
      if (production.gt(AD_THRESH_1E260) && !Pelle.isDoomed && !player.endgame.overcharge.isRunning && !Slabdrill.isCursed) {
        const log10 = production.log10();
        production = Decimal.pow10(Decimal.pow(log10.div(1e260), 0.01).times(1e260));
      }
      if (production.gt(AD_THRESH_1E280) && !Pelle.isDoomed && !player.endgame.overcharge.isRunning && !Slabdrill.isCursed) {
        const log10 = production.log10();
        production = Decimal.pow10(Decimal.pow(log10.div(1e280), 0.2).times(1e280));
      }
      if (production.gt(10) && LHC.nullifiedVoidRunning) {
        const log10 = production.log10();
        production = Decimal.pow10(Decimal.pow(log10, 0.01));
      }
      if (production.gt(AD_THRESH_2E99) && Slabdrill.isCursed) {
        const log10 = production.log10();
        production = Decimal.pow10(Decimal.pow(log10.div(2e99), 0.1).times(2e99));
      }
      if (production.gt(1) && player.endgame.overcharge.isRunning) {
        const slog = this._cachedSlog(production);
        production = Decimal.tetrate(10, slog.times(0.75).toNumber());
        if (DivinityMilestone.powerBurst.isReached && production.gt(1)) {
          production = production.pow(Time.thisEndgameRealTime.totalSeconds.max(1).log10().pow(0.5).div(10).add(1));
        }
      }
      if (production.gt(1) && player.universes.current === 1) {
        const slog = this._cachedSlog(production);
        production = Decimal.tetrate(10, slog.times(0.9).toNumber());
      }
      if (production.gt(1) && player.universes.current === 2) {
        const slog = this._cachedSlog(production);
        production = Decimal.tetrate(10, slog.times(0.5).add(1).add(AntimatterDimensions._getMolecularMassSlogBonus()).toNumber());
      }
    }
    if ((tier === 1 || (tier === 2 && NormalChallenge(12).isRunning)) && player.compression.active) {
      if (production.gt(AD_THRESH_1E25)) {
        const log10 = production.log10();
        production = Decimal.pow10(Decimal.pow(log10.div(1e25), 0.1).times(1e25));
      }
    }
    if ((tier !== 1 && (tier !== 2 || !NormalChallenge(12).isRunning)) && NormalChallenge(12).isCharged && ((player.break && !NormalChallenge.isRunning) || InfinityChallenge.isRunning || Enslaved.isRunning)) production = production.min(amount.times(mult).times(NormalChallenge(2).isRunning ? player.chall2Pow : 1));
    else production = production.min(this.cappedProductionInNormalChallenges);
    return production;
  }

  _cachedSlog(val) {
    if (this._slogRes &&
      this._slogSign === val.sign &&
      this._slogLayer === val.layer &&
      this._slogMag === val.mag) {
      return this._slogRes;
    }
    const res = val.slog();
    this._slogSign = val.sign;
    this._slogLayer = val.layer;
    this._slogMag = val.mag;
    this._slogRes = res;
    return res;
  }
}

/**
 * @function
 * @param {number} tier
 * @return {AntimatterDimensionState}
 */
export const AntimatterDimension = AntimatterDimensionState.createAccessor();

export const AntimatterDimensions = {
  /**
   * @type {AntimatterDimensionState[]}
   */
  all: AntimatterDimension.index.compact(),

  reset() {
    for (const dimension of AntimatterDimensions.all) {
      dimension.reset();
    }
    GameCache.dimensionMultDecrease.invalidate();
  },

  resetUpToNine() {
    for (const dimension of AntimatterDimensions.all.slice(0, 8)) {
      dimension.reset();
    }
    GameCache.dimensionMultDecrease.invalidate();
  },

  resetAmountUpToTier(maxTier) {
    for (const dimension of AntimatterDimensions.all.slice(0, maxTier)) {
      dimension.resetAmount();
    }
  },

  _getMolecularMassSlogBonus() {
    const mm = Currency.molecularMass.value;
    const tick = Lazy._tickCounter;
    if (this._mmSlogBonus !== undefined &&
      this._mmSlogTick === tick &&
      this._mmSlogSign === mm.sign &&
      this._mmSlogLayer === mm.layer &&
      this._mmSlogMag === mm.mag) {
      return this._mmSlogBonus;
    }
    const res = mm.max(1).slog().div(2).sub(1).max(0);
    this._mmSlogTick = tick;
    this._mmSlogSign = mm.sign;
    this._mmSlogLayer = mm.layer;
    this._mmSlogMag = mm.mag;
    this._mmSlogBonus = res;
    return res;
  },

  _commonNDPowCache: new Lazy(() => {
    let exp = Effects.mulFactor(
      getAdjustedGlyphEffect("powerpow") * getAdjustedGlyphEffect("effarigdimensions") *
        getAdjustedGlyphEffect("curseddimensions") * Ra.momentumValue,
      Effects.decimalProduct(
        InfinityUpgrade.totalTimeMult.chargedEffect,
        InfinityUpgrade.thisInfinityTimeMult.chargedEffect,
        AlchemyResource.power,
        Achievement(183),
        PelleRifts.paradox,
        SingularityMilestone.dimensionPow,
        Ra.unlocks.allDimPowTT,
        BreakInfinityUpgrade.totalAMMult.chargedEffect,
        BreakInfinityUpgrade.currentAMMult.chargedEffect,
        BreakInfinityUpgrade.infinitiedMult.chargedEffect,
        BreakInfinityUpgrade.achievementMult.chargedEffect,
        BreakInfinityUpgrade.slowestChallengeMult.chargedEffect
      )
    );
    if (InfinityChallenge(4).isCompleted) {
      exp = Effects.mulFactor(exp, InfinityChallenge(4).reward.effectValue);
    }
    if (ExpansionPack.pellePack.isBought && !player.disablePostReality) {
      exp = Effects.mulFactor(exp, Decimal.pow(Decimal.log10(player.records.bestEndgame.galaxies.max(1)).div(100), 1.5).add(1));
    }
    exp = Effects.mulFactor(exp, VUnlocks.adPow.effectOrDefault(1));
    if (Pelle.isDoomed && PelleCelestialUpgrade.vMilestones1.canBeApplied) {
      exp = Effects.mulFactor(exp, VUnlocks.adPow.effectValue);
    }
    if (PelleStrikes.infinity.hasStrike && !PelleStrikes.infinity.isDestroyed()) exp = Effects.mulFactor(exp, 0.5);
    if (Ascensions.dbA.isUnlocked) exp = Effects.mulFactor(exp, DimBoost.powerToND);
    if (SlabdrillUnlocks.infinity.isUnlocked) exp = Effects.mulFactor(exp, Slabdrill.slabPowers.adPow());
    if (Slabdrill.isCursed) {
      if (InfinityChallenge(8).reward.canBeApplied) exp = Effects.mulFactor(exp, InfinityChallenge(8).reward.effectValue);
      if (NormalChallenge(10).isRunning) exp = Effects.mulFactor(exp, 0.75);
      if (NormalChallenge(12).isRunning) exp = Effects.mulFactor(exp, 0.5 + player.chall2Pow / 2);
      if (EternityChallenge(3).isRunning) exp = Effects.mulFactor(exp, 0.5);
      if (SlabdrillUnlocks.eternityChallengeTen.isUnlocked) exp = Effects.mulFactor(exp, 0.75);
    }
    return exp;
  }),

  _commonPostFinalPowCache: new Lazy(() => {
    let exp = Effects.decimalProduct(BreakEternityUpgrade.antimatterDimensionPow);
    if (Alpha.isRunning) exp = Effects.mulFactor(exp, AlphaUnlocks.timestudy181.effects.nerf.effectOrDefault(1));
    if (!player.disablePostReality) exp = Effects.mulFactor(exp, AlphaUnlocks.timestudy181.effects.buff.effectOrDefault(1));
    if (LHC.voidRunning) {
      exp = Effects.mulFactor(exp, Effects.decimalProduct(
        Accelerators.potency._milestones[0],
        Accelerators.emptiness._milestones[0]
      ));
      exp = Effects.mulFactor(exp, Accelerators.emptiness.effectValue1);
      if (DivinityMilestone.celestialSurge.isReached) exp = Effects.mulFactor(exp, 2);
      if (DivinityMilestone.finalRebirth.isReached) {
        exp = Effects.mulFactor(exp, Time.thisEndgameRealTime.totalSeconds.max(1).log10().div(5).pow(3).add(1));
      }
      exp = Effects.mulFactor(exp, Currency.nullParticles.value.max(1).log10().div(5).add(1).pow(5));
    }
    if (ResurgenceUpgrade.achSurge.isBought && !player.disablePostReality) {
      exp = Effects.mulFactor(exp, Achievements.powerConv(Achievements.power));
    }
    return Effects.mulFactor(exp, NormalChallenge(2).chargedEffect);
  }),

  _commonPostFinalExtrasCache: new Lazy(() => {
    const slabCursed = Slabdrill.isCursed;
    const slabCore = Slabdrill.coreActive;
    const ndMultDT = DilationUpgrade.ndMultDT.effectOrDefault(1);
    const compMult = Effects.decimalProduct(CompressionUpgrade.adMultTR, CompressionUpgrade.adBigMultTR);
    const ach231 = Achievement(231).effectOrDefault(1);
    const redStar = EtherealStars.red.reward;
    const overchargePenalty = player.endgame.overcharge.isRunning ? Ascension.overchargePenalty : 1;
    let combinedDilate = Effects.mulFactor(ach231, redStar);
    if (overchargePenalty !== 1) combinedDilate = Effects.mulFactor(combinedDilate, overchargePenalty);
    const u1Active = player.universes.current === 1;
    return {
      slabCursed,
      slabMaxTier: slabCursed ? (Math.max(Math.min(Math.floor((player.celestials.slabdrill.goodbyeTick - 30000) / 1000), 10), 2) - 1) : 9,
      nc10Running: NormalChallenge(10).isRunning,
      slabCore,
      slabCoreMult: slabCore ? Slabdrill.slabPowers.adMult() : DC.D1,
      ec11Running: EternityChallenge(11).isRunning,
      isDilated: player.dilation.active || (PelleStrikes.dilation.hasStrike && !PelleStrikes.dilation.isDestroyed()),
      enslavedRunning: Enslaved.isRunning,
      effarigRunning: Effarig.isRunning,
      vRunning: V.isRunning,
      dilationPow: getAdjustedGlyphEffect("dilationpow"),
      ndMultDT,
      ndMultDTIsOne: ndMultDT === 1 || (ndMultDT instanceof Decimal && ndMultDT.layer === 0 && ndMultDT.mag === 1 && ndMultDT.sign === 1),
      inflationThreshold: AlchemyResource.inflation.isUnlocked ? AlchemyResource.inflation.effectValue : null,
      nc12Charged: NormalChallenge(12).chargedEffect,
      nc3Charged: NormalChallenge(3).chargedEffect,
      combinedDilate,
      compressionActive: player.compression.active,
      compMult,
      compMultIsOne: compMult.layer === 0 && compMult.mag === 1 && compMult.sign === 1,
      u1Active,
      u1Exp: u1Active
        ? Decimal.pow(0.1, Decimal.pow(0.9, Currency.relativisticParticles.value.max(10).log10().log10().pow(2)))
        : DC.D1
    };
  }),

  _commonNDExtrasCache: new Lazy(() => {
    const b10mA = Ascensions.b10mA.isUnlocked;
    const sacA = Ascensions.sacA.isUnlocked;
    const slabCursed = Slabdrill.isCursed;
    const ic4Running = InfinityChallenge(4).isRunning;
    const a12 = Achievement(12).effectOrDefault(1);
    const a13 = Achievement(13).effectOrDefault(1);
    const a14 = Achievement(14).effectOrDefault(1);
    const a15 = Achievement(15).effectOrDefault(1);
    const a16 = Achievement(16).effectOrDefault(1);
    const a17 = Achievement(17).effectOrDefault(1);
    const a23 = Achievement(23).effectOrDefault(1);
    const a34 = Achievement(34).effectOrDefault(1);
    const a64 = Achievement(64).effectOrDefault(1);
    const ts71 = !sacA ? TimeStudy(71).effectOrDefault(1) : 1;
    const ts214 = !sacA ? TimeStudy(214).effectOrDefault(1) : 1;
    const m = Effects.mulFactor;
    const lt8 = m(a34, ts71);
    const tierMults = [
      1,
      m(m(lt8, a64), slabCursed ? ts214 : 1),
      m(m(lt8, a64), a12),
      m(m(lt8, a64), a13),
      m(m(m(lt8, a64), a13), a14),
      m(m(lt8, a13), a15),
      m(m(m(lt8, a13), a15), a16),
      m(m(m(lt8, a13), a15), a17),
      m(m(m(a13, a15), a23), slabCursed ? 1 : ts214),
      1
    ];
    return {
      b10mA,
      sacA,
      continuumActive: Laitela.continuumActive,
      buy10Mult: b10mA ? DC.D1 : AntimatterDimensions.buyTenMultiplier,
      buyOoMPower: b10mA ? AntimatterDimensions.buyOoMPower : DC.D0,
      breakInfMult: DC.D1.timesEffectOf(BreakInfinityUpgrade.infinitiedMult),
      ts31: TimeStudy(31).effectOrDefault(1),
      ach43: Achievement(43).isUnlocked,
      slabCursed,
      slabAdMult: slabCursed ? Slabdrill.slabPowers.adMult() : DC.D1,
      tierMults,
      ic4Running,
      ic4Val: ic4Running ? InfinityChallenge(4).effectValue : 1,
      sacTotalPower: sacA ? Sacrifice.totalPower : 1,
      ts71Pow: (sacA && TimeStudy(71).canBeApplied) ? TimeStudy(71).effectValue : 1,
      ts214Pow: (sacA && TimeStudy(214).canBeApplied) ? TimeStudy(214).effectValue : 1,
      ts234Pow: (sacA && TimeStudy(234).canBeApplied) ? TimeStudy(234).effectValue : 1
    };
  }),

  _ic8RewardCache: new Lazy(() => InfinityChallenge(8).reward.effectOrDefault(1)),

  _buyTenMultCache: new Lazy(() => AntimatterDimensions._calcBuyTenMultiplier()),

  _buyOoMPowerCache: new Lazy(() => AntimatterDimensions._calcBuyOoMPower()),

  _prodEpoch: 0,

  invalidateCaches() {
    this._prodEpoch++;
    this._commonNDPowCache.invalidate();
    this._commonPostFinalPowCache.invalidate();
    this._commonPostFinalExtrasCache.invalidate();
    this._commonNDExtrasCache.invalidate();
    this._ic8RewardCache.invalidate();
    this._buyTenMultCache.invalidate();
    this._buyOoMPowerCache.invalidate();
  },

  get buyTenMultiplier() {
    return this._buyTenMultCache.value;
  },

  _calcBuyTenMultiplier() {
    if (Slabdrill.isCursed && NormalChallenge(7).isRunning) return DimBoost.totalBoosts.min(5).add(1).times(5);
    if (NormalChallenge(7).isRunning) return DC.D2.min(DimBoost.totalBoosts.div(5).add(1));

    let mult = DC.D2.plusEffectsOf(
      Achievement(141).effects.buyTenMult,
      EternityChallenge(3).reward
    );

    mult = mult.timesEffectsOf(
      InfinityUpgrade.buy10Mult,
      Achievement(58)
    ).times(getAdjustedGlyphEffect("powerbuy10"));

    mult = mult.pow(getAdjustedGlyphEffect("effarigforgotten")).powEffectOf(InfinityUpgrade.buy10Mult.chargedEffect);
    mult = mult.pow(ImaginaryUpgrade(14).effectOrDefault(1));
    mult = mult.pow(SingularityMilestone.perPurchaseDimMult.effectOrDefault(1));

    if (Slabdrill.isCursed) mult = mult.times(20);
    if (Slabdrill.isCursed && BreakInfinityUpgrade.galaxyBoost.isBought) mult = mult.times(2);

    return mult;
  },

  get buyOoMPower() {
    return this._buyOoMPowerCache.value;
  },

  _calcBuyOoMPower() {
    return this.buyTenMultiplier.max(10).log10().log10().div(100).times(NormalChallenge(7).chargedEffect);
  },

  tick(diff, realDiff) {
    // Stop producing antimatter at Big Crunch goal because all the game elements
    // are hidden when pre-break Big Crunch button is on screen.
    const hasBigCrunchGoal = !player.break || Player.isInAntimatterChallenge;
    // 只有进虚无才用 pendAmount 与 conversionToNull，怎么外面每帧也在做多余的 productionPerSecond
    let amountGained;
    if (LHC.voidRunning) {
      const pendAmount = AntimatterDimension(1).productionPerSecond;
      if (pendAmount.sign > 0) {
        const amountLost = Decimal.pow(pendAmount, 0.01);
        amountGained = amountLost.sign === 0 ? DC.D0 : pendAmount.div(amountLost);
        const logLost = amountLost.max(1).log10();
        const conversionToNull = logLost.pow(Decimal.log10(logLost.max(1)));
        Currency.nullMatter.add(conversionToNull.times(diff).div(1000));
      } else {
        amountGained = DC.D0;
      }
    }
    if (hasBigCrunchGoal && Currency.antimatter.gte(Player.infinityGoal)) return;

    let maxTierProduced = EternityChallenge(3).isRunning ? 3 :
      ((player.celestials.slabdrill.goodbyeTick >= 40000 || Slabdrill.isDestroyed) ? 8 : 7);
    let nextTierOffset = 1;
    if (NormalChallenge(12).isRunning) {
      maxTierProduced--;
      nextTierOffset++;
    }
    const subDiffSec = diff instanceof Decimal ? diff.div(10000) : diff / 10000;
    const subRealDiffSec = (maxTierProduced + nextTierOffset === 9) ? (typeof realDiff === "number" ? realDiff / 10000 : realDiff.div(10000)) : subDiffSec;
    for (let tier = maxTierProduced; tier >= 1; --tier) {
      AntimatterDimension(tier + nextTierOffset).produceDimensionsSec(
        AntimatterDimension(tier), (tier + nextTierOffset === 9) ? subRealDiffSec : subDiffSec);
    }
    if (AntimatterDimension(1).amount.gt(0)) {
      player.requirementChecks.eternity.noAD1 = false;
    }
    if (player.requirementChecks.endgame.onlyLowDims &&
      (AntimatterDimension(8).amount.gt(0) || AntimatterDimension(8).continuumAmount.gt(0))) {
      player.requirementChecks.endgame.onlyLowDims = false;
    }
    if (!LHC.voidRunning) {
      AntimatterDimension(1).produceCurrency(Currency.antimatter, diff);
    }
    if (LHC.voidRunning) {
      Currency.antimatter.add(amountGained.times(diff).div(1000));
    }
    if (NormalChallenge(12).isRunning) {
      AntimatterDimension(2).produceCurrency(Currency.antimatter, diff);
    }
    // Production may overshoot the goal on the final tick of the challenge
    if (hasBigCrunchGoal) Currency.antimatter.dropTo(Player.infinityGoal);
  }
};

