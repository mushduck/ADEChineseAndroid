<script>
export default {
  name: "EternityButton",
  data() {
    return {
      isVisible: false,
      type: EP_BUTTON_DISPLAY_TYPE.FIRST_TIME,
      gainedEPText: "",
      gainedEPNewText: "",
      currentEPRateText: "",
      peakEPRateValText: "",
      peakEPRateText: "",
      gainedTachyonsText: "",
      amountColor: "",
      amountTransition: "0s",
      tachyonColor: "",
      gainedCompletions: 0,
      fullyCompleted: false,
      failedRestriction: undefined,
      hasMoreCompletions: false,
      nextGoalAtText: "",
      canEternity: false,
      eternityGoalText: "",
      hover: false,
      creditsClosed: false,
      showEPRate: false,
      isDilation: false,
      penteractAffordable: false,
    };
  },
  computed: {
    buttonClassObject() {
      return {
        "o-eternity-button": !this.isDilation,
        "o-eternity-button--dilation": this.isDilation,
        "o-eternity-button--unavailable": !this.canEternity,
        "o-pelle-disabled-pointer": this.creditsClosed,
      };
    },
    rateThreshold: () => 1e40,
    amountStyle() {
      return this.amountColor
        ? { color: this.amountColor, "transition-duration": this.amountTransition }
        : { "transition-duration": this.amountTransition };
    },
    tachyonAmountStyle() {
      return this.tachyonColor
        ? { color: this.tachyonColor }
        : { "transition-duration": "0s" };
    }
  },
  methods: {
    update() {
      this.isVisible = Player.canEternity ||
        EternityMilestone.autoUnlockID.isReached || InfinityDimension(8).isUnlocked;
      this.penteractAffordable = Penteracts.canBuyPenteract;
      this.isDilation = player.dilation.active;
      if (!this.isVisible || this.penteractAffordable) return;
      const canEternity = Player.canEternity;
      this.canEternity = canEternity;
      this.creditsClosed = GameEnd.creditsEverClosed;

      if (!canEternity) {
        this.type = EP_BUTTON_DISPLAY_TYPE.CANNOT_ETERNITY;
        this.eternityGoalText = format(Player.eternityGoal, 2, 2);
        return;
      }

      if (!PlayerProgress.eternityUnlocked()) {
        this.type = EP_BUTTON_DISPLAY_TYPE.FIRST_TIME;
        return;
      }

      if (EternityChallenge.isRunning) {
        if (!Perk.studyECBulk.isBought) {
          this.type = EP_BUTTON_DISPLAY_TYPE.CHALLENGE;
          return;
        }
        this.type = EP_BUTTON_DISPLAY_TYPE.CHALLENGE_RUPG;
        this.updateChallengeWithRUPG();
        return;
      }

      const headerTextColored = player.options.headerTextColored;
      const hasNewContent = !PlayerProgress.realityUnlocked() &&
        Currency.eternityPoints.value.gte(DC.E4000) &&
        !TimeStudy.reality.isBought;
      if (this.isDilation) {
        this.type = hasNewContent
          ? EP_BUTTON_DISPLAY_TYPE.DILATION_EXPLORE_NEW_CONTENT
          : EP_BUTTON_DISPLAY_TYPE.DILATION;
        const currentTP = Currency.tachyonParticles.value;
        const gainedTP = getTachyonGain(true);
        this.gainedTachyonsText = format(gainedTP, 2, 1);
        if (!headerTextColored || this.hover) {
          this.tachyonColor = "";
        } else {
          const ratio = currentTP.eq(0) ? (gainedTP.eq(0) ? 0 : Infinity) : gainedTP.div(currentTP).toNumber();
          this.tachyonColor = `rgb(${Math.round(Math.clampMax(1 / ratio, 1) * 255)},${Math.round(Math.clampMax(ratio, 1) * 255)},${Math.round(Math.clampMax(ratio, 1 / ratio) * 255)})`;
        }
        return;
      }

      const gainedEP = gainedEternityPoints();
      const style = Theme.interpolatedAmountStyle(
        gainedEP,
        Currency.eternityPoints.value,
        this.hover,
        headerTextColored,
        this.rateThreshold
      );
      this.amountColor = style.color || "";
      this.amountTransition = style["transition-duration"] || "0s";

      if (hasNewContent) {
        this.type = EP_BUTTON_DISPLAY_TYPE.NORMAL_EXPLORE_NEW_CONTENT;
        this.gainedEPNewText = format(gainedEP, 2, 2);
        return;
      }

      this.type = EP_BUTTON_DISPLAY_TYPE.NORMAL;
      this.gainedEPText = format(gainedEP, 2);
      const peakEPRate = player.records.thisEternity.bestEPmin;
      const showEPRate = peakEPRate.lte(this.rateThreshold);
      this.showEPRate = showEPRate;
      if (showEPRate) {
        this.currentEPRateText = format(gainedEP.dividedBy(
          Math.clampMin(0.0005, Time.thisEternityRealTime.totalMinutes.toNumber())), 2, 2);
        this.peakEPRateText = format(peakEPRate, 2, 2);
        this.peakEPRateValText = format(player.records.thisEternity.bestEPminVal, 2, 2);
      }
    },
    updateChallengeWithRUPG() {
      const ec = EternityChallenge.current;
      this.fullyCompleted = ec.isFullyCompleted;
      if (this.fullyCompleted) return;
      const status = ec.gainedCompletionStatus;
      this.gainedCompletions = status.gainedCompletions;
      this.failedRestriction = status.failedRestriction;
      this.hasMoreCompletions = status.hasMoreCompletions;
      if (status.hasMoreCompletions && !status.failedRestriction) {
        this.nextGoalAtText = format(status.nextGoalAt);
      }
    },
    switchToHypercubes() {
      Tab.endgame.hypercubes.show(true);
    }
  },
};

const EP_BUTTON_DISPLAY_TYPE = {
  CANNOT_ETERNITY: -1,
  FIRST_TIME: 0,
  NORMAL: 1,
  CHALLENGE: 2,
  DILATION: 3,
  NORMAL_EXPLORE_NEW_CONTENT: 4,
  DILATION_EXPLORE_NEW_CONTENT: 5,
  CHALLENGE_RUPG: 6
};
</script>

<template>
  <button
    v-if="isVisible && !penteractAffordable"
    :class="buttonClassObject"
    class="o-prestige-button"
    onclick="eternityResetRequest()"
    @mouseover="hover = true"
    @mouseleave="hover = false"
  >
    <!-- Cannot Eternity -->
    <template v-if="type === -1">
      达到 {{ eternityGoalText }}
      <br>
      无限点数
    </template>

    <!-- First time -->
    <template v-else-if="type === 0">
      时间之外在等着我……我将永生。
    </template>

    <!-- Normal -->
    <template v-else-if="type === 1">
      <div class="c-prestige-gain-line">
        获得
        <span :style="amountStyle">{{ gainedEPText }}</span>
        <span> 永恒点数</span>
      </div>
      <template v-if="showEPRate">
        <div class="c-prestige-rate-line">当前 {{ currentEPRateText }}/分</div>
        <div class="c-prestige-rate-line">峰值 {{ peakEPRateText }}/分 ({{ peakEPRateValText }})</div>
      </template>
    </template>

    <!-- Challenge -->
    <template v-else-if="type === 2 || (type === 6 && !canEternity)">
      下一个挑战在等着我………我将永生。
    </template>

    <!-- Dilation -->
    <template v-else-if="type === 3">
      获得 <span :style="tachyonAmountStyle">{{ gainedTachyonsText }}</span>
      超光速粒子
    </template>

    <!-- New content available -->
    <template v-else-if="type === 4 || type === 5">
      <div v-if="type === 4" class="c-prestige-gain-line">
        获得 <span :style="amountStyle">{{ gainedEPNewText }}</span> 永恒点数
      </div>
      <div v-else class="c-prestige-gain-line">
        获得 <span :style="tachyonAmountStyle">{{ gainedTachyonsText }}</span> 超光速粒子
      </div>
      <div>在点击前，你该到处看看新内容！</div>
    </template>

    <!-- Challenge with multiple completions -->
    <template v-else-if="type === 6">
      下一个挑战在等着我...
      <template v-if="fullyCompleted">
        <br>
        （这个挑战已全部完成）
      </template>
      <template v-else>
        <br>
        永恒以完成 {{ quantifyInt("次挑战", gainedCompletions) }}
        <template v-if="failedRestriction">
          <br>
          {{ failedRestriction }}
        </template>
        <template v-else-if="hasMoreCompletions">
          <br>
          下一个目标：{{ nextGoalAtText }} 无限点数
        </template>
      </template>
    </template>
  </button>

  <button
    v-else-if="penteractAffordable"
    class="o-prestige-button c-game-header__penteract-available"
    :class="{ 'o-pelle-disabled-pointer': creditsClosed }"
    @click="switchToHypercubes"
  >
    <b>
      你有充足的永恒点数来购买一个超五方体
    </b>
  </button>
</template>

<style scoped>

</style>
