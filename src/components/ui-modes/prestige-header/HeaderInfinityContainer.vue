<script>
import BigCrunchButton from "./BigCrunchButton";
import CelestialCrunchButton from "./CelestialCrunchButton";

export default {
  name: "HeaderInfinityContainer",
  props: {
    mode: {
      type: String,
      default: "both"
    }
  },
  components: {
    BigCrunchButton,
    CelestialCrunchButton
  },
  data() {
    return {
      showContainer: false,
      ipText: "",
      isTesseractUnlocked: false,
      tesseractText: "",
      tesseractProgressFull: false,
      hasCelestial: false,
      cipText: "",
    };
  },
  methods: {
    update() {
      this.showContainer = player.break || PlayerProgress.infinityUnlocked();
      if (!this.showContainer || this.mode === "normal") return;
      if (this.mode === "normal-resource") {
        this.ipText = format(Currency.infinityPoints.value.floor(), 2);
        return;
      }
      if (this.mode === "celestial" || this.mode === "celestial-resource") {
        this.hasCelestial = PlayerProgress.celestialInfinityUnlocked() && !Slabdrill.isCursed;
        if (this.mode === "celestial-resource" && this.hasCelestial) {
          this.cipText = format(Currency.celestialInfinityPoints.value.floor(), 2);
        }
        return;
      }

      const ip = Currency.infinityPoints.value.floor();
      this.ipText = format(ip, 2);
      this.isTesseractUnlocked = Enslaved.isCompleted && !player.disablePostReality;
      if (this.isTesseractUnlocked) {
        this.tesseractText = this.tesseractProgress(ip, Tesseracts.nextCost);
      }
      this.hasCelestial = PlayerProgress.celestialInfinityUnlocked() && !Slabdrill.isCursed;
      if (this.hasCelestial) this.cipText = format(Currency.celestialInfinityPoints.value.floor(), 2);
    },
    tesseractProgress(ip, cost) {
      const denom = cost.log10();
      if (denom.lte(0)) {
        this.tesseractProgressFull = true;
        return `(${formatPercents(1)})`;
      }
      const progress = ip.add(1).log10().div(denom).toNumber();
      if (progress > 1) {
        this.tesseractProgressFull = true;
        return `(${formatPercents(1)})`;
      }
      this.tesseractProgressFull = false;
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
      <div v-if="mode === 'both'" class="c-infinity-points">
        你拥有 <span class="c-game-header__ip-amount">{{ ipText }}</span> 无限点数。
        <template v-if="isTesseractUnlocked">
          <b v-if="tesseractProgressFull">{{ tesseractText }}</b>
          <span v-else>{{ tesseractText }}</span>
        </template>
      </div>
      <BigCrunchButton />
    </div>
    <div
      v-if="showContainer && hasCelestial && (mode === 'both' || mode === 'celestial')"
      class="c-prestige-button-container"
    >
      <div v-if="mode === 'both'" class="c-infinity-points">
        你拥有 <span class="c-game-header__cip-amount">{{ cipText }}</span> 天界无限点数。
      </div>
      <CelestialCrunchButton />
    </div>
    <div v-if="showContainer && mode === 'celestial-resource'" class="c-mobile-resource-item">
      <div v-if="hasCelestial">你拥有 <span class="c-game-header__cip-amount">{{ cipText }}</span> <span class="c-currency-unit">天界无限点数。</span></div>
    </div>
    <div v-if="showContainer && mode === 'normal-resource'" class="c-mobile-resource-item">
      <div>你拥有 <span class="c-game-header__ip-amount">{{ ipText }}</span> <span class="c-currency-unit">无限点数。</span></div>
    </div>
  </div>
</template>

<style scoped>
.c-infinity-points {
  font-size: 1.2rem;
  padding-bottom: 0.5rem;
}
</style>
