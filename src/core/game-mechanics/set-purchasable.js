import { PurchasableMechanicState } from "./puchasable";

/**
 * @abstract
 */
export class SetPurchasableMechanicState extends PurchasableMechanicState {
  /**
   * @abstract
   */
  get set() { throw new NotImplementedError(); }

  get isBought() {
    const set = this.set;
    const size = set.size;
    const tick = Lazy._tickCounter;
    if (this._bTick === tick && this._bSet === set && this._bSize === size) {
      return this._bVal;
    }
    const val = set.has(this.id);
    this._bTick = tick;
    this._bSet = set;
    this._bSize = size;
    this._bVal = val;
    return val;
  }

  set isBought(value) {
    const set = this.set;
    if (value) {
      set.add(this.id);
    } else {
      set.delete(this.id);
    }
    this._bTick = Lazy._tickCounter;
    this._bSet = set;
    this._bSize = set.size;
    this._bVal = Boolean(value);
  }
}
