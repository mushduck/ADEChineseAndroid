<script>
export default {
  name: "CelestialEternityButton",
  data() {
    return {
      isVisible: false,
      type: CEP_BUTTON_DISPLAY_TYPE.FIRST_TIME,
      gainedCEPText: "",
      gainedCEPNewText: "",
      currentCEPRateText: "",
      peakCEPRateValText: "",
      peakCEPRateText: "",
      amountColor: "",
      amountTransition: "0s",
      canCelestialEternity: false,
      celestialEternityGoalText: "",
      hover: false,
      creditsClosed: false,
      showCEPRate: false,
    };
  },
  computed: {
    buttonClassObject() {
      return {
        "o-celestial-eternity-button": true,
        "o-celestial-eternity-button--unavailable": !this.canCelestialEternity,
        "o-pelle-disabled-pointer": this.creditsClosed,
      };
    },
    rateThreshold: () => 1e30,
    amountStyle() {
      return this.amountColor
        ? { color: this.amountColor, "transition-duration": this.amountTransition }
        : { "transition-duration": this.amountTransition };
    }
  },
  methods: {
    update() {
      const canCE = player.endgame.celDimExpansion.celestialInfinityPoints.gte(DC.NUMMAX);
      this.canCelestialEternity = canCE;
      this.isVisible = canCE || player.endgame.celDimExpansion.celestialEternities.gt(0);
      if (!this.isVisible) return;
      this.creditsClosed = GameEnd.creditsEverClosed;

      if (!canCE) {
        this.type = CEP_BUTTON_DISPLAY_TYPE.CANNOT_CELESTIAL_ETERNITY;
        this.celestialEternityGoalText = format(DC.NUMMAX, 2, 2);
        return;
      }

      if (!PlayerProgress.celestialEternityUnlocked()) {
        this.type = CEP_BUTTON_DISPLAY_TYPE.FIRST_TIME;
        return;
      }

      const gainedCEP = gainedCelestialEternityPoints();
      const style = Theme.interpolatedAmountStyle(
        gainedCEP,
        Currency.celestialEternityPoints.value,
        this.hover,
        player.options.headerTextColored,
        this.rateThreshold
      );
      this.amountColor = style.color || "";
      this.amountTransition = style["transition-duration"] || "0s";
      const hasNewContent = Currency.celestialEternityPoints.value.gte(DC.E4000)
        && !Slabdrill.isCursed && !Slabdrill.isDestroyed;

      if (hasNewContent) {
        this.type = CEP_BUTTON_DISPLAY_TYPE.NORMAL_EXPLORE_NEW_CONTENT;
        this.gainedCEPNewText = format(gainedCEP, 2, 2);
        return;
      }

      this.type = CEP_BUTTON_DISPLAY_TYPE.NORMAL;
      this.gainedCEPText = format(gainedCEP, 2);
      const peakCEPRate = player.records.thisCelestialEternity.bestCEPmin;
      const showCEPRate = peakCEPRate.lte(this.rateThreshold);
      this.showCEPRate = showCEPRate;
      if (showCEPRate) {
        this.currentCEPRateText = format(gainedCEP.dividedBy(
          Math.clampMin(0.0005, player.records.thisCelestialEternity.realTime / 60000)), 2, 2);
        this.peakCEPRateText = format(peakCEPRate, 2, 2);
        this.peakCEPRateValText = format(player.records.thisCelestialEternity.bestCEPminVal, 2, 2);
      }
    }
  },
};

const CEP_BUTTON_DISPLAY_TYPE = {
  CANNOT_CELESTIAL_ETERNITY: -1,
  FIRST_TIME: 0,
  NORMAL: 1,
  NORMAL_EXPLORE_NEW_CONTENT: 2
};
</script>

<template>
  <button
    v-if="isVisible"
    :class="buttonClassObject"
    class="o-prestige-button"
    onclick="celestialEternityResetRequest()"
    @mouseover="hover = true"
    @mouseleave="hover = false"
  >
    <!-- Cannot Eternity -->
    <template v-if="type === -1">
      达到 {{ celestialEternityGoalText }}
      <br>
      天界无限点数
    </template>

    <!-- First time -->
    <template v-else-if="type === 0">
      时间之外的登神之路在等着我……我将在天界永生
    </template>

    <!-- Normal -->
    <template v-else-if="type === 1">
      <div class="c-prestige-gain-line">
        获得
        <span :style="amountStyle">{{ gainedCEPText }}</span>
        <span> 天界永恒点数</span>
      </div>
      <template v-if="showCEPRate">
        <div class="c-prestige-rate-line">当前 {{ currentCEPRateText }}/分</div>
        <div class="c-prestige-rate-line">峰值 {{ peakCEPRateText }}/分 ({{ peakCEPRateValText }})</div>
      </template>
    </template>

    <!-- New content available -->
    <template v-else-if="type === 2">
      <div class="c-prestige-gain-line">
        获得 <span :style="amountStyle">{{ gainedCEPNewText }}</span> 天界永恒点数
      </div>
      <div>有一些存在正在等待你……别让祂们久等……</div>
    </template>
  </button>
</template>

<style scoped>

</style>
