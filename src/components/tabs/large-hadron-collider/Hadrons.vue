<script>
import Hadron from "./Hadron";

export default {
  name: "Hadrons",
  components: {
    Hadron
  },
  data() {
    return {
      lcount: 0,
      dcount: 0,
      ecount: 0,
      initialized: false,
      isActive: true,
      isMobileViewport: false,
      sizeEpoch: 0,
      bounds: {
        x: 0,
        y: 0
      },
      isBlob: false,
    };
  },
  mounted() {
    window.addEventListener("resize", this.updateSize);
    this.$nextTick(() => {
      requestAnimationFrame(() => {
        this.updateSize();
        this.initialized = true;
        this.$nextTick(() => {
          if (typeof ResizeObserver !== "undefined" && this.$el?.nodeType === 1) {
            this._ro = new ResizeObserver(() => this.updateSize());
            this._ro.observe(this.$el);
          }
        });
      });
    });
  },
  activated() {
    this.isActive = true;
    this.updateSize();
    if (this._ro && this.$el?.nodeType === 1) {
      this._ro.observe(this.$el);
    }
  },
  deactivated() {
    this.isActive = false;
    this._ro?.disconnect();
  },
  destroyed() {
    window.removeEventListener("resize", this.updateSize);
    this._ro?.disconnect();
  },
  methods: {
    update() {
      if (!this.isActive) return;
      const mobile = window.innerWidth <= 768;
      this.isMobileViewport = mobile;
      if (mobile) {
        this.lcount = 0;
        this.dcount = 0;
        this.ecount = 0;
        return;
      }
      const maxPerType = 12;
      const hadrons = player.celestials.laitela.hadrons;
      this.lcount = Math.min(Math.floor(Math.min(hadrons.totalLight, 100) *
        Math.max(Math.log10(hadrons.light) / 2, 1)), maxPerType);
      this.dcount = Math.min(Math.floor(Math.min(hadrons.totalDark, 100) *
        Math.max(Math.log10(hadrons.dark) / 2, 1)), maxPerType);
      this.ecount = Math.min(Math.floor(Math.min(hadrons.totalExotic, 100) *
        Math.max(Math.log10(hadrons.exotic) / 2, 1)), maxPerType);
      this.isBlob = Theme.currentName() === "S11";
      if (this.bounds.x === 0 || this.bounds.y === 0) this.updateSize();
    },
    updateSize() {
      const host = (this.$el && this.$el.nodeType === 1) ? this.$el : this.$el?.parentElement;
      if (!host) return;
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      const prevY = this.bounds.y;
      if (this.bounds.x !== w || this.bounds.y !== h) {
        this.bounds.x = w;
        this.bounds.y = h;
        if (prevY > 0 && h > prevY * 1.15) {
          this.sizeEpoch++;
        }
      }
    }
  }
};
</script>

<template>
  <svg
    v-if="initialized && isActive && !isMobileViewport"
    :key="sizeEpoch"
    class="c-tachyon-particle-container"
  >
    <Hadron
      v-for="i in lcount"
      :key="i"
      :bounds="bounds"
      :is-blob="isBlob"
      :type="0"
    />
    <Hadron
      v-for="j in dcount"
      :key="j + 500"
      :bounds="bounds"
      :is-blob="isBlob"
      :type="1"
    />
    <Hadron
      v-for="k in ecount"
      :key="k + 1000"
      :bounds="bounds"
      :is-blob="isBlob"
      :type="2"
    />
  </svg>
</template>

<style scoped>
.c-tachyon-particle-container {
  contain: strict;
  pointer-events: none;
}
</style>
