<script>
export default {
  name: "CondenseButton",
  data() {
    return {
      isVisible: false,
      gainedVSText: "",
      currentVSRateText: "",
      peakVSRateText: "",
      peakVSRateValText: "",
      amountColor: "",
      amountTransition: "0s",
      canCondense: false,
      condenseGoalText: "",
      hover: false,
      creditsClosed: false,
      showVSRate: false,
    };
  },
  computed: {
    buttonClassObject() {
      return {
        "o-condense-button--unavailable": !this.canCondense,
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
      this.isVisible = PlayerProgress.condenseUnlocked() || Currency.divineMatter.gte(DC.NUMMAX);
      if (!this.isVisible) return;
      const canCondense = Currency.divineMatter.gte(DC.NUMMAX);
      this.canCondense = canCondense;
      this.creditsClosed = GameEnd.creditsEverClosed;
      if (!canCondense) {
        this.condenseGoalText = format(DC.NUMMAX, 2, 2);
        return;
      }

      const gainedVS = gainedDivineStars();
      this.gainedVSText = format(gainedVS, 2);
      const style = Theme.interpolatedAmountStyle(
        gainedVS,
        Currency.divineStars.value,
        this.hover,
        player.options.headerTextColored,
        this.rateThreshold
      );
      this.amountColor = style.color || "";
      this.amountTransition = style["transition-duration"] || "0s";
      const peakVSRate = player.records.thisCondense.bestVSmin;
      const showVSRate = peakVSRate.lte(this.rateThreshold);
      this.showVSRate = showVSRate;
      if (showVSRate) {
        this.currentVSRateText = format(
          gainedVS.dividedBy(Math.clampMin(0.0005, Time.thisCondenseRealTime.totalMinutes.toNumber())), 2
        );
        this.peakVSRateText = format(peakVSRate, 2);
        this.peakVSRateValText = format(player.records.thisCondense.bestVSminVal, 2);
      }
    },
    condense() {
      if (!this.canCondense) return;
      resetForDivineStars();
    }
  },
};
</script>

<template>
  <button
    v-if="isVisible"
    :class="buttonClassObject"
    class="o-prestige-button o-condense-button"
    @click="condense"
    @mouseover="hover = true"
    @mouseleave="hover = false"
  >
    <!-- Cannot Condense -->
    <template v-if="!canCondense">
      达到 {{ condenseGoalText }}
      <br>
      神性物质
    </template>

    <!-- Can Condense -->
    <template v-else>
      <div class="c-prestige-gain-line">
        凝聚获得
        <span :style="amountStyle">{{ gainedVSText }}</span>
        <span> 神性之星</span>
      </div>
      <template v-if="showVSRate">
        <div class="c-prestige-rate-line">当前 {{ currentVSRateText }}/分</div>
        <div class="c-prestige-rate-line">峰值 {{ peakVSRateText }}/分 ({{ peakVSRateValText }})</div>
      </template>
    </template>
  </button>
</template>

<style scoped>

</style>
