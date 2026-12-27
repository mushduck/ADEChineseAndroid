import { GameMechanicState } from "../../utils";

class RiftMilestoneState extends GameMechanicState {

  lastChecked = false;

  get requirement() {
    return this.config.requirement;
  }

  get resource() {
    return this.config.resource;
  }

  checkMilestoneState() {
    if (this.lastChecked !== this.isUnlocked) {
      this.config.onStateChange?.();
    }
    this.lastChecked = this.isUnlocked;
  }

  get isUnlocked() {
    if (this.resource === "decay" && PelleRifts.chaos.milestones[0].isEffectActive) return true;
    return this.requirement <= PelleRifts[this.resource].percentage;
  }

  get isEffectActive() {
    return this.isUnlocked;
  }

  get description() {
    const d = this.config.description;
    return typeof d === "function" ? d() : d;
  }

  get formattedEffect() {
    if (this.canBeApplied) return this.config.formatEffect(this.effectValue);
    return false;
  }
}

class RiftState extends GameMechanicState {
  constructor(config) {
    super(config);
    this._milestones = this.config.milestones.map(x => new RiftMilestoneState(x));
  }

  get fillCurrency() {
    return this.config.currency();
  }

  get strike() {
    return this.config.strike();
  }

  get canBeApplied() {
    return this.strike.hasStrike;
  }

  get name() {
    return this.config.name;
  }

  get reducedTo() {
    return this.rift.reducedTo;
  }

  set reducedTo(value) {
    this.rift.reducedTo = value;
    this._effTick = -1;
  }

  get rift() {
    return player.celestials.pelle.rifts[this.config.key];
  }

  get totalFill() {
    return this.rift.fill;
  }

  set totalFill(value) {
    this.rift.fill = value;
    this._effTick = -1;
  }

  get isActive() {
    return this.rift.active;
  }

  get realPercentage() {
    return this.config.percentage(this.totalFill);
  }

  get spentPercentage() {
    return this.rift.percentageSpent || 0;
  }

  get percentage() {
    if (this.reducedTo > 1) return this.reducedTo;
    if (!this.config.spendable) return Math.max(Math.min(this.realPercentage, this.reducedTo), 0);
    return Math.max(Math.min(this.config.percentage(this.totalFill) - this.spentPercentage, this.reducedTo), 0);
  }

  get milestones() {
    return this._milestones;
  }

  get description() {
    return this.config.description;
  }

  get drainResource() {
    return this.config.drainResource;
  }

  get effects() {
    const base = this.config.baseEffect(this.effectValue);
    const additional = this.config.additionalEffects?.().map(x => x.formattedEffect) ?? [];
    return [base, ...additional];
  }

  get isCustomEffect() { return true; }

  get effectValue() {
    const tick = Lazy._tickCounter;
    const pct = this.percentage;
    const key = this.config.key;
    let extra = 0;
    if (key === "vacuum") extra = player.challenge.eternity.current;
    else if (key === "decay") extra = PelleRifts.chaos.milestones[0].canBeApplied ? 1 : 0;
    else if (key === "chaos") extra = player.celestials.pelle.divinities;
    if (this._effTick === tick && this._effPct === pct && this._effExtra === extra) {
      return this._effCache;
    }
    const res = this.config.effect(this.config.percentageToFill(pct));
    this._effTick = tick;
    this._effPct = pct;
    this._effExtra = extra;
    this._effCache = res;
    return res;
  }

  get maxValue() {
    return this.config.percentageToFill(1 + this.spentPercentage);
  }

  get isMaxed() {
    return this.percentage >= 1;
  }

  get galaxyGeneratorText() {
    return this.config.galaxyGeneratorText;
  }

  toggle() {
    const active = PelleRifts.all.filter(r => r.isActive).length;
    if (!this.isActive && active === 2) GameUI.notify.error(`你只能同时填充两个裂痕！`);
    else this.rift.active = !this.rift.active;
  }

  setActive(active) {
    if (Boolean(this.isActive) === Boolean(active)) return true;
    if (!active) {
      this.rift.active = false;
      return true;
    }
    if (this.isMaxed || Pelle.hasGalaxyGenerator) return false;
    const activeCount = PelleRifts.all.filter(r => r.isActive).length;
    if (activeCount >= 2) return false;
    this.rift.active = true;
    return true;
  }

  checkMilestoneStates() {
    this.milestones.forEach(x => x.checkMilestoneState());
  }

  fill(diff) {
    // The UI removes the fill button after 100%, so we need to turn it off here
    if (this.isActive && this.isMaxed) {
      this.rift.active = false;
      return;
    }
    if (!this.isActive || this.isMaxed) return;

    if (this.fillCurrency.value instanceof Decimal) {
      // Don't drain resources if you only have 1 of it.
      // This is in place due to the fix to replicanti below.
      if (this.fillCurrency.value.lte(1)) return;
      const hadVacuum0 = PelleRifts.vacuum.milestones[0].canBeApplied;
      const afterTickAmount = this.fillCurrency.value.times(Decimal.pow(new Decimal(1 - Pelle.riftDrainPercent), new Decimal(diff).div(1000)));
      const spent = this.fillCurrency.gte(DC.E9E15) ? DC.E9E15 : this.fillCurrency.value.minus(afterTickAmount);
      // We limit this to 1 instead of 0 specifically for the case of replicanti; certain interactions with offline
      // time can cause it to drain to 0, where it gets stuck unless you reset it with some prestige
      this.fillCurrency.value = this.fillCurrency.value.minus(spent).max(1);
      this.totalFill = this.totalFill.plus(spent).min(this.maxValue);
      if (!hadVacuum0 && PelleRifts.vacuum.milestones[0].canBeApplied) Glyphs.refreshActive();
    } else {
      const hadVacuum0 = PelleRifts.vacuum.milestones[0].canBeApplied;
      const afterTickAmount = this.fillCurrency.value * (Decimal.pow(new Decimal(1 - Pelle.riftDrainPercent), new Decimal(diff).div(1000))).toNumber();
      const spent = this.fillCurrency.value - afterTickAmount;
      this.fillCurrency.value = Math.max(this.fillCurrency.value - spent, 0);
      this.totalFill = Math.clampMax(this.totalFill + spent, this.maxValue);
      if (!hadVacuum0 && PelleRifts.vacuum.milestones[0].canBeApplied) Glyphs.refreshActive();
    }
    this.checkMilestoneStates();
  }
}

export const PelleRifts = mapGameDataToObject(
  GameDatabase.celestials.pelle.rifts,
  config => new RiftState(config)
);

PelleRifts.totalMilestones = () => PelleRifts.all.flatMap(x => x.milestones).countWhere(x => x.canBeApplied);
