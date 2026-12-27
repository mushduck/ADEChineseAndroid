<script>
export default {
  name: "ModernAntimatterGalaxyRow",
  data() {
    return {
      type: GALAXY_TYPE.NORMAL,
      sumPrefix: "",
      sumInstability: "",
      sumSuffix: "",
      reqTier: 1,
      reqAmountText: "",
      canBeBought: false,
      distantStart: 0,
      remoteStart: 0,
      lockText: null,
      canBulkBuy: false,
      creditsClosed: false,
      hasTutorial: false,
      isFlipped: false
    };
  },
  computed: {
    dimName() {
      return AntimatterDimension(this.reqTier).shortDisplayName;
    },
    buttonText() {
      if (this.lockText !== null) return this.lockText;
      const reset = [];
      if (!Achievement(111).isUnlocked ||
        (player.disablePostReality && !(Alpha.isRunning && Alpha.currentStage >= 12) &&
        !(LHC.voidRunning && NullUpgrade.limerick1.isBought) &&
        !SlabdrillUnlocks.eternityChallengeTen.isUnlocked)) reset.push("维度");
      if (!Achievement(143).isUnlocked ||
        (player.disablePostReality && !(Alpha.isRunning && Alpha.currentStage >= 20) &&
        !(LHC.voidRunning && NullUpgrade.limerick2.isBought))) reset.push("维度提升");
      return reset.length === 0
        ? `增强计数频率升级的效果`
        : `重置${makeEnumeration(reset)}的数量，增强计数频率升级的效果`;
    },
    typeName() {
      switch (this.type) {
        case GALAXY_TYPE.NORMAL: return `${this.isFlipped ? "正物质" : "反物质"}星系`;
        case GALAXY_TYPE.DISTANT: return `遥远${this.isFlipped ? "正物质" : ""}星系`;
        case GALAXY_TYPE.REMOTE: return `极远${this.isFlipped ? "正物质" : ""}星系`;
      }
      return undefined;
    },
    hasIncreasedScaling() {
      return this.type !== GALAXY_TYPE.NORMAL;
    },
    costScalingText() {
      switch (this.type) {
        case GALAXY_TYPE.DISTANT:
          return `${quantifyInt("个星系", this.distantStart)}后星系价格大幅增长`;
        case GALAXY_TYPE.REMOTE: {
          const scalings = [
            { type: "遥远", function: "二次方", amount: this.distantStart },
            { type: "极远", function: "指数", amount: this.remoteStart }
          ];
          return `星系价格增速: ${scalings.sort((a, b) => a.amount - b.amount)
            .map(scaling => `超过 ${this.formatGalaxies(scaling.amount)} 个${scaling.type}星系后呈${scaling.function}增长`)
            .join(", ").capitalize()}`;
        }
      }
      return undefined;
    },
    classObject() {
      return {
        "o-primary-btn o-primary-btn--new o-primary-btn--dimension-reset": true,
        "tutorial--glow": this.canBeBought && this.hasTutorial,
        "o-primary-btn--disabled": !this.canBeBought,
        "o-pelle-disabled-pointer": this.creditsClosed
      };
    }
  },
  methods: {
    update() {
      this.type = Galaxy.type;
      const normal = player.galaxies.add(GalaxyGenerator.galaxies);
      const rep = Replicanti.galaxies.total;
      const dil = player.dilation.totalTachyonGalaxies;
      const free = GalacticPower.freeGalaxies;
      const unstable = galacticInstability();
      const isMult = GalacticPowers.galacticAscension.isUnlocked;
      const parts = [isMult && normal.lt(1) ? DC.D1 : normal];
      if (rep.gt(0)) parts.push(rep);
      if (dil.gt(0)) parts.push(dil);
      if (free.gt(0)) parts.push(free);
      this.sumPrefix = parts.map(this.formatGalaxies).join(isMult ? " × " : " + ");
      if (parts.length >= 2) {
        const total = isMult ? parts.reduce(Decimal.prodReducer) : parts.decimalSum();
        this.sumSuffix = ` = ${this.formatGalaxies(total.div(unstable))}`;
      } else {
        this.sumSuffix = "";
      }
      this.sumInstability = unstable.gt(1) ? ` / ${this.formatGalaxies(unstable)}` : "";
      const requirement = Galaxy.requirement;
      this.reqAmountText = formatHybridLarge(requirement.amount, 3);
      this.reqTier = requirement.tier;
      this.canBeBought = requirement.isSatisfied && Galaxy.canBeBought;
      this.distantStart = EternityChallenge(5).isRunning ? 0 : Galaxy.costScalingStart;
      this.remoteStart = Galaxy.remoteStart;
      this.lockText = Galaxy.lockText;
      this.canBulkBuy = EternityMilestone.autobuyMaxGalaxies.isReached;
      this.creditsClosed = GameEnd.creditsEverClosed;
      this.hasTutorial = Tutorial.isActive(TUTORIAL_STATE.GALAXY);
      this.isFlipped = player.universes.current === 2;
    },
    buyGalaxy(bulk) {
      if (!this.canBeBought) return;
      manualRequestGalaxyReset(this.canBulkBuy && bulk);
    },
    formatGalaxies(num) {
      if (num instanceof Decimal) return num.gt(1e8) ? format(num, 2) : formatInt(num);
      return num > 1e8 ? format(num, 2) : formatInt(num);
    },
  }
};
</script>

<template>
  <div class="reset-container galaxy">
    <h4>{{ typeName }} ({{ sumPrefix }}<span v-if="sumInstability" style="color: red">{{ sumInstability }}</span>{{ sumSuffix }})</h4>
    <span>需要：{{ reqAmountText }} {{ dimName }} {{ isFlipped ? "正物质" : "反物质" }}维度</span>
    <button
      :class="classObject"
      @click.exact="buyGalaxy(true)"
      @click.shift.exact="buyGalaxy(false)"
    >
      <span>{{ buttonText }}</span>
      <span
        v-if="hasIncreasedScaling"
        class="o-galaxy-cost-scaling-in-btn"
      >{{ costScalingText }}</span>
      <div
        v-if="hasTutorial"
        class="fas fa-circle-exclamation l-notification-icon"
      />
    </button>
  </div>
</template>
