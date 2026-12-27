<script>
const narrowRowMq = typeof window !== "undefined" && window.matchMedia
  ? window.matchMedia("(max-width: 1572px)")
  : null;

export default {
  name: "ModernAntimatterDimensionRow",
  props: {
    tier: {
      type: Number,
      required: true
    }
  },
  data() {
    return {
      isUnlocked: false,
      isCapped: false,
      multiplierText: "",
      amountDisplay: "",
      rateText: "",
      costDisplay: "",
      isCostSmall: true,
      boughtBefore10: 0,
      isAffordable: false,
      howManyCanBuy: 0,
      isContinuumActive: false,
      continuumString: "",
      showRow: false,
      isCostsAD: false,
      hasTutorial: false,
      isCursedCore: false,
      isFlipped: false,
      isSmall: narrowRowMq ? narrowRowMq.matches : window.innerWidth < 1573,
      isHovered: false,
      boughtTooltipText: ""
    };
  },
  computed: {
    name() {
      return `${AntimatterDimension(this.tier).shortDisplayName}${this.isFlipped ? "正物质" : "反物质"}维度`;
    },
    costUnit() {
      return `${AntimatterDimension(this.tier - 2).shortDisplayName} ${this.isFlipped ? "正物质维度" : "反物质维度"}`;
    },
    buttonPrefix() {
      if (!this.isUnlocked) return "已锁定";
      if (this.tier === 9 && this.isCapped) return "达到当前宇宙极限";
      if (this.isCapped) return "已被无名氏粉碎";
      if (this.isContinuumActive && this.tier !== 9) return "连续统：";
      return `购买 ${formatInt(this.howManyCanBuy)} 个`;
    },
    buttonValue() {
      if (this.isCapped) return "";
      if (this.isContinuumActive && this.tier !== 9) return this.continuumString;
      const prefix = this.isCostSmall ? "价格：" : "";
      const suffix = this.isCostsAD ? this.costUnit : (this.isFlipped ? "" : "反物质");
      return `${prefix}${this.costDisplay} ${suffix}`;
    },
    hasLongText() {
      return this.buttonValue.length > 20;
    },
    buttonClass() {
      return {
        "o-primary-btn o-primary-btn--new": true,
        "o-primary-btn--disabled": (!this.isAffordable && (!this.isContinuumActive || this.tier === 9))
          || !this.isUnlocked || this.isCapped,
        "o-non-clickable o-continuum": this.isContinuumActive && this.tier !== 9
      };
    },
    buttonTextClass() {
      return {
        "button-content l-modern-buy-ad-text": true,
        "tutorial--glow": this.isAffordable && this.hasTutorial
      };
    },
    adjustableTextClass() {
      return {
        "l-narrow-box": this.isSmall && !this.isCursedCore,
        "l-wide-box": !this.isSmall && !this.isCursedCore,
        "l-cursed-box": this.isCursedCore
      };
    },
    dimensionClass() {
      return {
        "l-dimension-text-container": !this.isCursedCore,
        "l-cursed-dimension-text-container": this.isCursedCore
      };
    }
  },
  mounted() {
    if (narrowRowMq) {
      this._onMqChange = e => {
        this.isSmall = e.matches;
      };
      narrowRowMq.addEventListener?.("change", this._onMqChange);
    }
  },
  beforeDestroy() {
    if (narrowRowMq && this._onMqChange) {
      narrowRowMq.removeEventListener?.("change", this._onMqChange);
    }
  },
  methods: {
    update() {
      const tier = this.tier;
      const canSeeNine = player.celestials.slabdrill.goodbyeTick >= 40000 || Slabdrill.isDestroyed;
      const isDoomed = Pelle.isDoomed;
      this.isFlipped = player.universes.current === 2;
      if (!canSeeNine && ((tier > DimBoost.maxDimensionsUnlockable && !isDoomed) || tier === 9)) {
        this.showRow = false;
        return;
      }
      const dimension = AntimatterDimension(tier);
      const isUnlocked = dimension.isAvailableForPurchase;
      const amount = dimension.totalAmount;
      const isShown = tier === 9
        ? canSeeNine
        : (PlayerProgress.infinityUnlocked() || (DimBoost.totalBoosts.gt(0) && DimBoost.totalBoosts.plus(3).toNumber() >= tier));
      const showRow = isShown || isUnlocked || amount.gt(0);
      this.showRow = showRow;
      if (!showRow) return;

      this.isUnlocked = isUnlocked;
      const buyUntil10 = player.buyUntil10;
      const isCapped = (tier === 8 && Enslaved.isRunning && dimension.bought.gte(1)) ||
        (tier === 9 && Slabdrill.isDestroyed && dimension.bought.gte(1));
      this.isCapped = isCapped;
      this.multiplierText = formatX(dimension.multiplier, 2, 2);
      const maxDisplayed = canSeeNine ? 9 : 8;
      this.amountDisplay = (tier < maxDisplayed && !Slabdrill.isCursed)
        ? format(amount, 2)
        : formatHybridLarge(amount, 3);
      const isContinuumActive = Laitela.continuumActive;
      this.isContinuumActive = isContinuumActive;
      const isContinuumRow = isContinuumActive && tier !== 9;
      if (!isContinuumRow) {
        const boughtBefore10 = dimension.boughtBefore10;
        this.boughtBefore10 = boughtBefore10;
        if (!isCapped) {
          const canBuy = dimension.howManyCanBuy;
          const cost = dimension.cost;
          this.howManyCanBuy = (tier === 9 && Slabdrill.isDestroyed)
            ? Math.min(canBuy, 1)
            : (buyUntil10 ? canBuy : Math.min(canBuy, 1));
          const displayCost = buyUntil10
            ? (tier === 9 ? cost.pow(boughtBefore10 + Math.max(canBuy, 1)) : cost.times(Math.max(canBuy, 1)))
            : (tier === 9 ? cost.pow(boughtBefore10 + 1) : cost);
          this.costDisplay = format(displayCost);
          this.isCostSmall = displayCost.log10().lt(1000000);
        }
      } else {
        this.continuumString = formatHybridFloat(dimension.continuumValue, 2);
      }
      const showPct = player.options.showHintText.showPercentage || ui.view.shiftDown;
      if (tier < maxDisplayed && showPct) {
        const rate = dimension.rateOfChange;
        if (rate.eq(0)) {
          this.rateText = "";
        } else {
          this.rateText = rate.gte(900)
            ? ` (+${format(rate.div(100).add(1).log10(), 2, 2)} 个数量级 / 秒)`
            : ` (+${format(rate, 2, 2)}%/秒)`;
        }
      } else {
        this.rateText = "";
      }
      this.hasTutorial = (tier === 1 && Tutorial.isActive(TUTORIAL_STATE.DIM1)) ||
        (tier === 2 && Tutorial.isActive(TUTORIAL_STATE.DIM2));
      this.isAffordable = (!isContinuumRow || this.hasTutorial) && !isCapped
        ? dimension.isAffordable
        : false;
      this.isCostsAD = NormalChallenge(6).isRunning && tier > 2 && !isContinuumRow;
      this.isCursedCore = player.celestials.slabdrill.core.isActive;
      if (this.isHovered) {
        this.updateBoughtTooltip(dimension);
      }
    },
    updateBoughtTooltip(dimension) {
      const mat = this.isFlipped ? "正物质" : "反物质";
      if (this.tier === 9 && this.isCapped) {
        this.boughtTooltipText = `你当前无法持有超过 ${format(1)} 个第九 ${mat}维度`;
      } else if (this.isCapped) {
        this.boughtTooltipText = `无名氏阻止你购买超过 ${format(1)} 个第八 ${mat}维度`;
      } else if (this.isContinuumActive && this.tier !== 9) {
        this.boughtTooltipText = `连续统生产你所有的 ${mat}维度`;
      } else {
        this.boughtTooltipText = `已购买 ${quantifyHybridLarge("次", dimension.bought)}`;
      }
    },
    onMouseEnter() {
      if (GameUI.touchDevice) return;
      this.isHovered = true;
      this.updateBoughtTooltip(AntimatterDimension(this.tier));
    },
    onMouseLeave() {
      this.isHovered = false;
    },
    buy() {
      if (this.isContinuumActive && this.tier !== 9) return;
      if (this.howManyCanBuy === 1) {
        buyOneDimension(this.tier);
      } else {
        buyAsManyAsYouCanBuy(this.tier);
      }
    },
  }
};
</script>

<template>
  <div
    v-if="showRow"
    class="c-dimension-row l-dimension-row-antimatter-dim c-antimatter-dim-row"
    :class="{ 'c-dim-row--not-reached': !isUnlocked, 'l-dimension-single-row': !isCursedCore, 'l-cursed-style': isCursedCore }"
  >
    <div :class="dimensionClass">
      <div :class="adjustableTextClass">
        <span class="c-dim-row__large">
          {{ name }}
        </span>
        <span
          v-if="!isCursedCore"
          class="c-dim-row__small"
        >
          {{ multiplierText }}
        </span>
      </div>
      <div
        v-if="isCursedCore"
        :class="adjustableTextClass"
      >
        <span class="c-dim-row__small">
          {{ multiplierText }}
        </span>
      </div>
      <div :class="adjustableTextClass">
        <span class="c-dim-row__large">
          {{ amountDisplay }}
        </span>
        <span
          v-if="rateText"
          class="c-dim-row__small"
        >
          {{ rateText }}
        </span>
      </div>
    </div>
    <div
      v-if="!isCursedCore"
      class="l-dim-row-multi-button-container c-modern-dim-tooltip-container"
      @mouseenter="onMouseEnter"
      @mouseleave="onMouseLeave"
    >
      <div
        v-if="isHovered"
        class="c-modern-dim-purchase-count-tooltip"
      >
        {{ boughtTooltipText }}
      </div>
      <button
        :class="buttonClass"
        @click="buy"
      >
        <div :class="buttonTextClass">
          <div>
            {{ buttonPrefix }}
          </div>
          <div :class="{ 'l-dim-row-small-text': hasLongText }">
            {{ buttonValue }}
          </div>
          <div
            v-if="hasTutorial"
            class="fas fa-circle-exclamation l-notification-icon"
          />
        </div>
        <div
          v-if="(!isContinuumActive || tier === 9) && isUnlocked && !isCapped"
          class="fill"
        >
          <div
            class="fill-purchased"
            :style="{ 'width': boughtBefore10*10 + '%' }"
          />
          <div
            class="fill-possible"
            :style="{ 'width': howManyCanBuy*10 + '%' }"
          />
        </div>
      </button>
    </div>
  </div>
</template>

<style scoped>
.l-dimension-text-container {
  display: flex;
  height: 3.5rem;
  align-content: center;
  grid-column: 1 / 5;
}

.l-cursed-dimension-text-container {
  display: flex;
  height: 3.5rem;
  width: 100%;
}

.l-narrow-box {
  display: flex;
  text-align: left;
  width: 100%;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
}

.l-wide-box {
  display: flex;
  text-align: left;
  width: 100%;
  flex-direction: row;
  justify-content: flex-start;
  align-items: center;
}

.l-cursed-box {
  display: flex;
  text-align: center;
  flex-direction: row;
  width: 100%;
  justify-content: center;
  align-items: center;
}

.c-dim-row__large {
  text-align: left;
  margin-right: 1rem;
}

.c-dim-row__small {
  font-size: 1.2rem;
  margin-right: 1rem;
}

.l-modern-buy-ad-text {
  display: flex;
  flex-direction: column;
}

.o-non-clickable {
  cursor: auto;
}

.o-continuum {
  border-color: var(--color-laitela--accent);
  color: var(--color-laitela--accent);
  background: var(--color-laitela--base);
}

.o-continuum:hover {
  border-color: var(--color-laitela--accent);
  color: var(--color-laitela--base);
  background: var(--color-laitela--accent);
}

.l-cursed-style {
  display: flex;
  height: 5.5rem;
}
</style>
