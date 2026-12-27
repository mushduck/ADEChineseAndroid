<script>
import CondenseButton from "./CondenseButton";
import SupernovaButton from "./SupernovaButton";

export default {
  name: "DivinityContainer",
  props: {
    mode: {
      type: String,
      default: "both"
    }
  },
  components: {
    CondenseButton,
    SupernovaButton
  },
  data() {
    return {
      showContainer: false,
      divineStarsText: "",
      hasSupernova: false,
      nebulaeText: "",
    };
  },
  methods: {
    update() {
      const show = DivinityMilestone.divineDimensions.isReached;
      this.showContainer = show;
      if (!show) return;
      this.hasSupernova = PlayerProgress.supernovaUnlocked() || Currency.divineStars.gte(DC.NUMMAX);
      if (this.mode === "resources") {
        this.divineStarsText = format(Currency.divineStars.value.floor(), 2);
        if (this.hasSupernova) this.nebulaeText = format(Currency.nebulae.value.floor(), 2);
      }
    },
  },
};
</script>

<template>
  <div class="c-prestige-row">
    <template v-if="mode === 'both' || mode === 'buttons'">
      <div v-if="showContainer" class="c-prestige-button-container">
        <CondenseButton />
      </div>
      <div v-if="showContainer && hasSupernova" class="c-prestige-button-container">
        <SupernovaButton />
      </div>
    </template>
    <div v-if="mode === 'resources'" class="c-mobile-resource-item">
      <div v-if="showContainer && hasSupernova">你拥有 <span class="c-game-header__neb-amount">{{ nebulaeText }}</span> <span class="c-currency-unit">终结之星。</span></div>
      <div v-if="showContainer">你拥有 <span class="c-game-header__vs-amount">{{ divineStarsText }}</span> <span class="c-currency-unit">神性之星。</span></div>
    </div>
  </div>
</template>

<style scoped>
.c-prestige-row {
  display: flex;
  flex-direction: row;
}

.c-divine-stars {
  font-size: 1.2rem;
  padding-bottom: 0.5rem;
}
</style>
