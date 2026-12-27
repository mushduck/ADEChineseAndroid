<script>
export default {
  name: "CelestialCrunchButton",
  data() {
    return {
      isVisible: false,
      gainedCIPText: "",
      currentCIPRateText: "",
      peakCIPRateText: "",
      peakCIPRateValText: "",
      amountColor: "",
      amountTransition: "0s",
      canCrunch: false,
      infinityGoalText: "",
      hover: false,
      creditsClosed: false,
      showCIPRate: false,
    };
  },
  computed: {
    buttonClassObject() {
      return {
        "o-celestial-infinity-button--unavailable": !this.canCrunch,
        "o-pelle-disabled-pointer": this.creditsClosed
      };
    },
    rateThreshold: () => 1e15,
    amountStyle() {
      return this.amountColor
        ? { color: this.amountColor, "transition-duration": this.amountTransition }
        : { "transition-duration": this.amountTransition };
    },
  },
  methods: {
    update() {
      this.isVisible = player.endgame.celDimExpansion.isBroken;
      if (!this.isVisible) return;
      const canCrunch = Currency.celestialMatter.gte(DC.NUMMAX);
      this.canCrunch = canCrunch;
      this.creditsClosed = GameEnd.creditsEverClosed;
      if (!canCrunch) {
        this.infinityGoalText = format(DC.NUMMAX, 2, 2);
        return;
      }

      const gainedCIP = gainedCelestialInfinityPoints();
      this.gainedCIPText = format(gainedCIP, 2);
      const style = Theme.interpolatedAmountStyle(
        gainedCIP,
        Currency.celestialInfinityPoints.value,
        this.hover,
        player.options.headerTextColored,
        this.rateThreshold
      );
      this.amountColor = style.color || "";
      this.amountTransition = style["transition-duration"] || "0s";
      const peakCIPRate = player.records.thisCelestialInfinity.bestCIPmin;
      const showCIPRate = peakCIPRate.lte(this.rateThreshold);
      this.showCIPRate = showCIPRate;
      if (showCIPRate) {
        this.currentCIPRateText = format(
          gainedCIP.dividedBy(Math.clampMin(0.0005, Time.thisCelestialInfinityRealTime.totalMinutes.toNumber())), 2
        );
        this.peakCIPRateText = format(peakCIPRate, 2);
        this.peakCIPRateValText = format(player.records.thisCelestialInfinity.bestCIPminVal, 2);
      }
    },
    crunch() {
      if (Currency.celestialMatter.lt(DC.NUMMAX)) return;
      manualCelestialCrunchResetRequest();
    }
  },
};
</script>

<template>
  <button
    v-if="isVisible"
    :class="buttonClassObject"
    class="o-prestige-button o-celestial-infinity-button"
    @click="crunch"
    @mouseover="hover = true"
    @mouseleave="hover = false"
  >
    <!-- Cannot Crunch -->
    <template v-if="!canCrunch">
      达到 {{ infinityGoalText }}
      <br>
      天界物质
    </template>

    <!-- Can Crunch -->
    <template v-else>
      <div class="c-prestige-gain-line">
        获得
        <span :style="amountStyle">{{ gainedCIPText }}</span>
        <span> 天界无限点数</span>
      </div>
      <template v-if="showCIPRate">
        <div class="c-prestige-rate-line">当前 {{ currentCIPRateText }}/分</div>
        <div class="c-prestige-rate-line">峰值 {{ peakCIPRateText }}/分 ({{ peakCIPRateValText }})</div>
      </template>
    </template>
  </button>
</template>

<style scoped>

</style>
