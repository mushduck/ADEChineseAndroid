<script>
import CelestialEternityButton from "./CelestialEternityButton";
import EternityButton from "./EternityButton";
import UnlockInfinityDimButton from "./UnlockInfinityDimButton";

export default {
  name: "HeaderEternityContainer",
  props: {
    mode: {
      type: String,
      default: "both"
    }
  },
  components: {
    CelestialEternityButton,
    EternityButton,
    UnlockInfinityDimButton,
  },
  data() {
    return {
      showContainer: false,
      showEP: false,
      showNextEP: false,
      epText: "",
      nextEPText: "",
      isPenteractUnlocked: false,
      penteractText: "",
      penteractProgressFull: false,
      hasCelestial: false,
      cepText: "",
    };
  },
  methods: {
    update() {
      this.showContainer = player.break || PlayerProgress.eternityUnlocked();
      if (!this.showContainer || this.mode === "normal") return;
      if (this.mode === "normal-resource") {
        this.showEP = PlayerProgress.eternityUnlocked();
        if (this.showEP) this.epText = format(Currency.eternityPoints.value.floor(), 2);
        return;
      }
      if (this.mode === "celestial" || this.mode === "celestial-resource") {
        this.hasCelestial = (PlayerProgress.celestialEternityUnlocked() ||
          player.endgame.celDimExpansion.celestialInfinityPoints.gte(DC.NUMMAX)) && !Slabdrill.isCursed;
        if (this.mode === "celestial-resource" && this.hasCelestial) {
          this.cepText = format(Currency.celestialEternityPoints.value.floor(), 2);
        }
        return;
      }

      this.showEP = PlayerProgress.eternityUnlocked();
      const ep = this.showEP ? Currency.eternityPoints.value.floor() : DC.D0;
      if (this.showEP) this.epText = format(ep, 2);
      this.showNextEP = Player.canEternity && player.records.thisReality.maxEP.lt(100) &&
        gainedEternityPoints().lt(100);
      if (this.showNextEP) this.nextEPText = format(requiredIPForEP(gainedEternityPoints().floor().toNumber() + 1), 1);
      this.isPenteractUnlocked = DualityUpgrade(25).isBought && !player.disablePostReality;
      if (this.isPenteractUnlocked) {
        this.penteractText = this.penteractProgress(ep, Penteracts.nextCost);
      }
      this.hasCelestial = (PlayerProgress.celestialEternityUnlocked() ||
        player.endgame.celDimExpansion.celestialInfinityPoints.gte(DC.NUMMAX)) && !Slabdrill.isCursed;
      if (this.hasCelestial) this.cepText = format(Currency.celestialEternityPoints.value.floor(), 2);
    },
    penteractProgress(ep, cost) {
      const denom = cost.log10();
      if (denom.lte(0)) {
        this.penteractProgressFull = true;
        return `(${formatPercents(1)})`;
      }
      const progress = ep.add(1).log10().div(denom).toNumber();
      if (progress > 1) {
        this.penteractProgressFull = true;
        return `(${formatPercents(1)})`;
      }
      this.penteractProgressFull = false;
      return `(${formatPercents(progress, 2, 2)})`;
    },
  },
};
</script>

<template>
  <div>
    <div
      v-if="showContainer && (mode === 'both' || mode === 'normal')"
      class="c-prestige-button-container"
    >
      <div v-if="mode === 'both' && showEP" class="c-eternity-points">
        你拥有 <span class="c-game-header__ep-amount">{{ epText }}</span> 永恒点数。
        <span v-if="showNextEP">（下一个永恒点数需要 {{ nextEPText }} 无限点数）</span>
        <template v-if="isPenteractUnlocked">
          <b v-if="penteractProgressFull">{{ penteractText }}</b>
          <span v-else>{{ penteractText }}</span>
        </template>
      </div>
      <UnlockInfinityDimButton />
      <EternityButton />
    </div>
    <div
      v-if="showContainer && hasCelestial && (mode === 'both' || mode === 'celestial')"
      class="c-prestige-button-container"
    >
      <div v-if="mode === 'both'" class="c-eternity-points">
        你拥有 <span class="c-game-header__cep-amount">{{ cepText }}</span> 天界永恒点数。
      </div>
      <CelestialEternityButton />
    </div>
    <div v-if="showContainer && mode === 'celestial-resource'" class="c-mobile-resource-item">
      <div v-if="hasCelestial">你拥有 <span class="c-game-header__cep-amount">{{ cepText }}</span> <span class="c-currency-unit">天界永恒点数。</span></div>
    </div>
    <div v-if="showContainer && mode === 'normal-resource'" class="c-mobile-resource-item">
      <div v-if="showEP">你拥有 <span class="c-game-header__ep-amount">{{ epText }}</span> <span class="c-currency-unit">永恒点数。</span></div>
    </div>
  </div>
</template>

<style scoped>
.c-eternity-points {
  font-size: 1.2rem;
  padding-bottom: 0.5rem;
}
</style>
