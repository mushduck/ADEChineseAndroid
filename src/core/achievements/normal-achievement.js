import { GameMechanicState } from "../game-mechanics";

import { SteamRuntime } from "@/steam";

class AchievementState extends GameMechanicState {
  constructor(config) {
    super(config);
    this._row = Math.floor(this.id / 10);
    this._column = this.id % 10;
    this._bitmask = 1 << (this.column - 1);
    this._inverseBitmask = ~this._bitmask;
    this.registerTickThrottledEvents(config.checkEvent, args => this.tryUnlock(args));
  }

  get name() {
    return this.config.name;
  }

  get row() {
    return this._row;
  }

  get column() {
    return this._column;
  }

  get isPreReality() {
    return this.row < 14;
  }

  get isPrePelle() {
    return this.row < 18;
  }

  get isPreEndgame() {
    return this.row < 19;
  }

  get isPostEndgame() {
    return this.row >= 19;
  }

  get isUnlocked() {
    return (player.achievementBits[this.row - 1] & this._bitmask) !== 0;
  }

  get isDisabled() {
    return Pelle.isDisabled("achievements") && Pelle.disabledAchievementsSet.has(this.id);
  }

  get isEffectActive() {
    return this.isUnlocked && !this.isDisabled;
  }

  tryUnlock(args) {
    if (this.isUnlocked) return;
    if (!this.config.checkRequirement(args)) return;
    this.unlock();
  }

  lock() {
    player.achievementBits[this.row - 1] &= this._inverseBitmask;
    Achievements._power.invalidate();
  }

  unlock(auto) {
    if (this.isUnlocked) return;
    player.achievementBits[this.row - 1] |= this._bitmask;
    if (this.id === 85 || this.id === 93) {
      Autobuyer.bigCrunch.bumpAmount(4);
    }
    if (this.id === 55 && !PlayerProgress.realityUnlocked()) {
      Modal.message.show(`由于你在一分钟内到达了无限，为了防止画面闪烁，大坍缩按钮已移至维度上方。`, {}, 3);
    }
    if (this.id === 148 || this.id === 166) {
      GameCache.staticGlyphWeights.invalidate();
    }
    if (auto) {
      GameUI.notify.reality(`已自动完成成就：${this.name}`);
    } else {
      GameUI.notify.success(`已完成成就：${this.name}`);
      SteamRuntime.activateAchievement(this.id);
    }
    if (player.speedrun.isActive && !player.speedrun.achievementTimes[this.id]) {
      // This stores a lot of data in the savefile and seems particularly suceptible to floating-point rounding issues
      // for some reason, so we floor to get rid of fractions of milliseconds and reduce what filesize impact we can
      player.speedrun.achievementTimes[this.id] = Math.floor(player.records.realTimePlayed);
    }
    Achievements._power.invalidate();
    EventHub.dispatch(GAME_EVENT.ACHIEVEMENT_UNLOCKED);
  }
}

/**
 * @param {number} id
 * @returns {AchievementState}
 */
export const Achievement = AchievementState.createAccessor(GameDatabase.achievements.normal);

export const Achievements = {
  /**
   * @type {AchievementState[]}
   */
  all: Achievement.index.compact(),

  /**
   * @type {AchievementState[]}
   */
  get preReality() {
    // preReality 和 allRows 运行时不变，为什么每次读都 .filter() 和 .map().max() */
    if (!Achievements._preReality) Achievements._preReality = Achievements.all.filter(ach => ach.isPreReality);
    return Achievements._preReality;
  },

  /**
   * @type {AchievementState[]}
   */
  get prePelle() {
    if (!Achievements._prePelle) Achievements._prePelle = Achievements.all.filter(ach => ach.isPrePelle);
    return Achievements._prePelle;
  },

  get preEndgame() {
    if (!Achievements._preEndgame) Achievements._preEndgame = Achievements.all.filter(ach => ach.isPreEndgame);
    return Achievements._preEndgame;
  },

  get postEndgame() {
    if (!Achievements._postEndgame) Achievements._postEndgame = Achievements.all.filter(ach => ach.isPostEndgame);
    return Achievements._postEndgame;
  },

  get allRows() {
    if (!Achievements._allRows) {
      const count = Achievements.all.map(a => a.row).max();
      Achievements._allRows = Achievements.rows(1, count);
    }
    return Achievements._allRows;
  },

  get preRealityRows() {
    if (!Achievements._preRealityRows) {
      const count = Achievements.preReality.map(a => a.row).max();
      Achievements._preRealityRows = Achievements.rows(1, count);
    }
    return Achievements._preRealityRows;
  },

  get prePelleRows() {
    if (!Achievements._prePelleRows) {
      const count = Achievements.prePelle.map(a => a.row).max();
      Achievements._prePelleRows = Achievements.rows(1, count);
    }
    return Achievements._prePelleRows;
  },

  get preEndgameRows() {
    if (!Achievements._preEndgameRows) {
      const count = Achievements.preEndgame.map(a => a.row).max();
      Achievements._preEndgameRows = Achievements.rows(1, count);
    }
    return Achievements._preEndgameRows;
  },

  get postEndgameRows() {
    if (!Achievements._postEndgameRows) {
      const count = Achievements.postEndgame.map(a => a.row).max();
      Achievements._postEndgameRows = Achievements.rows(1, count);
    }
    return Achievements._postEndgameRows;
  },

  rows: (start, count) => Array.range(start, count).map(Achievements.row),

  row: row => Array.range(row * 10 + 1, 8).map(Achievement),

  get effectiveCount() {
    const bits = player.achievementBits;
    const rowCount = Achievements.allRows.length;
    let count = 0;
    for (let r = 0; r < rowCount; r++) {
      let b = bits[r] & 255;
      while (b) {
        b &= b - 1;
        count++;
      }
    }
    return count;
  },

  get period() {
    return new Decimal(GameCache.achievementPeriod.value);
  },

  autoAchieveUpdate(diff) {
    if (!PlayerProgress.realityUnlocked()) return;
    if (!player.reality.autoAchieve || RealityUpgrade(8).isLockingMechanics) {
      player.reality.achTimer = Decimal.clampMax(player.reality.achTimer.plus(diff), this.period);
      return;
    }
    const bits = player.achievementBits;
    let allPreRealityDone = true;
    for (let r = 0; r < 13; r++) {
      if ((bits[r] & 255) !== 255) {
        allPreRealityDone = false;
        break;
      }
    }
    if (allPreRealityDone) return;

    player.reality.achTimer = player.reality.achTimer.add(diff);
    if (player.reality.achTimer.lt(this.period)) return;

    for (const achievement of Achievements.preReality.filter(a => !a.isUnlocked)) {
      achievement.unlock(true);
      player.reality.achTimer = player.reality.achTimer.subtract(this.period);
      if (player.reality.achTimer.lt(this.period)) break;
    }
    player.reality.gainedAutoAchievements = true;
  },

  get timeToNextAutoAchieve() {
    if (!PlayerProgress.realityUnlocked()) return new Decimal(0);
    if (GameCache.achievementPeriod.value === 0) return new Decimal(0);
    if (Achievements.preReality.countWhere(a => !a.isUnlocked) === 0) return new Decimal(0);
    return this.period.sub(player.reality.achTimer);
  },

  _power: new Lazy(() => {
    const bits = player.achievementBits;
    const rowCount = Achievements.allRows.length;
    let unlockedRows = 0;
    let unlockedCount = 0;
    for (let r = 0; r < rowCount; r++) {
      let b = bits[r] & 255;
      if (b === 255) {
        unlockedRows++;
        unlockedCount += 8;
      } else {
        while (b) {
          b &= b - 1;
          unlockedCount++;
        }
      }
    }
    const basePower = Math.pow(1.35, unlockedRows) * Math.pow(1.05, unlockedCount);
    const exponent = getAdjustedGlyphEffect("effarigachievement") * Ra.unlocks.achievementPower.effectOrDefault(1) *
      Ra.unlocks.achievementMultPower.effectOrDefault(1) * Ra.unlocks.spaceTheoremAchPower.effectOrDefault(1);
    return Decimal.pow(basePower, exponent);
  }).invalidateOn(
    GAME_EVENT.ACHIEVEMENT_UNLOCKED,
    GAME_EVENT.GLYPHS_CHANGED,
    GAME_EVENT.GLYPHS_EQUIPPED_CHANGED,
    GAME_EVENT.REALITY_RESET_AFTER,
    GAME_EVENT.ENDGAME_RESET_AFTER,
    GAME_EVENT.DOOM_REALITY_AFTER,
    GAME_EVENT.ARMAGEDDON_AFTER,
    GAME_EVENT.GAME_LOAD
  ),

  get power() {
    if ((Pelle.isDisabled("achievementMult") && !PelleDestructionUpgrade.achievementMultiplier.canBeApplied) || player.disablePostReality) return DC.D1;
    return Achievements._power.value;
  },

  powerConv(power) {
    return Decimal.log10(Decimal.log10(Decimal.max(power, 1)).add(1)).div(20).add(1).toNumber();
  },

  updateSteamStatus() {
    for (const achievement of Achievements.all.filter(x => x.isUnlocked)) {
      SteamRuntime.activateAchievement(achievement.id);
    }
  }
};

EventHub.logic.on(GAME_EVENT.PERK_BOUGHT, () => {
  player.reality.achTimer = Decimal.clampMax(player.reality.achTimer, Achievements.period);
});
