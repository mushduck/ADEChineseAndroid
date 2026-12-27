export const Effects = {
  /**
   * @param effectSources
   * @return {Number}
   */
  sum() {
    let result = 0;
    for (let i = 0; i < arguments.length; i++) {
      const src = arguments[i];
      if (src !== null && src !== undefined && src.canBeApplied) result += src.effectValue;
    }
    return result;
  },
  /**
   * @param effectSources
   * @return {Number}
   */
  product() {
    let result = 1;
    for (let i = 0; i < arguments.length; i++) {
      const src = arguments[i];
      if (src !== null && src !== undefined && src.canBeApplied) result *= src.effectValue;
    }
    return result;
  },
  /**
   * @param {Number} defaultValue
   * @param effectSources
   * @return {Number}
   */
  last(defaultValue, ...effectSources) {
    let result = defaultValue;
    let foundLast = false;
    const reversedSources = effectSources
      .filter(s => s !== null && s !== undefined)
      .reverse();
    const reducer = v => {
      result = v;
      foundLast = true;
    };
    for (const effectSource of reversedSources) {
      effectSource.applyEffect(reducer);
      if (foundLast) break;
    }
    return result;
  },
  /**
   * @param {Number} defaultValue
   * @param effectSources
   * @return {Number}
   */
  max(defaultValue) {
    let result = defaultValue;
    for (let i = 1; i < arguments.length; i++) {
      const src = arguments[i];
      if (src !== null && src !== undefined && src.canBeApplied) {
        const v = src.effectValue;
        if (v > result) result = v;
      }
    }
    return result;
  },
  /**
   * @param {Number} defaultValue
   * @param effectSources
   * @return {Number}
   */
  min(defaultValue) {
    let result = defaultValue;
    for (let i = 1; i < arguments.length; i++) {
      const src = arguments[i];
      if (src !== null && src !== undefined && src.canBeApplied) {
        const v = src.effectValue;
        if (v < result) result = v;
      }
    }
    return result;
  },
  decimalProduct() {
    let num = 1;
    let dec = null;
    for (let i = 0; i < arguments.length; i++) {
      const src = arguments[i];
      if (src !== null && src !== undefined && src.canBeApplied) {
        const v = src.effectValue;
        if (typeof v === "number") {
          if (v === 1) continue;
          const next = num * v;
          if (next !== 0 && Number.isFinite(next) && Math.abs(next) < 1e150 && Math.abs(next) > 1e-150) {
            num = next;
          } else {
            dec = dec === null ? new Decimal(num).times(v) : dec.times(num).times(v);
            num = 1;
          }
        } else {
          if (v.layer === 0 && v.mag === 1 && v.sign === 1) continue;
          dec = dec === null ? v : dec.times(v);
        }
      }
    }
    return dec === null ? num : (num === 1 ? dec : dec.times(num));
  },
  mulFactor(acc, val) {
    if (val === 1 || (typeof val !== "number" && val.layer === 0 && val.mag === 1 && val.sign === 1)) return acc;
    if (acc === 1 || (typeof acc !== "number" && acc.layer === 0 && acc.mag === 1 && acc.sign === 1)) return val;
    if (typeof acc === "number" && typeof val === "number") {
      const prod = acc * val;
      if (Number.isFinite(prod) && (prod === 0 || (Math.abs(prod) < 1e150 && Math.abs(prod) > 1e-150))) return prod;
    }
    return Decimal.times(acc, val);
  },
  applyPow(mult, exp) {
    if (typeof exp === "number") return exp === 1 ? mult : mult.pow(exp);
    return (exp.layer === 0 && exp.mag === 1 && exp.sign === 1) ? mult : mult.pow(exp);
  }
};

/**
 * @returns {Decimal}
 */
Decimal.prototype.plusEffectOf = function(effectSource) {
  if (effectSource && effectSource.canBeApplied) {
    const v = effectSource.effectValue;
    if (v === 0 || (typeof v !== "number" && v.sign === 0)) return this;
    return this.plus(v);
  }
  return this;
};

/**
 * @returns {Decimal}
 */
Decimal.prototype.plusEffectsOf = function() {
  // eslint-disable-next-line consistent-this
  let result = this;
  for (let i = 0; i < arguments.length; i++) {
    const src = arguments[i];
    if (src !== null && src !== undefined && src.canBeApplied) {
      const v = src.effectValue;
      if (v === 0 || (typeof v !== "number" && v.sign === 0)) continue;
      result = result.plus(v);
    }
  }
  return result;
};

/**
 * @returns {Decimal}
 */
Decimal.prototype.minusEffectOf = function(effectSource) {
  if (effectSource && effectSource.canBeApplied) {
    const v = effectSource.effectValue;
    if (v === 0 || (typeof v !== "number" && v.sign === 0)) return this;
    return this.minus(v);
  }
  return this;
};

/**
 * @returns {Decimal}
 */
Decimal.prototype.minusEffectsOf = function() {
  // eslint-disable-next-line consistent-this
  let result = this;
  for (let i = 0; i < arguments.length; i++) {
    const src = arguments[i];
    if (src !== null && src !== undefined && src.canBeApplied) {
      const v = src.effectValue;
      if (v === 0 || (typeof v !== "number" && v.sign === 0)) continue;
      result = result.minus(v);
    }
  }
  return result;
};

/**
 * @returns {Decimal}
 */
Decimal.prototype.timesEffectOf = function(effectSource) {
  if (effectSource && effectSource.canBeApplied) {
    const v = effectSource.effectValue;
    if (v === 1 || (typeof v !== "number" && v.layer === 0 && v.mag === 1 && v.sign === 1)) return this;
    return this.times(v);
  }
  return this;
};

/**
 * @returns {Decimal}
 */
Decimal.prototype.timesEffectsOf = function() {
  // eslint-disable-next-line consistent-this
  let result = this;
  let numAcc = 1;
  for (let i = 0; i < arguments.length; i++) {
    const src = arguments[i];
    if (src !== null && src !== undefined && src.canBeApplied) {
      const v = src.effectValue;
      if (typeof v === "number") {
        if (v === 1) continue;
        const next = numAcc * v;
        if (next !== 0 && Number.isFinite(next) && Math.abs(next) < 1e150 && Math.abs(next) > 1e-150) {
          numAcc = next;
        } else {
          if (numAcc !== 1) {
            result = result.times(numAcc);
            numAcc = 1;
          }
          result = result.times(v);
        }
      } else {
        if (v.layer === 0 && v.mag === 1 && v.sign === 1) continue;
        result = result.times(v);
      }
    }
  }
  return numAcc === 1 ? result : result.times(numAcc);
};

/**
 * @returns {Decimal}
 */
Decimal.prototype.dividedByEffectOf = function(effectSource) {
  if (effectSource && effectSource.canBeApplied) {
    const v = effectSource.effectValue;
    if (v === 1 || (typeof v !== "number" && v.layer === 0 && v.mag === 1 && v.sign === 1)) return this;
    return this.dividedBy(v);
  }
  return this;
};

/**
 * @returns {Decimal}
 */
Decimal.prototype.dividedByEffectsOf = function() {
  // eslint-disable-next-line consistent-this
  let result = this;
  for (let i = 0; i < arguments.length; i++) {
    const src = arguments[i];
    if (src !== null && src !== undefined && src.canBeApplied) {
      const v = src.effectValue;
      if (v === 1 || (typeof v !== "number" && v.layer === 0 && v.mag === 1 && v.sign === 1)) continue;
      result = result.dividedBy(v);
    }
  }
  return result;
};

/**
 * @returns {Decimal}
 */
Decimal.prototype.powEffectOf = function(effectSource) {
  if (effectSource && effectSource.canBeApplied) {
    const v = effectSource.effectValue;
    if (v === 1 || (typeof v !== "number" && v.layer === 0 && v.mag === 1 && v.sign === 1)) return this;
    return this.pow(v);
  }
  return this;
};

/**
 * @returns {Decimal}
 */
Decimal.prototype.powEffectsOf = function() {
  // eslint-disable-next-line consistent-this
  let result = this;
  if (result.sign <= 0) {
    for (let i = 0; i < arguments.length; i++) {
      const src = arguments[i];
      if (src !== null && src !== undefined && src.canBeApplied) {
        const v = src.effectValue;
        if (v === 1 || (typeof v !== "number" && v.layer === 0 && v.mag === 1 && v.sign === 1)) continue;
        result = result.pow(v);
      }
    }
    return result;
  }
  let numExp = 1;
  let decExp = null;
  for (let i = 0; i < arguments.length; i++) {
    const src = arguments[i];
    if (src !== null && src !== undefined && src.canBeApplied) {
      const v = src.effectValue;
      if (typeof v === "number") {
        if (v === 1) continue;
        if (v <= 0 || !Number.isFinite(v)) {
          const combined = decExp === null ? numExp : (numExp === 1 ? decExp : decExp.times(numExp));
          if (combined !== 1) result = result.pow(combined);
          numExp = 1;
          decExp = null;
          result = result.pow(v);
        } else {
          const next = numExp * v;
          if (Number.isFinite(next) && next < 1e150 && next > 1e-150) {
            numExp = next;
          } else {
            decExp = decExp === null ? new Decimal(numExp).times(v) : decExp.times(numExp).times(v);
            numExp = 1;
          }
        }
      } else {
        if (v.layer === 0 && v.mag === 1 && v.sign === 1) continue;
        if (v.sign <= 0 || !Decimal.isFinite(v)) {
          const combined = decExp === null ? numExp : (numExp === 1 ? decExp : decExp.times(numExp));
          if (combined !== 1) result = result.pow(combined);
          numExp = 1;
          decExp = null;
          result = result.pow(v);
        } else {
          decExp = decExp === null ? v : decExp.times(v);
        }
      }
    }
  }
  if (decExp !== null) {
    const totalExp = numExp === 1 ? decExp : decExp.times(numExp);
    return (totalExp.layer === 0 && totalExp.mag === 1 && totalExp.sign === 1) ? result : result.pow(totalExp);
  }
  return numExp === 1 ? result : result.pow(numExp);
};

function applyEffectsOf(effectSources, applyFn) {
  for (const effectSource of effectSources) {
    if (effectSource !== null && effectSource !== undefined) effectSource.applyEffect(applyFn);
  }
}
