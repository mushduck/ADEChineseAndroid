function isPositive(val) {
  if (val instanceof Decimal) return val.sign > 0 && (val.layer > 0 || val.mag > 0);
  if (typeof val === "number") return val > 0;
  return val ? new Decimal(val).gt(0) : false;
}

export class PlayerProgress {
  constructor(player) {
    this._player = player;
  }

  get isInfinityUnlocked() {
    // Infinity count data is stored in either player.infinitied or player.infinities based on if the save is before
    // or after the reality update, but this also gets checked in the import modal before any migration code is run.
    // Thus, it needs to manually support "before" and "after" states by converting both to Decimal.
    const infinityData = this._player.infinitied ? this._player.infinitied : this._player.infinities;
    return isPositive(infinityData) || this.isEternityUnlocked;
  }

  get isEternityUnlocked() {
    // Similarly to above, player.eternities is a number pre-reality update and a Decimal post-reality update
    return isPositive(this._player.eternities) || this.isRealityUnlocked;
  }

  get isRealityUnlocked() {
    return isPositive(this._player.realities) || this.isEndgameUnlocked;
  }

  get isEndgameUnlocked() {
    return this._player.endgames > 0;
  }

  get isCelestialInfinityUnlocked() {
    return isPositive(this._player.endgame.celDimExpansion.celestialInfinities) || this.isCelestialEternityUnlocked;
  }

  get isCelestialEternityUnlocked() {
    return isPositive(this._player.endgame.celDimExpansion.celestialEternities);
  }

  get isDivinityUnlocked() {
    return this._player.celestials.pelle.divinities > 0;
  }

  get isCondenseUnlocked() {
    return isPositive(this._player.celestials.pelle.divinity.condenses) || this.isSupernovaUnlocked;
  }

  get isSupernovaUnlocked() {
    return isPositive(this._player.celestials.pelle.divinity.supernovae);
  }

  get hasFullCompletion() {
    return this._player.records?.fullGameCompletions > 0;
  }

  static get current() {
    return new PlayerProgress(player);
  }

  static of(player) {
    return new PlayerProgress(player);
  }

  static infinityUnlocked() {
    const infinityData = player.infinitied ? player.infinitied : player.infinities;
    return isPositive(infinityData) || this.eternityUnlocked();
  }

  static hasBroken() {
    return player.break || this.isEternityUnlocked || this.isRealityUnlocked;
  }

  static replicantiUnlocked() {
    return Replicanti.areUnlocked || this.isEternityUnlocked;
  }

  static eternityUnlocked() {
    return isPositive(player.eternities) || this.realityUnlocked();
  }

  static dilationUnlocked() {
    return TimeStudy.dilation.isBought;
  }

  static realityUnlocked() {
    return isPositive(player.realities) || player.endgames > 0;
  }

  static endgameUnlocked() {
    return player.endgames > 0;
  }

  static divinityUnlocked() {
    return player.celestials.pelle.divinities > 0;
  }

  static celestialInfinityUnlocked() {
    const exp = player.endgame.celDimExpansion;
    return isPositive(exp.celestialInfinities) || isPositive(exp.celestialEternities);
  }

  static celestialEternityUnlocked() {
    return isPositive(player.endgame.celDimExpansion.celestialEternities);
  }

  static condenseUnlocked() {
    const div = player.celestials.pelle.divinity;
    return isPositive(div.condenses) || isPositive(div.supernovae);
  }

  static supernovaUnlocked() {
    return isPositive(player.celestials.pelle.divinity.supernovae);
  }

  static compressionUnlocked() {
    return EndgameMastery.timeCompression.isBought;
  }

  static celestialPlusUnlocked() {
    return player.celestials.slabdrill.hasBoughtNinthDimension && player.endgame.creditsTick > 0 && !player.endgame.credits;
  }

  static seenAlteredSpeed() {
    const ec12 = EternityChallenge(12);
    return this.realityUnlocked() || ec12.completions > 0 || ec12.isRunning;
  }

  static challengeCompleted() {
    const all = NormalChallenges.all;
    for (let i = 1; i < all.length; i++) {
      if (all[i].isCompleted) return true;
    }
    return false;
  }

  static infinityChallengeCompleted() {
    const all = InfinityChallenges.all;
    for (let i = 0; i < all.length; i++) {
      if (all[i].isCompleted) return true;
    }
    return false;
  }
}
