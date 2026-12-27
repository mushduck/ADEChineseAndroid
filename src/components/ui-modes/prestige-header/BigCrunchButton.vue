<script>
export default {
  name: "BigCrunchButton",
  data() {
    return {
      isVisible: false,
      gainedIPText: "",
      currentIPRateText: "",
      peakIPRateText: "",
      peakIPRateValText: "",
      amountColor: "",
      amountTransition: "0s",
      tesseractAffordable: false,
      canCrunch: false,
      infinityGoalText: "",
      inAntimatterChallenge: false,
      hover: false,
      creditsClosed: false,
      showIPRate: false,
      isFlipped: false
    };
  },
  computed: {
    buttonClassObject() {
      return {
        "o-infinity-button--unavailable": !this.canCrunch,
        "o-pelle-disabled-pointer": this.creditsClosed
      };
    },
    rateThreshold: () => 5e11,
    amountStyle() {
      return this.amountColor
        ? { color: this.amountColor, "transition-duration": this.amountTransition }
        : { "transition-duration": this.amountTransition };
    },
  },
  methods: {
    update() {
      this.isVisible = player.break;
      this.tesseractAffordable = Tesseracts.canBuyTesseract;
      if (!this.isVisible || this.tesseractAffordable) return;
      const canCrunch = Player.canCrunch;
      this.canCrunch = canCrunch;
      this.creditsClosed = GameEnd.creditsEverClosed;
      this.isFlipped = player.universes.current === 2;
      if (!canCrunch) {
        this.infinityGoalText = format(Player.infinityGoal, 2, 2);
        return;
      }
      this.inAntimatterChallenge = Player.isInAntimatterChallenge;
      if (this.inAntimatterChallenge) return;

      const gainedIP = gainedInfinityPoints();
      this.gainedIPText = format(gainedIP, 2);
      const style = Theme.interpolatedAmountStyle(
        gainedIP,
        Currency.infinityPoints.value,
        this.hover,
        player.options.headerTextColored,
        this.rateThreshold
      );
      this.amountColor = style.color || "";
      this.amountTransition = style["transition-duration"] || "0s";
      const peakIPRate = player.records.thisInfinity.bestIPmin;
      const showIPRate = peakIPRate.lte(this.rateThreshold);
      this.showIPRate = showIPRate;
      if (showIPRate) {
        this.currentIPRateText = format(
          gainedIP.dividedBy(Math.clampMin(0.0005, Time.thisInfinityRealTime.totalMinutes.toNumber())), 2
        );
        this.peakIPRateText = format(peakIPRate, 2);
        this.peakIPRateValText = format(player.records.thisInfinity.bestIPminVal, 2);
      }
    },
    switchToInfinity() {
      Tab.dimensions.infinity.show(true);
    },
    crunch() {
      if (!Player.canCrunch) return;
      manualBigCrunchResetRequest();
    }
  },
};
</script>

<template>
  <button
    v-if="isVisible && !tesseractAffordable"
    :class="buttonClassObject"
    class="o-prestige-button o-infinity-button"
    @click="crunch"
    @mouseover="hover = true"
    @mouseleave="hover = false"
  >
    <!-- Cannot Crunch -->
    <template v-if="!canCrunch">
      达到 {{ infinityGoalText }}
      <br>
      {{ isFlipped ? "正物质" : "反物质" }}
    </template>

    <!-- Can Crunch in challenge -->
    <template v-else-if="inAntimatterChallenge">
      大坍缩以
      <br>
      完成挑战
    </template>

    <!-- Can Crunch -->
    <template v-else>
      <div class="c-prestige-gain-line">
        获得
        <span :style="amountStyle">{{ gainedIPText }}</span>
        <span> 无限点数</span>
      </div>
      <template v-if="showIPRate">
        <div class="c-prestige-rate-line">当前 {{ currentIPRateText }}/分</div>
        <div class="c-prestige-rate-line">峰值 {{ peakIPRateText }}/分 ({{ peakIPRateValText }})</div>
      </template>
    </template>
  </button>

  <button
    v-else-if="tesseractAffordable"
    class="o-prestige-button c-game-header__tesseract-available"
    :class="{ 'o-pelle-disabled-pointer': creditsClosed }"
    @click="switchToInfinity"
  >
    <b>
      你有充足的无限点数来购买一个超立方体
    </b>
  </button>
</template>

<style scoped>

</style>
