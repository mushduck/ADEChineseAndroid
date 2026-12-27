<script>
export default {
  name: "ModernDimensionBoostRow",
  data() {
    return {
      reqTier: 1,
      reqAmountText: "",
      isBuyable: false,
      boostCountText: "",
      imaginaryText: "",
      unlockedByBoost: null,
      creditsClosed: false,
      hasTutorial: false,
      hasSurge: false,
      isFlipped: false
    };
  },
  computed: {
    dimName() {
      return AntimatterDimension(this.reqTier).shortDisplayName;
    },
    classObject() {
      return {
        "o-primary-btn o-primary-btn--new o-primary-btn--dimension-reset": true,
        "tutorial--glow": this.isBuyable && this.hasTutorial,
        "o-primary-btn--disabled": !this.isBuyable,
        "o-pelle-disabled-pointer": this.creditsClosed
      };
    },
    dimBoostName() {
      return this.hasSurge ? "维度擢升" : "维度提升";
    }
  },
  methods: {
    update() {
      const requirement = DimBoost.requirement;
      this.reqTier = requirement.tier;
      this.reqAmountText = formatHybridLarge(requirement.amount, 3);
      this.isBuyable = requirement.isSatisfied && DimBoost.canBeBought;
      const isDoomed = Pelle.isDoomed;
      const purchased = DimBoost.purchasedBoosts;
      const imaginary = DimBoost.imaginaryBoosts;
      const hasSurge = Ascensions.dbA.isUnlocked;
      this.hasSurge = hasSurge;
      if (isDoomed) {
        this.boostCountText = formatHybridLarge(purchased, 3);
      } else if (imaginary.neq(0) && !hasSurge) {
        this.boostCountText = `${formatDimboostParts(purchased)} + ${formatDimboostParts(imaginary)} = ${formatHybridLarge(purchased.add(imaginary), 3)}`;
      } else {
        this.boostCountText = formatDimboostParts(purchased);
      }
      if (hasSurge) {
        this.imaginaryText = `(${formatHybridLarge(imaginary, 3)}免费维度提升, 不提供指数增益)`;
      }
      this.unlockedByBoost = DimBoost.unlockedByBoost;
      this.creditsClosed = GameEnd.creditsEverClosed;
      this.hasTutorial = Tutorial.isActive(TUTORIAL_STATE.DIMBOOST);
      this.isFlipped = player.universes.current === 2;
    },
    dimensionBoost(bulk) {
      if (!DimBoost.requirement.isSatisfied || !DimBoost.canBeBought) return;
      manualRequestDimensionBoost(bulk);
    }
  }
};
</script>

<template>
  <div class="reset-container dimboost">
    <h4>{{ dimBoostName }} ({{ boostCountText }})</h4>
    <span>需要: {{ reqAmountText }} {{ dimName }}{{ isFlipped ? "正物质" : "反物质" }}维度</span>
    <span v-if="hasSurge">{{ imaginaryText }}</span>
    <button
      :class="classObject"
      @click.exact="dimensionBoost(true)"
      @click.shift.exact="dimensionBoost(false)"
    >
      {{ unlockedByBoost }}
      <div
        v-if="hasTutorial"
        class="fas fa-circle-exclamation l-notification-icon"
      />
    </button>
  </div>
</template>
