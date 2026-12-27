<script>
import wordShift from "@/core/word-shift";
  
import PelleRift from "./PelleRift";

export default {
  name: "PelleBarPanel",
  components: {
    PelleRift
  },
  data() {
    return {
      decayRate: 0,
      isCollapsed: false,
      strikeText: "佩勒冲击的削弱永久存在，不受末日重置影响！",
    };
  },
  computed: {
    collapseIcon() {
      return this.isCollapsed
        ? "fas fa-expand-arrows-alt"
        : "fas fa-compress-arrows-alt";
    },
    strikes() {
      return PelleStrikes.all;
    }
  },
  methods: {
    update() {
      this.isCollapsed = player.celestials.pelle.collapsed.rifts;
      if (this.isCollapsed) return;
      this.decayRate = Pelle.riftDrainPercent;
      let count = 0;
      const list = PelleStrikeUpgrade.all;
      for (let i = 0; i < list.length; i++) {
        if (list[i].canBeApplied) count++;
      }
      if (count === 0) {
        this.strikeText = "佩勒冲击的削弱永久存在，不受末日重置影响！";
      } else {
        const mod = Date.now() % 2500;
        if (count >= 5) {
          this.strikeText = mod > 2400 ? "我们还会再见面的..." : wordShift.randomCrossWords("我们还会再见面的...");
        } else {
          this.strikeText = mod > count * 500
            ? "佩勒冲击的削弱永久存在，不受末日重置影响！"
            : wordShift.randomCrossWords("佩勒冲击的削弱永久存在，不受末日重置影响！");
        }
      }
    },
    toggleCollapse() {
      player.celestials.pelle.collapsed.rifts = !this.isCollapsed;
    },
  }
};
</script>

<template>
  <div class="l-pelle-panel-container">
    <div class="c-pelle-panel-title">
      <i
        :class="collapseIcon"
        class="c-collapse-icon-clickable"
        @click="toggleCollapse"
      />
      佩勒冲击和裂痕
    </div>
    <div
      v-if="!isCollapsed"
      class="l-pelle-content-container"
    >
      点击裂痕的填充条，可以填充裂痕
      <span v-if="strikes.length > 1">你不能同时填充超过两个裂痕。</span>
      <br v-else>
      填充裂痕时，每秒消耗对应资源的 {{ formatPercents(decayRate) }}。未填充裂痕时，裂痕的效果仍然生效，效果的强度基于已填充的资源总量。
      <br>
      <b class="o-strike-warning">{{ strikeText }}</b>
      <div class="c-pelle-bar-container">
        <PelleRift
          v-for="strike in strikes"
          :key="strike.config.id"
          :strike="strike"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.c-collapse-icon-clickable {
  position: absolute;
  top: 50%;
  left: 1.5rem;
  width: 3rem;
  align-content: center;
  transform: translateY(-50%);
  cursor: pointer;
}

.c-pelle-bar-container {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.o-strike-warning {
  color: var(--color-pelle--base);
  font-size: 1.4rem;
}
</style>
