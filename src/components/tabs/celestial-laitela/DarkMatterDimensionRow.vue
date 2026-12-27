<script>
const DEFAULT_ASCENSION_BUMP = new Decimal(1200);

export default {
  name: "DarkMatterDimensionRow",
  props: {
    tier: {
      type: Number,
      required: true
    }
  },
  data() {
    return {
      isUnlocked: false,
      ascension: new Decimal(0),
      hasAscended: false,
      powerDMPerAscension: new Decimal(0),
      interval: new Decimal(0),
      powerDM: new Decimal(0),
      powerDE: new Decimal(0),
      intervalCost: new Decimal(0),
      powerDMCost: new Decimal(0),
      powerDECost: new Decimal(0),
      amount: new Decimal(0),
      canBuyInterval: false,
      canBuyPowerDM: false,
      canBuyPowerDE: false,
      isIntervalCapped: false,
      timer: 0,
      timerPercent: 0,
      intervalAscensionBump: new Decimal(10000),
      intervalAfterAscension: new Decimal(0),
      darkEnergyPerSecond: new Decimal(0),
      portionDE: 0,
      productionPerSecond: new Decimal(0),
      percentPerSecond: 0,
      hoverOverAscension: false,
    };
  },
  computed: {
    name() {
      return `${DarkMatterDimension(this.tier).shortDisplayName}暗物质维度`;
    },
    ascensionText() {
      return `(⯅${formatInt(this.ascension)})`;
    },
    intervalClassObject() {
      return {
        "o-dark-matter-dimension-button": true,
        "o-dark-matter-dimension-button--available": this.canBuyInterval,
        "o-dark-matter-dimension-button--ascend": this.isIntervalCapped
      };
    },
    darkMatterClassObject() {
      return {
        "o-dark-matter-dimension-button": true,
        "o-dark-matter-dimension-button--available": this.hoverOverAscension || this.canBuyPowerDM,
        "o-dark-matter-dimension-button--accent": this.hoverOverAscension
      };
    },
    darkEnergyClassObject() {
      return {
        "o-dark-matter-dimension-button": true,
        "o-dark-matter-dimension-button--available": this.hoverOverAscension || this.canBuyPowerDE,
        "o-dark-matter-dimension-button--accent": this.hoverOverAscension
      };
    },
    intervalLine1() {
      const interval = this.hoverOverAscension ? this.intervalAfterAscension : this.interval;
      return TimeSpan.fromMilliseconds(interval, 2, 2).toStringShort();
    },
    intervalLine2() {
      if (this.isIntervalCapped) return this.hoverOverAscension ? "飞升时 ➜" : "飞升！";
      return `价格：${this.formatDMCost(this.intervalCost)} 暗物质`;
    },
    darkMatterLine1() {
      const dm = this.powerDM.times(this.hoverOverAscension ? this.powerDMPerAscension : 1);
      return `暗物质 ${formatX(dm, 2, 2)}`;
    },
    darkMatterLine2() {
      return this.hoverOverAscension
        ? `${formatX(this.powerDMPerAscension.mul(this.interval).div(this.intervalAfterAscension), 2, 2)} / 秒`
        : `价格：${this.formatDMCost(this.powerDMCost)} 暗物质`;
    },
    darkEnergyLine1() {
      const de = this.powerDE.mul(this.hoverOverAscension ? POWER_DE_PER_ASCENSION : 1);
      return SingularityMilestone.dmdMultBooster.isUnlocked && this.tier !== 1 ? `DE ${formatX(de, 2, 4)}` : `暗能量 +${format(de, 2, 4)}`;
    },
    darkEnergyLine2() {
      return this.hoverOverAscension
        ? `${formatX(POWER_DE_PER_ASCENSION.mul(this.interval).div(this.intervalAfterAscension), 2, 2)} / 秒`
        : `价格: ${this.formatDMCost(this.powerDECost)} 暗物质`;
    },
    ascensionTooltip() {
      return `间隔已达到上限： ${formatInt(DarkMatterDimension(this.tier).intervalPurchaseCap)} 毫秒。
        飞升后间隔乘以 ${formatInt(this.intervalAscensionBump)}，
        暗物质产量乘以 ${formatHybridSmall(this.powerDMPerAscension, 3)}，并且暗能量乘以 ${formatInt(POWER_DE_PER_ASCENSION)}。`;
    }
  },
  methods: {
    update() {
      const dim = DarkMatterDimension(this.tier);
      this.isUnlocked = dim.isUnlocked;
      if (!this.isUnlocked) return;
      const interval = dim.interval;
      const powerDM = dim.powerDM;
      const powerDE = dim.powerDE;
      const iCost = dim.intervalCost;
      const dmCost = dim.powerDMCost;
      const deCost = dim.powerDECost;
      const dmVal = Currency.darkMatter.value;
      this.ascension.copyFrom(dim.ascensions);
      this.hasAscended = this.ascension.gt(0);
      this.powerDMPerAscension.copyFrom(dim.powerDMPerAscension);
      this.interval.copyFrom(interval);
      this.powerDM.copyFrom(powerDM);
      this.powerDE.copyFrom(powerDE);
      this.intervalCost.copyFrom(iCost);
      this.powerDMCost.copyFrom(dmCost);
      this.powerDECost.copyFrom(deCost);
      this.amount.copyFrom(dim.amount);
      this.canBuyInterval = dmVal.gte(iCost);
      this.canBuyPowerDM = dmVal.gte(dmCost);
      this.canBuyPowerDE = dmVal.gte(deCost);
      this.isIntervalCapped = interval.lte(dim.intervalPurchaseCap);
      if (interval.gt(200)) {
        this.timer = dim.timeSinceLastUpdate;
        this.timerPercent = this.timer / interval.toNumber();
      }
      if (this.isIntervalCapped) {
        this.intervalAscensionBump.copyFrom(SingularityMilestone.ascensionIntervalScaling.effectOrDefault(DEFAULT_ASCENSION_BUMP));
        this.intervalAfterAscension.copyFrom(dim.intervalAfterAscension);
      } else {
        this.hoverOverAscension = false;
      }
      this.darkEnergyPerSecond.copyFrom(powerDE.mul(DC.E3.div(interval)));
      const totalDE = Currency.darkEnergy.productionPerSecond;
      this.portionDE = totalDE.gt(0) ? this.darkEnergyPerSecond.div(totalDE).toNumber() : 0;
      this.productionPerSecond.copyFrom(this.dimensionProduction(this.tier));
      this.percentPerSecond = this.amount.gt(0)
        ? Decimal.divide(this.productionPerSecond, this.amount).clampMax(1).toNumber()
        : 0;
    },
    handleIntervalClick() {
      if (this.isIntervalCapped) DarkMatterDimension(this.tier).ascend();
      else DarkMatterDimension(this.tier).buyInterval();
    },
    buyPowerDM() {
      DarkMatterDimension(this.tier).buyPowerDM();
    },
    buyPowerDE() {
      DarkMatterDimension(this.tier).buyPowerDE();
    },
    // All the values are internally Decimals and technically allowed to go above Infinity. This is a special case
    // however; it looks better in-game if we just format it as Infinity instead, as the resource used for these costs
    // is itself hardcapped at e308 and we specifically want to format here (and nowhere else) as Infinity.
    formatDMCost(cost) {
      return (cost.gt(Laitela.darkMatterCap) && !Alpha.isDestroyed) ? /* Notations.current.infinite */ "无限" : format(cost, 2);
    },
    dimensionProduction(tier) {
      if (tier === 8 && DarkMatterDimensions.highestUnlocked !== 8) return DC.D0;
      if (tier === DarkMatterDimensions.highestUnlocked) return SingularityMilestone.dim4Generation.effectOrDefault(DC.D0);
      const prodDim = DarkMatterDimension(tier + 1);
      return prodDim.amount.times(prodDim.powerDM).divide(prodDim.interval).times(1000);
    },
    hoverState(state) {
      if (!this.isIntervalCapped) return;
      this.hoverOverAscension = state;
    },
    hasLongIntText() {
      return this.intervalLine1.length + this.intervalLine2.length > 20;
    },
    hasLongDMText() {
      return this.darkMatterLine1.length + this.darkMatterLine2.length > 20;
    },
    hasLongDEText() {
      return this.darkEnergyLine1.length + this.darkEnergyLine2.length > 20;
    },
  }
};
</script>

<template>
  <div
    v-if="isUnlocked"
    class="c-dark-matter-dimension-container"
  >
    <div class="o-dark-matter-dimension-amount">
      {{ name }}<span v-if="hasAscended"> {{ ascensionText }}</span>: {{ format(amount, 2) }}
    </div>
    <div>
      平均增速：{{ format(productionPerSecond, 2, 2) }}/秒
      (+{{ formatPercents(percentPerSecond, 2, 2) }}/秒)
    </div>
    <div class="c-dark-matter-dimension-buttons">
      <button
        :class="intervalClassObject"
        @click="handleIntervalClick"
        @mouseover="hoverState(true)"
        @mouseleave="hoverState(false)"
      >
        <span
          v-if="isIntervalCapped"
          :ach-tooltip="ascensionTooltip"
        >
          <i class="fas fa-question-circle" />
        </span>
        <span :class="{ 'l-dmd-interval-small-text': hasLongIntText() }">
          <b v-if="hoverOverAscension">{{ intervalLine1 }}</b>
          <template v-else>{{ intervalLine1 }}</template>
          <br>{{ intervalLine2 }}
        </span>
      </button>
      <button
        :class="darkMatterClassObject"
        @click="buyPowerDM"
      >
        <span :class="{ 'l-dmd-dm-small-text': hasLongDMText() }">
          <b v-if="hoverOverAscension">{{ darkMatterLine1 }}</b>
          <template v-else>{{ darkMatterLine1 }}</template>
          <br>{{ darkMatterLine2 }}
        </span>
      </button>
      <button
        :class="darkEnergyClassObject"
        @click="buyPowerDE"
      >
        <span :class="{ 'l-dmd-de-small-text': hasLongDEText() }">
          <b v-if="hoverOverAscension">{{ darkEnergyLine1 }}</b>
          <template v-else>{{ darkEnergyLine1 }}</template>
          <br>{{ darkEnergyLine2 }}
        </span>
      </button>
    </div>
    <div v-if="interval.gt(200)">
      时刻：{{ formatInt(timer) }} 毫秒 ({{ formatPercents(timerPercent, 1) }})
    </div>
    <div v-else>
      {{ format(interval.div(1000).recip(), 2, 2) }} 时刻 / 秒
    </div>
    <div>
      暗能量：{{ format(darkEnergyPerSecond, 2, 4) }}/秒（总量的 {{ formatPercents(portionDE, 1) }}）
    </div>
  </div>
</template>

<style scoped>
.c-dark-matter-dimension-container {
  contain: layout style paint;
}

.o-dark-matter-dimension-button--available,
.o-dark-matter-dimension-button--ascend {
  animation: none !important;
  box-shadow: none !important;
}

.l-dmd-interval-small-text {
  vertical-align: middle;
  font-size: 0.9rem;
  line-height: 0.9rem;
}

.l-dmd-dm-small-text {
  vertical-align: middle;
  font-size: 0.9rem;
  line-height: 0.9rem;
}

.l-dmd-de-small-text {
  vertical-align: middle;
  font-size: 0.9rem;
  line-height: 0.9rem;
}
</style>
