<script>
export default {
  name: "EndgameButton",
  data() {
    return {
      canEndgame: false,
      showPelleGlow: false,
      formatCPGain: "",
      formatDPGain: "",
      isFlipped: false
    };
  },
  computed: {
    classObject() {
      return {
        "c-endgame-button--unlocked": this.canEndgame,
        "c-endgame-button--locked": !this.canEndgame,
        "c-endgame-button--special": this.showPelleGlow,
      };
    }
  },
  methods: {
    update() {
      const canEndgame = isEndgameAvailable();
      this.canEndgame = canEndgame;
      this.showPelleGlow = true;
      this.isFlipped = player.universes.current === 2;
      if (!canEndgame) return;
      this.formatCPGain = `获得天界点数：${format(gainedCelestialPoints(), 2)}`;
      this.formatDPGain = `获得毁灭粒子：${format(gainedDoomedParticles(), 2)}`;
    },
    handleClick() {
      if (this.canEndgame) {
        Endgame.newEndgame();
      }
    }
  }
};
</script>

<template>
  <div class="l-endgame-button">
    <button
      class="c-endgame-button infotooltip"
      :class="classObject"
      @click="handleClick"
    >
      <div class="l-endgame-button__contents">
        <template v-if="canEndgame">
          <div class="c-endgame-button__header">
            进行一次终局
          </div>
          <div>{{ formatCPGain }}</div>
          <div>{{ formatDPGain }}</div>
        </template>
        <template v-else>
          <div>
            达到 {{ format("e9e15", 2, 2) }} {{ isFlipped ? "正物质" : "反物质" }}以进行终局
          </div>
        </template>
        <div
          v-if="canEndgame"
          class="infotooltiptext"
        >
          <div>终焉之末，新生之始……</div>
        </div>
      </div>
    </button>
  </div>
</template>

<style scoped>

</style>
