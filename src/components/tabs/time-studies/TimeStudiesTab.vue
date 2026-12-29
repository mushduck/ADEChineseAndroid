<script>
import { STUDY_TREE_LAYOUT_TYPE, TimeStudyTreeLayout } from "./time-study-tree-layout";

import DilationTimeStudy from "./DilationTimeStudy";
import ECTimeStudy from "./ECTimeStudy";
import EnslavedTimeStudy from "./EnslavedTimeStudy";
import HiddenTimeStudyConnection from "./HiddenTimeStudyConnection";
import NormalTimeStudy from "./NormalTimeStudy";
import PrimaryButton from "@/components/PrimaryButton";
import PrimaryToggleButton from "@/components/PrimaryToggleButton";
import SecretTimeStudy from "./SecretTimeStudy";
import TimeStudyConnection from "./TimeStudyConnection";
import TimeStudySaveLoadButton from "./tt-shop/TimeStudySaveLoadButton";
import TriadTimeStudy from "./TriadTimeStudy";

export default {
  name: "TimeStudiesTab",
  components: {
    PrimaryButton,
    PrimaryToggleButton,
    NormalTimeStudy,
    ECTimeStudy,
    EnslavedTimeStudy,
    DilationTimeStudy,
    TriadTimeStudy,
    SecretTimeStudy,
    TimeStudyConnection,
    HiddenTimeStudyConnection,
    TimeStudySaveLoadButton
  },
  data() {
    return {
      respec: player.respec,
      layoutType: STUDY_TREE_LAYOUT_TYPE.current,
      vLevel: Ra.pets.v.level,
      isEnslaved: false,
      delayTimer: 0,
      theoremAmount: new Decimal(0),
      theoremGeneration: new Decimal(0),
      totalTimeTheorems: new Decimal(0),
      hasTTAutobuyer: false,
      isAutobuyerOn: false,
      canBuy: {
        am: false,
        ip: false,
        ep: false
      },
      costs: {
        am: new Decimal(0),
        ip: new Decimal(0),
        ep: new Decimal(0)
      },
      showST: false,
      STamount: 0,
      hasTTGen: false,
      isFlipped: false,
      isLockedTT: false,
      treeScale: window.__mobileTimeStudyScale || 0.54,
      isPinching: false,
      pinchZoomUnlocked: false,
      pinchStartDist: 0,
      pinchStartScale: 0.54,
      pinchTreeX: 0,
      pinchTreeY: 0,
      pinchStartScrollLeft: 0,
      pinchStartScrollTop: 0,
      panStartX: 0,
      panStartY: 0,
      pinchRafId: null,
      pendingPinch: null,
      pinchLastState: null,
      dragResetTimer: null
    };
  },
  computed: {
    layout() {
      return TimeStudyTreeLayout.create(this.layoutType);
    },
    allStudies() {
      return this.layout.studies;
    },
    studies() {
      return this.allStudies;
    },
    allConnections() {
      return this.layout.connections;
    },
    connections() {
      return this.allConnections;
    },
    svgStyleObject() {
      return {
        width: this.layout.width + "rem",
        height: this.layout.height + "rem"
      };
    },
    treeStyleObject() {
      return {
        width: this.layout.width + "rem",
        height: this.layout.height + "rem",
        transform: "scale(" + this.treeScale + ")",
        transformOrigin: "top left"
      };
    },
    treeScalerStyle() {
      return {
        width: (this.layout.width * this.treeScale) + "rem",
        height: ((this.layout.height + 4) * this.treeScale) + "rem"
      };
    },
    respecClassObject() {
      return {
        "o-primary-btn--subtab-option": true,
        "c-mobile-ts-btn-green": true,
        "o-primary-btn--respec-active": this.respec
      };
    },
    formatTimeTheoremType() {
      if (this.theoremAmount.gte(1e6)) {
        return format;
      }
      if (!(Teresa.isRunning || Enslaved.isRunning) &&
        getAdjustedGlyphEffect("dilationTTgen").gt(0) && !DilationUpgrade.ttGenerator.isBought) {
        return formatFloat;
      }
      return formatInt;
    },
    TTgenRateText() {
      if (this.theoremGeneration.lt(1 / 3600)) {
        return "你每 " + TimeSpan.fromSeconds(
          this.theoremGeneration.reciprocal()).toStringShort(false) + " 获得一个时间之理。";
      }
      if (this.theoremGeneration.lt(0.1)) {
        return "你每小时获得 " + format(this.theoremGeneration.times(3600), 2, 2) + " 时间之理。";
      }
      return "你每秒获得 " + format(this.theoremGeneration, 2, 2) + " 时间之理。";
    }
  },
  watch: {
    respec(newValue) {
      player.respec = newValue;
    },
    vLevel() {
      this.$recompute("layout");
    },
    isAutobuyerOn(newValue) {
      Autobuyer.timeTheorem.isActive = newValue;
    },
    treeScale(newValue) {
      window.__mobileTimeStudyScale = newValue;
    }
  },
  created() {
    this.on$(GAME_EVENT.REALITY_RESET_AFTER, () => {
      this.delayTimer = player.celestials.enslaved.hasSecretStudy
        ? Date.now()
        : 0;
    });

    document.body.scrollTop = 0;
  },
  mounted() {
    document.body.classList.add("l-ts-tab-active");
    this.$nextTick(() => {
      this.centerTreeHorizontally();
    });
  },
  activated() {
    document.body.classList.add("l-ts-tab-active");
  },
  deactivated() {
    document.body.classList.remove("l-ts-tab-active");
  },
  beforeDestroy() {
    document.body.classList.remove("l-ts-tab-active");
    if (this.pinchRafId !== null) {
      cancelAnimationFrame(this.pinchRafId);
      this.pinchRafId = null;
    }
    if (this.dragResetTimer !== null) {
      clearTimeout(this.dragResetTimer);
      this.dragResetTimer = null;
    }
    if (this.$refs.treeScaler) {
      this.$refs.treeScaler.style.transform = "";
      this.$refs.treeScaler.style.transformOrigin = "";
      this.$refs.treeScaler.style.willChange = "";
    }
  },
  methods: {
    update() {
      this.respec = player.respec;
      this.layoutType = STUDY_TREE_LAYOUT_TYPE.current;
      this.vLevel = Ra.pets.v.level;
      this.isEnslaved = Enslaved.isRunning || Date.now() - this.delayTimer < 1000;

      this.theoremAmount.copyFrom(Currency.timeTheorems);
      this.theoremGeneration.copyFrom(getTTPerSecond().times(Alpha.isRunning ? 1 : getGameSpeedupForDisplay()));
      this.totalTimeTheorems.copyFrom(Currency.timeTheorems.max);
      this.hasTTAutobuyer = Autobuyer.timeTheorem.isUnlocked;
      this.isAutobuyerOn = Autobuyer.timeTheorem.isActive;
      this.costs.am.copyFrom(TimeTheoremPurchaseType.am.cost);
      this.costs.ip.copyFrom(TimeTheoremPurchaseType.ip.cost);
      this.costs.ep.copyFrom(TimeTheoremPurchaseType.ep.cost);
      this.showST = V.spaceTheorems > 0 && (!Pelle.isDoomed || PelleDestructionUpgrade.spaceTheorems.canBeApplied);
      this.STamount = V.availableST;
      this.hasTTGen = this.theoremGeneration.gt(0);
      this.isFlipped = player.universes.current === 2;
      this.isLockedTT = player.eternities.eq(0);
      this.canBuy.am = !this.isLockedTT && TimeTheoremPurchaseType.am.currency.gte(this.costs.am);
      this.canBuy.ip = !this.isLockedTT && TimeTheoremPurchaseType.ip.currency.gte(this.costs.ip);
      this.canBuy.ep = !this.isLockedTT && TimeTheoremPurchaseType.ep.currency.gte(this.costs.ep);
    },
    toggleRespec() {
      player.respec = !player.respec;
      this.respec = player.respec;
    },
    formatAM(am) {
      return format(am) + " " + (this.isFlipped ? "正物质" : "反物质");
    },
    buyWithAM() {
      TimeTheorems.buyOne(false, "am");
    },
    formatIP(ip) {
      return format(ip) + " 无限点数";
    },
    buyWithIP() {
      TimeTheorems.buyOne(false, "ip");
    },
    formatEP(ep) {
      return format(ep, 2, 0) + " 永恒点数";
    },
    buyWithEP() {
      TimeTheorems.buyOne(false, "ep");
    },
    buyMaxTheorems() {
      TimeTheorems.buyMax(false);
    },
    ttBtnClass(type) {
      if (!this.canBuy[type]) {
        return "c-tt-buy-button c-tt-buy-button--locked c-mobile-ts-tt-btn";
      }
      return "c-tt-buy-button c-tt-buy-button--unlocked c-mobile-ts-tt-btn";
    },
    studyComponent(study) {
      switch (study.type) {
        case TIME_STUDY_TYPE.NORMAL: return NormalTimeStudy;
        case TIME_STUDY_TYPE.ETERNITY_CHALLENGE: return ECTimeStudy;
        case TIME_STUDY_TYPE.DILATION: return DilationTimeStudy;
        case TIME_STUDY_TYPE.TRIAD: return TriadTimeStudy;
      }
      throw "Unknown Time Study type";
    },
    exportStudyTree() {
      if (player.timestudy.studies.length === 0) {
        GameUI.notify.error("你不能导出空的时间研究树。");
      } else {
        copyToClipboard(GameCache.currentStudyTree.value.exportString);
        GameUI.notify.info("当前时间研究树已导出到剪贴板");
      }
    },
    centerTreeHorizontally() {
      const vp = this.$refs.treeViewport;
      if (!vp) return;
      const maxScroll = vp.scrollWidth - vp.clientWidth;
      if (maxScroll > 0) {
        vp.scrollLeft = maxScroll / 2;
      }
    },
    onSliderZoom() {
      const vp = this.$refs.treeViewport;
      if (!vp) return;
      const centerRatio = (vp.scrollLeft + vp.clientWidth / 2) / Math.max(1, vp.scrollWidth);
      this.$nextTick(() => {
        const newScrollLeft = centerRatio * vp.scrollWidth - vp.clientWidth / 2;
        vp.scrollLeft = Math.max(0, newScrollLeft);
      });
    },
    onTreeTouchStart(e) {
      const vp = this.$refs.treeViewport;
      if (!vp) return;
      if (this.dragResetTimer !== null) {
        clearTimeout(this.dragResetTimer);
        this.dragResetTimer = null;
      }
      if (e.touches.length === 2) {
        this.isPinching = true;
        this.pinchZoomUnlocked = false;
        this.pinchLastState = null;
        window.__tsDragging = true;
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        this.pinchStartDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        this.pinchStartScale = this.treeScale;
        this.pinchStartScrollLeft = vp.scrollLeft;
        this.pinchStartScrollTop = vp.scrollTop;
        const rect = vp.getBoundingClientRect();
        const midX = (t0.clientX + t1.clientX) / 2;
        const midY = (t0.clientY + t1.clientY) / 2;
        this.pinchTreeX = (vp.scrollLeft + midX - rect.left) / this.treeScale;
        this.pinchTreeY = (vp.scrollTop + midY - rect.top) / this.treeScale;
      } else if (e.touches.length === 1) {
        this.isPinching = false;
        this.pinchZoomUnlocked = false;
        window.__tsDragging = false;
        this.panStartX = e.touches[0].clientX;
        this.panStartY = e.touches[0].clientY;
      }
    },
    onTreeTouchMove(e) {
      const vp = this.$refs.treeViewport;
      if (!vp) return;
      if (e.touches.length === 2 && this.isPinching) {
        if (e.cancelable) e.preventDefault();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        const midX = (t0.clientX + t1.clientX) / 2;
        const midY = (t0.clientY + t1.clientY) / 2;
        if (!this.pinchZoomUnlocked && Math.abs(dist - this.pinchStartDist) > 8) {
          this.pinchZoomUnlocked = true;
          this.pinchStartDist = dist;
          this.pinchStartScale = this.treeScale;
          this.pinchStartScrollLeft = vp.scrollLeft;
          this.pinchStartScrollTop = vp.scrollTop;
          const rect = vp.getBoundingClientRect();
          this.pinchTreeX = (vp.scrollLeft + midX - rect.left) / this.treeScale;
          this.pinchTreeY = (vp.scrollTop + midY - rect.top) / this.treeScale;
        }
        const targetScale = this.pinchZoomUnlocked && this.pinchStartDist > 10
          ? Math.min(1.15, Math.max(0.32, this.pinchStartScale * (dist / this.pinchStartDist)))
          : this.pinchStartScale;
        this.pendingPinch = { targetScale, midX, midY };
        this.pinchLastState = { targetScale, midX, midY };
        if (this.pinchRafId === null) {
          this.pinchRafId = requestAnimationFrame(() => {
            this.pinchRafId = null;
            const pinch = this.pendingPinch;
            this.pendingPinch = null;
            const scaler = this.$refs.treeScaler;
            const viewport = this.$refs.treeViewport;
            if (!pinch || !scaler || !viewport) return;
            const rect = viewport.getBoundingClientRect();
            const k = pinch.targetScale / this.pinchStartScale;
            const tx = (pinch.midX - rect.left) + this.pinchStartScrollLeft - this.pinchTreeX * pinch.targetScale;
            const ty = (pinch.midY - rect.top) + this.pinchStartScrollTop - this.pinchTreeY * pinch.targetScale;
            scaler.style.transformOrigin = "top left";
            scaler.style.willChange = "transform";
            scaler.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${k})`;
          });
        }
      } else if (e.touches.length === 1 && !this.isPinching) {
        const dx = e.touches[0].clientX - this.panStartX;
        const dy = e.touches[0].clientY - this.panStartY;
        if (!window.__tsDragging && Math.hypot(dx, dy) > 8) {
          window.__tsDragging = true;
        }
      }
    },
    onTreeTouchEnd(e) {
      if (e.touches.length < 2 && this.isPinching) {
        const finalState = this.pinchLastState;
        this.isPinching = false;
        this.pinchZoomUnlocked = false;
        this.pendingPinch = null;
        this.pinchLastState = null;
        if (this.pinchRafId !== null) {
          cancelAnimationFrame(this.pinchRafId);
          this.pinchRafId = null;
        }
        const vp = this.$refs.treeViewport;
        const scaler = this.$refs.treeScaler;
        const clearTransformAndScroll = () => {
          if (scaler) {
            scaler.style.transform = "";
            scaler.style.transformOrigin = "";
            scaler.style.willChange = "";
          }
          if (vp && finalState) {
            const rect = vp.getBoundingClientRect();
            const maxLeft = Math.max(0, vp.scrollWidth - vp.clientWidth);
            const maxTop = Math.max(0, vp.scrollHeight - vp.clientHeight);
            const left = this.pinchTreeX * finalState.targetScale - (finalState.midX - rect.left);
            const top = this.pinchTreeY * finalState.targetScale - (finalState.midY - rect.top);
            vp.scrollLeft = Math.min(maxLeft, Math.max(0, left));
            vp.scrollTop = Math.min(maxTop, Math.max(0, top));
          }
        };
        if (finalState && finalState.targetScale !== this.treeScale) {
          this.treeScale = finalState.targetScale;
          this.$nextTick(clearTransformAndScroll);
        } else {
          clearTransformAndScroll();
        }
      }
      if (e.touches.length === 1) {
        this.panStartX = e.touches[0].clientX;
        this.panStartY = e.touches[0].clientY;
      }
      if (e.touches.length === 0) {
        this.dragResetTimer = setTimeout(() => {
          this.dragResetTimer = null;
          window.__tsDragging = false;
        }, 80);
      }
    }
  }
};
</script>

<template>
  <div class="l-time-studies-tab">
    <div class="c-mobile-ts-control-panel">
      <div class="c-mobile-ts-info">
        <div class="c-mobile-ts-info__main">
          你拥有 <span class="c-tt-amount">{{ formatTimeTheoremType(theoremAmount, 2, 0) }}</span> 时间之理。
        </div>
        <div
          v-if="showST"
          class="c-mobile-ts-info__sub"
        >
          你拥有 {{ formatInt(STamount) }} 空间之理。
        </div>
        <div
          v-if="hasTTGen"
          class="c-mobile-ts-info__rate"
        >
          {{ TTgenRateText }}
        </div>
        <div class="c-mobile-ts-info__total">
          (总计 {{ formatTimeTheoremType(totalTimeTheorems, 2, 2) }})
        </div>
      </div>

      <div class="c-mobile-ts-row-max-auto">
        <button
          class="c-tt-buy-button c-tt-buy-button--unlocked c-mobile-ts-btn-max"
          @click="buyMaxTheorems"
        >
          购买最大数量的时间之理
        </button>
        <PrimaryToggleButton
          v-if="hasTTAutobuyer"
          v-model="isAutobuyerOn"
          class="c-tt-buy-button c-tt-buy-button--unlocked c-mobile-ts-btn-auto"
          label="自动："
        />
      </div>

      <div class="c-mobile-ts-row-buy-three">
        <button
          :class="ttBtnClass('am')"
          @click="buyWithAM"
        >
          <div>购买时间之理</div>
          <div>价格：{{ isLockedTT ? "需永恒解锁" : formatAM(costs.am) }}</div>
        </button>
        <button
          :class="ttBtnClass('ip')"
          @click="buyWithIP"
        >
          <div>购买时间之理</div>
          <div>价格：{{ isLockedTT ? "需永恒解锁" : formatIP(costs.ip) }}</div>
        </button>
        <button
          :class="ttBtnClass('ep')"
          @click="buyWithEP"
        >
          <div>购买时间之理</div>
          <div>价格：{{ isLockedTT ? "需永恒解锁" : formatEP(costs.ep) }}</div>
        </button>
      </div>

      <div class="c-mobile-ts-row-respec">
        <PrimaryButton
          :class="respecClassObject"
          @click="toggleRespec"
        >
          下次永恒后重置时间研究树
        </PrimaryButton>
      </div>

      <div class="c-mobile-ts-row-actions">
        <PrimaryButton
          class="o-primary-btn--subtab-option c-mobile-ts-btn-green"
          @click="exportStudyTree"
        >
          导出时间研究树
        </PrimaryButton>
        <PrimaryButton
          class="o-primary-btn--subtab-option c-mobile-ts-btn-green"
          onclick="Modal.preferredTree.show()"
        >
          选择优先路径
        </PrimaryButton>
        <PrimaryButton
          class="o-primary-btn--subtab-option c-mobile-ts-btn-green"
          onclick="Modal.studyString.show({ id: -1 })"
        >
          导入时间研究树
        </PrimaryButton>
      </div>

      <div class="c-mobile-ts-row-presets">
        <TimeStudySaveLoadButton
          v-for="saveslot in 6"
          :key="saveslot"
          :saveslot="saveslot"
        />
      </div>

      <div class="c-mobile-ts-hint-text">
        <div>点击可加载该槽位的预设时间研究树，长按可编辑。</div>
        <div>你可以按住一个时间研究，以购买它之前的所有时间研究。</div>
        <div>单指可拖动时间研究树，双指可缩放时间研究树。</div>
      </div>

      <div class="c-mobile-ts-zoom-row">
        <span class="c-mobile-ts-zoom-label">缩放比例：</span>
        <input
          v-model.number="treeScale"
          type="range"
          min="0.32"
          max="1.15"
          step="0.01"
          class="c-mobile-ts-zoom-slider"
          @input="onSliderZoom"
        >
      </div>
    </div>

    <div
      ref="treeViewport"
      class="c-mobile-study-tree-viewport"
      @touchstart.passive="onTreeTouchStart"
      @touchmove="onTreeTouchMove"
      @touchend.passive="onTreeTouchEnd"
      @touchcancel.passive="onTreeTouchEnd"
    >
      <div
        ref="treeScaler"
        class="c-mobile-study-tree-scaler"
        :style="treeScalerStyle"
      >
        <div
          class="l-time-study-tree l-time-studies-tab__tree"
          :style="treeStyleObject"
        >
          <component
            :is="studyComponent(setup.study)"
            v-for="(setup) in studies"
            :key="setup.study.type.toString() + setup.study.id.toString()"
            :setup="setup"
          />
          <SecretTimeStudy :setup="layout.secretStudy" />
          <EnslavedTimeStudy
            v-if="isEnslaved"
            :setup="layout.enslavedStudy"
          />
          <svg
            :style="svgStyleObject"
            class="l-time-study-connection"
          >
            <TimeStudyConnection
              v-for="(setup, index) in connections"
              :key="'connection' + index"
              :setup="setup"
            />
            <HiddenTimeStudyConnection :setup="layout.secretStudyConnection" />
            <HiddenTimeStudyConnection
              v-if="isEnslaved"
              :setup="layout.enslavedStudyConnection"
              :is-enslaved="isEnslaved"
            />
          </svg>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.c-mobile-study-tree-viewport {
  contain: layout style;
}
</style>
