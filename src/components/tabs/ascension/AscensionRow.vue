<script>
export default {
  name: "AscensionRow",
  props: {
    getAscension: {
      type: Function,
      required: true
    }
  },
  data() {
    return {
      isUnlocked: false
    };
  },
  computed: {
    gradientColors() {
      return ["#b67f33", "#b341e0", "#2196f3", "#df5050", "#4980cc", "#00bcd4", "#8051ec", "#1256a3", "#673ab7"];
    },
    ascensionStyle() {
      return {
        position: "relative",
        "font-size": "3rem",
        "font-weight": "bold",
        color: this.gradientColors[this.config.id],
      };
    },
    ascension() {
      return this.getAscension();
    },
    config() {
      return this.ascension.config;
    },
    description() {
      return `${this.config.description()}`;
    },
    id() {
      return `${this.config.id + 1}`;
    },
    name() {
      return `${this.config.name}`;
    }
  },
  methods: {
    update() {
      this.isUnlocked = this.ascension.isUnlocked;
    }
  }
};
</script>

<template>
  <div
    v-if="isUnlocked"
    class="l-ascension-row"
  >
    <div
      :style="ascensionStyle"
    >
      扬升 {{ id }}:
      {{ name }}
      <br>
      效果：{{ description }}。
    </div>
  </div>
</template>

<style scoped>
.l-ascension-row {
  contain: layout style paint;
}
</style>
