<script>
import { getMobileTabMeta } from "./mobile-tab-icons";

export default {
  name: "MobileBottomNav",
  data() {
    return {
      isHidden: false,
      activeTabKey: "",
      activeSubtabKey: "",
      visibleTabs: [],
      visibleSubtabs: []
    };
  },
  computed: {
    fitAllSubtabs() {
      return this.visibleSubtabs.length <= 7;
    }
  },
  created() {
    this.on$(GAME_EVENT.TAB_CHANGED, () => this.update());
  },
  methods: {
    update() {
      this.isHidden = AutomatorData.isEditorFullscreen;
      if (this.isHidden) return;
      this.activeTabKey = ui.view.tab;
      this.activeSubtabKey = ui.view.subtab;

      const prevTabs = this.visibleTabs;
      let tabIdx = 0;
      let tabsChanged = false;
      for (const tab of Tabs.newUI) {
        if (tab.isHidden || !tab.isAvailable) continue;
        const prev = prevTabs[tabIdx++];
        if (!prev || prev.key !== tab.key || prev.name !== tab.name ||
            prev.hasNotification !== tab.hasNotification) {
          tabsChanged = true;
          break;
        }
      }
      if (tabsChanged || tabIdx !== prevTabs.length) {
        const tabsOut = [];
        const prevByKey = Object.create(null);
        for (let i = 0; i < prevTabs.length; i++) {
          prevByKey[prevTabs[i].key] = prevTabs[i];
        }
        for (const tab of Tabs.newUI) {
          if (tab.isHidden || !tab.isAvailable) continue;
          const prev = prevByKey[tab.key];
          tabsOut.push({
            key: tab.key,
            name: tab.name,
            meta: prev ? prev.meta : getMobileTabMeta(tab.key),
            hasNotification: tab.hasNotification,
            ref: tab
          });
        }
        this.visibleTabs = tabsOut;
      }

      const currentTab = Tabs.current;
      const prevSubs = this.visibleSubtabs;
      const prevSubTabKey = this._subsTabKey;
      let subIdx = 0;
      let subsChanged = prevSubTabKey !== this.activeTabKey;
      if (!subsChanged && currentTab) {
        for (const sub of currentTab.subtabs) {
          if (!sub.isAvailable) continue;
          const prev = prevSubs[subIdx++];
          if (!prev || prev.key !== sub.key || prev.name !== sub.name ||
              prev.symbol !== sub.symbol || prev.hasNotification !== sub.hasNotification) {
            subsChanged = true;
            break;
          }
        }
        if (!subsChanged && subIdx !== prevSubs.length) subsChanged = true;
      } else if (!currentTab && prevSubs.length > 0) {
        subsChanged = true;
      }
      if (subsChanged) {
        this._subsTabKey = this.activeTabKey;
        const subsOut = [];
        if (currentTab) {
          for (const sub of currentTab.subtabs) {
            if (!sub.isAvailable) continue;
            subsOut.push({
              key: sub.key,
              name: sub.name,
              symbol: sub.symbol,
              hasNotification: sub.hasNotification,
              ref: sub
            });
          }
        }
        this.visibleSubtabs = subsOut;
      }
    },
    selectTab(tabEntry) {
      tabEntry.ref.show(true);
    },
    selectSubtab(subEntry) {
      subEntry.ref.show(true);
    },
    openH2P() {
      Modal.h2p.show();
    }
  }
};
</script>

<template>
  <nav
    v-if="!isHidden"
    class="c-mobile-bottom-dock"
    aria-label="底部导航栏"
  >
    <div class="c-mobile-bottom-main">
      <button
        v-for="tab in visibleTabs"
        :key="tab.key"
        type="button"
        class="c-mobile-bottom-main__btn"
        :class="{ 'is-active': tab.key === activeTabKey }"
        :style="{ color: tab.meta.color }"
        :aria-label="tab.name"
        @click="selectTab(tab)"
      >
        <span
          class="c-mobile-bottom-main__icon"
          v-html="tab.meta.iconHtml"
        />
        <span
          v-if="tab.hasNotification"
          class="c-mobile-bottom-dot"
        />
      </button>
      <button
        type="button"
        class="c-mobile-bottom-main__btn c-mobile-bottom-main__btn--info"
        aria-label="游戏帮助"
        @click="openH2P"
      >
        <span class="c-mobile-bottom-main__icon">
          <i class="fas fa-info-circle" />
        </span>
      </button>
    </div>

    <div
      v-if="visibleSubtabs.length > 0"
      class="c-mobile-bottom-sub"
      :class="{ 'c-mobile-bottom-sub--fit': fitAllSubtabs }"
    >
      <button
        v-for="sub in visibleSubtabs"
        :key="activeTabKey + '-' + sub.key"
        type="button"
        class="c-mobile-bottom-sub__btn"
        :class="{ 'is-active': sub.key === activeSubtabKey }"
        :aria-label="sub.name"
        @click="selectSubtab(sub)"
      >
        <span
          class="c-mobile-bottom-sub__symbol"
          v-html="sub.symbol"
        />
        <span
          v-if="sub.hasNotification"
          class="c-mobile-bottom-dot"
        />
      </button>
    </div>
  </nav>
</template>

<style scoped>
.c-mobile-bottom-dock {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 100;
  background: rgba(12, 14, 20, 0.96);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: env(safe-area-inset-bottom, 0px);
  pointer-events: auto;
  box-sizing: border-box;
}

.c-mobile-bottom-main {
  display: flex;
  flex-direction: row;
  align-items: stretch;
  justify-content: flex-start;
  height: 40px;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.c-mobile-bottom-main::-webkit-scrollbar {
  display: none;
}

.c-mobile-bottom-main__btn {
  position: relative;
  flex: 1 0 10%;
  min-width: 10%;
  height: 40px;
  padding: 0 2px;
  margin: 0;
  border: none;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0.85;
}

.c-mobile-bottom-main__btn.is-active {
  opacity: 1;
}

.c-mobile-bottom-main__btn.is-active::after {
  content: "";
  position: absolute;
  left: 4px;
  right: 4px;
  bottom: 0;
  height: 2.5px;
  background: #d81b60;
}

.c-mobile-bottom-main__btn--info {
  color: #e4e4ec;
}

.c-mobile-bottom-main__icon {
  font-size: 16px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.c-mobile-bottom-main__icon >>> .c-mobile-tab-svg {
  width: 17px;
  height: 17px;
  display: block;
}

.c-mobile-bottom-main__icon >>> .c-mobile-tab-glyph {
  font-size: 18px;
  font-weight: 700;
  line-height: 1;
}

.c-mobile-bottom-sub {
  display: flex;
  flex-direction: row;
  align-items: stretch;
  height: 40px;
  background: rgba(6, 6, 9, 0.96);
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
}

.c-mobile-bottom-sub::-webkit-scrollbar {
  display: none;
}

.c-mobile-bottom-sub__btn {
  position: relative;
  flex: 0 0 48px;
  min-width: 44px;
  height: 40px;
  padding: 0 4px;
  margin: 0;
  border: none;
  background: transparent;
  color: #b4b4c0;
  font-size: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.c-mobile-bottom-sub--fit .c-mobile-bottom-sub__btn {
  flex: 1 1 0;
  min-width: 0;
}

.c-mobile-bottom-sub__btn.is-active {
  color: #ffffff;
}

.c-mobile-bottom-sub__btn.is-active::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2.5px;
  background: #d81b60;
}

.c-mobile-bottom-sub__symbol {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.c-mobile-bottom-sub__symbol >>> .o-tab-btn--cel3 {
  font-family: "Font Awesome 6 Free", "Font Awesome 5 Free", FontAwesome, sans-serif;
  font-weight: 900;
  font-style: normal;
  display: inline-block;
  transform: rotate(45deg);
}

.c-mobile-bottom-dot {
  position: absolute;
  top: 5px;
  right: 4px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #4caf50;
}
</style>
