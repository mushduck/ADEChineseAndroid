import { sha512_256 } from "js-sha512";

export const END_STATE_MARKERS = {
  // Tab zalgoification starts as soon as endState > 0
  get GAME_END() {
    if (player.endgames >= 1) return 1e308;
    return 1;
  },
  get TAB_START_HIDE() {
    if (player.endgames >= 1) return 1e308;
    return 1.5;
  },
  get INTERACTIVITY_DISABLED() {
    if (player.endgames >= 1) return 1e308;
    return 2.5;
  },
  get FADE_AWAY() {
    if (player.endgames >= 1) return 1e308;
    return 2.5;
  },
  get SAVE_DISABLED() {
    if (player.endgames >= 1) return 1e308;
    return 4;
  },
  get END_NUMBERS() {
    if (player.endgames >= 1) return 1e308;
    return 4.2;
  },
  get CREDITS_START() {
    if (player.endgames >= 1) return 1e308;
    return 4.5;
  },
  get SHOW_NEW_GAME() {
    if (player.endgames >= 1) return 1e308;
    return 15.5;
  },
  get SPECTATE_GAME() {
    if (player.endgames >= 1) return 1e308;
    return 15.9;
  },
  // The song is 4:27 and the credits increment by 1 every 20 seconds. Needs changing if the song is changed.
  get SONG_END() {
    if (player.endgames >= 1) return 1e308;
    return 17.9;
  },
  get CREDITS_END() {
    if (player.endgames >= 1) return 1e308;
    return 160;
  },
};

const LOG10_5E8 = Math.log10(5e8);
const END_STATE_DENOM = Math.log10(9e15) - LOG10_5E8;

export const GameEnd = {
  _esSign: NaN,
  _esLayer: NaN,
  _esMag: NaN,
  _esAdd: NaN,
  _esVal: 0,
  get endState() {
    if (this.removeAdditionalEnd) return this.additionalEnd;
    const am = player.celestials.pelle.records.totalEndgameAntimatter;
    const add = this.additionalEnd;
    if (am.sign === this._esSign && am.layer === this._esLayer && am.mag === this._esMag && add === this._esAdd) {
      return this._esVal;
    }
    const val = Decimal.clamp(
      Decimal.log10(am.plus(1).log10().add(1)).sub(LOG10_5E8).div(END_STATE_DENOM).add(add),
      0,
      1e300
    ).toNumber();
    this._esSign = am.sign;
    this._esLayer = am.layer;
    this._esMag = am.mag;
    this._esAdd = add;
    this._esVal = val;
    return val;
  },
  _additionalEnd: 0,
  get additionalEnd() {
    return (player.isGameEnd || this.removeAdditionalEnd) ? this._additionalEnd : 0;
  },
  set additionalEnd(x) {
    this._additionalEnd = (player.isGameEnd || this.removeAdditionalEnd) ? x : 0;
  },

  removeAdditionalEnd: false,

  creditsClosed: false,
  creditsEverClosed: false,
  creditsFastForward: false,

  gameLoop(diff) {
    if (this.removeAdditionalEnd) {
      this.creditsFastForward = false;
      this.additionalEnd -= Math.min(diff / 200, 0.5);
      if (this.additionalEnd < 4) {
        this.additionalEnd = 0;
        this.removeAdditionalEnd = false;
      }
    }
    if (!this.removeAdditionalEnd && this.endState >= END_STATE_MARKERS.GAME_END &&
        ui.$viewModel.modal.progressBar === undefined) {
      player.isGameEnd = true;
      const endState = this.endState;
      if (endState >= END_STATE_MARKERS.SONG_END) {
        this.creditsFastForward = false;
      }
      const speed = (this.creditsFastForward &&
        endState >= END_STATE_MARKERS.CREDITS_START &&
        endState < END_STATE_MARKERS.SONG_END) ? 10 : 1;
      this.additionalEnd += Math.min((diff / 1000 / 20) * speed, 0.1 * speed);
    } else if (!player.isGameEnd) {
      this.creditsFastForward = false;
    }
  }
};
