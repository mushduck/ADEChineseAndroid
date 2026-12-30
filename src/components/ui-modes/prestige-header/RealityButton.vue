<script>
function EPforRM(rm) {
  const adjusted = Decimal.divide(rm, MachineHandler.realityMachineMultiplier);
  if (adjusted.lte(1)) return Decimal.pow10(4000);
  if (adjusted.lte(10)) return Decimal.pow10(4000 / 27 * (adjusted.toNumber() + 26));
  let result = Decimal.pow10((adjusted.log10().div(3).add(1)).times(4000));
  if (!PlayerProgress.realityUnlocked() && result.gte("1e6000")) {
    result = result.div("1e6000").pow(4).times("1e6000");
  }
  return result;
}

export default {
  name: "RealityButton",
  data() {
    return {
      canReality: false,
      showSpecialEffect: false,
      beatingAlpha: false,
      readyToWarp: false,
      isWarping: false,
      cursed: false,
      trapped: false,
      overridden: false,
      destroyed: false,
      hasRealityStudy: false,
      formatMachinesGained: "",
      formatMachineStats: "",
      formatGlyphLevel: "",
      isHovered: false,
      hasShards: false,
      shardsGainedText: "",
      currentShardsRateText: "",
      bestShardRateText: "",
      bestShardRateValText: "",
      ppGained: 0,
      celestialRunText: [[false, "", ""]]
    };
  },
  computed: {
    warpMessage() {
      return this.isWarping ? "诅咒你的现实" : "进入佩勒的领域";
    },
    classObject() {
      return {
        "c-reality-button--unlocked": this.canReality || (this.readyToWarp && !this.destroyed),
        "c-reality-button--locked": !this.canReality && (!this.readyToWarp || this.destroyed),
        "c-reality-button--special": this.showSpecialEffect,
        "c-reality-button--alpha": this.beatingAlpha,
        "c-reality-button--warp": this.readyToWarp && !this.cursed && !this.destroyed,
        "c-reality-button--cursed": this.cursed && (!this.canReality || this.trapped) && !this.overridden,
        "c-reality-button--escape": this.cursed && this.canReality && (!this.trapped || this.overridden)
      };
    }
  },
  methods: {
    percentToNextGlyphLevelText(level) {
      const decimalPoints = level.gt(1000) ? 0 : 1;
      return `${formatDecimalPercents(Decimal.min(level.sub(Decimal.floor(level)), 0.999), decimalPoints)}`;
    },
    onMouseEnter() {
      if (GameUI.touchDevice) return;
      this.isHovered = true;
      this.update();
    },
    onMouseLeave() {
      this.isHovered = false;
    },
    update() {
      this.hasRealityStudy = TimeStudy.reality.isBought;
      this.canReality = isRealityAvailable();
      this.readyToWarp = CelestialEternityPlusUpgrade.oldStoneSlabAndSteelDrill.isBought;
      this.isWarping = player.celestials.slabdrill.isWarping;
      this.cursed = Slabdrill.isCursed;
      this.trapped = player.celestials.slabdrill.goodbyeTick >= 3000;
      this.overridden = player.records.totalRealityAntimatter.gte(DC.ENUMMAX);
      this.destroyed = Slabdrill.isDestroyed;
      const teresaRewardNow = Teresa.isRunning ? Teresa.rewardMultiplier(Currency.antimatter.value) : null;
      this.showSpecialEffect = this.hasSpecialReward(teresaRewardNow);
      this.beatingAlpha = Alpha.isRunning && Currency.eternityPoints.value.gt(DC.E4000);
      if (!this.canReality) {
        this.hasShards = false;
        return;
      }
      if (this.cursed || (this.readyToWarp && !this.destroyed)) {
        return;
      }

      const multiplier = simulatedRealityCount(false) + 1;
      const projectedRM = MachineHandler.gainedRealityMachines.times(multiplier)
        .clampMax(MachineHandler.hardcapRM);
      const newIMCap = MachineHandler.projectedIMCap;
      const newDMCap = MachineHandler.projectedDMCap;
      const machinesGained = projectedRM.clampMax(MachineHandler.distanceToRMCap);

      this.formatMachinesGained = machinesGained.gt(0)
        ? `获得的现实机器数量：${format(machinesGained, 2)}`
        : "现实机器已达上限";

      const realityMinutes = Math.clampMin(0.0005, Time.thisRealityRealTime.totalMinutes.toNumber());
      const realityUnlocked = PlayerProgress.realityUnlocked();
      const nextMachineEP = (!realityUnlocked || machinesGained.lt(100)) ? EPforRM(machinesGained.plus(1)) : null;
      if (!realityUnlocked && nextMachineEP.gt("1e8000")) {
        this.formatMachineStats = "（已达到本次现实的上限！）";
      } else if (machinesGained.gt(0) && machinesGained.lt(100)) {
        this.formatMachineStats = `（下一个需 ${format(nextMachineEP, 2)} 永恒点数）`;
      } else if (machinesGained.eq(0) && newIMCap.eq(0)) {
        this.formatMachineStats = `（预计获得 ${format(projectedRM, 2)} 现实机器）`;
      } else if (newIMCap.neq(0) && newDMCap.eq(0)) {
        this.formatMachineStats = `（虚幻机器上限：${formatMachines(0, newIMCap)}）`;
      } else if (newDMCap.neq(0)) {
        this.formatMachineStats = `（重构机器上限：${formatMachines(0, 0, newDMCap)}）`;
      } else if (machinesGained.lt(Number.MAX_VALUE)) {
        this.formatMachineStats = `（${format(machinesGained.divide(realityMinutes), 2, 2)} 现实机器/分钟）`;
      } else {
        this.formatMachineStats = "";
      }

      const glyphLevel = gainedGlyphLevel().actualLevel;
      this.formatGlyphLevel = glyphLevel.gte(10000)
        ? `符文等级：${formatHybridLarge(glyphLevel, 3)}`
        : `符文等级：${formatHybridLarge(glyphLevel, 3)}（下一级进度：${this.percentToNextGlyphLevelText(glyphLevel)}）`;

      // Tooltip stats are only visible on hover; skip per-frame shard rate updates while unhovered
      if (!this.isHovered) return;

      this.ppGained = multiplier;
      const shardsGained = Effarig.shardsGained.times(multiplier);
      const hasShards = shardsGained.neq(0);
      this.hasShards = hasShards;
      if (hasShards) {
        this.shardsGainedText = quantify("遗迹碎片", shardsGained, 2);
        this.currentShardsRateText = format(shardsGained.div(realityMinutes), 2);
        this.bestShardRateText = format(player.records.thisReality.bestRSmin.times(multiplier), 2);
        this.bestShardRateValText = format(player.records.thisReality.bestRSminVal.times(multiplier), 2);
      }

      if (Teresa.isRunning) {
        const teresaReward = this.formatScalingMultiplierText(
          "符文献祭",
          Teresa.runRewardMultiplier,
          Decimal.max(Teresa.runRewardMultiplier, teresaRewardNow));
        const teresaThreshold = this.formatThresholdText(
          teresaRewardNow.gt(Teresa.runRewardMultiplier),
          player.celestials.teresa.bestRunAM,
          "反物质");
        if (this.celestialRunText.length !== 1 || !this.celestialRunText[0][0] ||
            this.celestialRunText[0][1] !== teresaReward || this.celestialRunText[0][2] !== teresaThreshold) {
          this.celestialRunText = [[true, teresaReward, teresaThreshold]];
        }
      } else if (this.celestialRunText.length !== 1 || this.celestialRunText[0][0]) {
        this.celestialRunText = [[false, "", ""]];
      }
    },
    handleClick() {
      if (this.cursed && this.canReality && this.overridden) {
        Modal.trueEscape.show();
      }
      else if (this.cursed && this.canReality && !this.trapped) {
        Modal.exitCurse.show();
      }
      else if (this.readyToWarp && !this.cursed && !this.destroyed) {
        if (!this.isWarping) {
          requestRealityWarp();
        } else if (player.celestials.slabdrill.warpTick >= 3000) {
          player.celestials.slabdrill.warpTick = 0;
          requestRealityWarp();
        }
      }
      else if (this.canReality && (!this.trapped || this.destroyed)) {
        requestManualReality();
      }
    },
    formatScalingMultiplierText(resource, before, after) {
      return `${resource} ${formatX(before, 2, 2)} ➜ ${formatX(after, 2, 2)}`;
    },
    formatThresholdText(condition, threshold, resourceName) {
      if (condition) return "";
      return `（${format(threshold, 2, 2)} ${resourceName} 以提升）`;
    },
    // Make the button have a visual animation if Realitying will give a reward
    hasSpecialReward(teresaRewardNow) {
      if (Teresa.isRunning && teresaRewardNow.gt(Teresa.runRewardMultiplier)) {
        return true;
      }
      if ((!Effarig.isRunning || EffarigUnlock.reality.isUnlocked) && (!Enslaved.isRunning || Enslaved.isCompleted)) {
        return false;
      }
      return Currency.eternityPoints.value.gt(DC.E4000);
    }
  }
};
</script>

<template>
  <div class="l-reality-button">
    <button
      class="c-reality-button infotooltip"
      :class="classObject"
      @click="handleClick"
      @mouseenter="onMouseEnter"
      @mouseleave="onMouseLeave"
    >
      <div class="l-reality-button__contents">
        <template v-if="cursed && canReality && overridden">
          <div>逃离</div>
        </template>
        <template v-else-if="cursed && (!canReality || trapped) && !overridden">
          <div>你不能逃离被诅咒的现实！</div>
        </template>
        <template v-else-if="cursed && canReality && !trapped">
          <div>逃离被诅咒的现实...</div>
        </template>
        <template v-else-if="readyToWarp && !cursed && !destroyed">
          <div>{{ warpMessage }}</div>
        </template>
        <template v-else-if="canReality">
          <div class="c-reality-button__header">
            开始一次新的现实
          </div>
          <div>{{ formatMachinesGained }} {{ formatMachineStats }}</div>
          <div>{{ formatGlyphLevel }}</div>
        </template>
        <template v-else-if="hasRealityStudy">
          <div>达到 {{ format("1e4000") }} 永恒点数以进行现实</div>
        </template>
        <template v-else>
          <div>购买解锁现实的时间研究以解锁现实</div>
        </template>
        <div
          v-if="isHovered && canReality && (!readyToWarp || destroyed)"
          class="infotooltiptext"
        >
          <div>获得的其他资源：</div>
          <div>{{ quantifyHybridLarge("复兴点数", ppGained) }}</div>
          <div v-if="hasShards">
            {{ shardsGainedText }} ({{ currentShardsRateText }}/分钟)
            <br>
            在 {{ bestShardRateValText }} 遗迹碎片时达到峰值：{{ bestShardRateText }}/分钟
          </div>
          <div
            v-for="(celestialInfo, i) in celestialRunText"
            :key="i"
          >
            <span v-if="celestialInfo[0]">
              {{ celestialInfo[1] }}
              <br>
              {{ celestialInfo[2] }}
            </span>
          </div>
        </div>
      </div>
    </button>
  </div>
</template>

<style scoped>

</style>
