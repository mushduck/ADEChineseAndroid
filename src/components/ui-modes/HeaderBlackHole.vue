<script>
import HeaderBlackHoleStatusText from "./HeaderBlackHoleStatusText";
import PrimaryButton from "@/components/PrimaryButton";
import PrimaryToggleButton from "@/components/PrimaryToggleButton";

export default {
  name: "HeaderBlackHole",
  components: {
    PrimaryButton,
    PrimaryToggleButton,
    HeaderBlackHoleStatusText
  },
  data() {
    return {
      canModifyBlackHoles: false,
      displaySingle: false,
      singleState: "",
      pauseText: "",
      canCharge: false,
      isCharging: false,
      dischargeText: "",
      canAutoRelease: false,
      isAutoReleasing: false,
      isEndgameUnlocked: false,
    };
  },
  computed: {
    blackHoles: () => BlackHoles.list,
    id() {
      return this.blackHole.id;
    },
    hasLongText() {
      return this.dischargeText.length > 15;
    },
    chargingClassObject() {
      return {
        "o-primary-btn--buy-max c-primary-btn--black-hole-header": true,
        "o-bh-charge-disabled": this.isAutoReleasing
      };
    }
  },
  watch: {
    isAutoReleasing(newValue) {
      player.celestials.enslaved.isAutoReleasing = newValue;
    }
  },
  methods: {
    update() {
      // Technically not entirely accurate (you can still invert within Laitela), but it's cleaner to just hide it all
      // because Laitela disables everything else and it technically still displays as pulsing even if it isn't
      const isCursed = Slabdrill.isCursed;
      this.isEndgameUnlocked = PlayerProgress.endgameUnlocked() && !isCursed;
      this.canModifyBlackHoles = BlackHoles.areUnlocked && !Laitela.isRunning && !isCursed;
      if (!this.canModifyBlackHoles) return;
      this.displaySingle = BlackHoles.arePermanent;
      if (this.displaySingle) this.singleState = BlackHole(1).displayState;
      this.pauseText = this.pauseButtonText();
      this.canCharge = Enslaved.isUnlocked;
      if (this.canCharge) {
        this.isCharging = Enslaved.isStoringGameTime;
        this.dischargeText = `释放: ${timeDisplayShort(player.celestials.enslaved.stored)}`;
      }
      this.canAutoRelease = Ra.unlocks.autoPulseTime.canBeApplied && !player.disablePostReality;
      if (this.canAutoRelease) this.isAutoReleasing = player.celestials.enslaved.isAutoReleasing;
    },
    pauseButtonText() {
      if (BlackHoles.arePaused && player.blackHoleNegative < 1) return "恢复黑洞";
      if (BlackHoles.arePaused) return "解除暂停";
      const accel = BlackHoles.unpauseAccelerationFactor;
      if (accel !== 1) return `速度：${formatPercents(accel, 1)}`;
      if (player.blackHoleNegative < 1) return "反转黑洞";
      return "暂停黑洞";
    },
    timeDisplayShort(ms) {
      return timeDisplayShort(ms);
    },
    toggleCelestialMatterMultiplier() {
      toggleCelestialMatter();
    }
  }
};
</script>

<template>
  <span
    v-if="canModifyBlackHoles || isEndgameUnlocked"
    class="c-black-hole-header"
  >
    <span
      v-if="canModifyBlackHoles"
      class="c-black-hole-header__primary-row"
    >
      <PrimaryButton
        class="o-primary-btn--buy-max c-primary-btn--black-hole-header"
        onclick="BlackHoles.togglePause()"
      >
        {{ pauseText }}
      </PrimaryButton>
      <span v-if="canCharge">
        <PrimaryButton
          :class="chargingClassObject"
          onclick="Enslaved.toggleStoreBlackHole()"
        >
          <span v-if="isCharging">
            停止充能
          </span>
          <span v-else>
            充能
          </span>
        </PrimaryButton>
      </span>
      <span
        v-if="displaySingle"
        class="c-black-hole-status-text"
        v-html="'🌀:' + singleState"
      />
      <span v-else>
        <HeaderBlackHoleStatusText
          v-for="(blackHole, i) in blackHoles"
          :key="'state' + i"
          :black-hole="blackHole"
        />
      </span>
      <span v-if="canCharge">
        <PrimaryButton
          class="o-discharge-btn c-primary-btn--black-hole-header"
          :class="{ 'o-small-discharge-text': hasLongText }"
          onclick="Enslaved.useStoredTime(false)"
        >
          {{ dischargeText }}
        </PrimaryButton>
      </span>
    </span>
    <span
      v-if="(canModifyBlackHoles && canAutoRelease) || isEndgameUnlocked"
      class="c-black-hole-header__secondary-row"
    >
      <span v-if="canModifyBlackHoles && canAutoRelease">
        <PrimaryToggleButton
          v-model="isAutoReleasing"
          class="o-primary-btn--buy-max c-primary-btn--black-hole-header"
          label="脉冲："
        />
      </span>
      <span v-if="isEndgameUnlocked">
        <PrimaryButton
          class="o-toggle-btn c-primary-btn--black-hole-header"
          @click="toggleCelestialMatterMultiplier"
        >
          切换天界物质激发状态
        </PrimaryButton>
      </span>
    </span>
  </span>
</template>

<style scoped>
.c-black-hole-header {
  font-weight: bold;
  color: var(--color-text);
}

.c-primary-btn--black-hole-header {
  vertical-align: middle;
  margin: 0.2rem;
}

.c-black-hole-status-text {
  margin: 0 0.8rem;
}

.o-discharge-btn {
  width: 20rem;
  font-size: 1rem;
}

.o-toggle-btn {
  width: 20rem;
  font-size: 1rem;
}

.o-small-discharge-text {
  font-size: 1rem;
  line-height: 1rem;
}

.o-bh-charge-disabled {
  background-color: var(--color-disabled);
  user-select: none;
  cursor: not-allowed;
}
</style>
