<script>
export default {
  name: "BigCrunchButton",
  data() {
    return {
      isVisible: false,
      gainedIP: new Decimal(0),
      currentIPRate: new Decimal(0),
      peakIPRate: new Decimal(0),
      peakIPRateVal: new Decimal(0),
      currentIP: new Decimal(0),
      tesseractAffordable: false,
      canCrunch: false,
      infinityGoal: new Decimal(0),
      inAntimatterChallenge: false,
      hover: false,
      headerTextColored: true,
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
    // Show IP/min below this threshold, color the IP number above it
    rateThreshold: () => 5e11,
    amountStyle() {
      return Theme.interpolatedAmountStyle(
        this.gainedIP,
        this.currentIP,
        this.hover,
        this.headerTextColored,
        this.rateThreshold
      );
    },
  },
  methods: {
    update() {
      this.isVisible = player.break;
      this.tesseractAffordable = Tesseracts.canBuyTesseract;
      if (!this.isVisible) return;
      this.canCrunch = Player.canCrunch;
      this.infinityGoal.copyFrom(Player.infinityGoal);
      this.inAntimatterChallenge = Player.isInAntimatterChallenge;
      this.headerTextColored = player.options.headerTextColored;
      this.creditsClosed = GameEnd.creditsEverClosed;

      const gainedIP = gainedInfinityPoints();
      this.currentIP.copyFrom(Currency.infinityPoints);
      this.gainedIP.copyFrom(gainedIP);
      this.peakIPRate.copyFrom(player.records.thisInfinity.bestIPmin);
      this.showIPRate = this.peakIPRate.lte(this.rateThreshold);
      if (this.showIPRate) {
        this.currentIPRate.copyFrom(gainedIP.dividedBy(Math.clampMin(0.0005, Time.thisInfinityRealTime.totalMinutes.toNumber())));
        this.peakIPRateVal.copyFrom(player.records.thisInfinity.bestIPminVal);
      }
      this.isFlipped = player.universes.current === 2;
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
      达到 {{ format(infinityGoal, 2, 2) }}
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
      <div v-if="!showIPRate" />
      <b>
        获得
        <span :style="amountStyle">{{ format(gainedIP, 2) }}</span>
        <span v-if="showIPRate">无限点数</span>
        <span v-else> 无限{{ pluralize("点数", gainedIP) }}</span>
      </b>
      <template v-if="showIPRate">
        <div class="c-prestige-rate-line">当前：{{ format(currentIPRate, 2) }} 无限点数/分</div>
        <div class="c-prestige-rate-line">峰值：{{ format(peakIPRate, 2) }} 无限点数/分</div>
        <div class="c-prestige-rate-line">峰值时获得 {{ format(peakIPRateVal, 2) }} 无限点数</div>
      </template>
      <div v-else />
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
