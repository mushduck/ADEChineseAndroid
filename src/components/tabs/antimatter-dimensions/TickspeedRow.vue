<script>
export default {
  name: "TickspeedRow",
  data() {
    return {
      isVisible: false,
      costText: "",
      isAffordable: false,
      tickspeedDisplay: "",
      multiplierDisplay: "",
      upgradeCount: "",
      isContinuumActive: false,
      continuumString: "",
      hasTutorial: false,
      hasRealityButton: false,
      isEC9: false,
      isTransient: false,
      isHovered: false
    };
  },
  computed: {
    classObject() {
      return {
        "l-tickspeed-container": true,
        "l-tickspeed-container--hidden": !this.isVisible
      };
    },
    buttonClass() {
      return {
        "o-primary-btn": true,
        "tickspeed-btn": true,
        "o-primary-btn--disabled": !this.isAffordable && !this.isContinuumActive,
        "o-non-clickable o-continuum": this.isContinuumActive,
        "tutorial--glow": this.isAffordable && this.hasTutorial
      };
    }
  },
  methods: {
    update() {
      const hasRealityButton = PlayerProgress.realityUnlocked() || TimeStudy.reality.isBought;
      this.hasRealityButton = hasRealityButton;
      this.isEC9 = EternityChallenge(9).isRunning;
      this.isTransient = player.universes.current === 1;
      const isVisible = Tickspeed.isUnlocked || this.isEC9 || this.isTransient;
      this.isVisible = isVisible;
      if (!isVisible) return;
      const isContinuumActive = Laitela.continuumActive;
      this.isContinuumActive = isContinuumActive;
      if (isContinuumActive) {
        this.continuumString = formatHybridFloat(Tickspeed.continuumValue, 2);
        this.isAffordable = false;
      } else {
        if (!this.isEC9 && !this.isTransient) {
          this.costText = format(Tickspeed.cost);
        }
        this.isAffordable = Tickspeed.isAvailableForPurchase && Tickspeed.isAffordable;
      }
      if (hasRealityButton) {
        this.tickspeedDisplay = `计数频率：${format(Tickspeed.perSecond, 2, 3)} / 秒`;
        const isFlipped = player.universes.current === 2;
        this.multiplierDisplay = InfinityChallenge(3).isRunning
          ? `所有${isFlipped ? "正物质" : "反物质"}维度获得 ${formatX(player.galaxies.times(0.005).add(1.05), 3, 3)} 加成`
          : `${formatX(Tickspeed.multiplier.reciprocal(), 2, 3)} 加成 / 升级。`;
      }
      if (this.isHovered) {
        this.updateUpgradeCount();
      }
      this.hasTutorial = Tutorial.isActive(TUTORIAL_STATE.TICKSPEED);
    },
    updateUpgradeCount() {
      const purchased = player.totalTickBought;
      const free = FreeTickspeed.amount;
      if (!free || free.eq(0)) {
        this.upgradeCount = `已购买 ${quantifyHybridLarge("个", purchased)}`;
      } else if (purchased.eq(0) || this.isContinuumActive) {
        this.upgradeCount = `${formatHybridLarge(free, 3)} 个免费升级`;
      } else {
        this.upgradeCount = `购买的 ${formatHybridLarge(purchased, 3)} 个 + 免费的 ${formatHybridLarge(free, 3)} 个`;
      }
    },
    onMouseEnter() {
      this.isHovered = true;
      this.updateUpgradeCount();
    },
    onMouseLeave() {
      this.isHovered = false;
    }
  }
};
</script>

<template>
  <div :class="classObject">
    <div class="tickspeed-buttons">
      <button
        v-tooltip="upgradeCount"
        :class="buttonClass"
        onclick="buyTickSpeed()"
        @mouseenter="onMouseEnter"
        @mouseleave="onMouseLeave"
      >
        <span v-if="isContinuumActive">
          计数频率连续统:  {{ continuumString }}
        </span>
        <span v-else-if="isEC9">
          不可购买计数频率（永恒挑战 9）
        </span>
        <span v-else-if="isTransient">
          Tickspeed Does Not Exist (Transient Universe)
        </span>
        <span v-else>
          计数频率价格: {{ costText }}
        </span>
        <div
          v-if="hasTutorial"
          class="fas fa-circle-exclamation l-notification-icon"
        />
      </button>
      <button
        v-if="!isContinuumActive"
        class="o-primary-btn tickspeed-max-btn"
        :class="{ 'o-primary-btn--disabled': !isAffordable && !isContinuumActive }"
        onclick="buyMaxTickSpeed()"
      >
        购买最大数量
      </button>
    </div>
    <div
      v-if="hasRealityButton"
      class="tickspeed-labels"
    >
      {{ tickspeedDisplay }} | {{ multiplierDisplay }}
    </div>
  </div>
</template>

<style scoped>
.o-primary-btn {
  position: relative;
  vertical-align: middle;
}

.tickspeed-btn {
  position: relative;
  width: 30rem;
  height: 2.5rem;
  padding: 0.25rem;
}

.tickspeed-labels {
  color: var(--color-text);
  padding: 0.25rem;
}

.l-tickspeed-container {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding-top: 0.5rem;
}

.l-tickspeed-container--hidden {
  visibility: hidden;
}

.tickspeed-max-btn {
  margin-left: 0.5rem;
  width: 10rem;
  height: 2.5rem;
  padding: 0.25rem;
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
</style>
