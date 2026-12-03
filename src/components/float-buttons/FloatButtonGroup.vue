<script>
import { PlayerProgress } from "../../core/player-progress";
import { pressAKeyOnce, stuckKey } from "../../core/sticky-keys";
import FloatButton from "./FloatButton";

export default {
  name: "FloatButtonGroup",
  components: {
    FloatButton
  },
  data() {
    return {
      currentPage: 0,
      pageSize: 6,
      isCollapsed: false,
      hasStuckKey: false,
      pageHoldTimer: 0,
      pagePointerActive: false,
      didLongPress: false,
      hasShownPageHint: false,
      showBigCrunchButton: false,
      showReplicantiGalaxyButton: false,
      showEternityButton: false,
      showCelMaxButton: false,
      showCelBigCrunchButton: false,
      showCelEternityButton: false,
      showCondenseButton: false
    };
  },
  computed: {
    allButtons() {
      return [
        { actionId: "eternity", label: "永恒", show: this.showEternityButton },
        { actionId: "big-crunch", label: "大坍缩", show: this.showBigCrunchButton },
        { actionId: "dimboost", label: "维度提升", show: true },
        { actionId: "ag", label: "反物质星系", show: true },
        { actionId: "rg", label: "复制器星系", show: this.showReplicantiGalaxyButton },
        { actionId: "max", label: "最大", show: true },
        { actionId: "cel-eternity", label: "天界永恒", show: this.showCelEternityButton },
        { actionId: "cel-big-crunch", label: "天界大坍缩", show: this.showCelBigCrunchButton },
        { actionId: "cel-max", label: "天界最大", show: this.showCelMaxButton },
        { actionId: "condense", label: "凝聚", show: this.showCondenseButton }
      ];
    },
    visibleButtons() {
      return this.allButtons.filter(b => b.show);
    },
    totalPages() {
      return Math.max(1, Math.ceil(this.visibleButtons.length / this.pageSize));
    },
    safePage() {
      return this.currentPage >= this.totalPages ? 0 : this.currentPage;
    },
    pagedButtons() {
      const start = this.safePage * this.pageSize;
      return this.visibleButtons.slice(start, start + this.pageSize);
    },
    pageMainLabel() {
      if (this.isCollapsed) return "展开";
      return "翻页\n" + (this.safePage + 1) + "/" + this.totalPages;
    },
    pageBtnClass() {
      return {
        "float-button--page": true,
        "float-button--collapsed": this.isCollapsed,
        "sticky-float-button": this.isCollapsed && this.hasStuckKey
      };
    }
  },
  mounted() {
    document.body.classList.toggle("l-float-bar-open", !this.isCollapsed);
  },
  beforeDestroy() {
    clearTimeout(this.pageHoldTimer);
    document.body.classList.remove("l-float-bar-open");
  },
  methods: {
    setCollapsed(val) {
      this.isCollapsed = val;
      document.body.classList.toggle("l-float-bar-open", !val);
    },
    nextPage() {
      this.currentPage = (this.safePage + 1) % this.totalPages;
    },
    onPageBtnDown() {
      this.pagePointerActive = true;
      this.didLongPress = false;
      clearTimeout(this.pageHoldTimer);
      if (this.isCollapsed) return;
      this.pageHoldTimer = setTimeout(() => {
        this.didLongPress = true;
        this.setCollapsed(true);
        GameUI.notify.info("已收起悬浮球，点击左下角“展开”可恢复", 2500);
      }, 450);
    },
    onPageBtnUp() {
      clearTimeout(this.pageHoldTimer);
      if (!this.pagePointerActive) return;
      this.pagePointerActive = false;
      if (this.didLongPress) {
        this.didLongPress = false;
        return;
      }
      if (this.isCollapsed) {
        this.setCollapsed(false);
        return;
      }
      if (this.totalPages <= 1) {
        this.setCollapsed(true);
        return;
      }
      this.nextPage();
      if (!this.hasShownPageHint) {
        this.hasShownPageHint = true;
        GameUI.notify.info("提示：长按角标可收起快捷按钮", 2500);
      }
    },
    onPageBtnCancel() {
      clearTimeout(this.pageHoldTimer);
      this.pagePointerActive = false;
      this.didLongPress = false;
    },
    update() {
      this.hasStuckKey = Boolean(stuckKey.actionID);
      if (stuckKey.actionID) {
        pressAKeyOnce(stuckKey.actionID);
      }
      this.showBigCrunchButton = (
        PlayerProgress.infinityUnlocked() ||
        PlayerProgress.eternityUnlocked() ||
        PlayerProgress.realityUnlocked() ||
        PlayerProgress.endgameUnlocked()
      );
      this.showReplicantiGalaxyButton = (
        PlayerProgress.replicantiUnlocked() ||
        PlayerProgress.eternityUnlocked() ||
        PlayerProgress.realityUnlocked() ||
        PlayerProgress.endgameUnlocked()
      );
      this.showEternityButton = (
        PlayerProgress.eternityUnlocked() ||
        PlayerProgress.realityUnlocked() ||
        PlayerProgress.endgameUnlocked()
      );
      this.showCelMaxButton = PlayerProgress.endgameUnlocked();
      this.showCelBigCrunchButton = PlayerProgress.celestialInfinityUnlocked();
      this.showCelEternityButton = PlayerProgress.celestialEternityUnlocked();
      this.showCondenseButton = PlayerProgress.divinityUnlocked();
    }
  }
};
</script>

<template>
  <div
    class="float-button-group"
    :class="{ 'float-button-group--collapsed': isCollapsed }"
  >
    <template v-if="!isCollapsed">
      <FloatButton
        v-for="btn in pagedButtons"
        :key="btn.actionId"
        :action-id="btn.actionId"
        :label="btn.label"
        :show="btn.show"
      />
    </template>
    <button
      type="button"
      class="float-button-mini-ctrl"
      :class="{ 'float-button-mini-ctrl--collapsed': isCollapsed }"
      :title="isCollapsed ? '展开快捷按钮' : '短按翻页 / 长按收起'"
      @contextmenu.prevent
      @pointerdown="onPageBtnDown"
      @pointerup="onPageBtnUp"
      @pointercancel="onPageBtnCancel"
      @pointerleave="onPageBtnCancel"
    >
      <span v-if="isCollapsed">快捷</span>
      <span v-else-if="totalPages > 1">{{ safePage + 1 }}/{{ totalPages }}</span>
      <span v-else>▾</span>
    </button>
  </div>
</template>

<style>
.float-button-group {
  display: none;
}

.float-button-mini-ctrl {
  position: fixed;
  right: 4px;
  bottom: calc(82px + env(safe-area-inset-bottom, 0px));
  height: 15px;
  min-width: 24px;
  padding: 0 5px;
  border-radius: 7px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(18, 18, 24, 0.72);
  color: rgba(220, 220, 232, 0.75);
  font-size: 9px;
  line-height: 13px;
  text-align: center;
  pointer-events: auto;
  z-index: 96;
  cursor: pointer;
}

.float-button-mini-ctrl--collapsed {
  position: static;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  font-size: 10px;
  line-height: 38px;
  background: rgba(18, 18, 24, 0.85);
}

@media screen and (max-width: 768px) {
  .float-button-group {
    position: fixed;
    left: 0;
    right: 0;
    bottom: calc(92px + env(safe-area-inset-bottom, 0px));
    padding: 0 6px;
    box-sizing: border-box;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    gap: 5px;
    width: 100%;
    pointer-events: none;
    z-index: 95;
  }

  .float-button-group--collapsed {
    justify-content: flex-start;
    padding-left: 8px;
  }
}
</style>
