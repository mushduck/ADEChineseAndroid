<script>
import HeaderCenterContainer from "./prestige-header/HeaderCenterContainer";
import HeaderEternityContainer from "./prestige-header/HeaderEternityContainer";
import HeaderInfinityContainer from "./prestige-header/HeaderInfinityContainer";
import DivinityContainer from "./prestige-header/DivinityContainer";

const mobileHeaderMq = typeof window !== "undefined" && window.matchMedia
  ? window.matchMedia("(max-width: 768px)")
  : null;

export default {
  name: "HeaderPrestigeGroup",
  components: {
    DivinityContainer,
    HeaderCenterContainer,
    HeaderEternityContainer,
    HeaderInfinityContainer,
  },
  data() {
    return {
      isDestroyed: false,
      isDivine: false,
      hasInfinity: false,
      hasEternity: false,
      hasCelestialInf: false,
      hasCelestialEt: false,
      showEndgame: false,
      hasRealityButton: false,
      antimatterPerSecText: "",
      beforeAlterText: "",
      afterAlterText: "",
      hasSeenAlterations: false,
      inCursedCore: false,
      isMobile: mobileHeaderMq ? mobileHeaderMq.matches : window.innerWidth <= 768,
      isFlipped: false
    };
  },
  mounted() {
    if (mobileHeaderMq) {
      this._onMqChange = e => {
        this.isMobile = e.matches;
      };
      mobileHeaderMq.addEventListener?.("change", this._onMqChange);
    }
  },
  beforeDestroy() {
    if (mobileHeaderMq && this._onMqChange) {
      mobileHeaderMq.removeEventListener?.("change", this._onMqChange);
    }
  },
  computed: {
    alterText() {
      if (!this.hasSeenAlterations) return "在任何";
      return `在任何${this.isFlipped ? "正物质" : "反物质"}产量修改和`;
    },
    classObject() {
      return {
        "c-prestige-info-blocks": true,
        "c-prestige-info-blocks--tall": this.isDestroyed && !this.isDivine && !this.inCursedCore,
        "c-prestige-info-blocks--taller": this.isDivine && !this.inCursedCore
      };
    }
  },
  methods: {
    update() {
      this.isDestroyed = Alpha.isDestroyedForDisplay;
      this.isDivine = DivinityMilestone.divineDimensions.isReached;
      this.hasInfinity = player.break || PlayerProgress.infinityUnlocked();
      this.hasEternity = player.break || PlayerProgress.eternityUnlocked();
      const cursed = Slabdrill.isCursed;
      this.hasCelestialInf = this.hasInfinity && PlayerProgress.celestialInfinityUnlocked() && !cursed;
      this.hasCelestialEt = this.hasEternity && (PlayerProgress.celestialEternityUnlocked() ||
        player.endgame.celDimExpansion.celestialInfinityPoints.gte(DC.NUMMAX)) && !cursed;
      this.showEndgame = PlayerProgress.endgameUnlocked();
      this.hasRealityButton = PlayerProgress.realityUnlocked() || TimeStudy.reality.isBought;
      this.hasSeenAlterations = EffarigUnlock.reality.isUnlocked || this.showEndgame;
      this.inCursedCore = player.celestials.slabdrill.core.isActive;
      this.isFlipped = player.universes.current === 2;
      if (this.hasRealityButton && !this.inCursedCore) {
        const ad1 = AntimatterDimension(1);
        const ad1Amount = Laitela.continuumActive ? ad1.continuumAmount : ad1.amount;
        this.antimatterPerSecText = format(Currency.antimatter.productionPerSecond, 2);
        let basePerSec = CMilestones.antimatterEqualizer(
          ad1Amount.times(ad1.multiplier),
          Tickspeed.perSecond
        );
        if (NormalChallenge(2).isRunning) basePerSec = basePerSec.times(player.chall2Pow);
        if (NormalChallenge(3).isRunning) basePerSec = basePerSec.times(player.chall3Pow);
        this.beforeAlterText = format(basePerSec, 2);
        if (this.hasSeenAlterations) {
          let afterAlter = basePerSec;
          if (afterAlter.gt(1)) {
            afterAlter = afterAlter.pow(Accelerators.potency.effectValue1).powEffectOf(ResurgenceUpgrade.synergy5);
          }
          this.afterAlterText = format(this.locallyDilate(afterAlter), 2);
        }
      }
    },
    locallyDilate(multiplier) {
      if (multiplier.lte(10)) return multiplier;
      const log10 = multiplier.log10();
      const uiGroup = GameUI._uiTick >> 2;
      if (this._dilateExpGroup !== uiGroup) {
        const eg = Currency.endgames.value;
        const endgameMult = Pelle.isDoomed
          ? 1 + (Math.log10(Math.min(eg, 1e6) * Math.max(Math.log2(eg + 1) - Math.log2(5e5), 1) + 1) / 80)
          : 1 + (Math.log10(Math.min(eg, 1e6) * Math.max(Math.log2(eg + 1) - Math.log2(5e5), 1) + 1) / 200);
        const endgameMultValue = (EndgameMilestone.endgameAntimatter.isReached && !player.disablePostReality) ? endgameMult : 1;
        const singDoomEffect = SingularityMilestone.singAMDoomDilation.effectOrDefault(1);
        const singDoomMult = singDoomEffect instanceof Decimal ? singDoomEffect.toNumber() : singDoomEffect;
        const pelleOnly = Pelle.isDoomed
          ? DivineDimensions.conversionFormula2 * Accelerators.cosmic.effectValue2 * EndgameMastery(222).effectOrDefault(1) * singDoomMult * EndgameMastery(301).effectOrDefault(DC.D1).toNumber()
          : 1;
        this._dilateExpGroup = uiGroup;
        this._dilateExp = getAdjustedGlyphEffect("effarigantimatter") *
          Effects.product(EndgameMastery(101), EndgameUpgrade(15), SingularityMilestone.antimatterExponentPower, Achievement(233)) *
          endgameMultValue * EtherealStars.black.reward.toNumber() * pelleOnly;
      }
      return Decimal.pow10(Decimal.pow(log10, this._dilateExp));
    }
  }
};
</script>

<template>
  <div>
    <!-- Native Mobile 4-Row Matrix & Perfect Resource Hierarchy Stack -->
    <div v-if="isMobile" class="c-mobile-prestige-matrix">
      <!-- Row 1: Normal Infinity (L) + Normal Eternity (R) -->
      <div v-if="!inCursedCore && (hasInfinity || hasEternity)" class="c-mobile-matrix-row">
        <HeaderInfinityContainer v-if="hasInfinity" mode="normal" class="c-mobile-matrix-col" />
        <HeaderEternityContainer v-if="hasEternity" mode="normal" class="c-mobile-matrix-col" />
      </div>

      <!-- Row 2: Reality Full Width -->
      <div v-if="!inCursedCore" class="c-mobile-matrix-row-full">
        <HeaderCenterContainer mode="reality" />
      </div>

      <!-- Row 3: Celestial Infinity (L) + Celestial Eternity (R) -->
      <div v-if="!inCursedCore && (hasCelestialInf || hasCelestialEt)" class="c-mobile-matrix-row">
        <HeaderInfinityContainer v-if="hasCelestialInf" mode="celestial" class="c-mobile-matrix-col" />
        <HeaderEternityContainer v-if="hasCelestialEt" mode="celestial" class="c-mobile-matrix-col" />
      </div>

      <!-- Row 4: Condense (L) + Supernova (R) -->
      <div v-if="isDivine && !inCursedCore" class="c-mobile-matrix-row-full c-mobile-matrix-row-4">
        <HeaderCenterContainer mode="divinity" />
      </div>

      <!-- Row 5: Exact Hierarchical Resource Stack Below Buttons -->
      <div class="c-mobile-matrix-resources">
        <HeaderCenterContainer v-if="showEndgame && !inCursedCore" mode="endgame-resources" />
        <DivinityContainer v-if="isDivine && !inCursedCore" mode="resources" />
        <HeaderEternityContainer v-if="hasCelestialEt && !inCursedCore" mode="celestial-resource" />
        <HeaderInfinityContainer v-if="hasCelestialInf && !inCursedCore" mode="celestial-resource" />
        <HeaderCenterContainer v-if="hasRealityButton && !inCursedCore" mode="reality-machines" />
        <HeaderEternityContainer v-if="hasEternity && !inCursedCore" mode="normal-resource" />
        <HeaderInfinityContainer v-if="hasInfinity && !inCursedCore" mode="normal-resource" />
        <HeaderCenterContainer mode="antimatter" />
      </div>
    </div>

    <!-- Desktop Original (100% Intact) -->
    <div v-else :class="classObject">
      <HeaderEternityContainer v-if="!inCursedCore" class="l-game-header__eternity" />
      <HeaderCenterContainer class="l-game-header__center" />
      <HeaderInfinityContainer v-if="!inCursedCore" class="l-game-header__infinity" />
    </div>

    <div
      v-if="hasRealityButton && !inCursedCore"
      class="c-production-text"
    >
      <span>你每秒获得 {{ antimatterPerSecText }} {{ isFlipped ? "正物质" : "反物质" }}。</span>
      <span>{{ alterText }}游戏速度作用生效前，你每秒获得 {{ beforeAlterText }} {{ isFlipped ? "正物质" : "反物质" }}。</span>
    </div>
    <div
      v-if="hasRealityButton && hasSeenAlterations && !inCursedCore"
      class="c-prevent-overflow"
    >
      你的基础{{ isFlipped ? "正物质" : "反物质" }}产量为 {{ afterAlterText }}。<br>
      除了某些特定修改外，{{ isFlipped ? "正物质" : "反物质" }}产量最终值先计算增益，再计算减益，最后乘以游戏速度。
    </div>
  </div>
</template>

<style scoped>
.c-prevent-overflow {
  margin-left: 5rem;
  margin-right: 5rem;
  color: var(--color-text);
}

.c-production-text {
  color: var(--color-text);
}

.c-prestige-info-blocks {
  display: flex;
  flex-direction: row;
  height: 14rem;
  width: 100%;
  color: var(--color-text);
}

.c-prestige-info-blocks--tall {
  height: 24rem;
}

.c-prestige-info-blocks--taller {
  height: 30rem;
}

.l-game-header__eternity {
  position: absolute;
  left: calc(25% - 22rem);
  width: 22rem;
}

.l-game-header__center {
  position: absolute;
  right: calc(50% - 25rem);
  width: 50rem;
}

.l-game-header__infinity {
  position: absolute;
  right: calc(25% - 22rem);
  width: 22rem;
}
</style>
