import { AutobuyerState } from "./autobuyer";

export class RealityUpgradeAutobuyerState extends AutobuyerState {
  get name() {
    return RealityUpgrade(this.id).config.name;
  }

  get data() {
    return player.auto.realityUpgrades.all[this.id - 1];
  }

  get isUnlocked() {
    const tick = Lazy._tickCounter;
    const disablePR = Boolean(player.disablePostReality);
    if (RealityUpgradeAutobuyerState._unlTick === tick && RealityUpgradeAutobuyerState._unlDisablePR === disablePR) {
      return RealityUpgradeAutobuyerState._unlVal;
    }
    const val = (Ra.unlocks.instantECAndRealityUpgradeAutobuyers.canBeApplied || EndgameMilestone.startRa.isReached) &&
      !disablePR;
    RealityUpgradeAutobuyerState._unlTick = tick;
    RealityUpgradeAutobuyerState._unlDisablePR = disablePR;
    RealityUpgradeAutobuyerState._unlVal = val;
    return val;
  }

  get hasUnlimitedBulk() {
    return true;
  }

  tick() {
    const upg = RealityUpgrade(this.id);
    upg.bulkPurchase();
  }

  static get entryCount() { return 5; }
  static get autobuyerGroupName() { return "现实升级"; }
  static get isActive() { return player.auto.realityUpgrades.isActive; }
  static set isActive(value) { player.auto.realityUpgrades.isActive = value; }
}
