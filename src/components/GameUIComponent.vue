<script>
import BackgroundAnimations from "@/components/BackgroundAnimations";
import ClassicUi from "@/components/ui-modes/classic/ClassicUi";
import GameUiComponentFixed from "@/components/GameUiComponentFixed";
import ModernUi from "@/components/ui-modes/modern/ModernUi";
import TabComponents from "@/components/tabs";

import S12DesktopIcons from "@/components/ui-modes/s12/DesktopIcons";
import S12Ui from "@/components/ui-modes/s12/S12Ui";
import S12UiFixed from "@/components/ui-modes/s12/S12UiFixed";

export default {
  name: "GameUIComponent",
  data() {
    return {
      inCursedCore: false,
      cacheEpoch: 0
    };
  },
  created() {
    this._cacheStateKey = "";
    this.on$(GAME_EVENT.GAME_LOAD, () => {
      this._cacheStateKey = "";
      this.cacheEpoch++;
    });
  },
  components: {
    ...TabComponents,
    ClassicUi,
    ModernUi,
    GameUiComponentFixed,
    BackgroundAnimations,
    S12Ui,
    S12UiFixed,
    S12DesktopIcons,
  },
  computed: {
    view() {
      return this.$viewModel;
    },
    isThemeS12() {
      return this.view.theme === "S12";
    },
    uiLayout() {
      if (this.isThemeS12) return "S12Ui";
      return this.view.newUI ? "ModernUi" : "ClassicUi";
    },
    containerClass() {
      return this.view.newUI ? "new-ui" : "old-ui";
    },
    keepAliveTabs() {
      return [
        "AntimatterDimensionsTab",
        "InfinityDimensionsTab",
        "TimeDimensionsTab",
        "CelestialDimensionsTab",
        "DivineDimensionsTab",
        "AutobuyersTab",
        "AutomatorTab",
        "InfinityUpgradesTab",
        "BreakInfinityTab",
        "ReplicantiTab",
        "EternityUpgradesTab",
        "EternityMilestonesTab",
        "TimeDilationTab",
        "TimeStudiesTab",
        "GlyphsTab",
        "RealityUpgradesTab",
        "ImaginaryUpgradesTab",
        "DualityUpgradesTab",
        "PerksTab",
        "BlackHoleTab",
        "TeresaTab",
        "EffarigTab",
        "EnslavedTab",
        "VTab",
        "RaTab",
        "LaitelaTab",
        "PelleTab",
        "AlphaTab",
        "SlabdrillTab",
        "CelestialNavigationTab",
        "EndgameTab",
        "EndgameMasteriesTab",
        "EndgameMilestonesTab",
        "EndgameUpgradesTab",
        "LargeHadronColliderTab",
        "AscensionTab",
        "NormalAchievementsTab",
        "SecretAchievementTab",
        "StatisticsTab",
        "MultiplierBreakdownTab",
        "OptionsSavingTab",
        "OptionsVisualTab",
        "OptionsGameplayTab"
      ];
    },
    page() {
      const subtab = Tabs.current[this.$viewModel.subtab];
      return subtab.config.component;
    },
    themeCss() {
      return `stylesheets/theme-${this.view.theme}.css`;
    },
    gameUI() {
      return {
        "c-game-ui": true,
        "c-game-ui-default": !this.inCursedCore
      };
    }
  },
  methods: {
    update() {
      this.inCursedCore = player.celestials.slabdrill.core.isActive;
      const stateKey =
        `${Pelle.isDoomed ? 1 : 0}` +
        `${Slabdrill.isCursed ? 1 : 0}` +
        `${PlayerProgress.eternityUnlocked() ? 1 : 0}` +
        `${EffarigUnlock.reality.canBeApplied ? 1 : 0}` +
        `|${player.options.updateRate}`;
      if (this._cacheStateKey && this._cacheStateKey !== stateKey) {
        this.cacheEpoch++;
      }
      this._cacheStateKey = stateKey;
    }
  }
};
</script>

<template>
  <div
    v-if="view.initialized"
    id="ui-container"
    :class="containerClass"
    class="ui-wrapper"
  >
    <div
      id="ui"
      :class="gameUI"
    >
      <component :is="uiLayout">
        <keep-alive
          :key="cacheEpoch"
          :include="keepAliveTabs"
          :max="45"
        >
          <component
            :is="page"
            class="c-game-tab"
          />
        </keep-alive>
      </component>
      <S12DesktopIcons v-if="isThemeS12" />
      <link
        v-if="view.theme !== 'Normal'"
        type="text/css"
        rel="stylesheet"
        :href="themeCss"
      >
    </div>
    <GameUiComponentFixed v-if="!isThemeS12" />
    <BackgroundAnimations v-if="!isThemeS12" />
    <S12UiFixed v-if="isThemeS12" />
  </div>
</template>

<style scoped>
.ui-wrapper {
  display: flex;
  position: relative;
  justify-content: center;
}

.c-game-ui-default {
  position: relative;
}
</style>
