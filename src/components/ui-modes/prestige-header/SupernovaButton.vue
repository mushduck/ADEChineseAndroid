<script>
export default {
  name: "SupernovaButton",
  data() {
    return {
      isVisible: false,
      gainedNebText: "",
      currentNebRateText: "",
      peakNebRateText: "",
      peakNebRateValText: "",
      amountColor: "",
      amountTransition: "0s",
      canSupernova: false,
      supernovaGoalText: "",
      hover: false,
      creditsClosed: false,
      showNebRate: false,
    };
  },
  computed: {
    buttonClassObject() {
      return {
        "o-supernova-button--unavailable": !this.canSupernova,
        "o-pelle-disabled-pointer": this.creditsClosed
      };
    },
    rateThreshold: () => 1e10,
    amountStyle() {
      return this.amountColor
        ? { color: this.amountColor, "transition-duration": this.amountTransition }
        : { "transition-duration": this.amountTransition };
    },
  },
  methods: {
    update() {
      this.isVisible = PlayerProgress.supernovaUnlocked() || Currency.divineStars.gte(DC.NUMMAX);
      if (!this.isVisible) return;
      const canSupernova = Currency.divineStars.gte(DC.NUMMAX);
      this.canSupernova = canSupernova;
      this.creditsClosed = GameEnd.creditsEverClosed;
      if (!canSupernova) {
        this.supernovaGoalText = format(DC.NUMMAX, 2, 2);
        return;
      }

      const gainedNeb = gainedNebulae();
      this.gainedNebText = format(gainedNeb, 2);
      const style = Theme.interpolatedAmountStyle(
        gainedNeb,
        Currency.nebulae.value,
        this.hover,
        player.options.headerTextColored,
        this.rateThreshold
      );
      this.amountColor = style.color || "";
      this.amountTransition = style["transition-duration"] || "0s";
      const peakNebRate = player.records.thisSupernova.bestNebmin;
      const showNebRate = peakNebRate.lte(this.rateThreshold);
      this.showNebRate = showNebRate;
      if (showNebRate) {
        this.currentNebRateText = format(
          gainedNeb.dividedBy(Math.clampMin(0.0005, Time.thisSupernovaRealTime.totalMinutes.toNumber())), 2
        );
        this.peakNebRateText = format(peakNebRate, 2);
        this.peakNebRateValText = format(player.records.thisSupernova.bestNebminVal, 2);
      }
    },
    supernova() {
      if (!this.canSupernova) return;
      supernovaResetRequest();
    }
  },
};
</script>

<template>
  <button
    v-if="isVisible"
    :class="buttonClassObject"
    class="o-prestige-button o-supernova-button"
    @click="supernova"
    @mouseover="hover = true"
    @mouseleave="hover = false"
  >
    <!-- Cannot Supernova -->
    <template v-if="!canSupernova">
      达到 {{ supernovaGoalText }}
      <br>
      神性之星
    </template>

    <!-- Can Supernova -->
    <template v-else>
      <div class="c-prestige-gain-line">
        超新星获得
        <span :style="amountStyle">{{ gainedNebText }}</span>
        <span> 终结之星</span>
      </div>
      <template v-if="showNebRate">
        <div class="c-prestige-rate-line">当前 {{ currentNebRateText }}/分</div>
        <div class="c-prestige-rate-line">峰值 {{ peakNebRateText }}/分 ({{ peakNebRateValText }})</div>
      </template>
    </template>
  </button>
</template>

<style scoped>

</style>
