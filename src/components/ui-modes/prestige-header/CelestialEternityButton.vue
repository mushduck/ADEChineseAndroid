<script>
export default {
  name: "CelestialEternityButton",
  data() {
    return {
      isVisible: false,
      type: CEP_BUTTON_DISPLAY_TYPE.FIRST_TIME,
      gainedCEP: new Decimal(0),
      currentCEP: new Decimal(0),
      currentCEPRate: new Decimal(0),
      peakCEPRateVal: new Decimal(0),
      peakCEPRate: new Decimal(0),
      canCelestialEternity: false,
      celestialEternityGoal: new Decimal(0),
      hover: false,
      headerTextColored: true,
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
    // Show CEP/min below this threshold, color the CEP number above it
    rateThreshold: () => 1e30,
    amountStyle() {
      return Theme.interpolatedAmountStyle(
        this.gainedCEP,
        this.currentCEP,
        this.hover,
        this.headerTextColored,
        this.rateThreshold
      );
    }
  },
  methods: {
    update() {
      this.canCelestialEternity = player.endgame.celDimExpansion.celestialInfinityPoints.gte(DC.NUMMAX);
      this.isVisible = this.canCelestialEternity || player.endgame.celDimExpansion.celestialEternities.gt(0);
      if (!this.isVisible) return;
      this.celestialEternityGoal.copyFrom(DC.NUMMAX);
      this.headerTextColored = player.options.headerTextColored;

      if (!this.canCelestialEternity) {
        this.type = CEP_BUTTON_DISPLAY_TYPE.CANNOT_CELESTIAL_ETERNITY;
        return;
      }

      if (!PlayerProgress.celestialEternityUnlocked()) {
        this.type = CEP_BUTTON_DISPLAY_TYPE.FIRST_TIME;
        return;
      }

      const gainedCEP = gainedCelestialEternityPoints();
      this.currentCEP.copyFrom(Currency.celestialEternityPoints);
      this.gainedCEP.copyFrom(gainedCEP);
      const hasNewContent = Currency.celestialEternityPoints.value.add(1).log10().gte(4000)
        && !Slabdrill.isCursed && !Slabdrill.isDestroyed;

      this.type = hasNewContent
        ? CEP_BUTTON_DISPLAY_TYPE.NORMAL_EXPLORE_NEW_CONTENT
        : CEP_BUTTON_DISPLAY_TYPE.NORMAL;
      this.currentCEPRate.copyFrom(gainedCEP.dividedBy(
        TimeSpan.fromMilliseconds(new Decimal(player.records.thisCelestialEternity.realTime)).totalMinutes));
      this.peakCEPRateVal.copyFrom(player.records.thisCelestialEternity.bestCEPminVal);
      this.peakCEPRate.copyFrom(player.records.thisCelestialEternity.bestCEPmin);
      this.showCEPRate = this.peakCEPRate.lte(this.rateThreshold);
      this.creditsClosed = GameEnd.creditsEverClosed;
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
      达到 {{ format(celestialEternityGoal, 2, 2) }}
      <br>
      天界无限点数
    </template>

    <!-- First time -->
    <template v-else-if="type === 0">
      时间之外的登神之路在等着我……我将在天界永生
    </template>

    <!-- Normal -->
    <template v-else-if="type === 1">
      获得
      <span :style="amountStyle">{{ format(gainedCEP, 2) }}</span>
      <span v-if="showCEPRate">天界永恒点数</span>
      <span v-else> 天界永恒{{ pluralize("点数", gainedCEP) }}</span>
      <br>
      <template v-if="showCEPRate">
        <div class="c-prestige-rate-line">当前：{{ format(currentCEPRate, 2, 2) }} 天界永恒点数/分</div>
        <div class="c-prestige-rate-line">峰值：{{ format(peakCEPRate, 2, 2) }} 天界永恒点数/分</div>
        <div class="c-prestige-rate-line">峰值时获得 {{ format(peakCEPRateVal, 2, 2) }} 天界永恒点数</div>
      </template>
    </template>

    <!-- New content available -->
    <template v-else-if="type === 2">
      <template>
        获得 <span :style="amountStyle">{{ format(gainedCEP, 2, 2) }}</span> 天界永恒点数
      </template>
      <br>
      有一些存在正在等待你……别让祂们久等……
    </template>
  </button>
</template>

<style scoped>

</style>
