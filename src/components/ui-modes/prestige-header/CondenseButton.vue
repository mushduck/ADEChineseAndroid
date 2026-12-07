<script>
export default {
  name: "CondenseButton",
  data() {
    return {
      isVisible: false,
      gainedVS: new Decimal(0),
      currentVSRate: new Decimal(0),
      peakVSRate: new Decimal(0),
      peakVSRateVal: new Decimal(0),
      currentVS: new Decimal(0),
      canCondense: false,
      condenseGoal: new Decimal(0),
      hover: false,
      headerTextColored: true,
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
    // Show VS/min below this threshold, color the VS number above it
    rateThreshold: () => 1e15,
    amountStyle() {
      return Theme.interpolatedAmountStyle(
        this.gainedVS,
        this.currentVS,
        this.hover,
        this.headerTextColored,
        this.rateThreshold
      );
    },
  },
  methods: {
    update() {
      this.isVisible = PlayerProgress.condenseUnlocked() || Currency.divineMatter.gte(DC.NUMMAX);
      if (!this.isVisible) return;
      this.canCondense = Currency.divineMatter.gte(DC.NUMMAX);
      this.condenseGoal.copyFrom(DC.NUMMAX);
      this.headerTextColored = player.options.headerTextColored;
      this.creditsClosed = GameEnd.creditsEverClosed;

      const gainedVS = gainedDivineStars();
      this.currentVS.copyFrom(Currency.divineStars);
      this.gainedVS.copyFrom(gainedVS);
      this.currentVSRate.copyFrom(gainedVS.dividedBy(Math.clampMin(0.0005, Time.thisCondenseRealTime.totalMinutes.toNumber())));
      this.peakVSRate.copyFrom(player.records.thisCondense.bestVSmin);
      this.peakVSRateVal.copyFrom(player.records.thisCondense.bestVSminVal);
      this.showVSRate = this.peakVSRate.lte(this.rateThreshold);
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
      达到 {{ format(condenseGoal, 2, 2) }}
      <br>
      神性物质
    </template>

    <!-- Can Condense -->
    <template v-else>
      <div v-if="!showVSRate" />
      <b>
        凝聚以获得
        <span :style="amountStyle">{{ format(gainedVS, 2) }}</span>
        <span v-if="showVSRate"> 神性之星</span>
        <span v-else> 神性{{ pluralize("之星", gainedVS) }}</span>
      </b>
      <template v-if="showVSRate">
        <div class="c-prestige-rate-line">当前：{{ format(currentVSRate, 2) }} 神性之星/分</div>
        <div class="c-prestige-rate-line">峰值：{{ format(peakVSRate, 2) }} 神性之星/分</div>
        <div class="c-prestige-rate-line">峰值时获得 {{ format(peakVSRateVal, 2) }} 神性之星</div>
      </template>
      <div v-else />
    </template>
  </button>
</template>

<style scoped>

</style>
