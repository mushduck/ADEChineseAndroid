import { IntervaledAutobuyerState } from "./autobuyer";

export class InfinityDimensionAutobuyerState extends IntervaledAutobuyerState {
  get tier() {
    return this.id;
  }

  get dimension() {
    return InfinityDimension(this.tier);
  }

  get name() {
    return this.dimension.shortDisplayName;
  }

  get fullName() {
    return `第 ${this.name} 无限维度`;
  }

  get data() {
    return player.auto.infinityDims.all[this.tier - 1];
  }

  get interval() {
    const tick = Lazy._tickCounter;
    const disablePR = Boolean(player.disablePostReality);
    if (InfinityDimensionAutobuyerState._intTick === tick && InfinityDimensionAutobuyerState._intDisablePR === disablePR) {
      return InfinityDimensionAutobuyerState._intVal;
    }
    const val = disablePR
      ? 1000
      : 1000 * Perk.autobuyerFasterID.effectOrDefault(1) / PerkShopUpgrade.autoSpeed.effectOrDefault(1);
    InfinityDimensionAutobuyerState._intTick = tick;
    InfinityDimensionAutobuyerState._intDisablePR = disablePR;
    InfinityDimensionAutobuyerState._intVal = val;
    return val;
  }

  get isUnlocked() {
    return EternityMilestone[`autobuyerID${this.tier}`].isReached || PelleUpgrade.IDAutobuyers.canBeApplied ||
      (LHC.voidRunning && NullUpgrade.limerick5.isBought);
  }

  get resetTickOn() {
    return PRESTIGE_EVENT.ETERNITY;
  }

  get disabledByContinuum() {
    return Laitela.continuumActive && Alpha.currentStage >= 9 && !player.disablePostReality;
  }

  get hasUnlimitedBulk() {
    return true;
  }

  get canTick() {
    return !this.disabledByContinuum && super.canTick && InfinityDimensions.canAutobuy() &&
      this.dimension.isAvailableForPurchase;
  }

  tick() {
    super.tick();
    this.dimension.buyMax(true);
  }

  static get entryCount() { return 8; }
  static get autobuyerGroupName() { return "无限维度"; }
  static get isActive() { return player.auto.infinityDims.isActive; }
  static set isActive(value) { player.auto.infinityDims.isActive = value; }
}
