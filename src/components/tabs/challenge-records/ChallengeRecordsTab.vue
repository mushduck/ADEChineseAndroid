<script>
import ChallengeRecordsList from "./ChallengeRecordsList";

export default {
  name: "ChallengeRecordsTab",
  components: {
    ChallengeRecordsList
  },
  data() {
    return {
      infinityChallengesUnlocked: false,
      normalChallenges: Array.range(0, 11).map(() => new Decimal(0)),
      infinityChallenges: Array.range(0, 8).map(() => new Decimal(0))
    };
  },
  methods: {
    update() {
      this.infinityChallengesUnlocked = PlayerProgress.infinityChallengeCompleted() ||
        PlayerProgress.eternityUnlocked();
      const normalTimes = player.challenge.normal.bestTimes;
      for (let i = 0; i < 11; i++) {
        this.normalChallenges[i].copyFrom(normalTimes[i]);
      }
      if (this.infinityChallengesUnlocked) {
        const infTimes = player.challenge.infinity.bestTimes;
        for (let i = 0; i < 8; i++) {
          this.infinityChallenges[i].copyFrom(infTimes[i]);
        }
      }
    }
  }
};
</script>

<template>
  <div class="l-challenge-records-tab c-stats-tab">
    <ChallengeRecordsList
      :start="2"
      :times="normalChallenges"
      name="普通挑战"
    />
    <ChallengeRecordsList
      v-if="infinityChallengesUnlocked"
      :start="1"
      :times="infinityChallenges"
      name="无限挑战"
      class="l-challenge-records-tab__infinity_challenges"
    />
  </div>
</template>
