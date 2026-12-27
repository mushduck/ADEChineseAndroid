import TWEEN from "tween.js";

import { ElectronRuntime, SteamRuntime } from "@/steam";

import { deepmergeAll } from "@/utility/deepmerge";
import { DEV } from "@/env";
import { SpeedrunMilestones } from "./core/speedrun";
import { Cloud } from "./core/storage";
import { supportedBrowsers } from "./supported-browsers";

import Payments from "./core/payments";
import { UpdateChecker } from "./core/update-checker";

import { sha512_256 } from "js-sha512";

if (GlobalErrorHandler.handled) {
  throw new Error("Initialization failed");
}
GlobalErrorHandler.cleanStart = true;

function applyNewsOptionsMigration() {
  if (!window.player || !player.options) return;
  if (typeof player.options.news !== 'object' || player.options.news.enabled === undefined) {
    player.options.news = {
      enabled: true,
      repeatBuffer: 40,
      AIChance: 1,           
      ENDChance: 0,          
      StoryChance: 0,        
      MatureChance: 0,       
      speed: 1,
      includeAnimated: false 
    };
    if (typeof GameStorage?.save === "function") {
      GameStorage.save();
    }
  }
}

export function playerInfinityUpgradesOnReset() {

  const infinityUpgrades = new Set(
    ["timeMult", "dimMult", "timeMult2",
      "skipReset1", "skipReset2", "unspentBonus",
      "27Mult", "18Mult", "36Mult", "resetMult",
      "skipReset3", "passiveGen", "45Mult",
      "resetBoost", "galaxyBoost", "skipResetGalaxy",
      "ipOffline"]
  );

  const breakInfinityUpgrades = new Set(
    ["timeMult", "dimMult", "timeMult2",
      "skipReset1", "skipReset2", "unspentBonus",
      "27Mult", "18Mult", "36Mult", "resetMult",
      "skipReset3", "passiveGen", "45Mult",
      "resetBoost", "galaxyBoost", "skipResetGalaxy",
      "totalMult", "currentMult", "postGalaxy",
      "challengeMult", "achievementMult", "infinitiedMult",
      "infinitiedGeneration", "autoBuyerUpgrade", "autobuyMaxDimboosts",
      "ipOffline"]
  );

  if (player.celestials.pelle.doomed && DivinityMilestone.pelleQoL.isReached) {
    player.infinityUpgrades = breakInfinityUpgrades;
    player.infinityRebuyables = [8, 7, 10];
    return;
  }

  if (PelleUpgrade.keepBreakInfinityUpgrades.canBeApplied) {
    player.infinityUpgrades = new Set([...player.infinityUpgrades].filter(u => breakInfinityUpgrades.has(u)));
    return;
  }

  if (PelleUpgrade.keepInfinityUpgrades.canBeApplied) {
    player.infinityUpgrades = new Set([...player.infinityUpgrades].filter(u => infinityUpgrades.has(u)));
    player.infinityRebuyables = [0, 0, 0];
    GameCache.tickSpeedMultDecrease.invalidate();
    GameCache.dimensionMultDecrease.invalidate();
    return;
  }

  if ((RealityUpgrade(10).isBought && !player.disablePostReality) || EternityMilestone.keepBreakUpgrades.isReached) {
    player.infinityUpgrades = breakInfinityUpgrades;
    player.infinityRebuyables = Slabdrill.isCursed ? [23, 22, 10] : (Alpha.isRunning ? [18, 17, 10] : [8, 7, 10]);
  } else if (EternityMilestone.keepInfinityUpgrades.isReached) {
    player.infinityUpgrades = infinityUpgrades;
    player.infinityRebuyables = [0, 0, 0];
  } else {
    player.infinityUpgrades.clear();
    player.infinityRebuyables = [0, 0, 0];
  }

  if (Pelle.isDoomed) {
    player.infinityUpgrades.clear();
    player.infinityRebuyables = [0, 0, 0];
  }

  GameCache.tickSpeedMultDecrease.invalidate();
  GameCache.dimensionMultDecrease.invalidate();
}

export function playerCelestialInfinityUpgradesOnReset() {

  const celestialInfinityUpgrades = new Set(
    ["gameSpeedMultCIP", "celDimPurchaseBoost", "alphaDecayStartBoost",
      "celDimBoostBuff", "celGalaxyBuff", "celestialMatterConversionBuff",
      "antimatterCelestialDimBuff", "cipGen", "buffedStart"]
  );

  const celestialBreakInfinityUpgrades = new Set(
    ["gameSpeedMultCIP", "celDimPurchaseBoost", "alphaDecayStartBoost",
      "celDimBoostBuff", "celGalaxyBuff", "celestialMatterConversionBuff",
      "antimatterCelestialDimBuff", "cipGen", "buffedStart",
      "autoCD1", "autoCD2", "autoCDPlus",
      "betterAuto", "bulkCelDimBoosts", "celInfGen",
      "celTickspeedCostMult", "celDimCostMult", "cipGen",
      "celDimPurchaseBuff", "celDimboostBuff", "celGalaxyBuff"]
  );

  if (CelestialEternityUpgrade.startBreakInf.isBought) {
    player.endgame.celDimExpansion.celestialInfinityUpgrades = celestialBreakInfinityUpgrades;
    player.endgame.celDimExpansion.celestialInfinityRebuyables = [8, 7, 10, 10, 10, 10];
  } else if (CelestialEternityUpgrade.startInf.isBought) {
    player.endgame.celDimExpansion.celestialInfinityUpgrades = celestialInfinityUpgrades;
    player.endgame.celDimExpansion.celestialInfinityRebuyables = [0, 0, 0, 0, 0, 0];
  } else {
    player.endgame.celDimExpansion.celestialInfinityUpgrades.clear();
    player.endgame.celDimExpansion.celestialInfinityRebuyables = [0, 0, 0, 0, 0, 0];
  }

  GameCache.celestialTickSpeedMultDecrease.invalidate();
  GameCache.celestialDimensionMultDecrease.invalidate();
}

export function breakInfinity() {
  if (!Autobuyer.bigCrunch.hasMaxedInterval) return;
  if (InfinityChallenge.isRunning) return;
  for (const autobuyer of Autobuyers.all) {
    if (autobuyer.data.interval !== undefined) autobuyer.maxIntervalForFree();
  }
  // There's a potential migration edge case involving already-maxed autobuyers; this should give the achievement
  Achievement(61).tryUnlock();
  player.break = (Slabdrill.isCursed && Slabdrill.currentStage === 3) ? true : !player.break;
  TabNotification.ICUnlock.tryTrigger();
  EventHub.dispatch(player.break ? GAME_EVENT.BREAK_INFINITY : GAME_EVENT.FIX_INFINITY);
  GameUI.update();
  if (Alpha.isRunning && Alpha.currentStage === 5) {
    Alpha.advanceLayer();
    Alpha.quotes.breakInfinity.show();
  }
  if (Slabdrill.isCursed && Slabdrill.currentStage === 3) {
    Slabdrill.advanceLayer();
    GameCache.tickSpeedMultDecrease.invalidate();
    GameCache.dimensionMultDecrease.invalidate();
    Glyphs.refreshActive();
    for (const type of BASIC_GLYPH_TYPES) Glyphs.addToInventory(GlyphGenerator.omniGlyph(type));
    Slabdrill.quotes.breakInfinity.show();
  }
}

export function breakEternity() {
  player.break2 = !player.break2;
  EventHub.dispatch(GAME_EVENT.BREAK_ETERNITY);
  GameUI.update();
}

export function celestialBreakInfinity() {
  player.endgame.celDimExpansion.isBroken = !player.endgame.celDimExpansion.isBroken;
  EventHub.dispatch(GAME_EVENT.CELESTIAL_BREAK_INFINITY);
  GameUI.update();
}

let _ipGainCache = null;
let _ipGainTick = -1;
let _ipGainEpoch = -1;
let _ipGainMaxAMSign = 0;
let _ipGainMaxAMLayer = 0;
let _ipGainMaxAMMag = 0;
let _ipGainAMSign = 0;
let _ipGainAMLayer = 0;
let _ipGainAMMag = 0;
let _ipGainBreak = false;

let _epMultCache = null;
let _epMultTick = -1;
let _epMultEpoch = -1;
let _epMultTSLen = -1;
let _epMultUpgSign = 0;
let _epMultUpgLayer = 0;
let _epMultUpgMag = 0;

let _epGainCache = null;
let _epGainTick = -1;
let _epGainEpoch = -1;
let _epGainTSLen = -1;
let _epGainUpgSign = 0;
let _epGainUpgLayer = 0;
let _epGainUpgMag = 0;
let _epGainMaxIPSign = 0;
let _epGainMaxIPLayer = 0;
let _epGainMaxIPMag = 0;
let _epGainGainedIPSign = 0;
let _epGainGainedIPLayer = 0;
let _epGainGainedIPMag = 0;
let _epGainAMSign = 0;
let _epGainAMLayer = 0;
let _epGainAMMag = 0;
let _epGainDilated = false;

let _prestigeGainEpoch = 0;

export function invalidatePrestigeGainCaches() {
  _prestigeGainEpoch++;
}

for (const ev of [
  GAME_EVENT.BIG_CRUNCH_AFTER,
  GAME_EVENT.CELESTIAL_CRUNCH_AFTER,
  GAME_EVENT.ETERNITY_RESET_AFTER,
  GAME_EVENT.CELESTIAL_ETERNITY_RESET_AFTER,
  GAME_EVENT.REALITY_RESET_AFTER,
  GAME_EVENT.SINGULARITY_RESET_AFTER,
  GAME_EVENT.ENDGAME_RESET_AFTER,
  GAME_EVENT.CONDENSE_RESET_AFTER,
  GAME_EVENT.SUPERNOVA_RESET_AFTER,
  GAME_EVENT.DOOM_REALITY_AFTER,
  GAME_EVENT.ARMAGEDDON_AFTER,
  GAME_EVENT.BREAK_INFINITY,
  GAME_EVENT.FIX_INFINITY,
  GAME_EVENT.INFINITY_UPGRADE_BOUGHT,
  GAME_EVENT.INFINITY_UPGRADE_CHARGED,
  GAME_EVENT.INFINITY_UPGRADES_DISCHARGED,
  GAME_EVENT.REALITY_UPGRADE_BOUGHT,
  GAME_EVENT.ACHIEVEMENT_UNLOCKED,
  GAME_EVENT.GLYPHS_CHANGED,
  GAME_EVENT.GLYPHS_EQUIPPED_CHANGED,
  GAME_EVENT.GAME_LOAD
]) {
  EventHub.logic.on(ev, invalidatePrestigeGainCaches);
}

export function gainedInfinityPoints() {
  const tick = Lazy._tickCounter;
  const maxAM = player.records.thisInfinity.maxAM;
  const am = player.antimatter;
  const brk = Boolean(player.break);
  if (_ipGainCache !== null &&
    _ipGainTick === tick &&
    _ipGainEpoch === _prestigeGainEpoch &&
    _ipGainBreak === brk &&
    _ipGainMaxAMSign === maxAM.sign && _ipGainMaxAMLayer === maxAM.layer && _ipGainMaxAMMag === maxAM.mag &&
    _ipGainAMSign === am.sign && _ipGainAMLayer === am.layer && _ipGainAMMag === am.mag) {
    return _ipGainCache;
  }
  const ip = calcGainedInfinityPoints();
  _ipGainTick = tick;
  _ipGainEpoch = _prestigeGainEpoch;
  _ipGainBreak = brk;
  _ipGainMaxAMSign = maxAM.sign; _ipGainMaxAMLayer = maxAM.layer; _ipGainMaxAMMag = maxAM.mag;
  _ipGainAMSign = am.sign; _ipGainAMLayer = am.layer; _ipGainAMMag = am.mag;
  _ipGainCache = ip;
  return ip;
}

let _ipInvCache = null;
let _ipInvTick = -1;
let _ipInvEpoch = -1;
let _ipInvRepSign = 0, _ipInvRepLayer = 0, _ipInvRepMag = 0;
let _ipInvUpgSign = 0, _ipInvUpgLayer = 0, _ipInvUpgMag = 0;

function getIPInvariantParams() {
  const tick = Lazy._tickCounter;
  const repUnlocked = Replicanti.areUnlocked;
  const repAmt = repUnlocked ? Replicanti.amount : DC.D0;
  const ipUpg = player.IPMultPurchases;
  if (_ipInvCache !== null &&
    _ipInvTick === tick &&
    _ipInvEpoch === _prestigeGainEpoch &&
    _ipInvRepSign === repAmt.sign && _ipInvRepLayer === repAmt.layer && _ipInvRepMag === repAmt.mag &&
    _ipInvUpgSign === ipUpg.sign && _ipInvUpgLayer === ipUpg.layer && _ipInvUpgMag === ipUpg.mag) {
    return _ipInvCache;
  }
  const disablePR = Boolean(player.disablePostReality);
  const doomed = Pelle.isDoomed;
  const em141 = EndgameMastery(141).isBought;
  const ipA = Ascensions.ipA.isUnlocked;
  const repPowActive = AlchemyResource.exponential.amount > 0 && ResurgenceUpgrade.repSurge.isBought && !disablePR;
  const glyphInfAlt = GlyphAlteration.isAdded("infinity");
  const raTeresa3 = doomed && PelleCelestialUpgrade.raTeresa3.canBeApplied;
  const secInfIP = (raTeresa3 || glyphInfAlt) ? getSecondaryGlyphEffect("infinityIP") : 1;
  const alphaInfBuff = !disablePR ? AlphaUnlocks.infinity.effects.buff.effectOrDefault(1) : 1;
  const repIpPow = repPowActive ? ReplicantiMultipliers.ipPow : 1;
  const ipMultEff = ipA ? InfinityUpgrade.ipMult.effectOrDefault(1) : 1;
  const em141Eff = em141 ? EndgameMastery(141).effectOrDefault(1) : 1;

  let positiveIPPowers = DC.D1;
  if (raTeresa3 || glyphInfAlt) positiveIPPowers = positiveIPPowers.times(secInfIP);
  if (em141) positiveIPPowers = positiveIPPowers.times(em141Eff);
  if (!disablePR) positiveIPPowers = positiveIPPowers.times(alphaInfBuff);
  if (repPowActive) positiveIPPowers = positiveIPPowers.times(repIpPow);
  if (ipA) positiveIPPowers = positiveIPPowers.times(ipMultEff);

  const div = new Decimal(Effects.min(
    308,
    Achievement(103),
    TimeStudy(111),
    EndgameMastery(151)
  )).max(positiveIPPowers.times(2));

  const pelleDisabled = Pelle.isDisabled("IPMults");
  let params;
  if (pelleDisabled) {
    let pelleMult = DC.D1.timesEffectsOf(PelleRifts.vacuum).times(Pelle.specialGlyphEffect.infinity);
    if (PelleDestructionUpgrade.timestudy41.canBeApplied) pelleMult = pelleMult.timesEffectOf(TimeStudy(41));
    if (PelleDestructionUpgrade.timestudy51.canBeApplied) pelleMult = pelleMult.timesEffectOf(TimeStudy(51));
    if (PelleDestructionUpgrade.timestudy141.canBeApplied) pelleMult = pelleMult.timesEffectOf(TimeStudy(141));
    if (PelleDestructionUpgrade.timestudy142.canBeApplied) pelleMult = pelleMult.timesEffectOf(TimeStudy(142));
    if (PelleDestructionUpgrade.timestudy143.canBeApplied) pelleMult = pelleMult.timesEffectOf(TimeStudy(143));
    if (PelleAchievementUpgrade.achievement85.canBeApplied) pelleMult = pelleMult.timesEffectOf(Achievement(85));
    if (PelleAchievementUpgrade.achievement93.canBeApplied) pelleMult = pelleMult.timesEffectOf(Achievement(93));
    if (PelleAchievementUpgrade.achievement116.canBeApplied) pelleMult = pelleMult.timesEffectOf(Achievement(116));
    if (PelleAchievementUpgrade.achievement125.canBeApplied) pelleMult = pelleMult.timesEffectOf(Achievement(125));
    if (PelleAchievementUpgrade.achievement141.canBeApplied) pelleMult = pelleMult.timesEffectOf(Achievement(141).effects.ipGain);
    if (PelleDestructionUpgrade.x2IPUpgrade.canBeApplied) pelleMult = pelleMult.timesEffectOf(InfinityUpgrade.ipMult);
    if (PelleDestructionUpgrade.reenableIPDilationUpgrade.canBeApplied) pelleMult = pelleMult.timesEffectOf(DilationUpgrade.ipMultDT);
    if (PelleDestructionUpgrade.destroyedGlyphEffects.canBeApplied) pelleMult = pelleMult.times(getAdjustedGlyphEffect("infinityIP"));
    if (PelleAlchemyUpgrade.alchemyExponential.canBeApplied && repUnlocked) pelleMult = pelleMult.times(ReplicantiMultipliers.ipMult);

    let postPow = 1;
    if (raTeresa3) postPow = Effects.mulFactor(postPow, secInfIP);
    if (em141) postPow = Effects.mulFactor(postPow, em141Eff);
    if (!disablePR) postPow = Effects.mulFactor(postPow, alphaInfBuff);
    if (repPowActive) postPow = Effects.mulFactor(postPow, repIpPow);
    if (ipA) postPow = Effects.mulFactor(postPow, ipMultEff);
    params = { pelleDisabled: true, div, pelleMult, postPow };
  } else {
    const isLaitela = !Teresa.isRunning && !V.isRunning && Laitela.isRunning;
    let postPow = Teresa.isRunning ? 0.55 : (V.isRunning ? 0.5 : 1);
    if (glyphInfAlt) postPow = Effects.mulFactor(postPow, secInfIP);
    if (em141) postPow = Effects.mulFactor(postPow, em141Eff);
    if (!disablePR) postPow = Effects.mulFactor(postPow, alphaInfBuff);
    if (Alpha.isRunning) {
      if (Alpha.currentStage < 12) {
        postPow = Effects.mulFactor(postPow, AlphaUnlocks.infinityDimensions.effects.nerf.effectOrDefault(1));
      }
      const topTier = Alpha.currentStage >= 18 ? 1 : 0;
      if (player.challenge.eternity.current > topTier) {
        postPow = Effects.mulFactor(postPow, Effects.min(
          1,
          AlphaUnlocks.eternityChallengeUnlock.effects.nerf,
          AlphaUnlocks.ecCompletion1.effects.nerf,
          AlphaUnlocks.ecCompletion5.effects.nerf
        ));
      }
    }
    if (repPowActive) postPow = Effects.mulFactor(postPow, repIpPow);
    if (SlabdrillUnlocks.timeStudy181.isUnlocked) postPow = Effects.mulFactor(postPow, 0.9);
    if (ipA) postPow = Effects.mulFactor(postPow, ipMultEff);
    params = {
      pelleDisabled: false,
      div,
      effarigEternity: Effarig.isRunning && Effarig.currentStage === EFFARIG_STAGES.ETERNITY,
      totalIPMult: GameCache.totalIPMult.value,
      isLaitela,
      postPow,
      ipSurge: ResurgenceUpgrade.ipSurge.isBought && !disablePR
    };
  }
  _ipInvTick = tick;
  _ipInvEpoch = _prestigeGainEpoch;
  _ipInvRepSign = repAmt.sign; _ipInvRepLayer = repAmt.layer; _ipInvRepMag = repAmt.mag;
  _ipInvUpgSign = ipUpg.sign; _ipInvUpgLayer = ipUpg.layer; _ipInvUpgMag = ipUpg.mag;
  _ipInvCache = params;
  return params;
}

function calcGainedInfinityPoints() {
  const p = getIPInvariantParams();
  if (p.pelleDisabled) {
    let ip = Decimal.pow10(player.records.thisInfinity.maxAM.add(1).log10().div(p.div).sub(0.75)).times(p.pelleMult);
    ip = Effects.applyPow(ip, p.postPow);
    return ip.floor();
  }
  let ip = player.break
    ? Decimal.pow10(player.records.thisInfinity.maxAM.add(1).log10().div(p.div).sub(0.75))
    : new Decimal(308).div(p.div);
  if (p.effarigEternity) {
    ip = ip.min(DC.E200);
  }
  ip = ip.times(p.totalIPMult);
  if (p.isLaitela) {
    ip = dilatedValueOf(ip);
  }
  ip = Effects.applyPow(ip, p.postPow);
  if (p.ipSurge) ip = ip.min(player.antimatter);
  return ip.floor();
}

function totalEPMult() {
  const tick = Lazy._tickCounter;
  const tsLen = player.timestudy.studies.length;
  const epUpg = player.epmultUpgrades;
  if (_epMultCache !== null &&
    _epMultTick === tick &&
    _epMultEpoch === _prestigeGainEpoch &&
    _epMultTSLen === tsLen &&
    _epMultUpgSign === epUpg.sign && _epMultUpgLayer === epUpg.layer && _epMultUpgMag === epUpg.mag) {
    return _epMultCache;
  }
  let ep;
  if (Pelle.isDisabled("EPMults")) {
    ep = Pelle.specialGlyphEffect.time.timesEffectOf(PelleRifts.vacuum.milestones[2]);
    if (PelleDestructionUpgrade.x5EPUpgrade.canBeApplied && !Ascensions.epA.isUnlocked) ep = ep.timesEffectOf(EternityUpgrade.epMult);
    if (PelleDestructionUpgrade.timestudy61.canBeApplied) ep = ep.timesEffectOf(TimeStudy(61));
    if (PelleDestructionUpgrade.timestudy122.canBeApplied) ep = ep.timesEffectOf(TimeStudy(122));
    if (PelleDestructionUpgrade.timestudy121.canBeApplied) ep = ep.timesEffectOf(TimeStudy(121));
    if (PelleDestructionUpgrade.timestudy123.canBeApplied) ep = ep.timesEffectOf(TimeStudy(123));
    if (PelleRealityUpgrade.knowingExistence.canBeApplied) ep = ep.timesEffectOf(RealityUpgrade(12));
    if (PelleDestructionUpgrade.destroyedGlyphEffects.canBeApplied) ep = ep.times(getAdjustedGlyphEffect("timeEP"));
    if (!player.disablePostReality) ep = ep.times(AlphaUnlocks.timestudy61.effects.buff.effectOrDefault(1));
  } else {
    ep = getAdjustedGlyphEffect("cursedEP")
      .times(ShopPurchase.EPPurchases.currentMult)
      .timesEffectsOf(
        TimeStudy(61),
        TimeStudy(122),
        TimeStudy(121),
        TimeStudy(123),
        RealityUpgrade(12)
      ).times(getAdjustedGlyphEffect("timeEP")).times(player.disablePostReality ? 1 : AlphaUnlocks.timestudy61.effects.buff.effectOrDefault(1));
    if (!Ascensions.epA.isUnlocked) ep = ep.timesEffectOf(EternityUpgrade.epMult);
    if (LHC.voidRunning) ep = ep.timesEffectOf(NullUpgrade.eternityPointMult);
    if (SlabdrillUnlocks.timeStudy181.isUnlocked) ep = ep.times(Slabdrill.slabPowers.epMult());
  }
  _epMultTick = tick;
  _epMultEpoch = _prestigeGainEpoch;
  _epMultTSLen = tsLen;
  _epMultUpgSign = epUpg.sign; _epMultUpgLayer = epUpg.layer; _epMultUpgMag = epUpg.mag;
  _epMultCache = ep;
  return ep;
}

export function gainedEternityPoints() {
  const tick = Lazy._tickCounter;
  const maxIP = player.records.thisEternity.maxIP;
  const gainedIP = gainedInfinityPoints();
  const am = player.antimatter;
  const dilated = Boolean(player.dilation.active);
  const tsLen = player.timestudy.studies.length;
  const epUpg = player.epmultUpgrades;
  if (_epGainCache !== null &&
    _epGainTick === tick &&
    _epGainEpoch === _prestigeGainEpoch &&
    _epGainDilated === dilated &&
    _epGainTSLen === tsLen &&
    _epGainUpgSign === epUpg.sign && _epGainUpgLayer === epUpg.layer && _epGainUpgMag === epUpg.mag &&
    _epGainMaxIPSign === maxIP.sign && _epGainMaxIPLayer === maxIP.layer && _epGainMaxIPMag === maxIP.mag &&
    _epGainGainedIPSign === gainedIP.sign && _epGainGainedIPLayer === gainedIP.layer && _epGainGainedIPMag === gainedIP.mag &&
    _epGainAMSign === am.sign && _epGainAMLayer === am.layer && _epGainAMMag === am.mag) {
    return _epGainCache;
  }
  const ep = calcGainedEternityPoints(gainedIP);
  _epGainTick = tick;
  _epGainEpoch = _prestigeGainEpoch;
  _epGainDilated = dilated;
  _epGainTSLen = tsLen;
  _epGainUpgSign = epUpg.sign; _epGainUpgLayer = epUpg.layer; _epGainUpgMag = epUpg.mag;
  _epGainMaxIPSign = maxIP.sign; _epGainMaxIPLayer = maxIP.layer; _epGainMaxIPMag = maxIP.mag;
  _epGainGainedIPSign = gainedIP.sign; _epGainGainedIPLayer = gainedIP.layer; _epGainGainedIPMag = gainedIP.mag;
  _epGainAMSign = am.sign; _epGainAMLayer = am.layer; _epGainAMMag = am.mag;
  _epGainCache = ep;
  return ep;
}

let _epInvCache = null;
let _epInvTick = -1;
let _epInvEpoch = -1;
let _epInvTSLen = -1;
let _epInvUpgSign = 0, _epInvUpgLayer = 0, _epInvUpgMag = 0;

function getEPInvariantParams() {
  const tick = Lazy._tickCounter;
  const tsLen = player.timestudy.studies.length;
  const epUpg = player.epmultUpgrades;
  if (_epInvCache !== null &&
    _epInvTick === tick &&
    _epInvEpoch === _prestigeGainEpoch &&
    _epInvTSLen === tsLen &&
    _epInvUpgSign === epUpg.sign && _epInvUpgLayer === epUpg.layer && _epInvUpgMag === epUpg.mag) {
    return _epInvCache;
  }
  const timeAlt = GlyphAlteration.isAdded("time");
  const secTimeEP = timeAlt ? getSecondaryGlyphEffect("timeEP") : 1;
  const em142 = EndgameMastery(142).isBought;
  const em142Eff = em142 ? EndgameMastery(142).effectOrDefault(1) : 1;
  const raEP = Ra.unlocks.eternityPointPower.effectOrDefault(1);
  const ach232 = Achievement(232).effectOrDefault(1);
  const epA = Ascensions.epA.isUnlocked;
  const epAMult = epA ? EternityUpgrade.epMult.effectOrDefault(1) : 1;

  let positiveEPPowers = DC.D1;
  if (timeAlt) positiveEPPowers = positiveEPPowers.times(secTimeEP);
  if (em142) positiveEPPowers = positiveEPPowers.times(em142Eff);
  positiveEPPowers = positiveEPPowers.times(raEP).times(ach232);
  if (epA) positiveEPPowers = positiveEPPowers.times(epAMult);

  const div = new Decimal(308 - PelleRifts.recursion.effectValue.toNumber()).max(positiveEPPowers.times(2));
  const epMult = totalEPMult();
  const isLaitela = !Teresa.isRunning && !V.isRunning && Laitela.isRunning;
  const isSlabCursed = Slabdrill.isCursed;

  let postPow = Teresa.isRunning ? 0.55 : (V.isRunning ? 0.5 : 1);
  if (timeAlt) postPow = Effects.mulFactor(postPow, secTimeEP);
  if (em142) postPow = Effects.mulFactor(postPow, em142Eff);
  postPow = Effects.mulFactor(postPow, raEP);
  postPow = Effects.mulFactor(postPow, ach232);
  if (Alpha.isRunning) {
    postPow = Effects.mulFactor(postPow, AlphaUnlocks.eternityChallenge10.effects.nerf.effectOrDefault(1));
    postPow = Effects.mulFactor(postPow, AlphaUnlocks.timeDimension8.effects.nerf.effectOrDefault(1));
  }
  if (SlabdrillUnlocks.timeStudy181.isUnlocked) postPow = Effects.mulFactor(postPow, 0.9);
  if (epA && !isSlabCursed) postPow = Effects.mulFactor(postPow, epAMult);

  const params = {
    div,
    epMult,
    isLaitela,
    postPow,
    isSlabCursed,
    postSlabPow: (epA && isSlabCursed) ? epAMult : 1,
    capE3350: Alpha.isRunning && Alpha.currentStage < 27,
    epSurge: ResurgenceUpgrade.epSurge.isBought && !player.disablePostReality
  };
  _epInvTick = tick;
  _epInvEpoch = _prestigeGainEpoch;
  _epInvTSLen = tsLen;
  _epInvUpgSign = epUpg.sign; _epInvUpgLayer = epUpg.layer; _epInvUpgMag = epUpg.mag;
  _epInvCache = params;
  return params;
}

function calcGainedEternityPoints(gainedIP) {
  const p = getEPInvariantParams();
  let ep = DC.D5.pow(player.records.thisEternity.maxIP.plus(
    gainedIP).add(1).log10().div(p.div).sub(0.7)).times(p.epMult);

  if (p.isLaitela) {
    ep = dilatedValueOf(ep);
  }
  ep = Effects.applyPow(ep, p.postPow);

  if (p.isSlabCursed) {
    if (ep.gt(DC.E2000)) ep = DC.E2000.times(ep.div(DC.E2000).pow(0.25));
    if (ep.gt(DC.E2500)) ep = DC.E2500.times(ep.div(DC.E2500).pow(0.5));
    if (ep.gt(DC.E3000)) ep = DC.E3000.times(ep.div(DC.E3000).pow(0.75));
    ep = Effects.applyPow(ep, p.postSlabPow);
  }

  if (p.capE3350) ep = ep.min(DC.E3350);

  if (p.epSurge) ep = ep.min(player.antimatter);

  return ep.floor();
}

export function requiredIPForEP(epAmount) {
  return Decimal.pow10((Decimal.log(Decimal.divide(epAmount, totalEPMult()), 5).add(0.7)).times(308))
    .clampMin(Number.MAX_VALUE);
}

export function gainedGlyphLevel() {
  const glyphState = getGlyphLevelInputs();
  let rawLevel = Decimal.floor(glyphState.rawLevel);
  let actualLevel = Decimal.floor(glyphState.actualLevel);
  return {
    rawLevel,
    actualLevel
  };
}

export function resetChallengeStuff() {
  player.chall2Pow = 1;
  player.chall3Pow = DC.D0_01;
  Currency.matter.reset();
  player.chall8TotalSacrifice = DC.D1;
  player.postC4Tier = 1;
  if (NormalChallenge(12).isRunning && Slabdrill.isCursed) player.chall2Pow = 0;
}

export function ratePerMinute(amount, time) {
  if (new Decimal(time).eq(0)) return DC.D0;
  return Decimal.divide(amount, new Decimal(time).div(60 * 1000).clampMin(1e-300));
}

// eslint-disable-next-line max-params
export function addInfinityTime(time, realTime, ip, infinities) {
  let challenge = "";
  if (player.challenge.normal.current) challenge = `普通挑战 ${player.challenge.normal.current}`;
  if (player.challenge.infinity.current) challenge = `无限挑战 ${player.challenge.infinity.current}`;
  player.records.recentInfinities.pop();
  player.records.recentInfinities.unshift([time, realTime, ip, infinities, challenge]);
  GameCache.bestRunIPPM.invalidate();
}

export function resetInfinityRuns() {
  player.records.recentInfinities = Array.from(
    { length: 10 },
    () => [DC.E9E15, Number.MAX_VALUE, DC.D1, DC.D1, ""]
  );
  GameCache.bestRunIPPM.invalidate();
}

// Player gains 50% of infinities they would get based on their best infinities/hour crunch if they have the
// milestone and turned on infinity autobuyer with 1 minute or less per crunch
export function getInfinitiedMilestoneReward(ms, considerMilestoneReached) {
  return Autobuyer.bigCrunch.autoInfinitiesAvailable(considerMilestoneReached)
    ? Decimal.floor(player.records.thisEternity.bestInfinitiesPerMs.times(ms).dividedBy(2))
    : DC.D0;
}

// eslint-disable-next-line max-params
export function addEternityTime(time, realTime, ep, eternities) {
  let challenge = "";
  if (player.challenge.eternity.current) {
    const currEC = player.challenge.eternity.current;
    const ec = EternityChallenge(currEC);
    const challText = player.dilation.active ? "膨胀的永恒挑战" : "永恒挑战";
    challenge = `${challText} ${currEC} (${formatInt(ec.completions)}/${formatInt(ec.maxCompletions)})`;
  } else if (player.dilation.active) challenge = "时间膨胀";
  // If we call this function outside of dilation, it uses the existing AM and produces an erroneous number
  const gainedTP = player.dilation.active ? getTachyonGain() : DC.D0;
  player.records.recentEternities.pop();
  player.records.recentEternities.unshift([time, realTime, ep, eternities, challenge, gainedTP]);
  GameCache.averageRealTimePerEternity.invalidate();
}

export function resetEternityRuns() {
  player.records.recentEternities = Array.from(
    { length: 10 },
    () => [DC.E9E15, Number.MAX_VALUE, DC.D1, DC.D1, "", DC.D0]
  );
  GameCache.averageRealTimePerEternity.invalidate();
}

// Player gains 50% of the eternities they would get if they continuously repeated their fastest eternity, if they
// have the auto-eternity milestone and turned on eternity autobuyer with 0 EP
export function getEternitiedMilestoneReward(ms, considerMilestoneReached) {
  return Autobuyer.eternity.autoEternitiesAvailable(considerMilestoneReached)
    ? Decimal.floor(player.records.thisReality.bestEternitiesPerMs.times(ms).dividedBy(2))
    : DC.D0;
}

function isOfflineEPGainEnabled() {
  return player.options.offlineProgress && !Autobuyer.bigCrunch.autoInfinitiesAvailable() &&
    !Autobuyer.eternity.autoEternitiesAvailable();
}

export function getOfflineEPGain(ms) {
  if (!EternityMilestone.autoEP.isReached || !isOfflineEPGainEnabled()) return DC.D0;
  return player.records.bestEternity.bestEPminReality.times(TimeSpan.fromMilliseconds(new Decimal(ms)).totalMinutes.div(4));
}

// Note: realities and ampFactor must be distinct because there are a few things farther up which only multiply
// reality count and none of the other things
// eslint-disable-next-line max-params
export function addRealityTime(time, realTime, rm, level, realities, ampFactor, projIM) {
  let reality = "";
  const celestials = [Teresa, Effarig, Enslaved, V, Ra, Laitela];
  for (const cel of celestials) {
    if (cel.isRunning) reality = cel.displayName;
  }
  const shards = Effarig.shardsGained;
  player.records.recentRealities.pop();
  player.records.recentRealities.unshift([time, realTime, rm.times(ampFactor),
    realities, reality, level, shards.times(ampFactor), projIM]);
}

export function addEndgameTime(time, realTime, cp, dp, endgames) {
  player.records.recentEndgames.pop();
  player.records.recentEndgames.unshift([time, realTime, cp, dp, endgames]);
}

export function addCelestialInfinityTime(time, realTime, cip, celinfinities) {
  player.records.recentCelestialInfinities.pop();
  player.records.recentCelestialInfinities.unshift([time, realTime, cip, celinfinities]);
  GameCache.bestRunCIPPM.invalidate();
}

export function resetCelestialInfinityRuns() {
  player.records.recentCelestialInfinities = Array.from(
    { length: 10 },
    () => [DC.E9E15, Number.MAX_VALUE, DC.D1, DC.D1]
  );
  GameCache.bestRunCIPPM.invalidate();
}

export function addCelestialEternityTime(time, realTime, cep, celeternities) {
  player.records.recentCelestialEternities.pop();
  player.records.recentCelestialEternities.unshift([time, realTime, cep, celeternities]);
}

export function addCondenseTime(time, realTime, vs, condenses) {
  player.records.recentCondenses.pop();
  player.records.recentCondenses.unshift([time, realTime, vs, condenses]);
  GameCache.bestRunVSPM.invalidate();
}

export function resetCondenseRuns() {
  player.records.recentCondenses = Array.from(
    { length: 10 },
    () => [DC.E9E15, Number.MAX_VALUE, DC.D1, DC.D1]
  );
  GameCache.bestRunVSPM.invalidate();
}

export function addSupernovaTime(time, realTime, neb, supernovae) {
  player.records.recentSupernovae.pop();
  player.records.recentSupernovae.unshift([time, realTime, neb, supernovae]);
}

export function gainedInfinities() {
  if (EternityChallenge(4).isRunning) {
    return DC.D1;
  }
  if (Pelle.isDoomed) {
    let pelleInfs = new Decimal(1);
    if (PelleAchievementUpgrade.achievement87.canBeApplied) pelleInfs = new Decimal(Effects.max(1, Achievement(87)));
    if (PelleDestructionUpgrade.timestudy32.canBeApplied) pelleInfs = pelleInfs.timesEffectsOf(TimeStudy(32));
    if (PelleRealityUpgrade.boundlessAmplifier.canBeApplied) pelleInfs = pelleInfs.timesEffectsOf(RealityUpgrade(5));
    if (PelleRealityUpgrade.innumerablyConstruct.canBeApplied) pelleInfs = pelleInfs.timesEffectsOf(RealityUpgrade(7));
    if (PelleAchievementUpgrade.achievement131.canBeApplied) pelleInfs = pelleInfs.timesEffectsOf(Achievement(131).effects.infinitiesGain);
    if (PelleDestructionUpgrade.timestudy191.canBeApplied) pelleInfs = pelleInfs.timesEffectsOf(TimeStudy(191).effects.infinitiesGain);
    if (PelleAchievementUpgrade.achievement164.canBeApplied) pelleInfs = pelleInfs.timesEffectsOf(Achievement(164));
    if (PelleCelestialUpgrade.raV3.canBeApplied) pelleInfs = pelleInfs.timesEffectsOf(Ra.unlocks.continuousTTBoost.effects.infinity);
    if (PelleDestructionUpgrade.destroyedGlyphEffects.canBeApplied) pelleInfs = pelleInfs.times(getAdjustedGlyphEffect("infinityinfmult"));
    if (PelleDestructionUpgrade.singularityMilestones.canBeApplied) pelleInfs = pelleInfs.powEffectOf(SingularityMilestone.infinitiedPow);
    if (!player.disablePostReality) pelleInfs = pelleInfs.pow(AlphaUnlocks.eternityChallenge10.effects.buff.effectOrDefault(1));
    if (ResurgenceUpgrade.curr1Surge.isBought && !player.disablePostReality) pelleInfs = pelleInfs.pow(player.infinities.max(1e10).log10().log10());
    pelleInfs = pelleInfs.pow(BreakInfinityUpgrade.infinitiedGen.chargedEffect.effectOrDefault(1));
    pelleInfs = pelleInfs.pow(NormalChallenge(1).chargedEffect);
    return pelleInfs;
  }
  let infGain = Effects.max(
    1,
    Achievement(87)
  ).toDecimal();

  infGain = infGain.timesEffectsOf(
    TimeStudy(32),
    RealityUpgrade(5),
    RealityUpgrade(7),
    Achievement(131).effects.infinitiesGain,
    TimeStudy(191).effects.infinitiesGain,
    Achievement(164),
    Ra.unlocks.continuousTTBoost.effects.infinity
  );
  infGain = infGain.times(getAdjustedGlyphEffect("infinityinfmult"));
  if (LHC.voidRunning) infGain = infGain.timesEffectOf(NullUpgrade.infinityMult);
  infGain = infGain.powEffectOf(SingularityMilestone.infinitiedPow);
  if (!player.disablePostReality) infGain = infGain.pow(AlphaUnlocks.eternityChallenge10.effects.buff.effectOrDefault(1));
  if (ResurgenceUpgrade.curr1Surge.isBought && !player.disablePostReality) infGain = infGain.pow(player.infinities.max(1e10).log10().log10());
  infGain = infGain.pow(BreakInfinityUpgrade.infinitiedGen.chargedEffect.effectOrDefault(1));
  infGain = infGain.pow(NormalChallenge(1).chargedEffect);
  if (SlabdrillUnlocks.eternityChallengeTen.isUnlocked) {
    infGain = infGain.div(1e20).times(Slabdrill.slabPowers.infMult());
  }
  return infGain;
}

export function gainedCelestialInfinities() {
  return DC.D1;
}

export function gainedCelestialInfinityPoints() {
  const div = 308 * CelestialEternityUpgrade.betterCIP.effectOrDefault(1) * CelestialEternityPlusUpgrade.betterCIPFormula.effectOrDefault(1);
  let cip = player.endgame.celDimExpansion.isBroken
    ? Decimal.pow10(player.records.thisCelestialInfinity.maxCM.add(1).log10().div(div).sub(0.75))
    : new Decimal(308 / div);
  cip = cip.times(GameCache.totalCIPMult.value);

  return cip.floor();
}

function totalCEPMult() {
  return CelestialEternityUpgrade.cepMult.effectOrDefault(1);
}

export function gainedCelestialEternityPoints() {
  let cep = DC.D5.pow(player.records.thisCelestialEternity.maxCIP.plus(
    gainedCelestialInfinityPoints()).add(1).log10().div(308).sub(0.7)).times(totalCEPMult());

  cep = cep.min(DC.E4000).times(Decimal.pow10(1000 / 3).pow(cep.max(1).log10().div(4000).max(1).log10()));

  return cep.floor();
}

export function gainedCondenses() {
  return DC.D1.timesEffectOf(Achievement(261));
}

export function gainedDivineStars() {
  const div = EndgameMastery(231).effectOrDefault(308);
  let divs = Decimal.pow10(player.records.thisCondense.maxVM.add(1).log10().div(div).sub(0.75));
  divs = divs.timesEffectOf(DivinityUpgrade.divineL4U1.effects.stars);
  return divs.floor();
}

function totalNebMult() {
  return DC.D1;
}

export function gainedNebulae() {
  let neb = DC.D5.pow(player.records.thisSupernova.maxVS.plus(
    gainedDivineStars()).add(1).log10().div(308).sub(0.7)).times(totalNebMult());

  neb = neb.min(DC.E100).times(neb.div(DC.E100).max(1).pow(0.1));
  neb = neb.min(DC.E1000).times(neb.div(DC.E1000).max(1).pow(0.1)); // Temporary? Retest after Slabdrill overhaul

  return neb.floor();
}

export function updateRefresh() {
  GameStorage.save();
  location.reload(true);
}

export const GAME_SPEED_EFFECT = {
  FIXED_SPEED: 1,
  TIME_GLYPH: 2,
  BLACK_HOLE: 3,
  TIME_STORAGE: 4,
  SINGULARITY_MILESTONE: 5,
  NERFS: 6,
  CELESTIAL_MATTER: 7,
  RA_BUFFS: 8
};

function shouldApplyMaxThisEndgame() {
  if (Teresa.isRunning || Effarig.isRunning || Enslaved.isRunning || V.isRunning || Ra.isRunning || Laitela.isRunning || Pelle.isDoomed) return false;
  return player.endgame.celestialMatterMultiplier.isActive;
}

/**
  * @param {number[]?} effectsToConsider A list of various game speed changing effects to apply when calculating
  *   the game speed.  If left undefined, all effects will be applied.
  * @param {number?} blackHolesActiveOverride A numerical value which forces all black holes up to its specified index
  *   to be active for the purposes of game speed calculation. This is only used during offline black hole stuff.
  */
const gameSpeedupCache = new Lazy(() => calcGameSpeedupFactor())
  .invalidateEveryTick()
  .invalidateOn(
    GAME_EVENT.GLYPHS_CHANGED,
    GAME_EVENT.BLACK_HOLE_UNLOCKED,
    GAME_EVENT.BLACK_HOLE_UPGRADE_BOUGHT,
    GAME_EVENT.BIG_CRUNCH_AFTER,
    GAME_EVENT.ETERNITY_RESET_AFTER,
    GAME_EVENT.REALITY_RESET_AFTER,
    GAME_EVENT.ENDGAME_RESET_AFTER,
    GAME_EVENT.GAME_LOAD
  );

export function getGameSpeedupFactor(effectsToConsider, _applyMaxThisEndgame, blackHolesActiveOverride) {
  if (effectsToConsider === undefined && _applyMaxThisEndgame === undefined &&
      blackHolesActiveOverride === undefined) {
    return gameSpeedupCache.value;
  }
  return calcGameSpeedupFactor(effectsToConsider, _applyMaxThisEndgame, blackHolesActiveOverride);
}

function calcGameSpeedupFactor(effectsToConsider, _applyMaxThisEndgame, blackHolesActiveOverride) {
  const applyMaxThisEndgame = _applyMaxThisEndgame === undefined ? shouldApplyMaxThisEndgame() : _applyMaxThisEndgame;
  let effects;
  if (effectsToConsider === undefined) {
    effects = [GAME_SPEED_EFFECT.FIXED_SPEED, GAME_SPEED_EFFECT.TIME_GLYPH, GAME_SPEED_EFFECT.BLACK_HOLE,
      GAME_SPEED_EFFECT.TIME_STORAGE, GAME_SPEED_EFFECT.SINGULARITY_MILESTONE, GAME_SPEED_EFFECT.NERFS,
      GAME_SPEED_EFFECT.CELESTIAL_MATTER, GAME_SPEED_EFFECT.RA_BUFFS];
  } else {
    effects = effectsToConsider;
  }

  if (Slabdrill.coreActive) return DC.D1;

  if (effects.includes(GAME_SPEED_EFFECT.FIXED_SPEED)) {
    if (EternityChallenge(12).isRunning || player.endgame.overcharge.isRunning || player.compression.active ||
        (player.universes.current >= 1 && (player.universes.current === 1 || player.universes.current % 2 === 0))) {
      return new Decimal(1 / 1000);
    }
  }

  let factor = DC.D1;
  if (effects.includes(GAME_SPEED_EFFECT.BLACK_HOLE)) {
    if (BlackHoles.areNegative) {
      factor = factor.times(player.blackHoleNegative);
    } else if (!BlackHoles.arePaused) {
      for (const blackHole of BlackHoles.list) {
        if (!blackHole.isUnlocked) break;
        const isActive = blackHolesActiveOverride === undefined
          ? blackHole.isActive
          : blackHole.id <= blackHolesActiveOverride;
        if (!isActive) break;
        factor = factor.times(Decimal.pow(blackHole.power, BlackHoles.unpauseAccelerationFactor));
        factor = factor.times(VUnlocks.achievementBH.effectOrDefault(1));
        if (Pelle.isDoomed && PelleCelestialUpgrade.vMilestones3.canBeApplied) factor = factor.times(VUnlocks.achievementBH.effectValue);
        if (ResurgenceUpgrade.achSurge.isBought && !player.disablePostReality) factor = factor.pow(Achievements.powerConv(VUnlocks.achievementBH.effectOrDefault(1)));
      }
    }
  }

  if (effects.includes(GAME_SPEED_EFFECT.SINGULARITY_MILESTONE)) {
    factor = factor.times(SingularityMilestone.gamespeedFromSingularities.effectOrDefault(1));
  }

  if (effects.includes(GAME_SPEED_EFFECT.TIME_GLYPH)) {
    factor = factor.times(getAdjustedGlyphEffect("timespeed"));
    factor = Decimal.pow(factor, getAdjustedGlyphEffect("effarigblackhole"));
  }

  if (effects.includes(GAME_SPEED_EFFECT.CELESTIAL_MATTER)) {
    const celestialMatterExponent = CelestialDimensions.conversionExponent;
    if (player.endgame.celestialMatter.gt(0) && player.endgame.celestialMatterMultiplier.isActive) {
      factor = factor.times(Decimal.pow(player.endgame.celestialMatter, celestialMatterExponent));
    }
    factor = factor.timesEffectOf(CelestialInfinityUpgrade.gameSpeedMultCIP);
  }

  if (effects.includes(GAME_SPEED_EFFECT.RA_BUFFS)) {
    if (Ra.unlocks.gameSpeedTesseractBoost.canBeApplied) {
      factor = factor.timesEffectOf(Ra.unlocks.gameSpeedTesseractBoost);
    }
    if (Ra.unlocks.gameSpeedImprovement.canBeApplied) {
      factor = factor.powEffectOf(Ra.unlocks.gameSpeedImprovement);
    }
  }

  if (Enslaved.isStoringGameTime && effects.includes(GAME_SPEED_EFFECT.TIME_STORAGE)) {
    const storedTimeWeight = (Ra.unlocks.autoPulseTime.canBeApplied || ExpansionPack.enslavedPack.isBought) && !player.disablePostReality ? 0.99 : 1;
    factor = factor.times(1 - storedTimeWeight).plus(storedTimeWeight);
  }

  // These effects should always be active, but need to be disabled during offline black hole simulations because
  // otherwise it gets applied twice
  if (effects.includes(GAME_SPEED_EFFECT.NERFS)) {
    if (Effarig.isRunning) {
      factor = Effarig.multiplier(factor);
    } else if (Laitela.isRunning) {
      const divisor = (ExpansionPack.laitelaPack.isBought && !player.disablePostReality) ? 5 : 10;
      const nerfModifier = Math.clampMax(Time.thisRealityRealTime.totalMinutes.toNumber() / divisor, 1);
      factor = Decimal.pow(factor, nerfModifier);
    }
  }

  factor = factor.times(PelleUpgrade.timeSpeedMult.effectValue);

  if (!Pelle.isDoomed) factor = factor.pow(Universes.ephemeralLightToDilation);

  if (EndgameUpgrade(7).isBought && applyMaxThisEndgame && !player.disablePostReality) factor = Decimal.clampMin(factor, player.records.thisEndgame.peakGameSpeed);

  // 1e-300 is now possible with max inverted BH, going below it would be possible with
  // an effarig glyph.
  let gameSpeedCap = DC.E300;
  if (EndgameMilestone.gameSpeedUncap.isReached && !player.disablePostReality) gameSpeedCap = DC.BEMAX;
  factor = Decimal.clamp(factor, new Decimal(1e-300), gameSpeedCap);

  return factor;
}

export function getOfflinePermanentBlackHoleSpeedup(maxId) {
  if (Slabdrill.coreActive) return DC.D1;
  if (EternityChallenge(12).isRunning || player.endgame.overcharge.isRunning || player.compression.active ||
      (player.universes.current >= 1 && (player.universes.current === 1 || player.universes.current % 2 === 0))) {
    return DC.D1;
  }

  let withBH = DC.D1;
  if (BlackHoles.areNegative) {
    withBH = withBH.times(player.blackHoleNegative);
  } else if (!BlackHoles.arePaused) {
    const accel = BlackHoles.unpauseAccelerationFactor;
    const vAch = VUnlocks.achievementBH.effectOrDefault(1);
    const pelleV3 = Pelle.isDoomed && PelleCelestialUpgrade.vMilestones3.canBeApplied ? VUnlocks.achievementBH.effectValue : 1;
    const achSurgePow = (ResurgenceUpgrade.achSurge.isBought && !player.disablePostReality)
      ? Achievements.powerConv(vAch) : 1;
    for (const blackHole of BlackHoles.list) {
      if (!blackHole.isUnlocked || blackHole.id > maxId) break;
      withBH = withBH.times(accel === 1 ? blackHole.power : Decimal.pow(blackHole.power, accel));
      if (vAch !== 1) withBH = withBH.times(vAch);
      if (pelleV3 !== 1) withBH = withBH.times(pelleV3);
      if (achSurgePow !== 1) withBH = withBH.pow(achSurgePow);
    }
  }

  const singMult = SingularityMilestone.gamespeedFromSingularities.effectOrDefault(1);
  const timeGlyph = getAdjustedGlyphEffect("timespeed");
  const effarigBH = getAdjustedGlyphEffect("effarigblackhole");
  let noBH = DC.D1.times(singMult).times(timeGlyph);
  withBH = withBH.times(singMult).times(timeGlyph);
  if (effarigBH !== 1) {
    noBH = Decimal.pow(noBH, effarigBH);
    withBH = Decimal.pow(withBH, effarigBH);
  }

  if (player.endgame.celestialMatter.gt(0) && player.endgame.celestialMatterMultiplier.isActive) {
    const cmMult = Decimal.pow(player.endgame.celestialMatter, CelestialDimensions.conversionExponent);
    noBH = noBH.times(cmMult);
    withBH = withBH.times(cmMult);
  }
  if (CelestialInfinityUpgrade.gameSpeedMultCIP.canBeApplied) {
    const cipMult = CelestialInfinityUpgrade.gameSpeedMultCIP.effectValue;
    noBH = noBH.times(cipMult);
    withBH = withBH.times(cipMult);
  }

  if (Ra.unlocks.gameSpeedTesseractBoost.canBeApplied) {
    const tess = Ra.unlocks.gameSpeedTesseractBoost.effectValue;
    noBH = noBH.times(tess);
    withBH = withBH.times(tess);
  }
  if (Ra.unlocks.gameSpeedImprovement.canBeApplied) {
    const imp = Ra.unlocks.gameSpeedImprovement.effectValue;
    noBH = noBH.pow(imp);
    withBH = withBH.pow(imp);
  }

  if (Effarig.isRunning) {
    noBH = Effarig.multiplier(noBH);
    withBH = Effarig.multiplier(withBH);
  } else if (Laitela.isRunning) {
    const divisor = (ExpansionPack.laitelaPack.isBought && !player.disablePostReality) ? 5 : 10;
    const nerfModifier = Math.clampMax(Time.thisRealityRealTime.totalMinutes.toNumber() / divisor, 1);
    noBH = Decimal.pow(noBH, nerfModifier);
    withBH = Decimal.pow(withBH, nerfModifier);
  }

  const pelleMult = PelleUpgrade.timeSpeedMult.effectValue;
  noBH = noBH.times(pelleMult);
  withBH = withBH.times(pelleMult);

  if (!Pelle.isDoomed) {
    const eph = Universes.ephemeralLightToDilation;
    if (eph !== 1 && !(eph instanceof Decimal && eph.layer === 0 && eph.mag === 1 && eph.sign === 1)) {
      noBH = noBH.pow(eph);
      withBH = withBH.pow(eph);
    }
  }

  if (EndgameUpgrade(7).isBought && !player.disablePostReality) {
    const peak = player.records.thisEndgame.peakGameSpeed;
    if (shouldApplyMaxThisEndgame()) noBH = Decimal.clampMin(noBH, peak);
    withBH = Decimal.clampMin(withBH, peak);
  }

  const gameSpeedCap = (EndgameMilestone.gameSpeedUncap.isReached && !player.disablePostReality) ? DC.BEMAX : DC.E300;
  const minSpeed = new Decimal(1e-300);
  noBH = Decimal.clamp(noBH, minSpeed, gameSpeedCap);
  withBH = Decimal.clamp(withBH, minSpeed, gameSpeedCap);
  return withBH.div(noBH);
}

export function getGameSpeedupForDisplay() {
  const speedFactor = getGameSpeedupFactor();
  if (
    Enslaved.isAutoReleasing &&
    Enslaved.canRelease(true) &&
    !BlackHoles.areNegative &&
    (!Pelle.isDisabled("blackhole") || PelleDestructionUpgrade.blackHole.canBeApplied)
  ) {
    return Decimal.max(Enslaved.autoReleaseSpeed, speedFactor);
  }
  return speedFactor;
}

// Separated out for organization; however this is also used in more than one spot in gameLoop() as well. Returns
// true if the rest of the game loop should be skipped
export function realTimeMechanics(realDiff) {
  // Ra memory generation bypasses stored real time, but memory chunk generation is disabled when storing real time.
  // This is in order to prevent players from using time inside of Ra's reality for amplification as well
  Ra.memoryTick(realDiff, !Enslaved.isStoringRealTime);
  if (AlchemyResource.momentum.isUnlocked) {
    player.celestials.ra.momentumTime += realDiff * Effects.product(Achievement(175), EndgameMastery(171), Achievement(222));
  }

  GameCache.celestialDimensionCommonMultiplier.invalidate();
  GameCache.divineDimensionCommonMultiplier.invalidate();

  CelestialDimensions.tick(realDiff);
  DivineDimensions.tick(realDiff);
  DarkMatterDimensions.tick(realDiff);
  Laitela._matterFactorCache.invalidate();

  // When storing real time, skip everything else having to do with production once stats are updated
  if (Enslaved.isStoringRealTime) {
    player.records.realTimePlayed += realDiff;
    AutobuyerClock.ms += Math.min(Number(realDiff) || 0, 1e9);
    player.records.thisInfinity.realTime += realDiff;
    player.records.thisEternity.realTime += realDiff;
    player.records.thisReality.realTime += realDiff;
    Enslaved.storeRealTime();
    // Most autobuyers will only tick usefully on the very first tick, but this needs to be here in order to allow
    // the autobuyers unaffected by time storage to tick as well
    Autobuyers.tick();
    AutomatorBackend.update(realDiff);
    GameUI.update();
    return true;
  }
  return false;
}

// "passDiff" is in ms. It is only unspecified when it's being called normally and not due to simulating time, in which
// case it uses the gap between now and the last time the function was called (capped at a day). This is on average
// equal to the update rate, but may be much larger if the game was unfocused or the device went to sleep for some time.
// eslint-disable-next-line complexity
export function gameLoop(passedDiff, options = {}) {
  const isOffline = Boolean(options.isOffline);
  if (!isOffline) {
    PerformanceStats.start("Frame Time");
    PerformanceStats.start("Game Update");
  }

  Lazy.invalidateTick();
  EventHub.dispatch(GAME_EVENT.GAME_TICK_BEFORE);

  if (!window._titleSetOnce) {
    window._titleSetOnce = true;
    let currentGameState = localStorage.getItem("gameFileVersionState") ?? 0;
    let gameState = 0;
    localStorage.setItem("gameFileVersionState", gameState);
    let stateNumber = Number(localStorage.getItem("gameFileVersionState")) ?? 0;
    let gameStateName = stateNumber === 0 ? "反物质维度：终局" : "反物质维度：天体+更新";
    localStorage.setItem("gameFileUpdateName", gameStateName);
    document.title = gameStateName;
  }

  const thisUpdate = Date.now();
  const passDiff = passedDiff === undefined
    ? Math.clamp(thisUpdate - player.lastUpdate, 1, 8.64e7) : passedDiff;
  let diff = new Decimal(passDiff);
  let realDiff = diff === undefined
    ? Math.clamp(thisUpdate - player.lastUpdate, 1, 8.64e7)
    : new Decimal(diff).toNumber();

  if (!player.introFrozen) player.introTick += realDiff;
  if (!player.hasSeenIntro && player.introTick === 0) {
    Quote.clearQueue();
  }

  if (player.introTick > 10000 && player.introTick < 15000) {
    player.introFrozen = true;
    player.introTick = 15000;
    Quotes.elemental.intro1.show();
  }

  if (player.introTick > 30000 && player.introTick < 35000) {
    player.introFrozen = true;
    player.introTick = 35000;
    Quotes.elemental.intro2.show();
  }

  if (player.introTick > 40000 && player.introTick < 45000) {
    player.introFrozen = true;
    player.introTick = 45000;
    Quotes.elemental.intro3.show();
  }

  if (player.introTick > 60000 && player.introTick < 90000) {
    player.introFrozen = true;
    player.introTick = 90000;
    player.hasSeenIntro = true;
  }

  if (player.introTick === 15000 && player.introFrozen && !ui.$viewModel.quotes.current) {
    Quote.addToQueue(Quotes.elemental.intro1);
  }

  if (player.introTick === 35000 && player.introFrozen && !ui.$viewModel.quotes.current) {
    Quote.addToQueue(Quotes.elemental.intro2);
  }

  if (player.introTick === 45000 && player.introFrozen && !ui.$viewModel.quotes.current) {
    Quote.addToQueue(Quotes.elemental.intro3);
  }

  if (player.celestials.slabdrill.isGoodbye && player.celestials.slabdrill.goodbyeTick < 1000) {
    player.celestials.slabdrill.goodbyeTick += realDiff;
  }

  if (player.celestials.slabdrill.isGoodbye && player.celestials.slabdrill.goodbyeTick >= 1000 &&
      player.celestials.slabdrill.goodbyeTick < 2000) {
    if (Slabdrill.isCursed && Slabdrill.currentStage === 10) {
      Slabdrill.advanceLayer();
    }
    Slabdrill.quotes.reality.show();
  }

  if (player.celestials.slabdrill.isGoodbye && player.celestials.slabdrill.goodbyeTick >= 3000 &&
      player.celestials.slabdrill.goodbyeTick < 8000) {
    player.celestials.slabdrill.goodbyeTick += realDiff;
  }

  if (player.celestials.slabdrill.isGoodbye && player.celestials.slabdrill.goodbyeTick >= 8000 &&
      player.celestials.slabdrill.goodbyeTick < 9000) {
    Slabdrill.quotes.glitch.show();
  }

  if (player.celestials.slabdrill.isGoodbye && player.celestials.slabdrill.goodbyeTick >= 10000 &&
      player.celestials.slabdrill.goodbyeTick < 40000) {
    player.celestials.slabdrill.goodbyeTick += realDiff;
  }

  if (player.celestials.slabdrill.goodbyeTick >= 40000 && player.celestials.slabdrill.goodbyeTick < 50000) {
    player.celestials.slabdrill.isGoodbye = false;
    player.celestials.slabdrill.goodbyeTick = 50000;
  }

  if (Slabdrill.isCursed && player.celestials.slabdrill.goodbyeTick >= 50000) {
    if (AntimatterDimension(9).amount.eq(0)) {
      player.celestials.slabdrill.goodbyeTick = Math.min(player.celestials.slabdrill.goodbyeTick + realDiff, 120000);
    } else {
      player.celestials.slabdrill.goodbyeTick += realDiff;
    }
  }

  if (player.celestials.slabdrill.goodbyeTick >= 1000 && player.celestials.slabdrill.goodbyeTick < 2000 &&
      player.celestials.slabdrill.isGoodbye && !ui.$viewModel.quotes.current) {
    Quote.addToQueue(Quotes.slabdrill.reality);
  }

  if (player.celestials.slabdrill.goodbyeTick >= 8000 && player.celestials.slabdrill.goodbyeTick < 9000 &&
      player.celestials.slabdrill.isGoodbye && !ui.$viewModel.quotes.current) {
    Quote.addToQueue(Quotes.slabdrill.glitch);
  }

  if (player.celestials.slabdrill.isGoodbye && player.celestials.slabdrill.goodbyeTick >= 3000 &&
      player.celestials.slabdrill.goodbyeTick < 30000) {
    diff = new Decimal(0);
    realDiff = 0;
  }

  if (player.celestials.slabdrill.hasBoughtNinthDimension && player.endgame.creditsTick < 13.01e6) {
    player.endgame.credits = true;
  }
  if (player.endgame.credits) {
    if (player.endgame.creditsTick < 13.01e6 || (player.endgame.creditsTick >= 13.015e6 && player.endgame.creditsTick < 13.02e6)) {
      player.endgame.creditsTick += realDiff;
    }
    if (player.endgame.creditsTick >= 13.02e6) {
      player.endgame.credits = false;
    }
    const creditsStage = Math.floor(player.endgame.creditsTick / 1000000);
    if (creditsStage === 0) {
      if (Math.floor((player.endgame.creditsTick % 1000000) / 10000) >= 2) {
        player.endgame.creditsTick = (creditsStage + 1) * 1000000;
      }
    } else if (creditsStage >= 1 && creditsStage <= 10) {
      if ((Math.floor((player.endgame.creditsTick % 1000000) / 10000) >= (GameDatabase.endgameCredits.people.countWhere(
        x => (typeof x.roles === "number" ? x.roles === creditsStage : x.roles.includes(creditsStage))) - 1)) &&
        (player.endgame.creditsTick % 10000) >= 4500) {
        player.endgame.creditsTick = (creditsStage + 1) * 1000000;
      } else if ((player.endgame.creditsTick % 10000) >= 4500) {
        player.endgame.creditsTick = Math.floor(player.endgame.creditsTick / 10000 + 1) * 10000;
      }
    } else if (creditsStage === 11) {
      if ((Math.floor((player.endgame.creditsTick % 1000000) / 10000) >= (GameDatabase.endgameCredits.people.countWhere(
        x => (typeof x.roles === "number" ? x.roles === 11 : x.roles.includes(11))) - 1)) &&
        (player.endgame.creditsTick % 10000) >= 7000) {
        player.endgame.creditsTick = (creditsStage + 1) * 1000000;
      } else if ((player.endgame.creditsTick % 10000) >= 7000) {
        player.endgame.creditsTick = Math.floor(player.endgame.creditsTick / 10000 + 1) * 10000;
      }
    } else if (creditsStage === 12) {
      if (Math.floor((player.endgame.creditsTick % 1000000) / 10000) >= 1) {
        player.endgame.creditsTick = (creditsStage + 1) * 1000000;
      }
    }
  }

  if (Slabdrill.isDestroyed && !player.celestials.slabdrill.hasBoughtNinthDimension) {
    diff = new Decimal(0);
    realDiff = 0;
  }

  if (player.endgame.credits) {
    diff = new Decimal(0);
    realDiff = 0;
  }

  if (player.flux.fluxTime > 0) {
    let finaltick = 1;
    if ((player.flux.fluxTime - realDiff * (player.flux.level - 1) / 1000) < 0) {
      finaltick = player.flux.fluxTime / (realDiff * (player.flux.level - 1) / 1000);
    }
    player.flux.fluxTime = Math.max(player.flux.fluxTime - realDiff * (player.flux.level - 1) / 1000, 0);
    realDiff = realDiff * (((player.flux.level - 1) * finaltick) + 1);
    diff = new Decimal(diff).times(((player.flux.level - 1) * finaltick) + 1);
  }

  // In certain cases we want to allow the player to interact with the game's settings and tabs, but prevent any actual
  // resource generation from happening - in these cases, we have to make sure this all comes before the hibernation
  // check or else it'll attempt to run the game anyway
  if (Speedrun.isPausedAtStart() || GameEnd.creditsEverClosed ||
    (Slabdrill.isDestroyed && !player.celestials.slabdrill.hasBoughtNinthDimension)) {
    GameUI.update();
    return;
  }

  if (!GameStorage.ignoreBackupTimer) player.backupTimer += realDiff;

  // For single ticks longer than a minute from the GameInterval loop, we assume that the device has gone to sleep or
  // hibernation - in those cases we stop the interval and simulate time instead. The gameLoop interval automatically
  // restarts itself at the end of the simulateTime call. This will not trigger for an unfocused game, as this seems to
  // result in a ~1 second tick rate for browsers.
  // Note that we have to explicitly call all the real-time mechanics with the existing value of realDiff, because
  // simply letting it run through simulateTime seems to result in it using zero
  if (player.options.hibernationCatchup && passDiff === undefined && realDiff > 6e4 && player.hasSeenIntro) {
    GameIntervals.gameLoop.stop();
    simulateTime(realDiff / 1000, true);
    realTimeMechanics(realDiff);
    return;
  }

  // Run all the functions which only depend on real time and not game time, skipping the rest of the loop if needed
  if (realTimeMechanics(realDiff)) return;

  // Ra-Nameless auto-release stored time (once every 5 ticks)
  if (Enslaved.isAutoReleasing) {
    Enslaved.autoReleaseTick++;
  }
  if (Enslaved.autoReleaseTick >= player.celestials.enslaved.pulseTime) {
    Enslaved.autoReleaseTick = 0;
    Enslaved.useStoredTime(true);
    Enslaved.isReleaseTick = true;
  } else if (!Enslaved.isReleaseTick) {
    Enslaved.nextTickDiff = realDiff;
  }
  if (Enslaved.isReleaseTick || diff === undefined) {
    diff = new Decimal(Enslaved.nextTickDiff);
  }

  Autobuyers.tick();
  if (!isOffline) Tutorial.tutorialLoop();

  // We do these after autobuyers, since it's possible something there might
  // change a multiplier.
  GameCache.antimatterDimensionCommonMultiplier.invalidate();
  GameCache.antimatterDimensionFinalMultipliers.invalidate();
  AntimatterDimensions.invalidateCaches();
  GameCache.infinityDimensionCommonMultiplier.invalidate();
  InfinityDimensions.invalidateCaches();
  GameCache.timeDimensionCommonMultiplier.invalidate();
  TimeDimensions.invalidateCaches();
  DimBoost.invalidateCaches();
  GameCache.totalIPMult.invalidate();
  GameCache.totalCIPMult.invalidate();
  invalidatePrestigeGainCaches();
  gameSpeedupCache.invalidate();
  Tickspeed._multiplierCache.invalidate();
  Tickspeed._currentCache.invalidate();
  Tickspeed._galacticInstabilityCache.invalidate();
  Galaxy.invalidateCaches();
  Laitela._matterFactorCache.invalidate();


  const blackHoleDiff = realDiff;
  const fixedSpeedActive = EternityChallenge(12).isRunning || player.endgame.overcharge.isRunning || player.compression.active ||
    (player.universes.current >= 1 && (player.universes.current === 1 || player.universes.current % 2 === 0));
  if (!Enslaved.isReleaseTick && !fixedSpeedActive) {
    let speedFactor;
    if (options.blackHoleSpeedup === undefined) {
      speedFactor = getGameSpeedupFactor();
    } else {
      // This is only called from simulateTime() and is calculated externally in order to avoid weirdness when game
      // speed is directly nerfed
      speedFactor = new Decimal(options.blackHoleSpeedup);
      if (speedFactor.lt(0)) throw Error("The Speed Factor of BH is" + speedFactor.toString() + " which will cause game to crash.")
      if (speedFactor.eq(0)) console.log("The Speed Factor of BH is 0! Will it cause crash?")
    }

    if (Enslaved.isStoringGameTime && !fixedSpeedActive) {
      // These variables are the actual game speed used and the game speed unaffected by time storage, respectively
      const reducedTimeFactor = getGameSpeedupFactor([GAME_SPEED_EFFECT.FIXED_SPEED, GAME_SPEED_EFFECT.TIME_GLYPH, GAME_SPEED_EFFECT.BLACK_HOLE,
        GAME_SPEED_EFFECT.TIME_STORAGE, GAME_SPEED_EFFECT.SINGULARITY_MILESTONE, GAME_SPEED_EFFECT.NERFS,
        GAME_SPEED_EFFECT.CELESTIAL_MATTER, GAME_SPEED_EFFECT.RA_BUFFS], false);
      const totalTimeFactor = getGameSpeedupFactor([GAME_SPEED_EFFECT.FIXED_SPEED, GAME_SPEED_EFFECT.TIME_GLYPH, GAME_SPEED_EFFECT.BLACK_HOLE,
        GAME_SPEED_EFFECT.SINGULARITY_MILESTONE, GAME_SPEED_EFFECT.CELESTIAL_MATTER, GAME_SPEED_EFFECT.RA_BUFFS], false);
      const multiplicandFactor = (EndgameUpgrade(7).isBought && !player.disablePostReality) ? getGameSpeedupFactor() : totalTimeFactor.sub(reducedTimeFactor).max(0);
      const amplification = Ra.unlocks.improvedStoredTime.effects.gameTimeAmplification.effectOrDefault(1);
      const beforeStore = player.celestials.enslaved.stored;
      player.celestials.enslaved.stored = Decimal.clampMax(player.celestials.enslaved.stored.plus(
        new Decimal(diff).times(multiplicandFactor).times(amplification)), Enslaved.timeCap);
      Enslaved.currentBlackHoleStoreAmountPerMs = diff.eq(0)
        ? DC.D0
        : (player.celestials.enslaved.stored.sub(beforeStore)).div(diff);
      speedFactor = reducedTimeFactor;
    }
    diff = new Decimal(diff).times(speedFactor);
  } else if (fixedSpeedActive) {
    diff = new Decimal(diff).times(getGameSpeedupFactor());
    Enslaved.currentBlackHoleStoreAmountPerMs = DC.D0;
  }
  // 避免 peakGamespeed 取两次倍速
  const currentGameSpeed = getGameSpeedupFactor();
  player.celestials.ra.peakGamespeed = Decimal.max(player.celestials.ra.peakGamespeed, currentGameSpeed);
  player.records.thisEndgame.peakGameSpeed = Decimal.max(player.records.thisEndgame.peakGameSpeed, currentGameSpeed);
  Enslaved.isReleaseTick = false;

  // These need to all be done consecutively in order to minimize the chance of a reset occurring between real time
  // updating and game time updating. This is only particularly noticeable when game speed is 1 and the player
  // expects to see identical numbers. We also don't increment the timers if the game has been beaten (Achievement 188)
  if (!Achievement(188).isUnlocked || PlayerProgress.endgameUnlocked()) {
    player.records.realTimeDoomed += realDiff;
    player.records.realTimePlayed += realDiff;
    AutobuyerClock.ms += Math.min(Number(realDiff) || 0, 1e9);
    player.records.totalTimePlayed = player.records.totalTimePlayed.add(diff);
    player.records.thisInfinity.realTime += realDiff;
    player.records.thisInfinity.time = player.records.thisInfinity.time.add(diff);
    player.records.thisEternity.realTime += realDiff;
    if (Enslaved.isRunning && Enslaved.feltEternity && !EternityChallenge(12).isRunning && !player.endgame.overcharge.isRunning &&
       !player.compression.active && !(player.universes.current >= 1 && (player.universes.current === 1 || player.universes.current % 2 === 0))) {
      player.records.thisEternity.time = player.records.thisEternity.time.add(new Decimal(diff).times(Currency.eternities.value.clampMax(1e66).plus(1)));
    } else {
      player.records.thisEternity.time = player.records.thisEternity.time.add(diff);
    }
    player.records.thisReality.realTime += realDiff;
    player.records.thisReality.time = player.records.thisReality.time.add(diff);
    player.records.thisEndgame.realTime += realDiff;
    player.records.thisEndgame.time = player.records.thisEndgame.time.add(diff);
    player.records.thisCelestialInfinity.realTime += realDiff;
    player.records.thisCelestialInfinity.time = player.records.thisCelestialInfinity.time.add(diff);
    player.records.thisCelestialEternity.realTime += realDiff;
    player.records.thisCelestialEternity.time = player.records.thisCelestialEternity.time.add(diff);
    player.records.thisCelestialReality.realTime += realDiff;
    player.records.thisCelestialReality.time = player.records.thisCelestialReality.time.add(diff);
    player.records.thisCondense.time = player.records.thisCondense.time.add(diff);
    player.records.thisCondense.realTime += realDiff;
    player.records.thisSupernova.time = player.records.thisSupernova.time.add(diff);
    player.records.thisSupernova.realTime += realDiff;
  }

  DeltaTimeState.update(realDiff, diff);

  if (player.celestials.slabdrill.isWarping && player.celestials.slabdrill.warpTick < 2000) {
    player.celestials.slabdrill.warpTick += realDiff;
  }

  if (player.celestials.slabdrill.isWarping && player.celestials.slabdrill.warpTick >= 2000 && player.celestials.slabdrill.warpTick < 3000) {
    Quotes.slabdrill.curse.show();
    const curseQuoteActive = ui.view.quotes.current === Quotes.slabdrill.curse ||
      ui.view.quotes.queue.includes(Quotes.slabdrill.curse);
    if (!curseQuoteActive && !Slabdrill.isCursed && !Slabdrill.isDestroyed) {
      Slabdrill.realityWarp();
      player.celestials.slabdrill.warpTick = 3000;
      if (!isOffline) GameUI.update();
      return;
    }
  }

  if (player.celestials.slabdrill.isWarping && player.celestials.slabdrill.warpTick >= 3000 && player.celestials.slabdrill.warpTick < 5000) {
    player.celestials.slabdrill.warpTick += realDiff;
  }

  updateNormalAndInfinityChallenges(diff);

  // IP generation is broken into a couple of places in gameLoop; changing that might change the
  // behavior of eternity farming.
  if (!Alpha.isRunning) preProductionGenerateIP(diff);
  if (Alpha.isRunning) preProductionGenerateIP(realDiff);
  preProductionGenerateCIP(realDiff);
  preProductionGenerateVS(realDiff);

  passivePrestigeGen();

  globalPassivePrestigeGen();


  applyAutoprestige(realDiff);
  updateImaginaryMachines(realDiff);
  updateDualMachines(realDiff);

  if (!isOffline && (Penteracts.canBuyPenteract || Hexeracts.canBuyHexeract || Hepteracts.canBuyHepteract || Octeracts.canBuyOcteract)) {
    TabNotification.hypercubes.clearTrigger();
    TabNotification.hypercubes.tryTrigger();
  }

  if (ResurgenceUpgrade.ipSurge.isBought && !player.disablePostReality) player.infinityPoints = player.antimatter;
  if (ResurgenceUpgrade.epSurge.isBought && !player.disablePostReality) player.eternityPoints = player.antimatter;

  if (ExpansionPack.teresaPack.isBought && player.celestials.teresa.autoPour && !player.disablePostReality && !EndgameUpgrade(10).isLockingMechanics) {
    Teresa.pourRM(realDiff, true);
  }

  if (Achievement(268).isUnlocked) {
    player.celestials.teresa.bestRunAM = player.antimatter;
  }

  if (!Pelle.isDoomed) {
    player.celestials.ra.alchemy[0].bestPreDoom = player.celestials.ra.alchemy[0].amount;
    player.celestials.ra.alchemy[1].bestPreDoom = player.celestials.ra.alchemy[1].amount;
    player.celestials.ra.alchemy[2].bestPreDoom = player.celestials.ra.alchemy[2].amount;
    player.celestials.ra.alchemy[3].bestPreDoom = player.celestials.ra.alchemy[3].amount;
    player.celestials.ra.alchemy[4].bestPreDoom = player.celestials.ra.alchemy[4].amount;
    player.celestials.ra.alchemy[5].bestPreDoom = player.celestials.ra.alchemy[5].amount;
    player.celestials.ra.alchemy[6].bestPreDoom = player.celestials.ra.alchemy[6].amount;
    player.celestials.ra.alchemy[7].bestPreDoom = player.celestials.ra.alchemy[7].amount;
    player.celestials.ra.alchemy[8].bestPreDoom = player.celestials.ra.alchemy[8].amount;
    player.celestials.ra.alchemy[9].bestPreDoom = player.celestials.ra.alchemy[9].amount;
    player.celestials.ra.alchemy[10].bestPreDoom = player.celestials.ra.alchemy[10].amount;
    player.celestials.ra.alchemy[11].bestPreDoom = player.celestials.ra.alchemy[11].amount;
    player.celestials.ra.alchemy[12].bestPreDoom = player.celestials.ra.alchemy[12].amount;
    player.celestials.ra.alchemy[13].bestPreDoom = player.celestials.ra.alchemy[13].amount;
    player.celestials.ra.alchemy[14].bestPreDoom = player.celestials.ra.alchemy[14].amount;
    player.celestials.ra.alchemy[15].bestPreDoom = player.celestials.ra.alchemy[15].amount;
    player.celestials.ra.alchemy[16].bestPreDoom = player.celestials.ra.alchemy[16].amount;
    player.celestials.ra.alchemy[17].bestPreDoom = player.celestials.ra.alchemy[17].amount;
    player.celestials.ra.alchemy[18].bestPreDoom = player.celestials.ra.alchemy[18].amount;
    player.celestials.ra.alchemy[19].bestPreDoom = player.celestials.ra.alchemy[19].amount;
    player.celestials.ra.alchemy[20].bestPreDoom = player.celestials.ra.alchemy[20].amount;
  }

  if (ExpansionPack.effarigPack.isBought && !player.disablePostReality) {
    const effarigTick = Time.unscaledDeltaTime.totalMilliseconds.div(Math.max(player.records.bestEndgame.realTime, 1) / 10).toNumber();
    player.celestials.effarig.effarigTime += effarigTick;
    if (player.celestials.effarig.effarigTime >= 1) {
      player.celestials.effarig.effarigTime -= 1;
      player.celestials.effarig.effarigLayer += 1;
    }
    if (player.celestials.effarig.effarigLayer >= 1) {
      EffarigUnlock.infinity.unlock();
    }
    if (player.celestials.effarig.effarigLayer >= 2) {
      EffarigUnlock.eternity.unlock();
    }
    if (player.celestials.effarig.effarigLayer >= 3) {
      EffarigUnlock.reality.unlock();
    }
  }

  if (ExpansionPack.vPack.isBought && !player.disablePostReality) {
    const vTick = Time.unscaledDeltaTime.totalMilliseconds.div(VUpgrade.auto.effectValue * 1000).toNumber();
    player.celestials.v.vTime += vTick;
    if (player.celestials.v.vAuto === 0 && player.celestials.v.vTime >= 1 && player.celestials.v.runUnlocks[0] < 6 && player.celestials.v.vLayer === 0) {
      player.celestials.v.runUnlocks[0] += 1;
      V.updateTotalRunUnlocks();
    }
    if (player.celestials.v.vAuto === 1 && player.celestials.v.vTime >= 1 && player.celestials.v.runUnlocks[1] < 6 && player.celestials.v.vLayer === 0) {
      player.celestials.v.runUnlocks[1] += 1;
      V.updateTotalRunUnlocks();
    }
    if (player.celestials.v.vAuto === 2 && player.celestials.v.vTime >= 1 && player.celestials.v.runUnlocks[2] < 6 && player.celestials.v.vLayer === 0) {
      player.celestials.v.runUnlocks[2] += 1;
      V.updateTotalRunUnlocks();
    }
    if (player.celestials.v.vAuto === 3 && player.celestials.v.vTime >= 1 && player.celestials.v.runUnlocks[3] < 6 && player.celestials.v.vLayer === 0) {
      player.celestials.v.runUnlocks[3] += 1;
      V.updateTotalRunUnlocks();
    }
    if (player.celestials.v.vAuto === 4 && player.celestials.v.vTime >= 1 && player.celestials.v.runUnlocks[4] < 6 && player.celestials.v.vLayer === 0) {
      player.celestials.v.runUnlocks[4] += 1;
      V.updateTotalRunUnlocks();
    }
    if (player.celestials.v.vAuto === 5 && player.celestials.v.vTime >= 1 && player.celestials.v.runUnlocks[5] < 6 && player.celestials.v.vLayer === 0) {
      player.celestials.v.runUnlocks[5] += 1;
      V.updateTotalRunUnlocks();
    }
    if (player.celestials.v.vAuto === 0 && player.celestials.v.vTime >= 1 && player.celestials.v.runUnlocks[6] < 5 && player.celestials.v.vLayer === 1) {
      player.celestials.v.runUnlocks[6] += 1;
      V.updateTotalRunUnlocks();
    }
    if (player.celestials.v.vAuto === 1 && player.celestials.v.vTime >= 1 && player.celestials.v.runUnlocks[7] < 5 && player.celestials.v.vLayer === 1) {
      player.celestials.v.runUnlocks[7] += 1;
      V.updateTotalRunUnlocks();
    }
    if (player.celestials.v.vAuto === 2 && player.celestials.v.vTime >= 1 && player.celestials.v.runUnlocks[8] < 5 && player.celestials.v.vLayer === 1) {
      player.celestials.v.runUnlocks[8] += 1;
      V.updateTotalRunUnlocks();
    }
    if (player.celestials.v.vTime >= 1) {
      player.celestials.v.vTime -= 1;
      player.celestials.v.vAuto += 1;
      player.celestials.v.vTotal += 1;
      Achievements._power.invalidate();
    }
    if (player.celestials.v.vAuto >= 6 && player.celestials.v.vLayer === 0) {
      player.celestials.v.vAuto = 0;
    }
    if (player.celestials.v.vAuto >= 3 && player.celestials.v.vLayer === 1) {
      player.celestials.v.vAuto = 0;
    }
    if (player.celestials.v.vTotal >= 36 && V.isFlipped && player.celestials.v.vLayer === 0) {
      player.celestials.v.vTime = 0;
      player.celestials.v.vAuto = 0;
      player.celestials.v.vTotal = 0;
      player.celestials.v.vLayer = 1;
    }
  }

  const uncountabilityGain = new Decimal(AlchemyResource.uncountability.effectValue).times(Time.unscaledDeltaTime.totalSeconds);
  Currency.realities.add(uncountabilityGain);
  Currency.perkPoints.add(uncountabilityGain);

  const masteryGain = new Decimal(EndgameMastery(11).effectOrDefault(0)).times(Time.unscaledDeltaTime.totalSeconds.div(60));
  Currency.perkPoints.add(masteryGain);
  
  if ((Perk.autocompleteEC1.canBeApplied || EndgameMastery(22).isBought) && !player.disablePostReality) player.reality.lastAutoEC += realDiff;

  EternityChallenge(12).tryFail();
  if (Ra.isRunning) Achievements._power.invalidate();
  GameCache.timeDimensionCommonMultiplier.invalidate();
  TimeDimensions.invalidateCaches();
  GameCache.infinityDimensionCommonMultiplier.invalidate();
  InfinityDimensions.invalidateCaches();

  TimeDimensions.tick(diff);
  InfinityDimensions.tick(diff);
  GameCache.antimatterDimensionCommonMultiplier.invalidate();
  GameCache.antimatterDimensionFinalMultipliers.invalidate();
  AntimatterDimensions.invalidateCaches();
  const prevAM = Currency.antimatter.value;
  AntimatterDimensions.tick(diff, realDiff);

  const gain = Decimal.clampMin(FreeTickspeed.fromShards(Currency.timeShards.value).newAmount.sub(player.totalTickGained), 0);
  if (gain.gt(0)) {
    player.totalTickGained = player.totalTickGained.add(gain);
    Tickspeed._currentCache.invalidate();
  } else if (Laitela.continuumActive && !prevAM.eq(Currency.antimatter.value)) {
    Tickspeed._currentCache.invalidate();
  }

  updatePrestigeRates();
  if (!isOffline && Achievement(165).isUnlocked && player.celestials.effarig.autoAdjustGlyphWeights) {
    autoAdjustGlyphWeights();
  }
  tryCompleteInfinityChallenges();

  EternityChallenges.autoComplete.tick();

  NormalChallenges.tryChargeAll();

  const repDiff = Alpha.isRunning ? (realDiff > 0 ? Decimal.pow(new Decimal(diff).div(realDiff), 0.1).times(realDiff) : DC.D0) : diff;
  replicantiLoop(repDiff);

  Currency.dilatedTime.add(getDilationGainPerSecond().times(realDiff).div(1000));

  if (updateTachyonGalaxies()) {
    Tickspeed._multiplierCache.invalidate();
    Tickspeed._currentCache.invalidate();
    Tickspeed._galacticInstabilityCache.invalidate();
  }
  Currency.timeTheorems.add(getTTPerSecond().times(Alpha.isRunning || Slabdrill.isCursed ? realDiff : diff).div(1000));
  Currency.endgameSkills.add(getESPerSecond().times(realDiff).div(1000));
  InfinityDimensions.tryAutoUnlock();

  if (BlackHoles.updatePhases(blackHoleDiff)) {
    gameSpeedupCache.invalidate();
  }

  if (Effarig.isRunning && Effarig.currentStage === EFFARIG_STAGES.ENDGAME) {
    recalculateAllGlyphs();
  }

  // Unlocks dilation at a certain total TT count for free, but we add the cost first in order to make
  // sure that TT count doesn't go negative and that we can actually buy it. This technically bumps the max theorem
  // amount up as well, but at this point of the game 5k TT is insignificant to basically all other sources of TT.
  if ((Ra.unlocks.autoUnlockDilation.canBeApplied && !player.disablePostReality) &&
    Currency.timeTheorems.max.gte(TimeStudy.dilation.totalTimeTheoremRequirement) &&
    !isInCelestialReality() &&
    !Pelle.isDoomed) {
    Currency.timeTheorems.add(TimeStudy.dilation.cost);
    TimeStudy.dilation.purchase(true);
  }

  applyAutoUnlockPerks();
  if (GlyphSelection.active) GlyphSelection.update(gainedGlyphLevel());

  // There are some external checks which prevent excessive resource gain with Teresa-25; it may give TP outside of
  // dilation, but the TP gain function is also coded to behave differently if it's active
  const teresa1 = player.dilation.active && (Ra.unlocks.autoTP.canBeApplied || EndgameMilestone.startRa.isReached);
  const teresa25 = !isInCelestialReality() && Ra.unlocks.unlockDilationStartingTP.canBeApplied;
  if ((teresa1 || teresa25) && !Pelle.isDoomed && !player.disablePostReality) rewardTP();

  if (DivinityMilestone.divineDimensions.isReached && Pelle.isDoomed) {
    player.celestials.pelle.remnants = player.celestials.pelle.remnants.add(Decimal.max(Pelle.remnantsGain, 0));
  }

  if (DivinityMilestone.hadronEmpowerment.isReached && !Pelle.isDoomed) {
    if (player.antimatter.gte(Laitela.antimatterNeededToDestabilize)) {
      player.celestials.laitela.difficultyTier++;
      player.celestials.laitela.fastestCompletion = 300;
    }
    if (player.celestials.laitela.difficultyTier >= 8) {
      Laitela.hadronize();
    }
  }

  const prevCM = player.endgame.celestialMatter;
  const unnerfedCM = player.endgame.unnerfedCelestialMatter;
  let totalPending = unnerfedCM;
  if (unnerfedCM.gt(0)) {
    const softcap = CelestialDimensions.SOFTCAP;
    if (totalPending.gt(softcap)) {
      totalPending = softcap.times(Decimal.pow(totalPending.div(softcap), 1 / CelestialDimensions.softcapPow));
    }
    const overflow = CelestialDimensions.OVERFLOW;
    if (totalPending.gt(overflow)) {
      totalPending = overflow.times(Decimal.pow(totalPending.div(overflow), 1 / CelestialDimensions.OVERFLOW_MAG));
    }
    const massOverflow = CelestialDimensions.MASS_OVERFLOW;
    if (totalPending.gt(massOverflow)) {
      totalPending = massOverflow.times(Decimal.pow(totalPending.div(massOverflow), 1 / CelestialDimensions.MASS_OVERFLOW_MAG));
    }
    if (!player.endgame.celDimExpansion.isBroken) {
      totalPending = Decimal.min(totalPending, DC.NUMMAX);
    }
  }
  player.endgame.celestialMatter = totalPending;
  if (player.endgame.celestialMatterMultiplier.isActive && !totalPending.eq(prevCM)) {
    gameSpeedupCache.invalidate();
  }
  player.records.thisCelestialInfinity.maxCM = player.records.thisCelestialInfinity.maxCM.max(totalPending);
  player.records.thisCelestialEternity.maxCM = player.records.thisCelestialEternity.maxCM.max(totalPending);
  player.records.thisCelestialReality.maxCM = player.records.thisCelestialReality.maxCM.max(totalPending);
  player.records.totalCelMatter = player.records.totalCelMatter.max(totalPending);
  player.records.totalCelestialRealityCelMatter = player.records.totalCelestialRealityCelMatter.max(totalPending);
  player.records.totalCelestialEternityCelMatter = player.records.totalCelestialEternityCelMatter.max(totalPending);
  player.records.totalCelestialInfinityCelMatter = player.records.totalCelestialInfinityCelMatter.max(totalPending);

  let darkMatterProd = DC.D1;
  const unnerfedDM = player.celestials.laitela.unnerfedDarkMatter;
  darkMatterProd = unnerfedDM;
  let weakenDM = null;
  let hexRed = null;
  const darkMatterThreshold1 = Laitela.darkMatterSoftcap1;
  if (darkMatterProd.gt(darkMatterThreshold1)) {
    weakenDM = 1 - SingularityMilestone.weakenDMSoftcaps.effectOrDefault(0);
    hexRed = Hexeracts.softcapReduction();
    darkMatterProd = Decimal.min(darkMatterProd, darkMatterThreshold1).times(
      Decimal.pow(Decimal.max(darkMatterProd.div(darkMatterThreshold1), 1), new Decimal(0.75).pow(
        hexRed).pow(weakenDM)));
  }
  const darkMatterThreshold2 = Laitela.darkMatterSoftcap2;
  if (darkMatterProd.gt(darkMatterThreshold2)) {
    if (weakenDM === null) weakenDM = 1 - SingularityMilestone.weakenDMSoftcaps.effectOrDefault(0);
    if (hexRed === null) hexRed = Hexeracts.softcapReduction();
    darkMatterProd = Decimal.min(darkMatterProd, darkMatterThreshold2).times(
      Decimal.pow(Decimal.max(darkMatterProd.div(darkMatterThreshold2), 1), new Decimal(0.25).pow(
        hexRed).pow(weakenDM)));
  }
  const darkMatterThreshold3 = Laitela.darkMatterCap;
  if (darkMatterProd.gt(darkMatterThreshold3)) {
    if (weakenDM === null) weakenDM = 1 - SingularityMilestone.weakenDMSoftcaps.effectOrDefault(0);
    darkMatterProd = Decimal.min(darkMatterProd, darkMatterThreshold3).times(
      Decimal.pow(Decimal.max(darkMatterProd.div(darkMatterThreshold3), 1), new Decimal(0.1).pow(
        weakenDM)));
  }
  const darkMatterThreshold4 = Laitela.darkMatterOmegaSoftcap;
  if (darkMatterProd.gt(darkMatterThreshold4)) {
    darkMatterProd = Decimal.min(darkMatterProd, darkMatterThreshold4).times(
      Decimal.pow(Decimal.max(darkMatterProd.div(darkMatterThreshold4), 1), new Decimal(0.375)));
  }
  player.celestials.laitela.darkMatter = Alpha.isDestroyed ? new Decimal(darkMatterProd) : Decimal.min(darkMatterProd, Laitela.darkMatterCap);
  player.celestials.laitela.maxDarkMatter = Decimal.max(player.celestials.laitela.darkMatter, player.celestials.laitela.maxDarkMatter);
  
  if (EndgameMastery(111).isBought && !player.disablePostReality) {
    player.reality.imaginaryMachines = MachineHandler.currentIMCap;
  }

  if (GalacticPower.isUnlocked) {
    Currency.galacticPower.add(getGalacticPowerGainPerSecond().times(realDiff).div(1000));
  }

  if (Ethereal.isUnlocked) {
    Currency.etherealPower.add(getEtherealPowerGainPerSecond().times(realDiff).div(1000));
  }

  if (Ethereal.isStarPowerUnlocked) {
    Currency.starPower.add(getStarPowerGainPerSecond().times(realDiff).div(1000));
    for (let star = 0; star < 9; star++) {
      freeStarReset(star, realDiff);
    }
  }

  if (LHC.nullifiedVoidRunning) {
    Currency.nullParticles.add(getNullParticleGainPerSecond().times(realDiff).div(1000));
  }

  if (PlayerProgress.compressionUnlocked()) {
    Currency.thermalRadiation.add(getThermalRadiationGainPerSecond().times(realDiff).div(1000));
    updateElectromagneticWaves();
  }

  if (player.universes.current === 1) Currency.relativisticParticles.add(getRelativisticParticlesPerSecond().times(realDiff).div(1000));
  if (player.universes.current === 2) Currency.molecularMass.add(getMolecularMassPerSecond().times(realDiff).div(1000));
  
  player.records.bestAntimatterExponentOutsideDoom = Decimal.max(Decimal.log10(
    Decimal.max(player.records.totalAntimatterOutsideDoom, 1)), player.records.bestAntimatterExponentOutsideDoom);

  const currentGalaxies = actualBaseGalaxies();
  player.records.thisReality.galaxies = Decimal.max(player.records.thisReality.galaxies, currentGalaxies);

  player.records.bestEndgame.galaxies = Decimal.max(player.records.bestEndgame.galaxies, currentGalaxies);

  if (Enslaved.canTickHintTimer) {
    player.celestials.enslaved.hintUnlockProgress += Enslaved.isRunning ? realDiff : (realDiff * 0.4);
    if (player.celestials.enslaved.hintUnlockProgress > (TimeSpan.fromHours(new Decimal(5)).totalMilliseconds.toNumber())) {
      EnslavedProgress.hintsUnlocked.giveProgress();
      Enslaved.quotes.hintUnlock.show();
    }
  }

  if (Slabdrill.isCursed) {
    Currency.serpentinePower.add(Slabdrill.powerPerSecond(realDiff));
  }

  if (Slabdrill.isCursed) {
    const slabBoost = SlabdrillUnlocks.timeStudy181.isUnlocked ? Ra.unlocks.maxGlyphRarityAndShardSacrificeBoost.effectOrDefault(1) : 1;
    if (Slabdrill.currentStage >= 2) player.reality.glyphs.sac.power = Slabdrill.power.pow(slabBoost);
    if (Slabdrill.currentStage >= 4) player.reality.glyphs.sac.infinity = Slabdrill.power.pow(slabBoost);
    if (Slabdrill.currentStage >= 6) player.reality.glyphs.sac.replication = Slabdrill.power.pow(slabBoost);
    if (Slabdrill.currentStage >= 8) player.reality.glyphs.sac.time = Slabdrill.power.pow(slabBoost);
    if (Slabdrill.currentStage >= 10) player.reality.glyphs.sac.dilation = Slabdrill.power.pow(slabBoost);
  }

  if (Slabdrill.isCursed && SlabdrillUnlocks.timeStudy181.isUnlocked) {
    player.celestials.effarig.relicShards = Slabdrill.power.times(
      SlabdrillUnlocks.dilation.isUnlocked ? AlchemyResource.effarig.effectValue : 1);
  }

  if (Slabdrill.isCursed && SlabdrillUnlocks.dilation.isUnlocked) {
    for (let ca = 0; ca < 5; ca++) {
      player.celestials.ra.alchemy[ca].amount = AlchemyResource.all[ca].cap;
      player.celestials.ra.alchemy[10].amount = AlchemyResource.all[10].cap;
    }
  }

  const hadrons = player.celestials.laitela.hadrons;
  const waves = player.compression.totalElectromagneticWaves.toNumber();
  hadrons.trueTotal = hadrons.total + waves;
  hadrons.totalLight = hadrons.light + waves;
  hadrons.totalDark = hadrons.dark + waves;
  hadrons.totalExotic = hadrons.exotic + waves;

  laitelaRealityTick(realDiff);
  Achievements.autoAchieveUpdate(diff);
  V.checkForUnlocks();
  V.updateTotalRunUnlocks();
  Ra.checkForUnlocks();
  AutomatorBackend.update(realDiff);
  Pelle.gameLoop(realDiff);
  GalaxyGenerator.loop(realDiff);
  GameEnd.gameLoop(realDiff);
  LHC.gameLoop(realDiff);
  tryAdvanceSector();
  if (Ascension.isUnlocked) player.endgame.ascensionTimer += realDiff;
  tryAscend();
  player.endgame.overcharge.chargesLeft.infinite = player.endgame.overcharge.completions.bi - player.endgame.overcharge.charged.infinite.size;
  player.endgame.overcharge.chargesLeft.eternal = player.endgame.overcharge.completions.eter - player.endgame.overcharge.charged.eternal.size;
  player.endgame.overcharge.chargesLeft.complex = player.endgame.overcharge.completions.chall - player.endgame.overcharge.charged.complex.size;
  player.endgame.overcharge.chargesLeft.temporal = player.endgame.overcharge.completions.ts - player.endgame.overcharge.charged.temporal.size;
  if (!isOffline && Lazy._tickCounter % 5 === 0) quoteCheck();

  if (!Enslaved.canAmplify) {
    Enslaved.boostReality = false;
  }

  // Stopping these checks after CREDITS_START reduces lag and allows for the glyph customization modal to appear
  if (!isOffline && GameEnd.endState < END_STATE_MARKERS.CREDITS_START) {
    if (Tabs.current.isPermanentlyHidden) {
      const tab = Tabs.all.reverse().find(t => !t.isPermanentlyHidden && t.id !== 10);
      if (tab) tab.show(true);
      else [...Tab.dimensions.subtabs].reverse().find(t => !t.isPermanentlyHidden).show(true);
    }

    if (Tabs.current.subtabs.find(t => t.isOpen).isPermanentlyHidden) {
      [...Tab.dimensions.subtabs].reverse().find(t => !t.isPermanentlyHidden).show(true);
    }
  }

  EventHub.dispatch(GAME_EVENT.GAME_TICK_AFTER);
  if (!isOffline) {
    GameUI.update();
  }
  player.lastUpdate = thisUpdate;
  if (!isOffline) {
    PerformanceStats.end("Game Update");
  }
}

function updatePrestigeRates() {
  if (Player.canCrunch) {
    const ip = gainedInfinityPoints();
    const currentIPmin = ip.dividedBy(Math.clampMin(0.0005, Time.thisInfinityRealTime.totalMinutes.toNumber()));
    if (currentIPmin.gt(player.records.thisInfinity.bestIPmin)) {
      player.records.thisInfinity.bestIPmin = currentIPmin;
      player.records.thisInfinity.bestIPminVal = ip;
    }
  }

  if (Player.canEternity) {
    const ep = gainedEternityPoints();
    const currentEPmin = ep.dividedBy(Math.clampMin(0.0005, Time.thisEternityRealTime.totalMinutes.toNumber()));
    if (currentEPmin.gt(player.records.thisEternity.bestEPmin)) {
      player.records.thisEternity.bestEPmin = currentEPmin;
      player.records.thisEternity.bestEPminVal = ep;
    }
  }

  if (isRealityAvailable()) {
    const rs = Effarig.shardsGained;
    const currentRSmin = rs.div(Decimal.clampMin(0.0005, Time.thisRealityRealTime.totalMinutes));
    if (currentRSmin.gt(player.records.thisReality.bestRSmin)) {
      player.records.thisReality.bestRSmin = currentRSmin;
      player.records.thisReality.bestRSminVal = rs;
    }
  }

  if (isEndgameAvailable()) {
    const cp = gainedCelestialPoints();
    const currentCPmin = cp.div(Decimal.clampMin(0.0005, Time.thisEndgameRealTime.totalMinutes));
    if (currentCPmin.gt(player.records.thisEndgame.bestCPmin)) {
      player.records.thisEndgame.bestCPmin = currentCPmin;
      player.records.thisEndgame.bestCPminVal = cp;
    }

    const dp = gainedDoomedParticles();
    const currentDPmin = dp.div(Decimal.clampMin(0.0005, Time.thisEndgameRealTime.totalMinutes));
    if (currentDPmin.gt(player.records.thisEndgame.bestDPmin)) {
      player.records.thisEndgame.bestDPmin = currentDPmin;
      player.records.thisEndgame.bestDPminVal = dp;
    }
  }

  if (Currency.celestialMatter.gte(DC.NUMMAX)) {
    const cip = gainedCelestialInfinityPoints();
    const currentCIPmin = cip.dividedBy(Decimal.clampMin(0.0005, Time.thisCelestialInfinityRealTime.totalMinutes));
    if (currentCIPmin.gt(player.records.thisCelestialInfinity.bestCIPmin)) {
      player.records.thisCelestialInfinity.bestCIPmin = currentCIPmin;
      player.records.thisCelestialInfinity.bestCIPminVal = cip;
    }
  }

  if (Currency.celestialInfinityPoints.gte(DC.NUMMAX)) {
    const cep = gainedCelestialEternityPoints();
    const currentCEPmin = cep.dividedBy(Decimal.clampMin(0.0005, Time.thisCelestialEternityRealTime.totalMinutes));
    if (currentCEPmin.gt(player.records.thisCelestialEternity.bestCEPmin)) {
      player.records.thisCelestialEternity.bestCEPmin = currentCEPmin;
      player.records.thisCelestialEternity.bestCEPminVal = cep;
    }
  }

  if (Currency.divineMatter.gte(DC.NUMMAX)) {
    const vs = gainedDivineStars();
    const currentVSmin = vs.dividedBy(Decimal.clampMin(0.0005, Time.thisCondenseRealTime.totalMinutes));
    if (currentVSmin.gt(player.records.thisCondense.bestVSmin)) {
      player.records.thisCondense.bestVSmin = currentVSmin;
      player.records.thisCondense.bestVSminVal = vs;
    }
  }

  if (Currency.divineStars.gte(DC.NUMMAX)) {
    const neb = gainedNebulae();
    const currentNebmin = neb.dividedBy(Decimal.clampMin(0.0005, Time.thisSupernovaRealTime.totalMinutes));
    if (currentNebmin.gt(player.records.thisSupernova.bestNebmin)) {
      player.records.thisSupernova.bestNebmin = currentNebmin;
      player.records.thisSupernova.bestNebminVal = neb;
    }
  }
}

function globalPassivePrestigeGen(realDiff) {
  if (ResurgenceUpgrade.realSurge.isBought && !player.disablePostReality) {
    const realitiedGain = Time.deltaTime;
    player.endgame.partRealitied = player.endgame.partRealitied.add(realitiedGain);
    const floorReal = player.endgame.partRealitied.floor();
    Currency.realities.add(floorReal);
    player.endgame.partRealitied = player.endgame.partRealitied.sub(floorReal);
  }

  if (EndgameUpgrade(8).isBought) {
    let endgameMult = ((ExpansionPack.enslavedPack.isBought && !player.disablePostReality)
      ? Math.floor(1 + Math.pow(Math.log10(Math.min(Tesseracts.effectiveCount, 1000) * Math.max(Math.log10(Tesseracts.effectiveCount) - 2, 1) + 1), Math.log10(player.endgames + 1)))
      : 1);
    endgameMult *= Math.pow(1.33, Alpha.currentStage);
    if (DivinityMilestone.firstDivine.isReached && !player.disablePostReality) endgameMult *= 10;
    endgameMult *= DivineDimensions.conversionFormula1.toNumber();
    const endgamedGain = endgameMult * Time.unscaledDeltaTime.totalMilliseconds.div(Alpha.isDestroyed ? Decimal.clampMin(330, EndgameUpgrade(8).effectValue) : Decimal.clampMin(1000, EndgameUpgrade(8).effectValue)).toNumber();
    if (Number.isFinite(endgamedGain)) {
      player.endgame.partEndgamed += endgamedGain;
      const floorEg = Math.floor(player.endgame.partEndgamed);
      Currency.endgames.add(floorEg);
      player.endgame.partEndgamed -= floorEg;
    }
  }

  if (CelestialBreakInfinityUpgrade.celInfGen.isBought) {
    const celInfGen = new Decimal(0.5).times(Time.unscaledDeltaTime.totalMilliseconds).div(
      Math.max(player.records.bestCelestialInfinity.realTime, 1))
      .plus(player.endgame.celDimExpansion.partCelestialInfinitied);
    const floorCelInf = celInfGen.floor();
    Currency.celestialInfinities.add(floorCelInf);
    player.endgame.celDimExpansion.partCelestialInfinitied = celInfGen.minus(floorCelInf).toNumber();
  }

  if (DivinityUpgrade.divineL5U4.isBought) {
    const condenseGen = new Decimal(0.1).times(Time.unscaledDeltaTime.totalMilliseconds).div(
      Math.max(player.records.bestCondense.realTime, 1)).times(gainedCondenses())
      .plus(player.celestials.pelle.divinity.partCondensed);
    const floorCond = condenseGen.floor();
    Currency.condenses.add(floorCond);
    player.celestials.pelle.divinity.partCondensed = condenseGen.minus(floorCond).toNumber();
  }
}

function passivePrestigeGen(realDiff) {
  let eternitiedGain = DC.D0;
  if (RealityUpgrade(14).isBought && (!Pelle.isDoomed || PelleRealityUpgrade.eternalFlow.canBeApplied) && !player.disablePostReality) {
    eternitiedGain = DC.D1.timesEffectsOf(
      Achievement(113),
      RealityUpgrade(3),
      RealityUpgrade(14)
    );
    eternitiedGain = Decimal.times(eternitiedGain, getAdjustedGlyphEffect("timeetermult"));
    eternitiedGain = Time.deltaTime.times(Decimal.pow(eternitiedGain, AlchemyResource.eternity.effectValue));
    eternitiedGain = eternitiedGain.powEffectOf(Ra.unlocks.eternityGenBuff);
    player.reality.partEternitied = player.reality.partEternitied.plus(eternitiedGain);
    const floorEter = player.reality.partEternitied.floor();
    Currency.eternities.add(floorEter);
    player.reality.partEternitied = player.reality.partEternitied.sub(floorEter);
  }

  if (!EternityChallenge(4).isRunning) {
    let infGen = DC.D0;
    if (BreakInfinityUpgrade.infinitiedGen.isBought && (!Pelle.isDoomed || PelleDestructionUpgrade.passiveInfGen.canBeApplied)) {
      // Multipliers are done this way to explicitly exclude ach87 and TS32
      if (Alpha.isRunning) infGen = infGen.plus(new Decimal(0.5).times(Time.unscaledDeltaTime.totalMilliseconds).div(
        Alpha.isDestroyed ? Decimal.clampMin(1e-100, player.records.bestInfinity.time) : Decimal.clampMin(50, player.records.bestInfinity.time)));
      if (!Alpha.isRunning) infGen = infGen.plus(new Decimal(0.5).times(Time.deltaTimeMs).div(
        Alpha.isDestroyed ? Decimal.clampMin(1e-100, player.records.bestInfinity.time) : Decimal.clampMin(50, player.records.bestInfinity.time)));
      infGen = infGen.timesEffectsOf(
        RealityUpgrade(5),
        RealityUpgrade(7),
        Ra.unlocks.continuousTTBoost.effects.infinity
      );
      infGen = infGen.times(getAdjustedGlyphEffect("infinityinfmult"));
    }
    if (RealityUpgrade(11).isBought && (!Pelle.isDoomed || PelleRealityUpgrade.boundlessFlow.canBeApplied) && !player.disablePostReality) {
      infGen = infGen.plus(RealityUpgrade(11).effectValue.times(Time.deltaTime));
    }
    if (EffarigUnlock.eternity.isUnlocked && (!Pelle.isDoomed || PelleCelestialUpgrade.effarigRewards.canBeApplied)) {
      // We consider half of the eternities we gained above this tick
      // to have been gained before the infinities, and thus not to
      // count here. This gives us the desirable behavior that
      // infinities and eternities gained overall will be the same
      // for two ticks as for one tick of twice the length.
      infGen = infGen.plus(gainedInfinities().times(
        Currency.eternities.gte(DC.E9E15) ? Currency.eternities.value : Currency.eternities.value.minus(eternitiedGain.div(2).floor())).times(Time.deltaTime));
    }
    infGen = infGen.plus(player.partInfinitied);
    const floorInf = infGen.floor();
    Currency.infinities.add(floorInf);
    player.partInfinitied = infGen.minus(floorInf).toNumber();
  }
}

// Applies all perks which automatically unlock things when passing certain thresholds, needs to be checked every tick
function applyAutoUnlockPerks() {
  if (!TimeDimension(8).isUnlocked && (Perk.autounlockTD.canBeApplied && !player.disablePostReality)) {
    for (let dim = 5; dim <= 8; ++dim) TimeStudy.timeDimension(dim).purchase();
  }
  if (Perk.autounlockDilation3.canBeApplied && !player.disablePostReality) buyDilationUpgrade(DilationUpgrade.ttGenerator.id);
  if (Perk.autounlockReality.canBeApplied && !player.disablePostReality) TimeStudy.reality.purchase(true);
  applyEU2();
}

function laitelaRealityTick(realDiff) {
  const laitelaInfo = player.celestials.laitela;
  if (!Laitela.isRunning) return;
  if (laitelaInfo.entropy.gte(0)) {
    laitelaInfo.entropy = laitelaInfo.entropy.add(new Decimal(realDiff / 1000).times(Laitela.entropyGainPerSecond));
  }

  // Setting entropy to -1 on completion prevents the modal from showing up repeatedly
  if (laitelaInfo.entropy.gte(1)) {
    let completionText = `莱特拉的现实在 ${Time.thisRealityRealTime.toStringShort()} 内出现了不稳定`;
    laitelaInfo.entropy = new Decimal(-1);
    const oldInfo = {
      fastestCompletion: laitelaInfo.fastestCompletion,
      difficultyTier: laitelaInfo.difficultyTier,
      realityReward: Laitela.realityReward
    };
    laitelaInfo.thisCompletion = Time.thisRealityRealTime.totalSeconds.toNumber();
    laitelaInfo.fastestCompletion = Math.min(laitelaInfo.thisCompletion, laitelaInfo.fastestCompletion);
    clearCelestialRuns();
    if (Time.thisRealityRealTime.totalSeconds.toNumber() < 30) {
      laitelaInfo.difficultyTier++;
      laitelaInfo.fastestCompletion = 300;
      completionText += laitelaBeatText(Laitela.maxAllowedDimension + 1);
      /*for (const quote of Laitela.quotes.all) {
        if (quote.requirement) {
          quote.show();
        }
      }*/
    }
    if (Laitela.realityReward.gt(oldInfo.realityReward)) {
      completionText += `<br><br>暗物质倍率：${formatX(oldInfo.realityReward, 2, 2)} ➜ ${formatX(Laitela.realityReward, 2, 2)}`;
      if (oldInfo.fastestCompletion === 3600 || oldInfo.fastestCompletion === 300 && oldInfo.difficultyTier > 0) {
        if (Time.thisRealityRealTime.totalSeconds.toNumber() < 30) {
          // First attempt - destabilising
          completionText += `<br>最佳完成时间：无 ➜ 已达到不稳定<br>可用的最高维度：${formatInt(8 - oldInfo.difficultyTier)} ➜ ${formatInt(8 - laitelaInfo.difficultyTier)}`;
        } else {
          // First attempt - not destabilising
          completionText += `<br>最佳完成时间：无 ➜ ${TimeSpan.fromSeconds(laitelaInfo.fastestCompletion).toStringShort()}<br>可用的最高维度：${formatInt(8 - laitelaInfo.difficultyTier)}`;
        }
      } else if (Time.thisRealityRealTime.totalSeconds.toNumber() < 30) {
        // Second+ attempt - destabilising
        completionText += `<br>最佳完成时间：${TimeSpan.fromSeconds(oldInfo.fastestCompletion).toStringShort()} ➜ 已达到不稳定<br>可用的最高维度：${formatInt(8 - oldInfo.difficultyTier)} ➜ ${formatInt(8 - laitelaInfo.difficultyTier)}`;
      } else {
        // Second+ attempt - not destabilising
        completionText += `<br>最佳完成时间：${TimeSpan.fromSeconds(oldInfo.fastestCompletion).toStringShort()} ➜ ${TimeSpan.fromSeconds(laitelaInfo.fastestCompletion).toStringShort()}<br>可用的最高维度：${formatInt(8 - oldInfo.difficultyTier)}`;
      }
      player.records.bestReality.laitelaSet = Glyphs.copyForRecords(Glyphs.active.filter(g => g !== null));
    } else {
      completionText += ` 你需要在 ${TimeSpan.fromSeconds(laitelaInfo.fastestCompletion).toStringShort()} 内达到不稳定，才能提高暗物质的倍率加成。`;
    }
    if (Laitela.isFullyDestabilized) SpeedrunMilestones(24).tryComplete();
    Modal.message.show(completionText, {}, 2);
  }
}

function laitelaBeatText(disabledDim) {
  switch (disabledDim) {
    case 1: return `<br><br>在莱特拉的现实中，所有种类的所有维度都不产生任何东西。你仍然可以进入祂的现实，但你无法继续让祂的现实出现不稳定。祂的现实已完全不稳定，暗能量的产量额外 ${formatX(Math.pow(8, Laitela.hadronizes + 1))}`;
    case 2: return `<br><br>之后莱特拉的现实中将禁用所有种类的第二维度生产，但奖励提高 ${formatInt(100)} 倍。禁用莱特拉的现实中的所有维度后，暗能量获取量额外增加 ${formatX(Math.pow(8, Laitela.hadronizes + 1))}。`;
    case 3: return `<br><br>之后莱特拉的现实中将禁用所有种类的第三维度生产，但奖励提高 ${formatInt(100)} 倍。`;
    case 8: return `<br><br>之后莱特拉的现实中将禁用所有种类的第三维度生产，但奖励提高 ${formatInt(100)} 倍。若能在 ${formatInt(30)} 秒内再次让莱特拉的现实出现不稳定，则可以重复禁用第一维度至第八维度，奖励也继续发放。`;
    default: return `<br><br>之后莱特拉的现实中将禁用所有种类的第${disabledDim}维度生产，但奖励提高 ${formatInt(100)} 倍。`;
  }
}

// This gives IP/EP/RM from the respective upgrades that reward the prestige currencies continuously
function applyAutoprestige(diff) {
  Currency.infinityPoints.add(TimeStudy(181).effectOrDefault(0));

  if (TeresaUnlocks.epGen.canBeApplied || (LHC.voidRunning && player.endgame.largeHadronCollider.void.nullified)) {
    Currency.eternityPoints.add(player.records.thisEternity.bestEPmin.times(DC.D0_01)
      .times(getGameSpeedupFactor().times(diff).div(1000)).timesEffectOf(Ra.unlocks.continuousTTBoost.effects.autoPrestige));
  }

  if (InfinityUpgrade.ipGen.isCharged && !Pelle.isDoomed) {
    const addedRM = MachineHandler.gainedRealityMachines
      .timesEffectsOf(InfinityUpgrade.ipGen.chargedEffect)
      .times(diff).div(1000);
    Currency.realityMachines.add(addedRM);
  }

  if (PelleRifts.chaos.milestones[2].canBeApplied) {
    Currency.eternityPoints.add(gainedEternityPoints().times(DC.D0_1).times(diff).div(1000));
  }

  if (CelestialEternityUpgrade.passiveCIP.isBought) {
    Currency.celestialInfinityPoints.add(player.records.thisCelestialInfinity.bestCIPmin.times(DC.D0_01).times(diff).div(1000));
  }

  if (DivinityUpgrade.divineL5U5.isBought) {
    Currency.divineStars.add(player.records.thisCondense.bestVSmin.times(DC.D0_01).times(diff).div(1000));
  }
}

function updateImaginaryMachines(diff) {
  MachineHandler.updateIMCap();
  Currency.imaginaryMachines.add(MachineHandler.gainedImaginaryMachines(diff));
}

function updateDualMachines(diff) {
  MachineHandler.updateDMCap();
  Currency.dualMachines.add(MachineHandler.gainedDualMachines(diff));
}

function updateTachyonGalaxies() {
  const prevTotal = player.dilation.totalTachyonGalaxies;
  const tachyonGalaxyMult = Effects.max(1, DilationUpgrade.doubleGalaxies);
  const tachyonGalaxyThreshold = Alpha.isDestroyed ? Infinity : 1000;
  if (Currency.dilatedTime.value.gt(0)) {
    const galaxiesPerOoM = decimalInfinitesimalLogarithmSolution(getBaseTachyonGalaxyMult());
    player.dilation.baseTachyonGalaxies = Decimal.max(player.dilation.baseTachyonGalaxies,
      Decimal.floor(Currency.dilatedTime.value.dividedBy(1000).log10().times(galaxiesPerOoM).div(getTachyonGalaxyPowers())).add(1));
  }
  const tgMultDisplay = new Decimal(getTachyonGalaxyMultForDisplay());
  player.dilation.nextThreshold = tgMultDisplay.eq(1)
    ? Currency.dilatedTime.value : DC.E3.times(tgMultDisplay.pow(player.dilation.baseTachyonGalaxies));
  player.dilation.totalTachyonGalaxies =
    Decimal.min(player.dilation.baseTachyonGalaxies.times(tachyonGalaxyMult), tachyonGalaxyThreshold).add(
    Decimal.max(player.dilation.baseTachyonGalaxies.times(tachyonGalaxyMult).sub(tachyonGalaxyThreshold), 0).div(tachyonGalaxyMult));

  player.dilation.totalTachyonGalaxies = player.dilation.totalTachyonGalaxies.times(DilationUpgrade.galaxyMultiplier.effectValue);
  return !player.dilation.totalTachyonGalaxies.eq(prevTotal);
}

function updateElectromagneticWaves() {
  const electromagneticWaveMult = Effects.max(1, CompressionUpgrade.doubleWaves);
  const thresholdMult = getElectroWaveMult();
  if (Currency.thermalRadiation.value.gt(0) && thresholdMult > 1) {
    player.compression.baseElectromagneticWaves = Decimal.max(player.compression.baseElectromagneticWaves,
      Decimal.floor(Decimal.log(Currency.thermalRadiation.value.div(1000), thresholdMult)).add(1));
  }
  player.compression.nextThreshold = DC.E3.times(new Decimal(thresholdMult)
    .pow(player.compression.baseElectromagneticWaves));
  player.compression.totalElectromagneticWaves = player.compression.baseElectromagneticWaves.times(electromagneticWaveMult);
}

export function getTTPerSecond() {
  const doomed = Pelle.isDoomed;
  const hasGlyph = !(Teresa.isRunning || Enslaved.isRunning || (doomed && !PelleDestructionUpgrade.destroyedGlyphEffects.canBeApplied));
  const glyphBase = hasGlyph ? getAdjustedGlyphEffect("dilationTTgen") : 0;
  const hasDilation = DilationUpgrade.ttGenerator.isBought;
  if ((!hasGlyph || glyphBase === 0 || (glyphBase instanceof Decimal && glyphBase.sign === 0)) && !hasDilation) {
    return DC.D0;
  }

  let activeMult;
  if (doomed) {
    activeMult = DC.D1;
    if (PelleCelestialUpgrade.raV3.canBeApplied) activeMult = activeMult.times(Effects.product(Ra.unlocks.continuousTTBoost.effects.ttGen));
    if (PelleCelestialUpgrade.raV4.canBeApplied) activeMult = activeMult.timesEffectOf(Ra.unlocks.achievementTTMult);
    if (PelleAchievementUpgrade.achievement137.canBeApplied) activeMult = activeMult.times(Effects.product(Achievement(137)));
    if (PelleAchievementUpgrade.achievement156.canBeApplied) activeMult = activeMult.times(Effects.product(Achievement(156)));
    if (PelleCelestialUpgrade.raTeresa3.canBeApplied) activeMult = activeMult.times(getSecondaryGlyphEffect("dilationTTgen"));
  } else {
    // All TT multipliers (note that this is equal to 1 pre-Ra)
    activeMult = new Decimal(Effects.product(
      Ra.unlocks.continuousTTBoost.effects.ttGen,
      Achievement(137),
      Achievement(156),
    ));
    activeMult = activeMult.timesEffectOf(Ra.unlocks.achievementTTMult);
    if (GlyphAlteration.isAdded("dilation")) activeMult = activeMult.times(getSecondaryGlyphEffect("dilationTTgen"));
  }

  // Glyph TT generation
  const glyphTT = hasGlyph ? new Decimal(glyphBase).times(activeMult) : DC.D0;

  // Dilation TT generation
  const dilationTT = hasDilation
    ? DilationUpgrade.ttGenerator.effectValue.times(activeMult)
    : DC.D0;

  // Lai'tela TT power
  let finalTT = dilationTT.add(glyphTT);
  if (finalTT.gt(1)) {
    if (!doomed || PelleDestructionUpgrade.singularityMilestones.canBeApplied) {
      finalTT = finalTT.pow(SingularityMilestone.theoremPowerFromSingularities.effectOrDefault(1));
    }
    if (!player.disablePostReality) {
      finalTT = finalTT.pow(AlphaUnlocks.timeTheoremGeneration.effects.buff.effectOrDefault(1));
      if (ResurgenceUpgrade.achSurge.isBought) finalTT = finalTT.pow(Achievements.powerConv(Ra.unlocks.achievementTTMult.effectOrDefault(1)));
      if (ResurgenceUpgrade.curr1Surge.isBought) finalTT = finalTT.pow(player.timestudy.theorem.max(1e10).log10().log10());
    }
    finalTT = finalTT.powEffectOf(ResurgenceUpgrade.synergy1);
  }

  return finalTT;
}

export function getESPerSecond() {
  if (!CompressionUpgrade.esGenerator.isBought) return DC.D0;
  const esMult = DC.D1.timesEffectsOf(Achievement(276)).times(DivinityMilestone.serpentPower.isReached ? 10 : 1);
  return CompressionUpgrade.esGenerator.effectValue.times(esMult);
}

export function gainedCelestialPoints() {
  if (!player.break2) return DC.D1;
  const logAM = player.celestials.pelle.records.totalEndgameAntimatter.add(1).log10();
  let cp = logAM.div(9e15);
  if (Achievement(207).isUnlocked && !player.disablePostReality) {
    const thresh = 9e15 * (1e100 ** (0.5 ** player.celestials.pelle.divinities));
    cp = cp.times(Decimal.max(thresh, logAM).div(thresh));
  }
  cp = Alpha.isDestroyed ? cp : Decimal.max(Decimal.min(cp, DC.NUMMAX.sub(player.endgame.celestialPoints)), 0);
  cp = Decimal.pow(cp, Decimal.pow(2 * EndgameMastery(232).effectOrDefault(1), player.celestials.pelle.divinities));
  cp = cp.powEffectsOf(EndgameMastery(212));
  return cp.floor();
}

export function gainedDoomedParticles() {
  if (!player.break2) return DC.D1;
  let dp = Alpha.isDestroyed
    ? player.celestials.pelle.records.totalEndgameAntimatter.add(1).log10().div(9e15)
    : Decimal.max(Decimal.min(player.celestials.pelle.records.totalEndgameAntimatter.add(1).log10().div(9e15), new Decimal(1e100 - player.endgame.doomedParticles.toNumber())), 0);
  dp = Decimal.pow(dp, Decimal.pow(2, player.celestials.pelle.divinities));
  return dp.floor();
}

export function quoteCheck() {
  Teresa.quotes.all.find(u => !u.isUnlocked && u.requirement)?.show();
  Effarig.quotes.all.find(u => !u.isUnlocked && u.requirement)?.show();
  Enslaved.quotes.all.find(u => !u.isUnlocked && u.requirement)?.show();
  V.quotes.all.find(u => !u.isUnlocked && u.requirement)?.show();
  Ra.quotes.all.find(u => !u.isUnlocked && u.requirement)?.show();
  Laitela.quotes.all.find(u => !u.isUnlocked && u.requirement)?.show();
  Pelle.quotes.all.find(u => !u.isUnlocked && u.requirement)?.show();
  Alpha.quotes.all.find(u => !u.isUnlocked && u.requirement)?.show();
  Slabdrill.quotes.all.find(u => !u.isUnlocked && u.requirement)?.show();
  Elemental.quotes.all.find(u => !u.isUnlocked && u.requirement)?.show();
}

// eslint-disable-next-line no-unused-vars
function recursiveTimeOut(fn, iterations, endFn) {
  fn(iterations);
  if (iterations === 0) endFn();
  else setTimeout(() => recursiveTimeOut(fn, iterations - 1, endFn), 0);
}

function afterSimulation(seconds, playerBefore) {
  if (seconds > 600 && playerBefore) {
    const playerAfter = deepmergeAll([{}, player]);
    Modal.awayProgress.show({ playerBefore, playerAfter, seconds });
  }

  if (Achievement(165).isUnlocked && player.celestials.effarig.autoAdjustGlyphWeights) {
    autoAdjustGlyphWeights();
  }
  quoteCheck();
  GameUI.notify.showBlackHoles = true;
  GameUI.suppressUpdates = false;
  GameUI.update();
}

export function simulateTime(seconds, real, fast) {
  // The game is simulated at a base 50ms update rate, with a maximum tick count based on the values of real and fast
  // - Calling with real === true will always simulate at full accuracy with no tick count reduction unless it would
  //   otherwise simulate with more ticks than offline progress would allow
  // - Calling with fast === true will only simulate it with a max of 50 ticks
  // - Otherwise, tick count will be limited to the offline tick count (which may be set externally during save import)
  // Tick count is never *increased*, and only ever decreased if needed.
  if (seconds <= 0) return;
  if (!GameStorage.offlineTicks && Decimal.lt(seconds, 3)) return;
  let ticks = Math.floor(seconds * 20);
  GameUI.notify.showBlackHoles = false;
  GameUI.suppressUpdates = true;


  // Limit the tick count (this also applies if the black hole is unlocked)
  let maxTicks = GameStorage.maxOfflineTicks(1000 * seconds, GameStorage.offlineTicks ?? player.options.offlineTicks);
  if (ticks > maxTicks && !fast) {
    ticks = maxTicks;
  } else if (ticks > 50 && !real && fast) {
    ticks = 50;
  }

  const playerStart = seconds > 600 ? deepmergeAll([{}, player]) : null;

  let totalGameTime;

  if (BlackHoles.areUnlocked && !BlackHoles.arePaused) {
    totalGameTime = BlackHoles.calculateGameTimeFromRealTime(seconds, BlackHoles.calculateSpeedups());
  } else {
    totalGameTime = getGameSpeedupFactor().times(seconds);
  }

  const infinitiedMilestone = getInfinitiedMilestoneReward(Alpha.isRunning ? seconds * 1000 : totalGameTime.times(1000));
  const eternitiedMilestone = getEternitiedMilestoneReward(Alpha.isRunning ? seconds * 1000 : totalGameTime.times(1000));

  if (eternitiedMilestone.gt(0)) {
    Currency.eternities.add(eternitiedMilestone);
  } else if (infinitiedMilestone.gt(0)) {
    Currency.infinities.add(infinitiedMilestone);
  } else {
    Currency.eternityPoints.add(getOfflineEPGain(seconds * 1000));
  }

  if (InfinityUpgrade.ipOffline.isBought && player.options.offlineProgress) {
    Currency.infinityPoints.add(player.records.thisEternity.bestIPMsWithoutMaxAll.times(seconds * 1000 / 2));
  }

  EventHub.dispatch(GAME_EVENT.OFFLINE_CURRENCY_GAINED);

  let remainingRealSeconds = seconds;
  if (remainingRealSeconds <= 0) {
    GameUI.suppressUpdates = false;
    return;
  }
  // During async code the number of ticks remaining can go down suddenly
  // from "Speed up" which means tick length needs to go up, and thus
  // you can't just divide total time by total ticks to get tick length.
  // For example, suppose you had 6000 offline ticks, and called "Speed up"
  // 1000 ticks in, meaning that after "Speed up" there'd only be 1000 ticks more
  // (so 1000 + 1000 = 2000 ticks total). Dividing total time by total ticks would
  // use 1/6th of the total time before "Speed up" (1000 of 6000 ticks), and 1/2 after
  // (1000 of 2000 ticks). Short of some sort of magic user prediction to figure out
  // whether the user *will* press "Speed up" at some point, dividing remaining time
  // by remaining ticks seems like the best thing to do.
  let loopFn = i => {
    const diff = remainingRealSeconds / i;
    gameLoop(1000 * diff, { isOffline: true });
    remainingRealSeconds -= diff;
  };

  // Simulation code which accounts for BH cycles (segments where a BH is active doesn't use diff since it splits
  // up intervals based on real time instead in an effort to keep ticks all roughly equal in game time).
  // Black hole auto-pausing is entirely handled by the black hole phase advancement code (for actually pausing)
  // and calculateOfflineTick (for time calculation).
  if (BlackHoles.areUnlocked && !BlackHoles.arePaused) {
    loopFn = i => {
      const [realTickTime, blackHoleSpeedup] = BlackHoles.calculateOfflineTick(remainingRealSeconds,
        i, 0.0001);
      remainingRealSeconds -= realTickTime;
      if (realTickTime <= 0) throw Error("The game tries to simulate " + realTickTime + " seconds and this will cause game to randomly crash.");
      else gameLoop(1000 * realTickTime, { blackHoleSpeedup, isOffline: true });
    };
  }

  // We don't show the offline modal here or bother with async if doing a fast simulation
  if (fast) {
    // Fast simulations happen when simulating between 10 and 50 seconds of offline time.
    // One easy way to get this is to autosave every 30 or 60 seconds, wait until the save timer
    // in the bottom-left hits 15 seconds, and refresh (without saving directly beforehand).
    GameIntervals.stop();
    // Fast simulations are always 50 ticks. They're done in this weird countdown way because
    // we want to be able to call the same function that we call when using async code (to avoid
    // duplicating functions), and that function expects a parameter saying how many ticks are remaining.
    for (let remaining = 50; remaining > 0; remaining--) {
      loopFn(remaining);
    }
    GameStorage.postLoadStuff();
    afterSimulation(seconds, playerStart);
  } else {
    const progress = {};
    ui.view.modal.progressBar = {};
    Async.run(loopFn,
      ticks,
      {
        batchSize: 4,
        maxTime: 150,
        sleepTime: 0,
        asyncEntry: doneSoFar => {
          GameIntervals.stop();
          ui.$viewModel.modal.progressBar = {
            label: "离线进度模拟",
            info: () => `游戏正以较低精度运行，以便快速计算你离线期间获得的资源。技术细节请参见“离线进度”的游戏帮助条目。
若你希望更快返回游戏，可点击“加速”按钮，此时系统将以剩余时间间隔数的一半（最低不少于 ${formatInt(500)} 个）快速模拟剩余进度。点击“跳过”按钮则会将全部剩余离线时间压缩至 ${formatInt(10)} 个时间间隔完成计算。`,
            progressName: "时间间隔",
            current: doneSoFar,
            max: ticks,
            startTime: Date.now(),
            buttons: [{
              text: "加速",
              condition: (current, max) => max - current > 500,
              click: () => {
                const newRemaining = Math.clampMin(Math.floor(progress.remaining / 2), 500);
                // We subtract the number of ticks we skipped, which is progress.remaining - newRemaining.
                // This, and the below similar code in "SKIP", are needed or the progress bar to be accurate
                // (both with respect to the number of ticks it shows and with respect to how full it is).
                progress.maxIter -= progress.remaining - newRemaining;
                progress.remaining = newRemaining;
                // We update the progress bar max data (remaining will update automatically).
                ui.$viewModel.modal.progressBar.max = progress.maxIter;
              }
            },
            {
              text: "跳过",
              condition: (current, max) => max - current > 10,
              click: () => {
                // We jump to 10 from the end (condition guarantees there are at least 10 left).
                // We subtract the number of ticks we skipped, which is progress.remaining - 10.
                progress.maxIter -= progress.remaining - 10;
                progress.remaining = 10;
              }
            }]
          };
        },
        asyncProgress: doneSoFar => {
          ui.$viewModel.modal.progressBar.current = doneSoFar;
        },
        asyncExit: () => {
          ui.$viewModel.modal.progressBar = undefined;
          // .postLoadStuff will restart GameIntervals
          GameStorage.postLoadStuff();
        },
        then: () => {
          afterSimulation(seconds, playerStart);
        },
        progress
      });
  }
}

window.onload = function() {
  const supportedBrowser = browserCheck();
  GameUI.initialized = supportedBrowser;
  ui.view.initialized = supportedBrowser;
  setTimeout(() => {
    ElectronRuntime.updateZoom();
    document.getElementById("loading").style.display = "none";
  }, 500);
  if (!supportedBrowser) {
    GameIntervals.stop();
    document.getElementById("loading").style.display = "none";
    document.getElementById("browser-warning").style.display = "flex";
  }
};

window.onfocus = function() {
  setShiftKey(false);
};

window.onblur = function() {
  GameKeyboard.stopSpins();
};

export function setShiftKey(isDown) {
  ui.view.shiftDown = isDown;
}

export function setHoldingR(x) {
  Replicanti.galaxies.isPlayerHoldingR = x;
}

export function browserCheck() {
  return supportedBrowsers.test(navigator.userAgent);
}

export function init() {
  GameCache.gameSpeedupFactor = gameSpeedupCache;
  // eslint-disable-next-line no-console
  console.log("🌌 反物质维度：终局 🌌");
  if (DEV) {
    // eslint-disable-next-line no-console
    console.log("👨‍💻 开发者模式 👩‍💻");
  }
  ElectronRuntime.initialize();
  SteamRuntime.initialize();
  Cloud.init();
  GameStorage.load();
  player.options.news.enabled = true;
  player.options.news.AIChance = 1;
  player.options.news.ENDChance = 0;
  player.options.news.StoryChance = 0;
  player.options.news.MatureChance = 0;
  applyNewsOptionsMigration();
  GameStorage.save();
  Tabs.all.find(t => t.config.id === player.options.lastOpenTab).show(true);
  Payments.init();
  UpdateChecker.checkOnStartup();
}

window.tweenTime = 0;
let lastFrame;
function animateTweens(time) {
  requestAnimationFrame(animateTweens);
  if (time === undefined || lastFrame === undefined) {
    lastFrame = time;
    return;
  }
  let delta = time - lastFrame;
  lastFrame = time;
  if (player.dilation.active && !Achievement(207).isUnlocked) {
    delta /= Pelle.isDoomed ? 1.5 : 10;
  }
  tweenTime += delta;
  TWEEN.update(tweenTime);
}

animateTweens();
