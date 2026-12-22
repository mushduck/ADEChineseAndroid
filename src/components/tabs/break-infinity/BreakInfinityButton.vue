<script>
export default {
  name: "BreakInfinityButton",
  data() {
    return {
      isBroken: false,
      isUnlocked: false,
      isEnslaved: false,
      needsSlabdrillBreak: false,
    };
  },
  computed: {
    classObject() {
      return {
        "o-infinity-upgrade-btn": true,
        "o-infinity-upgrade-btn--color-2": true,
        "o-infinity-upgrade-btn--available": this.isUnlocked,
        "o-infinity-upgrade-btn--unavailable": !this.isUnlocked,
        "o-infinity-upgrade-btn--feel-eternity": this.isEnslaved,
        "o-infinity-upgrade-btn--unclickable": this.isBroken && !this.isEnslaved && !this.needsSlabdrillBreak,
      };
    },
    tooltip() {
      if (this.isEnslaved) return "……层层纪元相叠，无穷无尽……";
      return undefined;
    },
    text() {
      if (this.isEnslaved) return "感受永恒";
      return (this.isBroken && !this.needsSlabdrillBreak) ? "已打破无限" : "打破无限";
    }
  },
  methods: {
    update() {
      this.isBroken = player.break;
      this.isUnlocked = Autobuyer.bigCrunch.hasMaxedInterval;
      this.isEnslaved = Enslaved.isRunning;
      this.needsSlabdrillBreak = Slabdrill.isCursed && Slabdrill.currentStage === 3;
    },
    clicked() {
      if (this.isEnslaved) Enslaved.feelEternity();
      else if ((!this.isBroken || this.needsSlabdrillBreak) && this.isUnlocked) Modal.breakInfinity.show();
    }
  }
};
</script>

<template>
  <button
    v-tooltip="tooltip"
    :class="classObject"
    @click="clicked"
  >
    {{ text }}
  </button>
</template>

<style scoped>

</style>
