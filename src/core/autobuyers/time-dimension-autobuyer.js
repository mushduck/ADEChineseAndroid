import { IntervaledAutobuyerState } from "./autobuyer";

export class TimeDimensionAutobuyerState extends IntervaledAutobuyerState {
  get tier() {
    return this.id;
  }

  get name() {
    return TimeDimension(this.tier).shortDisplayName;
  }

  get fullName() {
    return `${this.name}时间维度`;
  }

  get data() {
    return player.auto.timeDims.all[this.tier - 1];
  }

  get interval() {
    const tick = Lazy._tickCounter;
    if (TimeDimensionAutobuyerState._intTick === tick) return TimeDimensionAutobuyerState._intVal;
    const val = 1000 / PerkShopUpgrade.autoSpeed.effectOrDefault(1);
    TimeDimensionAutobuyerState._intTick = tick;
    TimeDimensionAutobuyerState._intVal = val;
    return val;
  }

  get isUnlocked() {
    const tick = Lazy._tickCounter;
    const bits = player.reality.upgradeBits;
    const disablePR = Boolean(player.disablePostReality);
    const doomed = Pelle.isDoomed;
    if (TimeDimensionAutobuyerState._unlTick === tick &&
      TimeDimensionAutobuyerState._unlBits === bits &&
      TimeDimensionAutobuyerState._unlDisablePR === disablePR &&
      TimeDimensionAutobuyerState._unlDoomed === doomed) {
      return TimeDimensionAutobuyerState._unlVal;
    }
    const val = (LHC.voidRunning && NullUpgrade.limerick5.isBought) ||
      (!disablePR && RealityUpgrade(13).isBought && (!doomed || PelleUpgrade.TDAutobuyers.canBeApplied || PelleRealityUpgrade.telemechanicalProcess.canBeApplied));
    TimeDimensionAutobuyerState._unlTick = tick;
    TimeDimensionAutobuyerState._unlBits = bits;
    TimeDimensionAutobuyerState._unlDisablePR = disablePR;
    TimeDimensionAutobuyerState._unlDoomed = doomed;
    TimeDimensionAutobuyerState._unlVal = val;
    return val;
  }

  get resetTickOn() {
    return PRESTIGE_EVENT.REALITY;
  }

  get disabledByContinuum() {
    return Laitela.continuumActive && Alpha.currentStage >= 17 && !player.disablePostReality;
  }

  get hasUnlimitedBulk() {
    return true;
  }

  tick() {
    // We specifically call these two things before actually running the TD autobuyer code because that behavior
    // is desirable to gameplay, but simply reordering the autobuyers overall has undesired side-effects. There
    // are checks internal to these calls which ensure that they don't trigger even when still locked
    applyEU2();
    Autobuyer.epMult.tick();

    const tier = this.tier;
    if (!TimeDimension(tier).isAvailableForPurchase) return;
    super.tick();
    if (Currency.eternityPoints.value.add(1).log10().gte(10)) {
      buyMaxTimeDimension(tier, 1, true);
    } else {
      buySingleTimeDimension(tier, true);
    }
  }

  static get entryCount() { return 8; }
  static get autobuyerGroupName() { return "时间维度"; }
  static get isActive() { return player.auto.timeDims.isActive; }
  static set isActive(value) { player.auto.timeDims.isActive = value; }
}
