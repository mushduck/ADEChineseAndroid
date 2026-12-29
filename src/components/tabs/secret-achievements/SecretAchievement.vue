<script>
export default {
  name: "SecretAchievement",
  props: {
    achievement: {
      type: Object,
      required: true
    }
  },
  data() {
    return {
      isUnlocked: false,
      isMouseOver: false,
      showUnlockState: false,
      showHintText: false
    };
  },
  computed: {
    id() {
      return this.achievement.id;
    },
    config() {
      return this.achievement.config;
    },
    styleObject() {
      if (!this.isUnlocked) return undefined;
      const x = ((this.achievement.column - 1) / 7) * 100;
      const y = ((this.achievement.row - 1) / 3) * 100;
      return {
        "background-position": `${x}% ${y}%`
      };
    },
    classObject() {
      return {
        "o-achievement": true,
        "o-achievement--hidden": !this.isUnlocked,
        "o-achievement--unlocked": this.isUnlocked,
        "o-achievement--secret": true
      };
    },
    indicatorIconClass() {
      return this.isUnlocked ? "fas fa-check" : "fas fa-times";
    },
    indicatorClassObject() {
      return {
        "o-achievement__indicator": true,
        "o-achievement__indicator--locked": !this.isUnlocked
      };
    },
  },
  beforeDestroy() {
    clearTimeout(this.mouseOverInterval);
  },
  methods: {
    update() {
      this.isUnlocked = this.achievement.isUnlocked;
      this.showUnlockState = player.options.showHintText.achievementUnlockStates;
      this.showHintText = player.options.showHintText.achievements || ui.view.shiftDown;
    },
    onMouseEnter() {
      clearTimeout(this.mouseOverInterval);
      this.isMouseOver = true;
    },
    onMouseLeave() {
      this.mouseOverInterval = setTimeout(() => this.isMouseOver = false, 300);
    },
    onClick() {
      if (this.id === 11) {
        SecretAchievement(11).unlock();
      }
    }
  }
};
</script>

<template>
  <div
    :class="classObject"
    :style="styleObject"
    @click="onClick"
    @mouseenter="onMouseEnter"
    @mouseleave="onMouseLeave"
  >
    <span
      v-if="showHintText"
      class="o-hint-text l-hint-text--achievement"
    >
      S{{ id }}
    </span>
    <div
      v-if="isMouseOver"
      class="o-achievement__tooltip"
    >
      <div class="o-achievement__tooltip__name">
        {{ config.name }} (S{{ id }})
      </div>
      <div
        v-if="isUnlocked"
        class="o-achievement__tooltip__description"
      >
        {{ config.description }}
      </div>
    </div>
    <i
      v-if="showUnlockState"
      :class="[indicatorClassObject, indicatorIconClass]"
    />
  </div>
</template>
