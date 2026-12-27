import { IntervaledAutobuyerState } from "./autobuyer";

export class CelestialDimensionAutobuyerState extends IntervaledAutobuyerState {
  get tier() {
    return this.id;
  }

  get dimension() {
    return CelestialDimension(this.tier);
  }

  get name() {
    return this.dimension.shortDisplayName;
  }

  get fullName() {
    return `第 ${this.name} 天界维度`;
  }

  get data() {
    return player.auto.celestialDims.all[this.tier - 1];
  }

  get interval() {
    const tick = Lazy._tickCounter;
    if (CelestialDimensionAutobuyerState._intTick === tick) return CelestialDimensionAutobuyerState._intVal;
    const val = 1000 / CelestialBreakInfinityUpgrade.betterAuto.effectOrDefault(1) / (CelestialEternityUpgrade.instaAutos.isBought ? 1e300 : 1);
    CelestialDimensionAutobuyerState._intTick = tick;
    CelestialDimensionAutobuyerState._intVal = val;
    return val;
  }

  get isUnlocked() {
    return CelestialBreakInfinityUpgrade[`autoCD${Math.floor((this.tier + 3) / 4)}`].isBought;
  }

  get resetTickOn() {
    return PRESTIGE_EVENT.ENDGAME;
  }

  get hasUnlimitedBulk() {
    return true;
  }

  get canTick() {
    return super.canTick && this.dimension.isAvailableForPurchase;
  }

  tick() {
    super.tick();
    this.dimension.buyMax(true);
  }

  static get entryCount() { return 8; }
  static get autobuyerGroupName() { return "天界维度"; }
  static get isActive() { return player.auto.celestialDims.isActive; }
  static set isActive(value) { player.auto.celestialDims.isActive = value; }
}
