(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // node_modules/decimal.js-light/decimal.js
  var require_decimal = __commonJS({
    "node_modules/decimal.js-light/decimal.js"(exports, module) {
      /*! decimal.js-light v2.5.1 https://github.com/MikeMcl/decimal.js-light/LICENCE */
      (function(globalScope) {
        "use strict";
        var MAX_DIGITS = 1e9, Decimal2 = {
          // These values must be integers within the stated ranges (inclusive).
          // Most of these values can be changed during run-time using `Decimal.config`.
          // The maximum number of significant digits of the result of a calculation or base conversion.
          // E.g. `Decimal.config({ precision: 20 });`
          precision: 20,
          // 1 to MAX_DIGITS
          // The rounding mode used by default by `toInteger`, `toDecimalPlaces`, `toExponential`,
          // `toFixed`, `toPrecision` and `toSignificantDigits`.
          //
          // ROUND_UP         0 Away from zero.
          // ROUND_DOWN       1 Towards zero.
          // ROUND_CEIL       2 Towards +Infinity.
          // ROUND_FLOOR      3 Towards -Infinity.
          // ROUND_HALF_UP    4 Towards nearest neighbour. If equidistant, up.
          // ROUND_HALF_DOWN  5 Towards nearest neighbour. If equidistant, down.
          // ROUND_HALF_EVEN  6 Towards nearest neighbour. If equidistant, towards even neighbour.
          // ROUND_HALF_CEIL  7 Towards nearest neighbour. If equidistant, towards +Infinity.
          // ROUND_HALF_FLOOR 8 Towards nearest neighbour. If equidistant, towards -Infinity.
          //
          // E.g.
          // `Decimal.rounding = 4;`
          // `Decimal.rounding = Decimal.ROUND_HALF_UP;`
          rounding: 4,
          // 0 to 8
          // The exponent value at and beneath which `toString` returns exponential notation.
          // JavaScript numbers: -7
          toExpNeg: -7,
          // 0 to -MAX_E
          // The exponent value at and above which `toString` returns exponential notation.
          // JavaScript numbers: 21
          toExpPos: 21,
          // 0 to MAX_E
          // The natural logarithm of 10.
          // 115 digits
          LN10: "2.302585092994045684017991454684364207601101488628772976033327900967572609677352480235997205089598298341967784042286"
        }, external = true, decimalError = "[DecimalError] ", invalidArgument = decimalError + "Invalid argument: ", exponentOutOfRange = decimalError + "Exponent out of range: ", mathfloor = Math.floor, mathpow = Math.pow, isDecimal = /^(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i, ONE, BASE = 1e7, LOG_BASE = 7, MAX_SAFE_INTEGER = 9007199254740991, MAX_E = mathfloor(MAX_SAFE_INTEGER / LOG_BASE), P = {};
        P.absoluteValue = P.abs = function() {
          var x = new this.constructor(this);
          if (x.s) x.s = 1;
          return x;
        };
        P.comparedTo = P.cmp = function(y) {
          var i2, j, xdL, ydL, x = this;
          y = new x.constructor(y);
          if (x.s !== y.s) return x.s || -y.s;
          if (x.e !== y.e) return x.e > y.e ^ x.s < 0 ? 1 : -1;
          xdL = x.d.length;
          ydL = y.d.length;
          for (i2 = 0, j = xdL < ydL ? xdL : ydL; i2 < j; ++i2) {
            if (x.d[i2] !== y.d[i2]) return x.d[i2] > y.d[i2] ^ x.s < 0 ? 1 : -1;
          }
          return xdL === ydL ? 0 : xdL > ydL ^ x.s < 0 ? 1 : -1;
        };
        P.decimalPlaces = P.dp = function() {
          var x = this, w = x.d.length - 1, dp = (w - x.e) * LOG_BASE;
          w = x.d[w];
          if (w) for (; w % 10 == 0; w /= 10) dp--;
          return dp < 0 ? 0 : dp;
        };
        P.dividedBy = P.div = function(y) {
          return divide(this, new this.constructor(y));
        };
        P.dividedToIntegerBy = P.idiv = function(y) {
          var x = this, Ctor = x.constructor;
          return round(divide(x, new Ctor(y), 0, 1), Ctor.precision);
        };
        P.equals = P.eq = function(y) {
          return !this.cmp(y);
        };
        P.exponent = function() {
          return getBase10Exponent(this);
        };
        P.greaterThan = P.gt = function(y) {
          return this.cmp(y) > 0;
        };
        P.greaterThanOrEqualTo = P.gte = function(y) {
          return this.cmp(y) >= 0;
        };
        P.isInteger = P.isint = function() {
          return this.e > this.d.length - 2;
        };
        P.isNegative = P.isneg = function() {
          return this.s < 0;
        };
        P.isPositive = P.ispos = function() {
          return this.s > 0;
        };
        P.isZero = function() {
          return this.s === 0;
        };
        P.lessThan = P.lt = function(y) {
          return this.cmp(y) < 0;
        };
        P.lessThanOrEqualTo = P.lte = function(y) {
          return this.cmp(y) < 1;
        };
        P.logarithm = P.log = function(base) {
          var r, x = this, Ctor = x.constructor, pr = Ctor.precision, wpr = pr + 5;
          if (base === void 0) {
            base = new Ctor(10);
          } else {
            base = new Ctor(base);
            if (base.s < 1 || base.eq(ONE)) throw Error(decimalError + "NaN");
          }
          if (x.s < 1) throw Error(decimalError + (x.s ? "NaN" : "-Infinity"));
          if (x.eq(ONE)) return new Ctor(0);
          external = false;
          r = divide(ln(x, wpr), ln(base, wpr), wpr);
          external = true;
          return round(r, pr);
        };
        P.minus = P.sub = function(y) {
          var x = this;
          y = new x.constructor(y);
          return x.s == y.s ? subtract(x, y) : add2(x, (y.s = -y.s, y));
        };
        P.modulo = P.mod = function(y) {
          var q, x = this, Ctor = x.constructor, pr = Ctor.precision;
          y = new Ctor(y);
          if (!y.s) throw Error(decimalError + "NaN");
          if (!x.s) return round(new Ctor(x), pr);
          external = false;
          q = divide(x, y, 0, 1).times(y);
          external = true;
          return x.minus(q);
        };
        P.naturalExponential = P.exp = function() {
          return exp(this);
        };
        P.naturalLogarithm = P.ln = function() {
          return ln(this);
        };
        P.negated = P.neg = function() {
          var x = new this.constructor(this);
          x.s = -x.s || 0;
          return x;
        };
        P.plus = P.add = function(y) {
          var x = this;
          y = new x.constructor(y);
          return x.s == y.s ? add2(x, y) : subtract(x, (y.s = -y.s, y));
        };
        P.precision = P.sd = function(z) {
          var e, sd, w, x = this;
          if (z !== void 0 && z !== !!z && z !== 1 && z !== 0) throw Error(invalidArgument + z);
          e = getBase10Exponent(x) + 1;
          w = x.d.length - 1;
          sd = w * LOG_BASE + 1;
          w = x.d[w];
          if (w) {
            for (; w % 10 == 0; w /= 10) sd--;
            for (w = x.d[0]; w >= 10; w /= 10) sd++;
          }
          return z && e > sd ? e : sd;
        };
        P.squareRoot = P.sqrt = function() {
          var e, n, pr, r, s, t3, wpr, x = this, Ctor = x.constructor;
          if (x.s < 1) {
            if (!x.s) return new Ctor(0);
            throw Error(decimalError + "NaN");
          }
          e = getBase10Exponent(x);
          external = false;
          s = Math.sqrt(+x);
          if (s == 0 || s == 1 / 0) {
            n = digitsToString(x.d);
            if ((n.length + e) % 2 == 0) n += "0";
            s = Math.sqrt(n);
            e = mathfloor((e + 1) / 2) - (e < 0 || e % 2);
            if (s == 1 / 0) {
              n = "5e" + e;
            } else {
              n = s.toExponential();
              n = n.slice(0, n.indexOf("e") + 1) + e;
            }
            r = new Ctor(n);
          } else {
            r = new Ctor(s.toString());
          }
          pr = Ctor.precision;
          s = wpr = pr + 3;
          for (; ; ) {
            t3 = r;
            r = t3.plus(divide(x, t3, wpr + 2)).times(0.5);
            if (digitsToString(t3.d).slice(0, wpr) === (n = digitsToString(r.d)).slice(0, wpr)) {
              n = n.slice(wpr - 3, wpr + 1);
              if (s == wpr && n == "4999") {
                round(t3, pr + 1, 0);
                if (t3.times(t3).eq(x)) {
                  r = t3;
                  break;
                }
              } else if (n != "9999") {
                break;
              }
              wpr += 4;
            }
          }
          external = true;
          return round(r, pr);
        };
        P.times = P.mul = function(y) {
          var carry, e, i2, k, r, rL, t3, xdL, ydL, x = this, Ctor = x.constructor, xd = x.d, yd = (y = new Ctor(y)).d;
          if (!x.s || !y.s) return new Ctor(0);
          y.s *= x.s;
          e = x.e + y.e;
          xdL = xd.length;
          ydL = yd.length;
          if (xdL < ydL) {
            r = xd;
            xd = yd;
            yd = r;
            rL = xdL;
            xdL = ydL;
            ydL = rL;
          }
          r = [];
          rL = xdL + ydL;
          for (i2 = rL; i2--; ) r.push(0);
          for (i2 = ydL; --i2 >= 0; ) {
            carry = 0;
            for (k = xdL + i2; k > i2; ) {
              t3 = r[k] + yd[i2] * xd[k - i2 - 1] + carry;
              r[k--] = t3 % BASE | 0;
              carry = t3 / BASE | 0;
            }
            r[k] = (r[k] + carry) % BASE | 0;
          }
          for (; !r[--rL]; ) r.pop();
          if (carry) ++e;
          else r.shift();
          y.d = r;
          y.e = e;
          return external ? round(y, Ctor.precision) : y;
        };
        P.toDecimalPlaces = P.todp = function(dp, rm) {
          var x = this, Ctor = x.constructor;
          x = new Ctor(x);
          if (dp === void 0) return x;
          checkInt32(dp, 0, MAX_DIGITS);
          if (rm === void 0) rm = Ctor.rounding;
          else checkInt32(rm, 0, 8);
          return round(x, dp + getBase10Exponent(x) + 1, rm);
        };
        P.toExponential = function(dp, rm) {
          var str, x = this, Ctor = x.constructor;
          if (dp === void 0) {
            str = toString(x, true);
          } else {
            checkInt32(dp, 0, MAX_DIGITS);
            if (rm === void 0) rm = Ctor.rounding;
            else checkInt32(rm, 0, 8);
            x = round(new Ctor(x), dp + 1, rm);
            str = toString(x, true, dp + 1);
          }
          return str;
        };
        P.toFixed = function(dp, rm) {
          var str, y, x = this, Ctor = x.constructor;
          if (dp === void 0) return toString(x);
          checkInt32(dp, 0, MAX_DIGITS);
          if (rm === void 0) rm = Ctor.rounding;
          else checkInt32(rm, 0, 8);
          y = round(new Ctor(x), dp + getBase10Exponent(x) + 1, rm);
          str = toString(y.abs(), false, dp + getBase10Exponent(y) + 1);
          return x.isneg() && !x.isZero() ? "-" + str : str;
        };
        P.toInteger = P.toint = function() {
          var x = this, Ctor = x.constructor;
          return round(new Ctor(x), getBase10Exponent(x) + 1, Ctor.rounding);
        };
        P.toNumber = function() {
          return +this;
        };
        P.toPower = P.pow = function(y) {
          var e, k, pr, r, sign, yIsInt, x = this, Ctor = x.constructor, guard = 12, yn = +(y = new Ctor(y));
          if (!y.s) return new Ctor(ONE);
          x = new Ctor(x);
          if (!x.s) {
            if (y.s < 1) throw Error(decimalError + "Infinity");
            return x;
          }
          if (x.eq(ONE)) return x;
          pr = Ctor.precision;
          if (y.eq(ONE)) return round(x, pr);
          e = y.e;
          k = y.d.length - 1;
          yIsInt = e >= k;
          sign = x.s;
          if (!yIsInt) {
            if (sign < 0) throw Error(decimalError + "NaN");
          } else if ((k = yn < 0 ? -yn : yn) <= MAX_SAFE_INTEGER) {
            r = new Ctor(ONE);
            e = Math.ceil(pr / LOG_BASE + 4);
            external = false;
            for (; ; ) {
              if (k % 2) {
                r = r.times(x);
                truncate(r.d, e);
              }
              k = mathfloor(k / 2);
              if (k === 0) break;
              x = x.times(x);
              truncate(x.d, e);
            }
            external = true;
            return y.s < 0 ? new Ctor(ONE).div(r) : round(r, pr);
          }
          sign = sign < 0 && y.d[Math.max(e, k)] & 1 ? -1 : 1;
          x.s = 1;
          external = false;
          r = y.times(ln(x, pr + guard));
          external = true;
          r = exp(r);
          r.s = sign;
          return r;
        };
        P.toPrecision = function(sd, rm) {
          var e, str, x = this, Ctor = x.constructor;
          if (sd === void 0) {
            e = getBase10Exponent(x);
            str = toString(x, e <= Ctor.toExpNeg || e >= Ctor.toExpPos);
          } else {
            checkInt32(sd, 1, MAX_DIGITS);
            if (rm === void 0) rm = Ctor.rounding;
            else checkInt32(rm, 0, 8);
            x = round(new Ctor(x), sd, rm);
            e = getBase10Exponent(x);
            str = toString(x, sd <= e || e <= Ctor.toExpNeg, sd);
          }
          return str;
        };
        P.toSignificantDigits = P.tosd = function(sd, rm) {
          var x = this, Ctor = x.constructor;
          if (sd === void 0) {
            sd = Ctor.precision;
            rm = Ctor.rounding;
          } else {
            checkInt32(sd, 1, MAX_DIGITS);
            if (rm === void 0) rm = Ctor.rounding;
            else checkInt32(rm, 0, 8);
          }
          return round(new Ctor(x), sd, rm);
        };
        P.toString = P.valueOf = P.val = P.toJSON = function() {
          var x = this, e = getBase10Exponent(x), Ctor = x.constructor;
          return toString(x, e <= Ctor.toExpNeg || e >= Ctor.toExpPos);
        };
        function add2(x, y) {
          var carry, d, e, i2, k, len, xd, yd, Ctor = x.constructor, pr = Ctor.precision;
          if (!x.s || !y.s) {
            if (!y.s) y = new Ctor(x);
            return external ? round(y, pr) : y;
          }
          xd = x.d;
          yd = y.d;
          k = x.e;
          e = y.e;
          xd = xd.slice();
          i2 = k - e;
          if (i2) {
            if (i2 < 0) {
              d = xd;
              i2 = -i2;
              len = yd.length;
            } else {
              d = yd;
              e = k;
              len = xd.length;
            }
            k = Math.ceil(pr / LOG_BASE);
            len = k > len ? k + 1 : len + 1;
            if (i2 > len) {
              i2 = len;
              d.length = 1;
            }
            d.reverse();
            for (; i2--; ) d.push(0);
            d.reverse();
          }
          len = xd.length;
          i2 = yd.length;
          if (len - i2 < 0) {
            i2 = len;
            d = yd;
            yd = xd;
            xd = d;
          }
          for (carry = 0; i2; ) {
            carry = (xd[--i2] = xd[i2] + yd[i2] + carry) / BASE | 0;
            xd[i2] %= BASE;
          }
          if (carry) {
            xd.unshift(carry);
            ++e;
          }
          for (len = xd.length; xd[--len] == 0; ) xd.pop();
          y.d = xd;
          y.e = e;
          return external ? round(y, pr) : y;
        }
        __name(add2, "add");
        function checkInt32(i2, min, max) {
          if (i2 !== ~~i2 || i2 < min || i2 > max) {
            throw Error(invalidArgument + i2);
          }
        }
        __name(checkInt32, "checkInt32");
        function digitsToString(d) {
          var i2, k, ws, indexOfLastWord = d.length - 1, str = "", w = d[0];
          if (indexOfLastWord > 0) {
            str += w;
            for (i2 = 1; i2 < indexOfLastWord; i2++) {
              ws = d[i2] + "";
              k = LOG_BASE - ws.length;
              if (k) str += getZeroString(k);
              str += ws;
            }
            w = d[i2];
            ws = w + "";
            k = LOG_BASE - ws.length;
            if (k) str += getZeroString(k);
          } else if (w === 0) {
            return "0";
          }
          for (; w % 10 === 0; ) w /= 10;
          return str + w;
        }
        __name(digitsToString, "digitsToString");
        var divide = /* @__PURE__ */ (function() {
          function multiplyInteger(x, k) {
            var temp, carry = 0, i2 = x.length;
            for (x = x.slice(); i2--; ) {
              temp = x[i2] * k + carry;
              x[i2] = temp % BASE | 0;
              carry = temp / BASE | 0;
            }
            if (carry) x.unshift(carry);
            return x;
          }
          __name(multiplyInteger, "multiplyInteger");
          function compare2(a, b, aL, bL) {
            var i2, r;
            if (aL != bL) {
              r = aL > bL ? 1 : -1;
            } else {
              for (i2 = r = 0; i2 < aL; i2++) {
                if (a[i2] != b[i2]) {
                  r = a[i2] > b[i2] ? 1 : -1;
                  break;
                }
              }
            }
            return r;
          }
          __name(compare2, "compare");
          function subtract2(a, b, aL) {
            var i2 = 0;
            for (; aL--; ) {
              a[aL] -= i2;
              i2 = a[aL] < b[aL] ? 1 : 0;
              a[aL] = i2 * BASE + a[aL] - b[aL];
            }
            for (; !a[0] && a.length > 1; ) a.shift();
          }
          __name(subtract2, "subtract");
          return function(x, y, pr, dp) {
            var cmp, e, i2, k, prod, prodL, q, qd, rem, remL, rem0, sd, t3, xi, xL, yd0, yL, yz, Ctor = x.constructor, sign = x.s == y.s ? 1 : -1, xd = x.d, yd = y.d;
            if (!x.s) return new Ctor(x);
            if (!y.s) throw Error(decimalError + "Division by zero");
            e = x.e - y.e;
            yL = yd.length;
            xL = xd.length;
            q = new Ctor(sign);
            qd = q.d = [];
            for (i2 = 0; yd[i2] == (xd[i2] || 0); ) ++i2;
            if (yd[i2] > (xd[i2] || 0)) --e;
            if (pr == null) {
              sd = pr = Ctor.precision;
            } else if (dp) {
              sd = pr + (getBase10Exponent(x) - getBase10Exponent(y)) + 1;
            } else {
              sd = pr;
            }
            if (sd < 0) return new Ctor(0);
            sd = sd / LOG_BASE + 2 | 0;
            i2 = 0;
            if (yL == 1) {
              k = 0;
              yd = yd[0];
              sd++;
              for (; (i2 < xL || k) && sd--; i2++) {
                t3 = k * BASE + (xd[i2] || 0);
                qd[i2] = t3 / yd | 0;
                k = t3 % yd | 0;
              }
            } else {
              k = BASE / (yd[0] + 1) | 0;
              if (k > 1) {
                yd = multiplyInteger(yd, k);
                xd = multiplyInteger(xd, k);
                yL = yd.length;
                xL = xd.length;
              }
              xi = yL;
              rem = xd.slice(0, yL);
              remL = rem.length;
              for (; remL < yL; ) rem[remL++] = 0;
              yz = yd.slice();
              yz.unshift(0);
              yd0 = yd[0];
              if (yd[1] >= BASE / 2) ++yd0;
              do {
                k = 0;
                cmp = compare2(yd, rem, yL, remL);
                if (cmp < 0) {
                  rem0 = rem[0];
                  if (yL != remL) rem0 = rem0 * BASE + (rem[1] || 0);
                  k = rem0 / yd0 | 0;
                  if (k > 1) {
                    if (k >= BASE) k = BASE - 1;
                    prod = multiplyInteger(yd, k);
                    prodL = prod.length;
                    remL = rem.length;
                    cmp = compare2(prod, rem, prodL, remL);
                    if (cmp == 1) {
                      k--;
                      subtract2(prod, yL < prodL ? yz : yd, prodL);
                    }
                  } else {
                    if (k == 0) cmp = k = 1;
                    prod = yd.slice();
                  }
                  prodL = prod.length;
                  if (prodL < remL) prod.unshift(0);
                  subtract2(rem, prod, remL);
                  if (cmp == -1) {
                    remL = rem.length;
                    cmp = compare2(yd, rem, yL, remL);
                    if (cmp < 1) {
                      k++;
                      subtract2(rem, yL < remL ? yz : yd, remL);
                    }
                  }
                  remL = rem.length;
                } else if (cmp === 0) {
                  k++;
                  rem = [0];
                }
                qd[i2++] = k;
                if (cmp && rem[0]) {
                  rem[remL++] = xd[xi] || 0;
                } else {
                  rem = [xd[xi]];
                  remL = 1;
                }
              } while ((xi++ < xL || rem[0] !== void 0) && sd--);
            }
            if (!qd[0]) qd.shift();
            q.e = e;
            return round(q, dp ? pr + getBase10Exponent(q) + 1 : pr);
          };
        })();
        function exp(x, sd) {
          var denominator, guard, pow, sum, t3, wpr, i2 = 0, k = 0, Ctor = x.constructor, pr = Ctor.precision;
          if (getBase10Exponent(x) > 16) throw Error(exponentOutOfRange + getBase10Exponent(x));
          if (!x.s) return new Ctor(ONE);
          if (sd == null) {
            external = false;
            wpr = pr;
          } else {
            wpr = sd;
          }
          t3 = new Ctor(0.03125);
          while (x.abs().gte(0.1)) {
            x = x.times(t3);
            k += 5;
          }
          guard = Math.log(mathpow(2, k)) / Math.LN10 * 2 + 5 | 0;
          wpr += guard;
          denominator = pow = sum = new Ctor(ONE);
          Ctor.precision = wpr;
          for (; ; ) {
            pow = round(pow.times(x), wpr);
            denominator = denominator.times(++i2);
            t3 = sum.plus(divide(pow, denominator, wpr));
            if (digitsToString(t3.d).slice(0, wpr) === digitsToString(sum.d).slice(0, wpr)) {
              while (k--) sum = round(sum.times(sum), wpr);
              Ctor.precision = pr;
              return sd == null ? (external = true, round(sum, pr)) : sum;
            }
            sum = t3;
          }
        }
        __name(exp, "exp");
        function getBase10Exponent(x) {
          var e = x.e * LOG_BASE, w = x.d[0];
          for (; w >= 10; w /= 10) e++;
          return e;
        }
        __name(getBase10Exponent, "getBase10Exponent");
        function getLn10(Ctor, sd, pr) {
          if (sd > Ctor.LN10.sd()) {
            external = true;
            if (pr) Ctor.precision = pr;
            throw Error(decimalError + "LN10 precision limit exceeded");
          }
          return round(new Ctor(Ctor.LN10), sd);
        }
        __name(getLn10, "getLn10");
        function getZeroString(k) {
          var zs = "";
          for (; k--; ) zs += "0";
          return zs;
        }
        __name(getZeroString, "getZeroString");
        function ln(y, sd) {
          var c, c0, denominator, e, numerator, sum, t3, wpr, x2, n = 1, guard = 10, x = y, xd = x.d, Ctor = x.constructor, pr = Ctor.precision;
          if (x.s < 1) throw Error(decimalError + (x.s ? "NaN" : "-Infinity"));
          if (x.eq(ONE)) return new Ctor(0);
          if (sd == null) {
            external = false;
            wpr = pr;
          } else {
            wpr = sd;
          }
          if (x.eq(10)) {
            if (sd == null) external = true;
            return getLn10(Ctor, wpr);
          }
          wpr += guard;
          Ctor.precision = wpr;
          c = digitsToString(xd);
          c0 = c.charAt(0);
          e = getBase10Exponent(x);
          if (Math.abs(e) < 15e14) {
            while (c0 < 7 && c0 != 1 || c0 == 1 && c.charAt(1) > 3) {
              x = x.times(y);
              c = digitsToString(x.d);
              c0 = c.charAt(0);
              n++;
            }
            e = getBase10Exponent(x);
            if (c0 > 1) {
              x = new Ctor("0." + c);
              e++;
            } else {
              x = new Ctor(c0 + "." + c.slice(1));
            }
          } else {
            t3 = getLn10(Ctor, wpr + 2, pr).times(e + "");
            x = ln(new Ctor(c0 + "." + c.slice(1)), wpr - guard).plus(t3);
            Ctor.precision = pr;
            return sd == null ? (external = true, round(x, pr)) : x;
          }
          sum = numerator = x = divide(x.minus(ONE), x.plus(ONE), wpr);
          x2 = round(x.times(x), wpr);
          denominator = 3;
          for (; ; ) {
            numerator = round(numerator.times(x2), wpr);
            t3 = sum.plus(divide(numerator, new Ctor(denominator), wpr));
            if (digitsToString(t3.d).slice(0, wpr) === digitsToString(sum.d).slice(0, wpr)) {
              sum = sum.times(2);
              if (e !== 0) sum = sum.plus(getLn10(Ctor, wpr + 2, pr).times(e + ""));
              sum = divide(sum, new Ctor(n), wpr);
              Ctor.precision = pr;
              return sd == null ? (external = true, round(sum, pr)) : sum;
            }
            sum = t3;
            denominator += 2;
          }
        }
        __name(ln, "ln");
        function parseDecimal(x, str) {
          var e, i2, len;
          if ((e = str.indexOf(".")) > -1) str = str.replace(".", "");
          if ((i2 = str.search(/e/i)) > 0) {
            if (e < 0) e = i2;
            e += +str.slice(i2 + 1);
            str = str.substring(0, i2);
          } else if (e < 0) {
            e = str.length;
          }
          for (i2 = 0; str.charCodeAt(i2) === 48; ) ++i2;
          for (len = str.length; str.charCodeAt(len - 1) === 48; ) --len;
          str = str.slice(i2, len);
          if (str) {
            len -= i2;
            e = e - i2 - 1;
            x.e = mathfloor(e / LOG_BASE);
            x.d = [];
            i2 = (e + 1) % LOG_BASE;
            if (e < 0) i2 += LOG_BASE;
            if (i2 < len) {
              if (i2) x.d.push(+str.slice(0, i2));
              for (len -= LOG_BASE; i2 < len; ) x.d.push(+str.slice(i2, i2 += LOG_BASE));
              str = str.slice(i2);
              i2 = LOG_BASE - str.length;
            } else {
              i2 -= len;
            }
            for (; i2--; ) str += "0";
            x.d.push(+str);
            if (external && (x.e > MAX_E || x.e < -MAX_E)) throw Error(exponentOutOfRange + e);
          } else {
            x.s = 0;
            x.e = 0;
            x.d = [0];
          }
          return x;
        }
        __name(parseDecimal, "parseDecimal");
        function round(x, sd, rm) {
          var i2, j, k, n, rd, doRound, w, xdi, xd = x.d;
          for (n = 1, k = xd[0]; k >= 10; k /= 10) n++;
          i2 = sd - n;
          if (i2 < 0) {
            i2 += LOG_BASE;
            j = sd;
            w = xd[xdi = 0];
          } else {
            xdi = Math.ceil((i2 + 1) / LOG_BASE);
            k = xd.length;
            if (xdi >= k) return x;
            w = k = xd[xdi];
            for (n = 1; k >= 10; k /= 10) n++;
            i2 %= LOG_BASE;
            j = i2 - LOG_BASE + n;
          }
          if (rm !== void 0) {
            k = mathpow(10, n - j - 1);
            rd = w / k % 10 | 0;
            doRound = sd < 0 || xd[xdi + 1] !== void 0 || w % k;
            doRound = rm < 4 ? (rd || doRound) && (rm == 0 || rm == (x.s < 0 ? 3 : 2)) : rd > 5 || rd == 5 && (rm == 4 || doRound || rm == 6 && // Check whether the digit to the left of the rounding digit is odd.
            (i2 > 0 ? j > 0 ? w / mathpow(10, n - j) : 0 : xd[xdi - 1]) % 10 & 1 || rm == (x.s < 0 ? 8 : 7));
          }
          if (sd < 1 || !xd[0]) {
            if (doRound) {
              k = getBase10Exponent(x);
              xd.length = 1;
              sd = sd - k - 1;
              xd[0] = mathpow(10, (LOG_BASE - sd % LOG_BASE) % LOG_BASE);
              x.e = mathfloor(-sd / LOG_BASE) || 0;
            } else {
              xd.length = 1;
              xd[0] = x.e = x.s = 0;
            }
            return x;
          }
          if (i2 == 0) {
            xd.length = xdi;
            k = 1;
            xdi--;
          } else {
            xd.length = xdi + 1;
            k = mathpow(10, LOG_BASE - i2);
            xd[xdi] = j > 0 ? (w / mathpow(10, n - j) % mathpow(10, j) | 0) * k : 0;
          }
          if (doRound) {
            for (; ; ) {
              if (xdi == 0) {
                if ((xd[0] += k) == BASE) {
                  xd[0] = 1;
                  ++x.e;
                }
                break;
              } else {
                xd[xdi] += k;
                if (xd[xdi] != BASE) break;
                xd[xdi--] = 0;
                k = 1;
              }
            }
          }
          for (i2 = xd.length; xd[--i2] === 0; ) xd.pop();
          if (external && (x.e > MAX_E || x.e < -MAX_E)) {
            throw Error(exponentOutOfRange + getBase10Exponent(x));
          }
          return x;
        }
        __name(round, "round");
        function subtract(x, y) {
          var d, e, i2, j, k, len, xd, xe, xLTy, yd, Ctor = x.constructor, pr = Ctor.precision;
          if (!x.s || !y.s) {
            if (y.s) y.s = -y.s;
            else y = new Ctor(x);
            return external ? round(y, pr) : y;
          }
          xd = x.d;
          yd = y.d;
          e = y.e;
          xe = x.e;
          xd = xd.slice();
          k = xe - e;
          if (k) {
            xLTy = k < 0;
            if (xLTy) {
              d = xd;
              k = -k;
              len = yd.length;
            } else {
              d = yd;
              e = xe;
              len = xd.length;
            }
            i2 = Math.max(Math.ceil(pr / LOG_BASE), len) + 2;
            if (k > i2) {
              k = i2;
              d.length = 1;
            }
            d.reverse();
            for (i2 = k; i2--; ) d.push(0);
            d.reverse();
          } else {
            i2 = xd.length;
            len = yd.length;
            xLTy = i2 < len;
            if (xLTy) len = i2;
            for (i2 = 0; i2 < len; i2++) {
              if (xd[i2] != yd[i2]) {
                xLTy = xd[i2] < yd[i2];
                break;
              }
            }
            k = 0;
          }
          if (xLTy) {
            d = xd;
            xd = yd;
            yd = d;
            y.s = -y.s;
          }
          len = xd.length;
          for (i2 = yd.length - len; i2 > 0; --i2) xd[len++] = 0;
          for (i2 = yd.length; i2 > k; ) {
            if (xd[--i2] < yd[i2]) {
              for (j = i2; j && xd[--j] === 0; ) xd[j] = BASE - 1;
              --xd[j];
              xd[i2] += BASE;
            }
            xd[i2] -= yd[i2];
          }
          for (; xd[--len] === 0; ) xd.pop();
          for (; xd[0] === 0; xd.shift()) --e;
          if (!xd[0]) return new Ctor(0);
          y.d = xd;
          y.e = e;
          return external ? round(y, pr) : y;
        }
        __name(subtract, "subtract");
        function toString(x, isExp, sd) {
          var k, e = getBase10Exponent(x), str = digitsToString(x.d), len = str.length;
          if (isExp) {
            if (sd && (k = sd - len) > 0) {
              str = str.charAt(0) + "." + str.slice(1) + getZeroString(k);
            } else if (len > 1) {
              str = str.charAt(0) + "." + str.slice(1);
            }
            str = str + (e < 0 ? "e" : "e+") + e;
          } else if (e < 0) {
            str = "0." + getZeroString(-e - 1) + str;
            if (sd && (k = sd - len) > 0) str += getZeroString(k);
          } else if (e >= len) {
            str += getZeroString(e + 1 - len);
            if (sd && (k = sd - e - 1) > 0) str = str + "." + getZeroString(k);
          } else {
            if ((k = e + 1) < len) str = str.slice(0, k) + "." + str.slice(k);
            if (sd && (k = sd - len) > 0) {
              if (e + 1 === len) str += ".";
              str += getZeroString(k);
            }
          }
          return x.s < 0 ? "-" + str : str;
        }
        __name(toString, "toString");
        function truncate(arr, len) {
          if (arr.length > len) {
            arr.length = len;
            return true;
          }
        }
        __name(truncate, "truncate");
        function clone(obj) {
          var i2, p, ps;
          function Decimal3(value) {
            var x = this;
            if (!(x instanceof Decimal3)) return new Decimal3(value);
            x.constructor = Decimal3;
            if (value instanceof Decimal3) {
              x.s = value.s;
              x.e = value.e;
              x.d = (value = value.d) ? value.slice() : value;
              return;
            }
            if (typeof value === "number") {
              if (value * 0 !== 0) {
                throw Error(invalidArgument + value);
              }
              if (value > 0) {
                x.s = 1;
              } else if (value < 0) {
                value = -value;
                x.s = -1;
              } else {
                x.s = 0;
                x.e = 0;
                x.d = [0];
                return;
              }
              if (value === ~~value && value < 1e7) {
                x.e = 0;
                x.d = [value];
                return;
              }
              return parseDecimal(x, value.toString());
            } else if (typeof value !== "string") {
              throw Error(invalidArgument + value);
            }
            if (value.charCodeAt(0) === 45) {
              value = value.slice(1);
              x.s = -1;
            } else {
              x.s = 1;
            }
            if (isDecimal.test(value)) parseDecimal(x, value);
            else throw Error(invalidArgument + value);
          }
          __name(Decimal3, "Decimal");
          Decimal3.prototype = P;
          Decimal3.ROUND_UP = 0;
          Decimal3.ROUND_DOWN = 1;
          Decimal3.ROUND_CEIL = 2;
          Decimal3.ROUND_FLOOR = 3;
          Decimal3.ROUND_HALF_UP = 4;
          Decimal3.ROUND_HALF_DOWN = 5;
          Decimal3.ROUND_HALF_EVEN = 6;
          Decimal3.ROUND_HALF_CEIL = 7;
          Decimal3.ROUND_HALF_FLOOR = 8;
          Decimal3.clone = clone;
          Decimal3.config = Decimal3.set = config;
          if (obj === void 0) obj = {};
          if (obj) {
            ps = ["precision", "rounding", "toExpNeg", "toExpPos", "LN10"];
            for (i2 = 0; i2 < ps.length; ) if (!obj.hasOwnProperty(p = ps[i2++])) obj[p] = this[p];
          }
          Decimal3.config(obj);
          return Decimal3;
        }
        __name(clone, "clone");
        function config(obj) {
          if (!obj || typeof obj !== "object") {
            throw Error(decimalError + "Object expected");
          }
          var i2, p, v, ps = [
            "precision",
            1,
            MAX_DIGITS,
            "rounding",
            0,
            8,
            "toExpNeg",
            -1 / 0,
            0,
            "toExpPos",
            0,
            1 / 0
          ];
          for (i2 = 0; i2 < ps.length; i2 += 3) {
            if ((v = obj[p = ps[i2]]) !== void 0) {
              if (mathfloor(v) === v && v >= ps[i2 + 1] && v <= ps[i2 + 2]) this[p] = v;
              else throw Error(invalidArgument + p + ": " + v);
            }
          }
          if ((v = obj[p = "LN10"]) !== void 0) {
            if (v == Math.LN10) this[p] = new this(v);
            else throw Error(invalidArgument + p + ": " + v);
          }
          return this;
        }
        __name(config, "config");
        Decimal2 = clone(Decimal2);
        Decimal2["default"] = Decimal2.Decimal = Decimal2;
        ONE = new Decimal2(1);
        if (typeof define == "function" && define.amd) {
          define(function() {
            return Decimal2;
          });
        } else if (typeof module != "undefined" && module.exports) {
          module.exports = Decimal2;
        } else {
          if (!globalScope) {
            globalScope = typeof self != "undefined" && self && self.self == self ? self : Function("return this")();
          }
          globalScope.Decimal = Decimal2;
        }
      })(exports);
    }
  });

  // node_modules/papaparse/papaparse.min.js
  var require_papaparse_min = __commonJS({
    "node_modules/papaparse/papaparse.min.js"(exports, module) {
      /* @license
      Papa Parse
      v5.7.2
      https://github.com/mholt/PapaParse
      License: MIT
      */
      ((e, t3) => {
        "function" == typeof define && define.amd ? define([], t3) : "object" == typeof module && "undefined" != typeof exports ? module.exports = t3() : e.Papa = t3();
      })(exports, /* @__PURE__ */ __name(function r() {
        var n = "undefined" != typeof self ? self : "undefined" != typeof window ? window : void 0 !== n ? n : {};
        var s = !n.document && !!n.postMessage, a = n.IS_PAPA_WORKER || false, o = {}, h = 0, w = {};
        function q(e) {
          return 65279 === e.charCodeAt(0) ? e.slice(1) : e;
        }
        __name(q, "q");
        function u(e) {
          this._handle = null, this._finished = false, this._completed = false, this._halted = false, this._input = null, this._baseIndex = 0, this._partialLine = "", this._rowCount = 0, this._start = 0, this._nextChunk = null, this.isFirstChunk = true, this._completeResults = { data: [], errors: [], meta: {} }, function(e2) {
            var t3 = E(e2);
            t3.chunkSize = parseInt(t3.chunkSize), e2.step || e2.chunk || (t3.chunkSize = null);
            this._handle = new i2(t3), (this._handle.streamer = this)._config = t3;
          }.call(this, e), this.parseChunk = function(t3, e2) {
            var i3 = parseInt(this._config.skipFirstNLines) || 0;
            if (this.isFirstChunk && 0 < i3) {
              let e3 = this._config.newline;
              e3 || (r2 = this._config.quoteChar || '"', e3 = this._handle.guessLineEndings(t3, r2)), t3 = [...t3.split(e3).slice(i3)].join(e3);
            }
            this.isFirstChunk && U(this._config.beforeFirstChunk) && void 0 !== (r2 = this._config.beforeFirstChunk(t3)) && (t3 = r2), this.isFirstChunk = false, this._halted = false;
            var i3 = this._partialLine + t3, r2 = (this._partialLine = "", this._handle.parse(i3, this._baseIndex, !this._finished));
            if (!this._handle.paused() && !this._handle.aborted()) {
              t3 = r2.meta.cursor, i3 = (this._finished || (this._partialLine = i3.substring(t3 - this._baseIndex), this._baseIndex = t3), r2 && r2.data && (this._rowCount += r2.data.length), this._finished || this._config.preview && this._rowCount >= this._config.preview);
              if (a) n.postMessage({ results: r2, workerId: w.WORKER_ID, finished: i3 });
              else if (U(this._config.chunk) && !e2) {
                if (this._config.chunk(r2, this._handle), this._handle.paused() || this._handle.aborted()) return void (this._halted = true);
                this._completeResults = r2 = void 0;
              }
              return this._config.step || this._config.chunk || (this._completeResults.data = this._completeResults.data.concat(r2.data), this._completeResults.errors = this._completeResults.errors.concat(r2.errors), this._completeResults.meta = r2.meta), this._completed || !i3 || !U(this._config.complete) || r2 && r2.meta.aborted || (this._config.complete(this._completeResults, this._input), this._completed = true), i3 || r2 && r2.meta.paused || this._nextChunk(), r2;
            }
            this._halted = true;
          }, this._sendError = function(e2) {
            U(this._config.error) ? this._config.error(e2) : a && this._config.error && n.postMessage({ workerId: w.WORKER_ID, error: e2, finished: false });
          };
        }
        __name(u, "u");
        function d(e) {
          var r2;
          (e = e || {}).chunkSize || (e.chunkSize = w.RemoteChunkSize), u.call(this, e), this._nextChunk = s ? function() {
            this._readChunk(), this._chunkLoaded();
          } : function() {
            this._readChunk();
          }, this.stream = function(e2) {
            this._input = e2, this._nextChunk();
          }, this._readChunk = function() {
            if (this._finished) this._chunkLoaded();
            else {
              if (r2 = new XMLHttpRequest(), this._config.withCredentials && (r2.withCredentials = this._config.withCredentials), s || (r2.onload = m(this._chunkLoaded, this), r2.onerror = m(this._chunkError, this)), r2.ontimeout = m(this._chunkTimeout, this), r2.open(this._config.downloadRequestBody ? "POST" : "GET", this._input, !s), this._config.downloadTimeout && !s && (r2.timeout = this._config.downloadTimeout), this._config.downloadRequestHeaders) {
                var e2, t3 = this._config.downloadRequestHeaders;
                for (e2 in t3) r2.setRequestHeader(e2, t3[e2]);
              }
              var i3;
              this._config.chunkSize && (i3 = this._start + this._config.chunkSize - 1, r2.setRequestHeader("Range", "bytes=" + this._start + "-" + i3));
              try {
                r2.send(this._config.downloadRequestBody);
              } catch (e3) {
                this._chunkError(e3.message);
              }
              s && 0 === r2.status && this._chunkError();
            }
          }, this._chunkLoaded = function() {
            4 === r2.readyState && (r2.status < 200 || 400 <= r2.status ? this._chunkError() : (this._start += this._config.chunkSize || r2.responseText.length, this._finished = !this._config.chunkSize || this._start >= ((e2) => null !== (e2 = e2.getResponseHeader("Content-Range")) ? parseInt(e2.substring(e2.lastIndexOf("/") + 1)) : -1)(r2), this.parseChunk(r2.responseText)));
          }, this._chunkError = function(e2) {
            e2 = r2.statusText || e2;
            this._sendError(new Error(e2));
          }, this._chunkTimeout = function() {
            this._chunkError("Request timed out after " + this._config.downloadTimeout + "ms");
          };
        }
        __name(d, "d");
        function l(e) {
          (e = e || {}).chunkSize || (e.chunkSize = w.LocalChunkSize), u.call(this, e);
          var i3, r2, n2 = "undefined" != typeof FileReader;
          this.stream = function(e2) {
            this._input = e2, r2 = e2.slice || e2.webkitSlice || e2.mozSlice, n2 ? ((i3 = new FileReader()).onload = m(this._chunkLoaded, this), i3.onerror = m(this._chunkError, this)) : i3 = new FileReaderSync(), this._nextChunk();
          }, this._nextChunk = function() {
            this._finished || this._config.preview && !(this._rowCount < this._config.preview) || this._readChunk();
          }, this._readChunk = function() {
            var e2 = this._input, t3 = (this._config.chunkSize && (t3 = Math.min(this._start + this._config.chunkSize, this._input.size), e2 = r2.call(e2, this._start, t3)), i3.readAsText(e2, this._config.encoding));
            n2 || this._chunkLoaded({ target: { result: t3 } });
          }, this._chunkLoaded = function(e2) {
            this._start += this._config.chunkSize, this._finished = !this._config.chunkSize || this._start >= this._input.size, this.parseChunk(e2.target.result);
          }, this._chunkError = function() {
            this._sendError(i3.error);
          };
        }
        __name(l, "l");
        function f(e) {
          var i3;
          u.call(this, e = e || {}), this.stream = function(e2) {
            return i3 = e2, this._nextChunk();
          }, this._nextChunk = function() {
            var e2, t3;
            if (!this._finished) return e2 = this._config.chunkSize, i3 = e2 ? (t3 = i3.substring(0, e2), i3.substring(e2)) : (t3 = i3, ""), this._finished = !i3, this.parseChunk(t3);
          };
        }
        __name(f, "f");
        function c(e) {
          u.call(this, e = e || {});
          var t3 = [], i3 = true, r2 = false;
          this.pause = function() {
            u.prototype.pause.apply(this, arguments), this._input.pause();
          }, this.resume = function() {
            u.prototype.resume.apply(this, arguments), this._input.resume();
          }, this.stream = function(e2) {
            this._input = e2, this._input.on("data", this._streamData), this._input.on("end", this._streamEnd), this._input.on("error", this._streamError);
          }, this._checkIsFinished = function() {
            r2 && 1 === t3.length && (this._finished = true);
          }, this._nextChunk = function() {
            this._checkIsFinished(), t3.length ? this.parseChunk(t3.shift()) : i3 = true;
          }, this._streamData = m(function(e2) {
            try {
              t3.push("string" == typeof e2 ? e2 : e2.toString(this._config.encoding)), i3 && (i3 = false, this._checkIsFinished(), this.parseChunk(t3.shift()));
            } catch (e3) {
              this._streamError(e3);
            }
          }, this), this._streamError = m(function(e2) {
            this._streamCleanUp(), this._sendError(e2);
          }, this), this._streamEnd = m(function() {
            this._streamCleanUp(), r2 = true, this._streamData("");
          }, this), this._streamCleanUp = m(function() {
            this._input.removeListener("data", this._streamData), this._input.removeListener("end", this._streamEnd), this._input.removeListener("error", this._streamError);
          }, this);
        }
        __name(c, "c");
        function i2(m2) {
          var n2, s2, a2, t3, o2 = Math.pow(2, 53), h2 = -o2, u2 = /^\s*-?(\d+\.?|\.\d+|\d+\.\d+)([eE][-+]?\d+)?\s*$/, d2 = /^((\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d:[0-5]\d\.\d+([+-][0-2]\d:[0-5]\d|Z))|(\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d:[0-5]\d([+-][0-2]\d:[0-5]\d|Z))|(\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d([+-][0-2]\d:[0-5]\d|Z)))$/, i3 = this, r2 = 0, l2 = 0, f2 = false, e = false, c2 = [], p2 = { data: [], errors: [], meta: {} };
          function y(e2) {
            return "greedy" === m2.skipEmptyLines ? "" === e2.join("").trim() : 1 === e2.length && 0 === e2[0].length;
          }
          __name(y, "y");
          function _2() {
            if (p2 && a2 && (k("Delimiter", "UndetectableDelimiter", "Unable to auto-detect delimiting character; defaulted to '" + w.DefaultDelimiter + "'"), a2 = false), m2.skipEmptyLines && (p2.data = p2.data.filter(function(e3) {
              return !y(e3);
            })), g2()) {
              let t5 = function(e3) {
                c2.push(e3);
              };
              var t4 = t5;
              __name(t5, "t");
              if (p2) if (Array.isArray(p2.data[0])) {
                for (var e2 = 0; g2() && e2 < p2.data.length; e2++) p2.data[e2].forEach(t5);
                p2.data.splice(0, 1);
              } else p2.data.forEach(t5);
            }
            function i4(e3, t5) {
              for (var i5 = m2.header ? {} : [], r4 = 0; r4 < e3.length; r4++) {
                var n3 = r4, s3 = e3[r4], s3 = ((e4, t6) => ((e5) => (m2.dynamicTypingFunction && void 0 === m2.dynamicTyping[e5] && (m2.dynamicTyping[e5] = m2.dynamicTypingFunction(e5)), true === (m2.dynamicTyping[e5] || m2.dynamicTyping)))(e4) ? "true" === t6 || "TRUE" === t6 || "false" !== t6 && "FALSE" !== t6 && (((e5) => {
                  if (u2.test(e5)) {
                    e5 = parseFloat(e5);
                    if (h2 < e5 && e5 < o2) return 1;
                  }
                })(t6) ? parseFloat(t6) : d2.test(t6) ? new Date(t6) : "" === t6 ? null : t6) : t6)(n3 = m2.header ? r4 >= c2.length ? "__parsed_extra" : c2[r4] : n3, s3 = m2.transform ? m2.transform(s3, n3) : s3);
                "__parsed_extra" === n3 ? (i5[n3] = i5[n3] || [], i5[n3].push(s3)) : i5[n3] = s3;
              }
              return m2.header && (r4 > c2.length ? k("FieldMismatch", "TooManyFields", "Too many fields: expected " + c2.length + " fields but parsed " + r4, l2 + t5) : r4 < c2.length && k("FieldMismatch", "TooFewFields", "Too few fields: expected " + c2.length + " fields but parsed " + r4, l2 + t5)), i5;
            }
            __name(i4, "i");
            var r3;
            p2 && (m2.header || m2.dynamicTyping || m2.transform) && (r3 = 1, !p2.data.length || Array.isArray(p2.data[0]) ? (p2.data = p2.data.map(i4), r3 = p2.data.length) : p2.data = i4(p2.data, 0), m2.header && p2.meta && (p2.meta.fields = c2), l2 += r3);
          }
          __name(_2, "_");
          function g2() {
            return m2.header && 0 === c2.length;
          }
          __name(g2, "g");
          function k(e2, t4, i4, r3) {
            e2 = { type: e2, code: t4, message: i4 };
            void 0 !== r3 && (e2.row = r3), p2.errors.push(e2);
          }
          __name(k, "k");
          U(m2.step) && (t3 = m2.step, m2.step = function(e2) {
            p2 = e2, g2() ? _2() : (_2(), 0 !== p2.data.length && (r2 += e2.data.length, m2.preview && r2 > m2.preview ? s2.abort() : (p2.data = p2.data[0], t3(p2, i3))));
          }), this.parse = function(e2, t4, i4) {
            var r3 = m2.quoteChar || '"', r3 = (m2.newline || (m2.newline = this.guessLineEndings(e2, r3)), a2 = false, m2.delimiter ? U(m2.delimiter) && (m2.delimiter = m2.delimiter(e2), p2.meta.delimiter = m2.delimiter) : ((r3 = ((e3, t5, i5, r4, n3) => {
              var s3, a3, o3, h3;
              n3 = n3 || [",", "	", "|", ";", w.RECORD_SEP, w.UNIT_SEP];
              for (var u3 = 0; u3 < n3.length; u3++) {
                for (var d3, l3 = n3[u3], f3 = 0, c3 = 0, p3 = 0, _3 = (o3 = void 0, new b({ comments: r4, delimiter: l3, newline: t5, preview: 10 }).parse(e3)), g3 = 0; g3 < _3.data.length; g3++) i5 && y(_3.data[g3]) ? p3++ : (d3 = _3.data[g3].length, c3 += d3, void 0 === o3 ? o3 = d3 : 0 < d3 && (f3 += Math.abs(d3 - o3), o3 = d3));
                0 < _3.data.length && (c3 /= _3.data.length - p3), 1.99 < c3 && (void 0 === a3 || f3 < a3 || f3 === a3 && h3 < c3) && (a3 = f3, s3 = l3, h3 = c3);
              }
              return { successful: !!(m2.delimiter = s3), bestDelimiter: s3 };
            })(e2, m2.newline, m2.skipEmptyLines, m2.comments, m2.delimitersToGuess)).successful ? m2.delimiter = r3.bestDelimiter : (a2 = true, m2.delimiter = w.DefaultDelimiter), p2.meta.delimiter = m2.delimiter), E(m2));
            return r3.header = g2(), m2.preview && m2.header && r3.preview++, n2 = e2, s2 = new b(r3), p2 = s2.parse(n2, t4, i4), _2(), f2 ? { meta: { paused: true } } : p2 || { meta: { paused: false } };
          }, this.paused = function() {
            return f2;
          }, this.pause = function() {
            f2 = true, s2.abort(), n2 = U(m2.chunk) ? "" : n2.substring(s2.getCharIndex());
          }, this.resume = function() {
            i3.streamer._halted ? (f2 = false, i3.streamer.parseChunk(n2, true)) : setTimeout(i3.resume, 3);
          }, this.aborted = function() {
            return e;
          }, this.abort = function() {
            e = true, s2.abort(), p2.meta.aborted = true, U(m2.complete) && m2.complete(p2), n2 = "";
          }, this.guessLineEndings = function(e2, t4) {
            e2 = e2.substring(0, 1048576);
            var t4 = new RegExp(P(t4) + "([^]*?)" + P(t4), "gm"), i4 = (e2 = e2.replace(t4, "")).split("\r"), t4 = e2.split("\n"), e2 = 1 < t4.length && t4[0].length < i4[0].length;
            if (1 === i4.length || e2) return "\n";
            for (var r3 = 0, n3 = 0; n3 < i4.length; n3++) "\n" === i4[n3][0] && r3++;
            return r3 >= i4.length / 2 ? "\r\n" : "\r";
          };
        }
        __name(i2, "i");
        function P(e) {
          return e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        }
        __name(P, "P");
        function b(C) {
          var S = (C = C || {}).delimiter, O = C.newline, x = C.comments, T = C.step, I = C.preview, A = C.fastMode, D = null, L = false, F = null == C.quoteChar ? '"' : C.quoteChar, z = F;
          if (void 0 !== C.escapeChar && (z = C.escapeChar), ("string" != typeof S || "" === S || -1 < w.BAD_DELIMITERS.indexOf(S)) && (S = ","), x === S) throw new Error("Comment character same as delimiter");
          true === x ? x = "#" : ("string" != typeof x || -1 < w.BAD_DELIMITERS.indexOf(x)) && (x = false), "\n" !== O && "\r" !== O && "\r\n" !== O && (O = "\n");
          var M = 0, j = false;
          this.parse = function(i3, t3, r2) {
            if ("string" != typeof i3) throw new Error("Input must be a string");
            var n2 = i3.length, e = S.length, s2 = O.length, a2 = x.length, o2 = U(T), h2 = [], u2 = [], d2 = [], l2 = M = 0;
            if (!i3) return v();
            if (A || false !== A && -1 === i3.indexOf(F)) {
              for (var f2 = i3.split(O), c2 = 0; c2 < f2.length; c2++) {
                if (d2 = f2[c2], M += d2.length, c2 !== f2.length - 1) M += O.length;
                else if (r2) return v();
                if (!x || d2.substring(0, a2) !== x) {
                  if (o2) {
                    if (h2 = [], k(d2.split(S)), R(), j) return v();
                  } else k(d2.split(S));
                  if (I && I <= c2) return h2 = h2.slice(0, I), v(true);
                }
              }
              return v();
            }
            for (var p2 = i3.indexOf(S, M), _2 = i3.indexOf(O, M), g2 = new RegExp(P(z) + P(F), "g"), m2 = i3.indexOf(F, M); ; ) if (i3[M] === F) for (m2 = M, M++; ; ) {
              if (-1 === (m2 = i3.indexOf(F, m2 + 1))) return r2 || u2.push({ type: "Quotes", code: "MissingQuotes", message: "Quoted field unterminated", row: h2.length, index: M }), b2();
              if (m2 === n2 - 1) return b2(i3.substring(M, m2).replace(g2, F));
              if (F === z && i3[m2 + 1] === z) m2++;
              else if (F === z || 0 === m2 || i3[m2 - 1] !== z) {
                -1 !== p2 && p2 < m2 + 1 && (p2 = i3.indexOf(S, m2 + 1));
                var y = w2(-1 === (_2 = -1 !== _2 && _2 < m2 + 1 ? i3.indexOf(O, m2 + 1) : _2) ? p2 : Math.min(p2, _2));
                if (i3.substr(m2 + 1 + y, e) === S) {
                  d2.push(i3.substring(M, m2).replace(g2, F)), i3[M = m2 + 1 + y + e] !== F && (m2 = i3.indexOf(F, M)), -1 !== p2 && p2 < M && (p2 = i3.indexOf(S, M)), -1 !== _2 && _2 < M && (_2 = i3.indexOf(O, M));
                  break;
                }
                y = w2(_2);
                if (i3.substring(m2 + 1 + y, m2 + 1 + y + s2) === O) {
                  if (d2.push(i3.substring(M, m2).replace(g2, F)), E2(m2 + 1 + y + s2), -1 !== p2 && p2 < M && (p2 = i3.indexOf(S, M)), m2 = i3.indexOf(F, M), o2 && (R(), j)) return v();
                  if (I && h2.length >= I) return v(true);
                  break;
                }
                u2.push({ type: "Quotes", code: "InvalidQuotes", message: "Trailing quote on quoted field is malformed", row: h2.length, index: M }), m2++;
              }
            }
            else if (x && 0 === d2.length && i3.substring(M, M + a2) === x) {
              if (-1 === _2) return v();
              M = _2 + s2, _2 = i3.indexOf(O, M), -1 !== p2 && p2 < M && (p2 = i3.indexOf(S, M));
            } else if (-1 !== p2 && (p2 < _2 || -1 === _2)) d2.push(i3.substring(M, p2)), M = p2 + e, p2 = i3.indexOf(S, M);
            else {
              if (-1 === _2) break;
              if (d2.push(i3.substring(M, _2)), E2(_2 + s2), o2 && (R(), j)) return v();
              if (I && h2.length >= I) return v(true);
            }
            return b2();
            function k(e2) {
              h2.push(e2), l2 = M;
            }
            __name(k, "k");
            function w2(e2) {
              var t4 = 0;
              return t4 = -1 !== e2 && (e2 = i3.substring(m2 + 1, e2)) && "" === e2.trimStart() ? e2.length : t4;
            }
            __name(w2, "w");
            function b2(e2) {
              return r2 || (void 0 === e2 && (e2 = i3.substring(M)), d2.push(e2), M = n2, k(d2), o2 && R()), v();
            }
            __name(b2, "b");
            function E2(e2) {
              M = e2, k(d2), d2 = [], _2 = i3.indexOf(O, M);
            }
            __name(E2, "E");
            function v(e2) {
              if (C.header && !t3 && h2.length && !L) {
                var s3 = h2[0], a3 = /* @__PURE__ */ Object.create(null), o3 = new Set(s3);
                let n3 = false;
                for (let r3 = 0; r3 < s3.length; r3++) {
                  let i4 = q(s3[r3]);
                  if (a3[i4 = U(C.transformHeader) ? C.transformHeader(i4, r3) : i4]) {
                    let e3, t4 = a3[i4];
                    for (; e3 = i4 + "_" + t4, t4++, o3.has(e3); ) ;
                    o3.add(e3), s3[r3] = e3, a3[i4] = t4, n3 = true, (D = null === D ? {} : D)[e3] = i4;
                  } else a3[i4] = 1, s3[r3] = i4;
                  o3.add(i4);
                }
                n3 && console.warn("Duplicate headers found and renamed."), L = true;
              }
              return { data: h2, errors: u2, meta: { delimiter: S, linebreak: O, aborted: j, truncated: !!e2, cursor: l2 + (t3 || 0), renamedHeaders: D } };
            }
            __name(v, "v");
            function R() {
              T(v()), h2 = [], u2 = [];
            }
            __name(R, "R");
          }, this.abort = function() {
            j = true;
          }, this.getCharIndex = function() {
            return M;
          };
        }
        __name(b, "b");
        function p(e) {
          var t3 = e.data, i3 = o[t3.workerId], r2 = false;
          if (t3.error) i3.userError(t3.error, t3.file);
          else if (t3.results && t3.results.data) {
            var n2 = { abort: /* @__PURE__ */ __name(function() {
              r2 = true, _(t3.workerId, { data: [], errors: [], meta: { aborted: true } });
            }, "abort"), pause: g, resume: g };
            if (U(i3.userStep)) {
              for (var s2 = 0; s2 < t3.results.data.length && (i3.userStep({ data: t3.results.data[s2], errors: t3.results.errors, meta: t3.results.meta }, n2), !r2); s2++) ;
              delete t3.results;
            } else U(i3.userChunk) && (i3.userChunk(t3.results, n2, t3.file), delete t3.results);
          }
          t3.finished && !r2 && _(t3.workerId, t3.results);
        }
        __name(p, "p");
        function _(e, t3) {
          var i3 = o[e];
          U(i3.userComplete) && i3.userComplete(t3), i3.terminate(), delete o[e];
        }
        __name(_, "_");
        function g() {
          throw new Error("Not implemented.");
        }
        __name(g, "g");
        function E(e) {
          if ("object" != typeof e || null === e) return e;
          var t3, i3 = Array.isArray(e) ? [] : {};
          for (t3 in e) i3[t3] = E(e[t3]);
          return i3;
        }
        __name(E, "E");
        function m(e, t3) {
          return function() {
            e.apply(t3, arguments);
          };
        }
        __name(m, "m");
        function U(e) {
          return "function" == typeof e;
        }
        __name(U, "U");
        return w.parse = function(e, t3) {
          var i3 = (t3 = t3 || {}).dynamicTyping || false;
          U(i3) && (t3.dynamicTypingFunction = i3, i3 = {});
          if (t3.dynamicTyping = i3, t3.transform = !!U(t3.transform) && t3.transform, void 0 !== t3.downloadTimeout) {
            var i3 = parseInt(t3.downloadTimeout);
            if (isNaN(i3)) throw new Error("Config downloadTimeout value (" + t3.downloadTimeout + ") not parsable by parseInt(val).");
            t3.downloadTimeout = i3;
          }
          if (!t3.worker || !w.WORKERS_SUPPORTED) return i3 = null, w.NODE_STREAM_INPUT, "string" == typeof e ? (e = q(e), i3 = new (t3.download ? d : f)(t3)) : true === e.readable && U(e.read) && U(e.on) ? i3 = new c(t3) : (n.File && e instanceof File || e instanceof Object) && (i3 = new l(t3)), i3.stream(e);
          (i3 = (() => {
            var e2;
            return !!w.WORKERS_SUPPORTED && (e2 = (() => {
              var e3 = n.URL || n.webkitURL || null, t4 = r.toString();
              return w.BLOB_URL || (w.BLOB_URL = e3.createObjectURL(new Blob(["var global = (function() { if (typeof self !== 'undefined') { return self; } if (typeof window !== 'undefined') { return window; } if (typeof global !== 'undefined') { return global; } return {}; })(); global.IS_PAPA_WORKER=true; ", "(", t4, ")();"], { type: "text/javascript" })));
            })(), (e2 = new n.Worker(e2)).onmessage = p, e2.id = h++, o[e2.id] = e2);
          })()).userStep = t3.step, i3.userChunk = t3.chunk, i3.userComplete = t3.complete, i3.userError = t3.error, t3.step = U(t3.step), t3.chunk = U(t3.chunk), t3.complete = U(t3.complete), t3.error = U(t3.error), delete t3.worker, i3.postMessage({ input: e, config: t3, workerId: i3.id });
        }, w.unparse = function(e, t3) {
          var s2 = false, g2 = true, m2 = ",", y = "\r\n", a2 = '"', o2 = a2 + a2, i3 = false, r2 = null, h2 = false, u2 = ((() => {
            if ("object" == typeof t3) {
              if ("string" != typeof t3.delimiter || w.BAD_DELIMITERS.filter(function(e2) {
                return -1 !== t3.delimiter.indexOf(e2);
              }).length || (m2 = t3.delimiter), "boolean" != typeof t3.quotes && "function" != typeof t3.quotes && !Array.isArray(t3.quotes) || (s2 = t3.quotes), "boolean" != typeof t3.skipEmptyLines && "string" != typeof t3.skipEmptyLines || (i3 = t3.skipEmptyLines), "string" == typeof t3.newline && (y = t3.newline), "string" == typeof t3.quoteChar && (a2 = t3.quoteChar, o2 = a2 + a2), "boolean" == typeof t3.header && (g2 = t3.header), Array.isArray(t3.columns)) {
                if (0 === t3.columns.length) throw new Error("Option columns is empty");
                r2 = t3.columns;
              }
              void 0 !== t3.escapeChar && (o2 = t3.escapeChar + a2), t3.escapeFormulae instanceof RegExp ? h2 = t3.escapeFormulae : "boolean" == typeof t3.escapeFormulae && t3.escapeFormulae && (h2 = /^[=+\-@\t\r].*$/);
            }
          })(), new RegExp(P(a2), "g"));
          "string" == typeof e && (e = JSON.parse(e));
          if (Array.isArray(e)) {
            if (!e.length) return n2(r2, e, i3);
            if (Array.isArray(e[0])) return n2(null, e, i3);
            if ("object" == typeof e[0]) return n2(r2 || Object.keys(e[0]), e, i3);
          } else if ("object" == typeof e) return "string" == typeof e.data && (e.data = JSON.parse(e.data)), Array.isArray(e.data) && (e.fields || (e.fields = e.meta && e.meta.fields || r2), e.fields || (e.fields = Array.isArray(e.data[0]) ? e.fields : "object" == typeof e.data[0] ? Object.keys(e.data[0]) : []), Array.isArray(e.data[0]) || "object" == typeof e.data[0] || (e.data = [e.data])), n2(e.fields || [], e.data || [], i3);
          throw new Error("Unable to serialize unrecognized input");
          function n2(e2, t4, i4) {
            var r3 = "", n3 = ("string" == typeof e2 && (e2 = JSON.parse(e2)), "string" == typeof t4 && (t4 = JSON.parse(t4)), Array.isArray(e2) && 0 < e2.length), s3 = !Array.isArray(t4[0]);
            if (n3 && g2) {
              for (var a3 = 0; a3 < e2.length; a3++) 0 < a3 && (r3 += m2), r3 += k(e2[a3], a3);
              0 < t4.length && (r3 += y);
            }
            for (var o3 = 0; o3 < t4.length; o3++) {
              var h3 = (n3 ? e2 : t4[o3]).length, u3 = false, d2 = n3 ? 0 === Object.keys(t4[o3]).length : 0 === t4[o3].length;
              if (i4 && !n3 && (u3 = "greedy" === i4 ? "" === t4[o3].join("").trim() : 1 === t4[o3].length && (null == t4[o3][0] || 0 === t4[o3][0].length)), "greedy" === i4 && n3) {
                for (var l2 = [], f2 = 0; f2 < h3; f2++) {
                  var c2 = s3 ? e2[f2] : f2;
                  l2.push(t4[o3][c2]);
                }
                u3 = "" === l2.join("").trim();
              }
              if (!u3) {
                for (var p2 = 0; p2 < h3; p2++) {
                  0 < p2 && !d2 && (r3 += m2);
                  var _2 = n3 && s3 ? e2[p2] : p2;
                  r3 += k(t4[o3][_2], p2);
                }
                o3 < t4.length - 1 && (!i4 || 0 < h3 && !d2) && (r3 += y);
              }
            }
            return r3;
          }
          __name(n2, "n");
          function k(e2, t4) {
            var i4, r3, n3;
            return null == e2 ? "" : e2.constructor === Date ? isNaN(e2.getTime()) ? "" : e2.toISOString() : (n3 = false, i4 = e2.toString(), h2 && "number" != typeof e2 && "bigint" != typeof e2 && "boolean" != typeof e2 && h2.test(i4) && (e2 = i4 = "'" + i4, n3 = true), r3 = i4.replace(u2, o2), (n3 = n3 || true === s2 || "function" == typeof s2 && s2(e2, t4) || Array.isArray(s2) && s2[t4] || ((e3, t5) => {
              for (var i5 = 0; i5 < t5.length; i5++) if (-1 < e3.indexOf(t5[i5])) return true;
              return false;
            })(r3, w.BAD_DELIMITERS) || -1 < r3.indexOf(m2) || -1 < i4.indexOf(a2) || " " === r3.charAt(0) || " " === r3.charAt(r3.length - 1)) ? a2 + r3 + a2 : r3);
          }
          __name(k, "k");
        }, w.RECORD_SEP = String.fromCharCode(30), w.UNIT_SEP = String.fromCharCode(31), w.BYTE_ORDER_MARK = "\uFEFF", w.BAD_DELIMITERS = ["\r", "\n", '"', w.BYTE_ORDER_MARK], w.WORKERS_SUPPORTED = !s && !!n.Worker, w.NODE_STREAM_INPUT = 1, w.LocalChunkSize = 10485760, w.RemoteChunkSize = 5242880, w.DefaultDelimiter = ",", w.Parser = b, w.ParserHandle = i2, w.NetworkStreamer = d, w.FileStreamer = l, w.StringStreamer = f, w.ReadableStreamStreamer = c, a && (n.onmessage = function(e) {
          e = e.data;
          void 0 === w.WORKER_ID && e && (w.WORKER_ID = e.workerId);
          "string" == typeof e.input ? n.postMessage({ workerId: w.WORKER_ID, results: w.parse(e.input, e.config), finished: true }) : (n.File && e.input instanceof File || e.input instanceof Object) && (e = w.parse(e.input, e.config)) && n.postMessage({ workerId: w.WORKER_ID, results: e, finished: true });
        }), (d.prototype = Object.create(u.prototype)).constructor = d, (l.prototype = Object.create(u.prototype)).constructor = l, (f.prototype = Object.create(f.prototype)).constructor = f, (c.prototype = Object.create(u.prototype)).constructor = c, w;
      }, "r"));
    }
  });

  // studio/common.mjs
  var zh = false;
  function language(cn) {
    zh = Boolean(cn);
    if (typeof document !== "undefined") document.documentElement.lang = zh ? "zh-CN" : "en";
  }
  __name(language, "language");
  var t = /* @__PURE__ */ __name((en, cn) => zh ? cn : en, "t");
  var id = /* @__PURE__ */ __name(() => crypto.randomUUID(), "id");
  function requireThat(ok, message) {
    if (!ok) throw new Error(message);
  }
  __name(requireThat, "requireThat");
  var esc = /* @__PURE__ */ __name((s) => String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  ), "esc");
  var cut = /* @__PURE__ */ __name((s, n = 96) => s.length > n ? [...s].slice(0, n - 1).join("") + "…" : s, "cut");
  var tidy = /* @__PURE__ */ __name((s) => String(s ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim(), "tidy");
  var size = /* @__PURE__ */ __name((s) => new TextEncoder().encode(s).byteLength, "size");
  var fmt = /* @__PURE__ */ __name((n, digits = 2) => n == null ? "—" : new Intl.NumberFormat(zh ? "zh-CN" : "en-US", { maximumFractionDigits: digits }).format(n), "fmt");
  var integer = /* @__PURE__ */ __name((x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi, "integer");
  var limits = Object.freeze({
    sources: 20,
    file: 16 * 1024 * 1024,
    archive: 48 * 1024 * 1024,
    rows: 5e4,
    cols: 256,
    cells: 4e5,
    chars: 2e6,
    records: 5e4,
    export: 24 * 1024 * 1024,
    field: 3e4
  });
  var displayName = /* @__PURE__ */ __name((src) => src.name + (src.tab ? " · " + src.tab : ""), "displayName");
  var titleFor = /* @__PURE__ */ __name((kind) => ({
    table: t("Data report", "数据报告"),
    actions: t("Action list", "行动清单"),
    brief: t("Source brief", "资料简报")
  })[kind] || "Arcbolt", "titleFor");

  // studio/adjustments.mjs
  function workingTable(report, id2) {
    const src = report.sources.find((x) => x.id === id2);
    const edits = report.edits?.filter((e) => e.source === id2);
    if (!src || !edits?.length) return src;
    const byLine = /* @__PURE__ */ new Map();
    for (const e of edits) {
      if (!byLine.has(e.line)) byLine.set(e.line, []);
      byLine.get(e.line).push(e);
    }
    const rows = src.rows.map((row) => {
      const updates = byLine.get(row.line);
      if (!updates) return row;
      const cells = row.cells.slice();
      for (const e of updates) cells[e.col] = e.value;
      return { ...row, cells, updates };
    });
    return { ...src, rows, amended: edits.length };
  }
  __name(workingTable, "workingTable");

  // studio/categories.mjs
  function categorySettings(view) {
    const chart = view.chart ?? "bar";
    requireThat(["bar", "pie", "trend"].includes(chart), t("Unsupported chart.", "不支持该图表类型。"));
    const title = tidy(view.title);
    requireThat(title.length <= 120, t("Shorten the analysis title.", "请缩短分析标题。"));
    let mapping = null;
    if (view.mapping) {
      const { name, pairs } = view.mapping;
      requireThat(
        typeof name === "string" && name.trim() && name.length <= 100 && Array.isArray(pairs) && pairs.length && pairs.length <= 300,
        t("Give the group a name and add at least one assignment.", "请填写新分组名称，至少设置一条分类。")
      );
      const saved = /* @__PURE__ */ new Set();
      mapping = {
        name: tidy(name),
        strict: view.mapping.strict !== false,
        pairs: pairs.map((pair) => {
          requireThat(
            Array.isArray(pair) && pair.length === 2 && pair.every((v) => typeof v === "string" && v.trim() && v.length <= 300) && !saved.has(tidy(pair[0])),
            t("Each value needs a unique mapping.", "每个原值只能设置一次分类，内容不能留空。")
          );
          saved.add(tidy(pair[0]));
          return pair.map(tidy);
        })
      };
    }
    return { chart, mapping, title };
  }
  __name(categorySettings, "categorySettings");
  function settingsForCalculation(v) {
    const settings = categorySettings(v);
    const data = settings.mapping;
    const values = new Map(data?.pairs || []);
    if (data)
      requireThat(
        v.key >= 0 && v.period === "raw",
        t("Category mapping needs a column with original values.", "分类需要先选择一列并以原值分组。")
      );
    function map(part) {
      if (!data || !part) return part;
      if (values.has(part)) return values.get(part);
      requireThat(!data.strict, t("Choose a category for ", "请补充分组规则 · ") + cut(part, 80));
      return part;
    }
    __name(map, "map");
    return { ...settings, map };
  }
  __name(settingsForCalculation, "settingsForCalculation");
  function chartIssue(style, op, groups, total) {
    if (style === "pie") {
      if (!["sum", "count"].includes(op))
        return t("Shares require a sum or row count.", "占比图需要求和或记录数。");
      if (!groups.length || total <= 0 || groups.some((g) => g.value < 0))
        return t("Shares need non-negative values and a positive total.", "占比图要求各组非负且合计大于零。");
      if (groups.length > 12)
        return t(
          "Combine categories for a pie chart with up to 12 slices.",
          "饼图最多展示 12 组，请先合并分类。"
        );
    }
    if (style === "trend" && groups.length > 50)
      return t(
        "Limit the trend to 50 groups with a filter or a wider time unit.",
        "折线图最多展示 50 组，请先筛选或扩大日期单位。"
      );
    return "";
  }
  __name(chartIssue, "chartIssue");

  // studio/analysis.mjs
  var import_decimal = __toESM(require_decimal(), 1);
  var Value = import_decimal.default.clone({ precision: 32, rounding: import_decimal.default.ROUND_HALF_UP });
  var missing = /^(?:\s*|n\/?a|none|null|nan|#n\/a|-+|—|未填|缺失|未知)$/i;
  var blank = /* @__PURE__ */ __name((v) => v == null || typeof v === "string" && missing.test(v.trim()), "blank");
  var ops = /* @__PURE__ */ __name(() => ({
    sum: t("Sum", "求和"),
    avg: t("Average", "平均值"),
    count: t("Count rows", "记录数"),
    distinct: t("Distinct values", "去重计数"),
    min: t("Minimum", "最小值"),
    max: t("Maximum", "最大值")
  }), "ops");
  var periods = /* @__PURE__ */ __name(() => ({
    raw: t("As recorded", "原值"),
    month: t("Month", "按月"),
    quarter: t("Quarter", "按季度"),
    year: t("Year", "按年"),
    day: t("Day", "按日")
  }), "periods");
  var tests = /* @__PURE__ */ __name(() => ({
    ne: t("is not", "排除"),
    eq: t("is", "等于"),
    contains: t("contains", "包含"),
    notContains: t("excludes text", "不包含"),
    gt: t("greater than", "大于"),
    ge: t("at least", "不小于"),
    lt: t("less than", "小于"),
    le: t("at most", "不大于"),
    present: t("has a value", "有值"),
    empty: t("is empty", "为空")
  }), "tests");
  function numeric(value) {
    if (typeof value === "number")
      return Number.isFinite(value) && Math.abs(value) < 1e100 ? new Value(value) : null;
    let s = String(value ?? "").trim().normalize("NFKC").replace(/−/g, "-");
    if (!s || s.length > 100) return null;
    const accounting = s[0] === "(" && s.endsWith(")");
    if (accounting) s = s.slice(1, -1);
    s = s.replace(/^([+-]?)\s*[$¥€£₹]\s*/, "$1").trim();
    const percent = s.endsWith("%");
    if (percent) s = s.slice(0, -1).trim();
    if (accounting && /^[+-]/.test(s)) return null;
    if (!/^[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)(?:e[+-]?\d{1,2})?$/i.test(s)) return null;
    const n = new Value(s.replace(/,/g, "").replace(/^\+/, "")), result = accounting ? n.neg() : n;
    if (result.abs().gte("1e100")) return null;
    return percent ? result.div(100) : result;
  }
  __name(numeric, "numeric");
  function dateKey(value, period) {
    const s = tidy(value);
    if (!period || period === "raw") return s;
    const parts = /^(\d{4})[-/.年](\d{1,2})(?:[-/.月](\d{1,2})日?)?(?:[T\s].*)?月?$/.exec(s);
    if (!parts) return null;
    const [, a, b, c] = parts, year = Number(a), month = Number(b), day = Number(c || 1);
    if (year < 1e3 || month < 1 || month > 12 || day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate() || period === "day" && !c)
      return null;
    const prefix = a + "-" + b.padStart(2, "0");
    return period === "month" ? prefix : period === "quarter" ? a + " Q" + Math.ceil(month / 3) : period === "year" ? a : prefix + "-" + c.padStart(2, "0");
  }
  __name(dateKey, "dateKey");
  var amounts = /销售额|营收|收入|金额|成交额|数量|费用|利润|成本|销量|总价|分数|访问量|订单数|\b(?:sales|revenue|amount|profit|value|score|total|price|cost|qty|quantity)\b/i;
  var categ = /区域|地区|城市|部门|类别|渠道|产品|品类|负责人|门店|国家|种类|\b(?:region|category|city|country|species|team|product|department|channel|market|segment|store)\b/i;
  var identifier = /编号|序号|号码|手机|电话|邮编|\b(?:id|code|zip|year|day|month|number|phone)\b/i;
  function describe(table) {
    return table.headers.map((name, col) => {
      const vals = table.rows.slice(0, 500).map((r) => r.cells[col]).filter((v) => !blank(v));
      const n = vals.length;
      const date = n > 0 && vals.filter((v) => dateKey(v, "month")).length >= n * 0.75;
      const number = !date && n > 0 && vals.filter((v) => numeric(v) !== null).length >= n * 0.7;
      return { name, col, date, number, unique: new Set(vals).size, empty: !n };
    });
  }
  __name(describe, "describe");
  function exportedSeries(table, goal = "") {
    if (!/^(analysis|分析)\s*\d+$/i.test(table.tab || "") || table.headers.length !== 3) return "";
    const [, name, count] = table.headers;
    if (!/^(Rows|记录数)(?: \(\d+\))?$/i.test(count)) return "";
    let op;
    if (/^(Count rows|记录数)$/i.test(name) || / · (Sum|求和)$/i.test(name)) op = "sum";
    else if (/ · (Minimum|最小值)$/i.test(name)) op = "min";
    else if (/ · (Maximum|Average|Distinct values|最大值|平均值|去重计数)$/i.test(name)) op = "max";
    else return "";
    const lowest = /最低|最小|最少|\b(?:min|minimum|smallest|lowest|fewest)\b/i.test(goal);
    const highest = /最高|最大|最多|\b(?:max|maximum|largest|highest|most)\b/i.test(goal);
    return lowest === highest ? op : lowest ? "min" : "max";
  }
  __name(exportedSeries, "exportedSeries");
  function suggest(table, goal = "") {
    const cols = describe(table), words = goal.toLowerCase();
    const series = exportedSeries(table, goal);
    if (series) {
      return filterSuggestion(table, cols, goal, {
        id: id(),
        source: table.id,
        key: 0,
        secondary: -1,
        metric: 1,
        op: series,
        period: "raw",
        filters: [],
        sort: series === "min" ? "asc" : "desc"
      });
    }
    const countRows = /计数|多少条|记录数|行数|\bcount\b|number of (?:rows|records)/i.test(goal);
    const distinct = /去重|不重复|\b(?:distinct|unique)\b/i.test(goal);
    const average = /平均|均值|\b(?:average|mean|avg)\b/i.test(goal);
    const frequency = countRows && !distinct && !average;
    const normalized = " " + words.replace(/[^a-z\d_]+/g, " ") + " ";
    const mentioned2 = /* @__PURE__ */ __name((c) => {
      const name = c.name.toLowerCase();
      return /^[a-z\d_ ]+$/.test(name) ? normalized.includes(" " + name + " ") : words.includes(name);
    }, "mentioned");
    const groupNames = [
      ...words.matchAll(
        /(?:\b(?:by|per|for each)\b|按照?|每个|每种|各个)\s*["“‘'「【]?([^,，。；;?!？！\n]+)/gi
      )
    ].map((x) => x[1].trim());
    const explicit = cols.filter(
      (c) => !c.empty && mentioned2(c) && groupNames.some((v) => {
        const name = c.name.toLowerCase();
        return v.startsWith(name) && !(/[a-z\d_]$/.test(name) && /^[a-z\d_]/.test(v.slice(name.length)));
      })
    ).sort((a, b) => b.name.length - a.name.length)[0];
    const choose = /* @__PURE__ */ __name((a, score) => a.map((c) => ({ c, score: score(c) })).sort((a2, b) => b.score - a2.score)[0]?.c, "choose");
    const metric = frequency ? void 0 : choose(
      cols.filter((c) => c !== explicit && (distinct ? !c.empty : c.number)),
      (c) => (mentioned2(c) ? 50 + c.name.length : 0) + (amounts.test(c.name) ? 20 : 0) - (identifier.test(c.name) && !distinct ? 60 : 0) + Math.min(5, c.unique / 5)
    );
    const key = explicit || choose(
      cols.filter((c) => c !== metric && !c.empty),
      (c) => (mentioned2(c) ? 60 : 0) + (categ.test(c.name) ? 18 : 0) + (c.date && /月|month|quarter|year|季度/i.test(goal) ? 100 : 0) + (c.unique > 1 && c.unique < 40 ? 7 : 0) - (c.number ? 16 : 0) - (identifier.test(c.name) ? 10 : 0)
    );
    const question = ops();
    const op = average && metric ? "avg" : distinct && metric ? "distinct" : frequency || !metric || identifier.test(metric.name) ? "count" : /最大值|maximum/i.test(goal) ? "max" : /最小值|minimum/i.test(goal) ? "min" : "sum";
    const period = key?.date ? /季度|quarter/i.test(goal) ? "quarter" : /按年|by year/i.test(goal) ? "year" : /按日|按天|daily/i.test(goal) ? "day" : "month" : "raw";
    const onePerRow = op === "count" && key && !key.date && !mentioned2(key) && key.unique === table.rows.length && !goal.trim();
    const view = {
      id: id(),
      source: table.id,
      key: onePerRow ? -1 : key?.col ?? -1,
      secondary: -1,
      metric: metric?.col ?? 0,
      op: Object.hasOwn(question, op) ? op : "count",
      period,
      filters: [],
      sort: op === "min" ? "asc" : "desc"
    };
    return filterSuggestion(table, cols, goal, view);
  }
  __name(suggest, "suggest");
  function filterSuggestion(table, cols, goal, view) {
    for (const match of goal.matchAll(
      /(?:排除|剔除|不含|exclude|excluding|without)\s*["“']?([\p{L}\d._-]+)/giu
    )) {
      const token = match[1].toLowerCase();
      const hits = cols.filter(
        (c) => !c.number && table.rows.some((r) => tidy(r.cells[c.col]).toLowerCase() === token)
      );
      if (hits.length === 1 && view.filters.length < 6)
        view.filters.push({ col: hits[0].col, test: "ne", value: match[1] });
    }
    return view;
  }
  __name(filterSuggestion, "filterSuggestion");
  function matchFilter(f, cell) {
    const v = tidy(cell), s = tidy(f.value);
    const a = v.toLowerCase(), b = s.toLowerCase();
    switch (f.test) {
      case "ne":
        return a !== b;
      case "eq":
        return a === b;
      case "contains":
        return a.includes(b);
      case "notContains":
        return !a.includes(b);
      case "present":
        return !blank(v);
      case "empty":
        return blank(v);
      default: {
        const x = numeric(v), y = numeric(s);
        if (x === null || y === null) return false;
        return f.test === "gt" ? x.gt(y) : f.test === "ge" ? x.gte(y) : f.test === "le" ? x.lte(y) : x.lt(y);
      }
    }
  }
  __name(matchFilter, "matchFilter");
  function checkView(table, view) {
    const good = /* @__PURE__ */ __name((i2) => integer(i2, 0, table.headers.length - 1), "good");
    requireThat(table.kind === "table" && table.id === view.source, t("Select a sheet.", "请选择工作表。"));
    requireThat(
      (view.key === -1 || good(view.key)) && (view.secondary === -1 || good(view.secondary)) && good(view.metric),
      t("Map the missing columns before running.", "请先匹配缺失的列。")
    );
    requireThat(
      view.secondary === -1 || view.key !== view.secondary,
      t("Choose two different groups.", "两级分组不能相同。")
    );
    requireThat(
      Object.hasOwn(ops(), view.op) && Object.hasOwn(periods(), view.period) && ["asc", "desc", "name", "order"].includes(view.sort) && Array.isArray(view.filters) && view.filters.length <= 6,
      t("Unsupported analysis settings.", "统计设置不受支持。")
    );
    for (const f of view.filters) {
      requireThat(
        good(f.col) && Object.hasOwn(tests(), f.test) && typeof f.value === "string" && f.value.length <= 300,
        t("Invalid filter column.", "筛选列无效。")
      );
      if (!["empty", "present"].includes(f.test))
        requireThat(tidy(f.value), t("Enter a filter value first.", "请先填写筛选值。"));
      if (["gt", "ge", "lt", "le"].includes(f.test))
        requireThat(numeric(f.value) !== null, t("The filter requires a number.", "请填写数字作为比较条件。"));
    }
  }
  __name(checkView, "checkView");
  function emptyGroup() {
    return { n: 0, sum: new Value(0), min: null, max: null, unique: null };
  }
  __name(emptyGroup, "emptyGroup");
  function add(g, op, value) {
    g.n++;
    if (op === "count") return;
    if (op === "distinct") {
      ;
      (g.unique ??= /* @__PURE__ */ new Set()).add(value);
      return;
    }
    if (g.min === null || value.lt(g.min)) g.min = value;
    if (g.max === null || value.gt(g.max)) g.max = value;
    g.sum = g.sum.add(value);
  }
  __name(add, "add");
  function finish(g, op) {
    if (!g.n) return null;
    const v = op === "count" ? g.n : op === "distinct" ? g.unique.size : op === "avg" ? g.sum.div(g.n) : op === "sum" ? g.sum : g[op];
    return typeof v === "number" ? v : v.toSignificantDigits(15).toNumber();
  }
  __name(finish, "finish");
  function analyze(table, view) {
    checkView(table, view);
    const { chart, title, map: translateCategory, mapping } = settingsForCalculation(view);
    const map = /* @__PURE__ */ new Map(), all = emptyGroup();
    const reasons = { used: 0, filtered: 0, missing: 0, invalid: 0, undated: 0 };
    const { metric, key, secondary, op } = view;
    const issues = { missingKey: 0 }, records = [];
    const perc = op !== "distinct" && op !== "count" && table.rows.slice(0, 40).some((r) => String(r.cells[metric]).trim().endsWith("%"));
    for (const row of table.rows) {
      const cells = row.cells, raw = cells[metric];
      let reason = "used", v, group;
      if (!view.filters.every((f) => matchFilter(f, cells[f.col]))) reason = "filtered";
      else if (op !== "count" && blank(raw)) reason = "missing";
      else {
        v = op === "distinct" ? tidy(raw) : op === "count" ? 1 : numeric(raw);
        if (v === null) reason = "invalid";
      }
      if (reason === "used") {
        const parts = [];
        for (const col of [key, secondary]) {
          if (col === -1) continue;
          const cell = cells[col];
          const part = blank(cell) ? "" : dateKey(cell, col === key ? view.period : "raw");
          if (part === null) {
            reason = "undated";
            break;
          }
          parts.push(col === key ? translateCategory(part) : part);
        }
        if (reason === "used") {
          if (parts.includes("")) issues.missingKey++;
          group = JSON.stringify(parts);
          if (!map.has(group)) map.set(group, { ...emptyGroup(), key: group, parts, lines: [] });
          const g = map.get(group);
          g.lines.push(row.line);
          add(g, op, v);
          add(all, op, v);
        }
      }
      reasons[reason]++;
      records.push({ row, reason, group });
    }
    const groups = [...map.values()].map((g) => ({
      key: g.key,
      parts: g.parts,
      label: g.parts.map((p) => p || t("(Blank)", "（空白）")).join(" · ") || t("All rows", "全部记录"),
      n: g.n,
      lines: g.lines,
      value: finish(g, op)
    }));
    const byName = /* @__PURE__ */ __name((a, b) => a.label.localeCompare(b.label, zh ? "zh" : "en", { numeric: true }), "byName");
    if (view.sort !== "order")
      groups.sort(
        view.sort === "name" ? byName : (a, b) => (view.sort === "asc" ? 1 : -1) * (a.value - b.value) || byName(a, b)
      );
    const highest = groups.reduce((a, b) => !a || b.value > a.value ? b : a, null);
    const lowest = groups.reduce((a, b) => !a || b.value < a.value ? b : a, null);
    const labels = groups.filter((x) => x.value === highest?.value);
    const total = finish(all, op);
    const imported = metric === 1 && exportedSeries(table);
    const label2 = op === "count" ? ops().count : imported === op && (op === "sum" || table.headers[metric].endsWith(" · " + ops()[op])) ? table.headers[metric] : table.headers[metric] + " · " + ops()[op];
    const axis = [key, secondary].filter((k) => k >= 0).map((k) => k === key && mapping ? mapping.name : table.headers[k]).join(" / ") || t("All rows", "全部记录");
    const filters = view.filters.map(
      (f) => [table.headers[f.col], tests()[f.test], ["empty", "present"].includes(f.test) ? "" : f.value].join(" ").trim()
    ).join(" · ");
    const method = [
      displayName(table),
      table.amended ? fmt(table.amended) + t(" corrections", " 处修正") : "",
      mapping ? table.headers[key] + " → " + axis : axis,
      view.period === "raw" ? "" : periods()[view.period],
      label2,
      filters
    ].filter(Boolean).join("  /  ");
    const show2 = /* @__PURE__ */ __name((value) => renderValue(value, perc), "show");
    function describeCount() {
      const amount2 = show2(highest.value);
      if (labels.length === groups.length && highest.value === 1)
        return t(
          "Each group appears once · " + fmt(groups.length) + " groups",
          fmt(groups.length) + " 个分组各有 1 条记录"
        );
      if (labels.length > 1)
        return t(
          fmt(labels.length) + " groups tie at " + amount2 + " rows",
          fmt(labels.length) + " 组并列最多，每组 " + amount2 + " 条"
        );
      return t(
        highest.label + " appears most often · " + amount2 + " rows",
        highest.label + " 出现最多，共 " + amount2 + " 条"
      );
    }
    __name(describeCount, "describeCount");
    function describeMinimum() {
      const value = show2(lowest.value);
      const n = groups.filter((g) => g.value === lowest.value).length;
      return n === 1 ? t(lowest.label + " is lowest at " + value, lowest.label + " 最低，为 " + value) : t(fmt(n) + " groups tie for lowest at " + value, fmt(n) + " 组并列最低，均为 " + value);
    }
    __name(describeMinimum, "describeMinimum");
    const headline = highest === null ? t("No matching records", "没有可统计的记录") : groups.length === 1 ? (key < 0 ? "" : highest.label + " · ") + label2 + " " + show2(total) : op === "min" ? describeMinimum() : op === "count" ? describeCount() : zh ? labels.length > 1 ? labels.length + " 组并列最高，均为 " + show2(highest.value) : highest.label + " 最高，为 " + show2(highest.value) : labels.length > 1 ? labels.length + " groups tie at " + show2(highest.value) : highest.label + " leads at " + show2(highest.value);
    const issue = chartIssue(chart, op, groups, total);
    requireThat(!issue, issue);
    return {
      groups,
      chart,
      title,
      mapping,
      total,
      reasons,
      issues,
      records,
      highest,
      lowest,
      ties: labels.length,
      label: label2,
      axis,
      filters,
      method,
      headline,
      perc
    };
  }
  __name(analyze, "analyze");
  function renderValue(v, percent = false) {
    if (v === null || v === void 0) return "—";
    if (percent) return fmt(v * 100, 4) + "%";
    return v !== 0 && Math.abs(v) < 1e-4 ? v.toPrecision(5) : fmt(v, Math.abs(v) < 1 ? 5 : Math.abs(v) < 1e3 ? 4 : Math.abs(v) < 1e5 ? 3 : 2);
  }
  __name(renderValue, "renderValue");

  // studio/sheets.mjs
  function sheetRole(table) {
    const tab = table.tab || "";
    const headers = table.headers.join("|");
    if (exportedSeries(table)) return "series";
    if (/^(Report|报告)$/i.test(tab) && ["Field|Details", "项目|内容"].includes(headers)) return "cover";
    if (/^(Evidence|依据)\s*\d+$/i.test(tab) && /^(?:Row\|Status|行号\|(?:修正后)?计入情况)/i.test(headers))
      return "evidence";
    if (/^(?:Sources|来源|Corrections|修正记录|Notes & excerpts|摘录与笔记|Category key \d+|分类对照 \d+|引用原文|Quoted passages)$/i.test(
      tab
    ) && /^(?:Material\|Units\|Count|材料\|类型\|数量|Source\|Row\|Column|来源\|行号\|列名|Text\|Source|内容\|来源|来源\|原文|Source\|Quote)/i.test(
      headers
    ))
      return "register";
    if (/^(?:分类对照|Category key)\s*\d+$/i.test(tab) && table.headers.length === 2) return "register";
    if (table.headers.some((h) => /^(task|todo|action item|待办|任务|行动项)$/i.test(h)) || table.headers.some((h) => /^(action|item|事项|任务名称|工作项)$/i.test(h)) && table.headers.some((h) => /owner|assignee|due|deadline|负责人|截止|进度/i.test(h)))
      return "tasks";
    return "data";
  }
  __name(sheetRole, "sheetRole");
  var profiles = /* @__PURE__ */ new WeakMap();
  function characteristics(table) {
    if (profiles.has(table)) return profiles.get(table);
    const cols = describe(table);
    const role = sheetRole(table);
    const metric = cols.some(
      (c) => c.number && !/^(编号|行号|序号|年份|手机|邮编|电话|row|id|year|phone|zip)$/i.test(c.name)
    );
    const repeated = cols.some(
      (c) => !c.number && !c.date && c.unique > 1 && c.unique < Math.min(500, table.rows.length)
    );
    const notes = /^(?:说明|封面|使用说明|目录|read ?me|instructions?|legend|contents|cover|index|notes?)$/i.test(
      table.tab || ""
    );
    const rank = role === "series" ? 9 : role === "tasks" ? 8 : role === "cover" || role === "register" ? -4 : role === "evidence" ? -2 : (metric ? 4 : 0) + (repeated ? 2 : 0) + (table.rows.length > 1 ? 1 : 0) - (notes ? 4 : 0);
    const fields = cols.map((c) => (role === "series" ? c.name.split(" · ")[0] : c.name).trim().toLowerCase()).filter((x) => x.length >= 2);
    const v = { rank, role, fields };
    profiles.set(table, v);
    return v;
  }
  __name(characteristics, "characteristics");
  function mentioned(words, name) {
    if (!name || name.length < 2) return false;
    const token = name.toLowerCase();
    if (!words.includes(token)) return false;
    if (!/^[a-z\d_ ]+$/.test(token)) return true;
    return (" " + words.replace(/[^a-z\d_]+/g, " ") + " ").includes(" " + token + " ");
  }
  __name(mentioned, "mentioned");
  function chooseTable(sources, goal = "", preferred = "") {
    const tables2 = sources.filter((s) => s.kind === "table");
    if (tables2.length < 2) return tables2[0];
    const fixed2 = tables2.find((x) => x.id === preferred);
    if (fixed2) return fixed2;
    const text = tidy(goal).toLowerCase().slice(0, 4e3);
    let best, points = -Infinity;
    const firstFile = tables2[0].name;
    for (const table of tables2) {
      const { rank, role, fields } = characteristics(table);
      let score = rank;
      if (table.name === firstFile && rank >= 3) score += 7;
      if (text) {
        const file = table.name.replace(/\.[^.]+$/, "");
        const supporting = ["cover", "register", "evidence"].includes(role);
        if (!supporting && mentioned(text, table.tab) || mentioned(text, displayName(table))) score += 150;
        if (mentioned(text, file)) score += 55;
        if (!supporting) score += Math.min(4, fields.filter((h) => mentioned(text, h)).length) * 18;
      }
      if (score > points) {
        best = table;
        points = score;
      }
    }
    return best;
  }
  __name(chooseTable, "chooseTable");
  function importedTitle(table, sources) {
    if (!table || !["series", "tasks"].includes(sheetRole(table))) return "";
    const covers = sources.filter(
      (x) => x.kind === "table" && x.name === table.name && sheetRole(x) === "cover"
    );
    if (covers.length !== 1) return "";
    const [cover] = covers;
    const [first, second] = cover.rows;
    return first && second && /^(标题|title)$/i.test(first.cells[0]) && /^(类型|type)$/i.test(second.cells[0]) ? tidy(first.cells[1]) : "";
  }
  __name(importedTitle, "importedTitle");

  // studio/organize.mjs
  var flag = /^\s*(?:[-*•]\s*)?(?:\[[xX ✓]?\]|todo\b|action(?: item)?s?\b|follow[- ]up\b|待办|行动项|任务|跟进|下一步|需执行|负责人|安排|请(?=\S))/i;
  var owner = /(?:负责人|责任人|owner|assignee)\s*[:：=]\s*([\p{L}\p{N}_.-]{1,30})|(?:^|[\s:：,，·])@([\p{L}\p{N}_.-]{1,30})|([\p{L}\p{N}_.-]{1,15})[ \t]*(?:负责|牵头)/iu;
  var deadline = /(?:\b(?:19|20)\d{2}[-/.]\d\d?[-/.]\d\d?\b|(?:(?:19|20)\d{2}年)?\d{1,2}月\d{1,2}[日号]?|(?:下|本|这)?(?:周|星期)[一二三四五六日天]|今天|明天|后天|月底|(?:by|due)\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|tomorrow|today)\b)/i;
  var decision = /^\s*(?:[-*•#]+\s*)?(?:决定|决议|结论|已定|确认|decision|agreed|resolved|finding|结论摘要|风险|risk|注意|提醒)/i;
  function candidates(sources) {
    const items = [];
    for (const src of sources) {
      if (src.kind !== "text") continue;
      for (const { line, text } of src.units) {
        for (const bit of text.split(/\n+|(?<=[。！？])(?=[^”’])/u)) {
          const str = tidy(bit);
          if (!str) continue;
          items.push({ ref: { source: src.id, line }, text: str });
          if (items.length >= 1e5) return items;
        }
      }
    }
    return items;
  }
  __name(candidates, "candidates");
  function ownerOf(text) {
    const m = owner.exec(text);
    return m ? m.slice(1).find(Boolean) || "" : "";
  }
  __name(ownerOf, "ownerOf");
  function actionFrom(text, ref = null) {
    const done = /^\s*(?:[-*•]\s*)?\[[xX✓]\]|^(?:已完成|done)\b/i.test(text);
    return {
      id: id(),
      text: text.replace(
        /^\s*(?:[-*•]\s*)?(?:\[[xX ✓]?\]\s*)?(?:(?:todo|action(?: item)?|待办|行动项|任务)\s*[:：]\s*)?/i,
        ""
      ).trim() || text,
      owner: ownerOf(text),
      due: deadline.exec(text)?.[0] || "",
      done,
      ref
    };
  }
  __name(actionFrom, "actionFrom");
  function extractActions(sources) {
    const list2 = [];
    for (const src of sources.filter((x) => x.kind === "table")) {
      if (["cover", "register", "evidence", "series"].includes(sheetRole(src))) continue;
      const find = /* @__PURE__ */ __name((re) => src.headers.findIndex((h) => re.test(h)), "find");
      const task = find(
        /^(task|action|item|title|todo|action item|事项|任务|工作项|待办|行动项|内容|标题|任务名称)$/i
      );
      if (task < 0) continue;
      const person = find(/负责人|责任人|owner|assignee|跟进人/i);
      const due = find(/截止|日期|due|deadline/i);
      const status = find(/完成|状态|进度|status|done/i);
      for (const row of src.rows) {
        if (!tidy(row.cells[task])) continue;
        list2.push({
          id: id(),
          text: tidy(row.cells[task]),
          owner: tidy(row.cells[person]),
          due: tidy(row.cells[due]),
          done: /^(done|completed|yes|true|完成|已完成|是|✓|1)$/i.test(tidy(row.cells[status])),
          ref: { source: src.id, line: row.line }
        });
        if (list2.length > 2e3) break;
      }
    }
    for (const { text, ref } of candidates(sources)) {
      if (!flag.test(text) && !ownerOf(text)) continue;
      if (decision.test(text) && !flag.test(text)) continue;
      if (/^(?:待办|跟进|下一步|行动项|tasks|actions?|todo)\s*[:：]?\s*$/i.test(text)) continue;
      list2.push(actionFrom(text, ref));
      if (list2.length > 2e3) break;
    }
    requireThat(
      list2.length <= 2e3,
      t("Split this list into groups of up to 2,000 actions.", "请按每组最多 2,000 条拆分待办。")
    );
    return list2;
  }
  __name(extractActions, "extractActions");
  var noteFrom = /* @__PURE__ */ __name((item, tag = "quote") => ({ id: id(), text: item.text, ref: item.ref || null, tag }), "noteFrom");
  function clips(sources, goal = "", kind = "brief") {
    const all = candidates(sources);
    const output = [], seen = /* @__PURE__ */ new Set();
    const terms = tidy(goal).toLowerCase().split(/[\s,，、。?？]+/u).filter((x) => x.length >= 3);
    for (const source3 of sources) {
      const relevant = all.filter((x) => x.ref.source === source3.id && x.text.length > 4);
      const score = /* @__PURE__ */ __name((s) => (decision.test(s) ? 10 : 0) + (terms.some((k) => s.toLowerCase().includes(k)) ? 6 : 0) + (/\d/.test(s) ? 2 : 0) + (s.length >= 16 && s.length < 240 ? 2 : 0) - (flag.test(s) ? 3 : 0), "score");
      const best = relevant.filter((x) => kind !== "actions" || decision.test(x.text)).map((item, i2) => ({ item, i: i2, score: score(item.text) })).sort((a, b) => b.score - a.score || a.i - b.i).slice(0, kind === "actions" ? 4 : Math.max(1, Math.min(6, Math.ceil(10 / sources.length)))).sort((a, b) => a.i - b.i);
      for (const { item } of best) {
        if (seen.has(item.text)) continue;
        seen.add(item.text);
        const block = noteFrom(item);
        if (block.text.length > 700) block.text = cut(block.text, 700);
        output.push(block);
      }
    }
    return output;
  }
  __name(clips, "clips");
  function inferKind(sources, goal = "", sheet = chooseTable(sources, goal)) {
    if (/待办|行动项|任务清单|to[ -]?do|action items|minutes|会议纪要|分工/i.test(goal)) return "actions";
    if (sheet && sheetRole(sheet) === "tasks") return "actions";
    if (sheet) return "table";
    if (/简报|摘要|研究|调研|报告|brief|research|summary/i.test(goal)) return "brief";
    return candidates(sources).some((v) => flag.test(v.text) || ownerOf(v.text)) ? "actions" : "brief";
  }
  __name(inferKind, "inferKind");

  // studio/inputs.mjs
  var import_papaparse = __toESM(require_papaparse_min(), 1);
  var unable = /* @__PURE__ */ __name(() => t(
    "No readable text. If this is a scan, paste text from OCR first.",
    "未读到正文。扫描件可先粘贴文字识别结果。"
  ), "unable");
  function field(value) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    const s = tidy(value);
    requireThat(
      s.length <= limits.field,
      t("A cell exceeds 30,000 characters. Split it first.", "有单元格超过 3 万字，请先拆分。")
    );
    return s;
  }
  __name(field, "field");
  function uniqueHeaders(input) {
    const seen = /* @__PURE__ */ new Set();
    return input.map((v, i2) => {
      const name = tidy(v) || t("Column ", "列 ") + (i2 + 1);
      let key = name, j = 1;
      while (seen.has(key.toLowerCase())) key = name + " (" + ++j + ")";
      seen.add(key.toLowerCase());
      return key;
    });
  }
  __name(uniqueHeaders, "uniqueHeaders");
  function makeTable(name, records, tab = "", warnings = [], headerLine = 0) {
    requireThat(
      records.length <= limits.rows + 100,
      t("Keep at most 50,000 rows in one table.", "每张表最多支持 5 万行。")
    );
    const available = records.filter((r) => r.cells.some((x) => tidy(x) !== ""));
    const h = headerLine ? available.findIndex((r) => r.line === headerLine) : 0;
    requireThat(
      h >= 0 && available.length > h + 1,
      t("Choose a header followed by at least one row.", "需要一行表头和至少一行数据。")
    );
    const header = available[h], rows = available.slice(h + 1);
    const width = available.slice(h).reduce((n, r) => Math.max(n, r.cells.length), 0);
    requireThat(
      width > 0 && width <= limits.cols && width * rows.length <= limits.cells && rows.length <= limits.rows,
      t(
        "Use a smaller table (up to 256 columns and 400,000 cells).",
        "请缩小表格范围，最多 256 列、40 万个单元格。"
      )
    );
    const headers = uniqueHeaders(Array.from({ length: width }, (_, i2) => field(header.cells[i2])));
    if (available.length !== records.length)
      warnings.push(t("Fully blank rows omitted.", "已忽略整行空白的记录。"));
    if (headers.some((v, i2) => v !== tidy(header.cells[i2])))
      warnings.push(t("Blank or repeated headers were disambiguated.", "已为缺失或重名的列添加区分标识。"));
    if (rows.some((r) => r.cells.length > header.cells.length || !tab && r.cells.length < header.cells.length))
      warnings.push(
        t(
          "Some rows have different widths. Check the column mapping.",
          "有些行的列数不同，请核对列的对应关系。"
        )
      );
    const source3 = {
      id: id(),
      kind: "table",
      unit: "row",
      name,
      tab,
      headers,
      headerLine: header.line,
      warnings: [...new Set(warnings)],
      rows: rows.map((r) => ({
        line: r.line,
        cells: Array.from({ length: width }, (_, i2) => field(r.cells[i2]))
      }))
    };
    return source3;
  }
  __name(makeTable, "makeTable");
  function makeText(name, input, unit = "line", warnings = []) {
    const lines = typeof input === "string" ? input.replace(/\r\n?/g, "\n").split("\n") : input;
    const units = [];
    let chars = 0;
    for (const [i2, value] of lines.entries()) {
      const text = tidy(value);
      if (!text) continue;
      chars += text.length;
      requireThat(
        chars <= limits.chars && units.length < limits.records && text.length <= 12e4,
        t("Split the text into smaller files.", "文本过长，请拆分为较小的文件。")
      );
      units.push({ line: i2 + 1, text });
    }
    requireThat(units.length > 0, unable());
    return { id: id(), name, kind: "text", unit, units, warnings };
  }
  __name(makeText, "makeText");
  function parseCSV(name, text, delimiter = "") {
    const records = [];
    let previous = 0, line = 1, count = 0, issue = "";
    const clean = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    import_papaparse.default.parse(clean, {
      delimiter,
      delimitersToGuess: [",", "	", ";", "|"],
      newline: "\n",
      skipEmptyLines: false,
      step(result, parser) {
        const end = result.meta.cursor;
        const cells = result.data;
        const error = result.errors.find((e) => e.code !== "UndetectableDelimiter");
        if (error) {
          issue = t("Check the quotation marks near line ", "请检查引号，所在行约为 ") + line;
          parser.abort();
          return;
        }
        count += cells.length;
        if (count > limits.cells + limits.cols || cells.length > limits.cols || records.length > limits.rows + 100) {
          issue = t("Table exceeds the row or cell limit.", "表格超出行数或单元格限制。");
          parser.abort();
          return;
        }
        if (previous < clean.length) records.push({ line, cells });
        for (let i2 = previous; i2 < end; i2++) if (clean.charCodeAt(i2) === 10) line++;
        previous = end;
      }
    });
    requireThat(!issue, issue);
    return makeTable(name, records);
  }
  __name(parseCSV, "parseCSV");
  function allowSources(sources) {
    requireThat(
      sources.length <= limits.sources && size(JSON.stringify(sources)) <= limits.export - 1024 * 1024,
      t(
        "Use at most 20 sources and 23 MiB of extracted data per project.",
        "每份成果最多使用 20 份材料，提取后的内容总量不能超过 23 MiB。"
      )
    );
    const taken = /* @__PURE__ */ new Set();
    for (const src of sources) {
      const base = src.name;
      let i2 = 1;
      while (taken.has(src.name + "\0" + (src.tab || ""))) src.name = base + " (" + ++i2 + ")";
      taken.add(src.name + "\0" + (src.tab || ""));
    }
    return sources;
  }
  __name(allowSources, "allowSources");

  // studio/report.mjs
  var schema = "arcbolt.work/1";
  var kinds = ["actions", "brief", "table"];
  var tables = /* @__PURE__ */ __name((srcs) => srcs.filter((x) => x.kind === "table"), "tables");
  function draft(sources, goal = "", kind = "auto", title = "", preferred = "") {
    requireThat(sources.length, t("Add materials or paste text first.", "请先添加文件或粘贴原文。"));
    allowSources(sources);
    const table = chooseTable(sources, goal, preferred);
    if (!kinds.includes(kind)) kind = inferKind(sources, goal, table);
    if (kind === "table")
      requireThat(
        table,
        t("Choose a CSV, workbook or pasted table for a report.", "数据报告需要 CSV、工作簿或粘贴的表格。")
      );
    const focus = kind === "table" && table || sources[0];
    const name = focus.name.replace(/\.[^. ]+$/, "");
    const label2 = focus.kind === "text" ? focus.units[0].text.replace(/^[#>*\s]+/, "") : focus.tab && tables(sources).length > 1 ? name + " · " + focus.tab : name;
    const headline = title || kind !== "brief" && importedTitle(table, sources) || (!label2 || label2.length > 36 || /^\[.|^待办|^action:/i.test(label2) ? titleFor(kind) : label2);
    const views = kind === "table" ? [suggest(table, goal)] : [];
    return {
      schema,
      id: id(),
      revision: 0,
      updated: Date.now(),
      kind,
      title: cut(headline, 130),
      goal: tidy(goal).slice(0, 4e3),
      sources,
      body: "",
      notes: kind === "table" ? [] : clips(sources, goal, kind),
      actions: kind === "actions" ? extractActions(sources) : [],
      comments: [],
      views,
      edits: [],
      drafts: [],
      accepted: []
    };
  }
  __name(draft, "draft");

  // studio/penguins.mjs
  var penguins_default = "species,island,bill_length_mm,bill_depth_mm,flipper_length_mm,body_mass_g,sex,year\nAdelie,Torgersen,39.1,18.7,181,3750,male,2007\nAdelie,Torgersen,39.5,17.4,186,3800,female,2007\nAdelie,Torgersen,40.3,18,195,3250,female,2007\nAdelie,Torgersen,NA,NA,NA,NA,NA,2007\nAdelie,Torgersen,36.7,19.3,193,3450,female,2007\nAdelie,Torgersen,39.3,20.6,190,3650,male,2007\nAdelie,Torgersen,38.9,17.8,181,3625,female,2007\nAdelie,Torgersen,39.2,19.6,195,4675,male,2007\nAdelie,Torgersen,34.1,18.1,193,3475,NA,2007\nAdelie,Torgersen,42,20.2,190,4250,NA,2007\nAdelie,Torgersen,37.8,17.1,186,3300,NA,2007\nAdelie,Torgersen,37.8,17.3,180,3700,NA,2007\nAdelie,Torgersen,41.1,17.6,182,3200,female,2007\nAdelie,Torgersen,38.6,21.2,191,3800,male,2007\nAdelie,Torgersen,34.6,21.1,198,4400,male,2007\nAdelie,Torgersen,36.6,17.8,185,3700,female,2007\nAdelie,Torgersen,38.7,19,195,3450,female,2007\nAdelie,Torgersen,42.5,20.7,197,4500,male,2007\nAdelie,Torgersen,34.4,18.4,184,3325,female,2007\nAdelie,Torgersen,46,21.5,194,4200,male,2007\nAdelie,Biscoe,37.8,18.3,174,3400,female,2007\nAdelie,Biscoe,37.7,18.7,180,3600,male,2007\nAdelie,Biscoe,35.9,19.2,189,3800,female,2007\nAdelie,Biscoe,38.2,18.1,185,3950,male,2007\nAdelie,Biscoe,38.8,17.2,180,3800,male,2007\nAdelie,Biscoe,35.3,18.9,187,3800,female,2007\nAdelie,Biscoe,40.6,18.6,183,3550,male,2007\nAdelie,Biscoe,40.5,17.9,187,3200,female,2007\nAdelie,Biscoe,37.9,18.6,172,3150,female,2007\nAdelie,Biscoe,40.5,18.9,180,3950,male,2007\nAdelie,Dream,39.5,16.7,178,3250,female,2007\nAdelie,Dream,37.2,18.1,178,3900,male,2007\nAdelie,Dream,39.5,17.8,188,3300,female,2007\nAdelie,Dream,40.9,18.9,184,3900,male,2007\nAdelie,Dream,36.4,17,195,3325,female,2007\nAdelie,Dream,39.2,21.1,196,4150,male,2007\nAdelie,Dream,38.8,20,190,3950,male,2007\nAdelie,Dream,42.2,18.5,180,3550,female,2007\nAdelie,Dream,37.6,19.3,181,3300,female,2007\nAdelie,Dream,39.8,19.1,184,4650,male,2007\nAdelie,Dream,36.5,18,182,3150,female,2007\nAdelie,Dream,40.8,18.4,195,3900,male,2007\nAdelie,Dream,36,18.5,186,3100,female,2007\nAdelie,Dream,44.1,19.7,196,4400,male,2007\nAdelie,Dream,37,16.9,185,3000,female,2007\nAdelie,Dream,39.6,18.8,190,4600,male,2007\nAdelie,Dream,41.1,19,182,3425,male,2007\nAdelie,Dream,37.5,18.9,179,2975,NA,2007\nAdelie,Dream,36,17.9,190,3450,female,2007\nAdelie,Dream,42.3,21.2,191,4150,male,2007\nAdelie,Biscoe,39.6,17.7,186,3500,female,2008\nAdelie,Biscoe,40.1,18.9,188,4300,male,2008\nAdelie,Biscoe,35,17.9,190,3450,female,2008\nAdelie,Biscoe,42,19.5,200,4050,male,2008\nAdelie,Biscoe,34.5,18.1,187,2900,female,2008\nAdelie,Biscoe,41.4,18.6,191,3700,male,2008\nAdelie,Biscoe,39,17.5,186,3550,female,2008\nAdelie,Biscoe,40.6,18.8,193,3800,male,2008\nAdelie,Biscoe,36.5,16.6,181,2850,female,2008\nAdelie,Biscoe,37.6,19.1,194,3750,male,2008\nAdelie,Biscoe,35.7,16.9,185,3150,female,2008\nAdelie,Biscoe,41.3,21.1,195,4400,male,2008\nAdelie,Biscoe,37.6,17,185,3600,female,2008\nAdelie,Biscoe,41.1,18.2,192,4050,male,2008\nAdelie,Biscoe,36.4,17.1,184,2850,female,2008\nAdelie,Biscoe,41.6,18,192,3950,male,2008\nAdelie,Biscoe,35.5,16.2,195,3350,female,2008\nAdelie,Biscoe,41.1,19.1,188,4100,male,2008\nAdelie,Torgersen,35.9,16.6,190,3050,female,2008\nAdelie,Torgersen,41.8,19.4,198,4450,male,2008\nAdelie,Torgersen,33.5,19,190,3600,female,2008\nAdelie,Torgersen,39.7,18.4,190,3900,male,2008\nAdelie,Torgersen,39.6,17.2,196,3550,female,2008\nAdelie,Torgersen,45.8,18.9,197,4150,male,2008\nAdelie,Torgersen,35.5,17.5,190,3700,female,2008\nAdelie,Torgersen,42.8,18.5,195,4250,male,2008\nAdelie,Torgersen,40.9,16.8,191,3700,female,2008\nAdelie,Torgersen,37.2,19.4,184,3900,male,2008\nAdelie,Torgersen,36.2,16.1,187,3550,female,2008\nAdelie,Torgersen,42.1,19.1,195,4000,male,2008\nAdelie,Torgersen,34.6,17.2,189,3200,female,2008\nAdelie,Torgersen,42.9,17.6,196,4700,male,2008\nAdelie,Torgersen,36.7,18.8,187,3800,female,2008\nAdelie,Torgersen,35.1,19.4,193,4200,male,2008\nAdelie,Dream,37.3,17.8,191,3350,female,2008\nAdelie,Dream,41.3,20.3,194,3550,male,2008\nAdelie,Dream,36.3,19.5,190,3800,male,2008\nAdelie,Dream,36.9,18.6,189,3500,female,2008\nAdelie,Dream,38.3,19.2,189,3950,male,2008\nAdelie,Dream,38.9,18.8,190,3600,female,2008\nAdelie,Dream,35.7,18,202,3550,female,2008\nAdelie,Dream,41.1,18.1,205,4300,male,2008\nAdelie,Dream,34,17.1,185,3400,female,2008\nAdelie,Dream,39.6,18.1,186,4450,male,2008\nAdelie,Dream,36.2,17.3,187,3300,female,2008\nAdelie,Dream,40.8,18.9,208,4300,male,2008\nAdelie,Dream,38.1,18.6,190,3700,female,2008\nAdelie,Dream,40.3,18.5,196,4350,male,2008\nAdelie,Dream,33.1,16.1,178,2900,female,2008\nAdelie,Dream,43.2,18.5,192,4100,male,2008\nAdelie,Biscoe,35,17.9,192,3725,female,2009\nAdelie,Biscoe,41,20,203,4725,male,2009\nAdelie,Biscoe,37.7,16,183,3075,female,2009\nAdelie,Biscoe,37.8,20,190,4250,male,2009\nAdelie,Biscoe,37.9,18.6,193,2925,female,2009\nAdelie,Biscoe,39.7,18.9,184,3550,male,2009\nAdelie,Biscoe,38.6,17.2,199,3750,female,2009\nAdelie,Biscoe,38.2,20,190,3900,male,2009\nAdelie,Biscoe,38.1,17,181,3175,female,2009\nAdelie,Biscoe,43.2,19,197,4775,male,2009\nAdelie,Biscoe,38.1,16.5,198,3825,female,2009\nAdelie,Biscoe,45.6,20.3,191,4600,male,2009\nAdelie,Biscoe,39.7,17.7,193,3200,female,2009\nAdelie,Biscoe,42.2,19.5,197,4275,male,2009\nAdelie,Biscoe,39.6,20.7,191,3900,female,2009\nAdelie,Biscoe,42.7,18.3,196,4075,male,2009\nAdelie,Torgersen,38.6,17,188,2900,female,2009\nAdelie,Torgersen,37.3,20.5,199,3775,male,2009\nAdelie,Torgersen,35.7,17,189,3350,female,2009\nAdelie,Torgersen,41.1,18.6,189,3325,male,2009\nAdelie,Torgersen,36.2,17.2,187,3150,female,2009\nAdelie,Torgersen,37.7,19.8,198,3500,male,2009\nAdelie,Torgersen,40.2,17,176,3450,female,2009\nAdelie,Torgersen,41.4,18.5,202,3875,male,2009\nAdelie,Torgersen,35.2,15.9,186,3050,female,2009\nAdelie,Torgersen,40.6,19,199,4000,male,2009\nAdelie,Torgersen,38.8,17.6,191,3275,female,2009\nAdelie,Torgersen,41.5,18.3,195,4300,male,2009\nAdelie,Torgersen,39,17.1,191,3050,female,2009\nAdelie,Torgersen,44.1,18,210,4000,male,2009\nAdelie,Torgersen,38.5,17.9,190,3325,female,2009\nAdelie,Torgersen,43.1,19.2,197,3500,male,2009\nAdelie,Dream,36.8,18.5,193,3500,female,2009\nAdelie,Dream,37.5,18.5,199,4475,male,2009\nAdelie,Dream,38.1,17.6,187,3425,female,2009\nAdelie,Dream,41.1,17.5,190,3900,male,2009\nAdelie,Dream,35.6,17.5,191,3175,female,2009\nAdelie,Dream,40.2,20.1,200,3975,male,2009\nAdelie,Dream,37,16.5,185,3400,female,2009\nAdelie,Dream,39.7,17.9,193,4250,male,2009\nAdelie,Dream,40.2,17.1,193,3400,female,2009\nAdelie,Dream,40.6,17.2,187,3475,male,2009\nAdelie,Dream,32.1,15.5,188,3050,female,2009\nAdelie,Dream,40.7,17,190,3725,male,2009\nAdelie,Dream,37.3,16.8,192,3000,female,2009\nAdelie,Dream,39,18.7,185,3650,male,2009\nAdelie,Dream,39.2,18.6,190,4250,male,2009\nAdelie,Dream,36.6,18.4,184,3475,female,2009\nAdelie,Dream,36,17.8,195,3450,female,2009\nAdelie,Dream,37.8,18.1,193,3750,male,2009\nAdelie,Dream,36,17.1,187,3700,female,2009\nAdelie,Dream,41.5,18.5,201,4000,male,2009\nGentoo,Biscoe,46.1,13.2,211,4500,female,2007\nGentoo,Biscoe,50,16.3,230,5700,male,2007\nGentoo,Biscoe,48.7,14.1,210,4450,female,2007\nGentoo,Biscoe,50,15.2,218,5700,male,2007\nGentoo,Biscoe,47.6,14.5,215,5400,male,2007\nGentoo,Biscoe,46.5,13.5,210,4550,female,2007\nGentoo,Biscoe,45.4,14.6,211,4800,female,2007\nGentoo,Biscoe,46.7,15.3,219,5200,male,2007\nGentoo,Biscoe,43.3,13.4,209,4400,female,2007\nGentoo,Biscoe,46.8,15.4,215,5150,male,2007\nGentoo,Biscoe,40.9,13.7,214,4650,female,2007\nGentoo,Biscoe,49,16.1,216,5550,male,2007\nGentoo,Biscoe,45.5,13.7,214,4650,female,2007\nGentoo,Biscoe,48.4,14.6,213,5850,male,2007\nGentoo,Biscoe,45.8,14.6,210,4200,female,2007\nGentoo,Biscoe,49.3,15.7,217,5850,male,2007\nGentoo,Biscoe,42,13.5,210,4150,female,2007\nGentoo,Biscoe,49.2,15.2,221,6300,male,2007\nGentoo,Biscoe,46.2,14.5,209,4800,female,2007\nGentoo,Biscoe,48.7,15.1,222,5350,male,2007\nGentoo,Biscoe,50.2,14.3,218,5700,male,2007\nGentoo,Biscoe,45.1,14.5,215,5000,female,2007\nGentoo,Biscoe,46.5,14.5,213,4400,female,2007\nGentoo,Biscoe,46.3,15.8,215,5050,male,2007\nGentoo,Biscoe,42.9,13.1,215,5000,female,2007\nGentoo,Biscoe,46.1,15.1,215,5100,male,2007\nGentoo,Biscoe,44.5,14.3,216,4100,NA,2007\nGentoo,Biscoe,47.8,15,215,5650,male,2007\nGentoo,Biscoe,48.2,14.3,210,4600,female,2007\nGentoo,Biscoe,50,15.3,220,5550,male,2007\nGentoo,Biscoe,47.3,15.3,222,5250,male,2007\nGentoo,Biscoe,42.8,14.2,209,4700,female,2007\nGentoo,Biscoe,45.1,14.5,207,5050,female,2007\nGentoo,Biscoe,59.6,17,230,6050,male,2007\nGentoo,Biscoe,49.1,14.8,220,5150,female,2008\nGentoo,Biscoe,48.4,16.3,220,5400,male,2008\nGentoo,Biscoe,42.6,13.7,213,4950,female,2008\nGentoo,Biscoe,44.4,17.3,219,5250,male,2008\nGentoo,Biscoe,44,13.6,208,4350,female,2008\nGentoo,Biscoe,48.7,15.7,208,5350,male,2008\nGentoo,Biscoe,42.7,13.7,208,3950,female,2008\nGentoo,Biscoe,49.6,16,225,5700,male,2008\nGentoo,Biscoe,45.3,13.7,210,4300,female,2008\nGentoo,Biscoe,49.6,15,216,4750,male,2008\nGentoo,Biscoe,50.5,15.9,222,5550,male,2008\nGentoo,Biscoe,43.6,13.9,217,4900,female,2008\nGentoo,Biscoe,45.5,13.9,210,4200,female,2008\nGentoo,Biscoe,50.5,15.9,225,5400,male,2008\nGentoo,Biscoe,44.9,13.3,213,5100,female,2008\nGentoo,Biscoe,45.2,15.8,215,5300,male,2008\nGentoo,Biscoe,46.6,14.2,210,4850,female,2008\nGentoo,Biscoe,48.5,14.1,220,5300,male,2008\nGentoo,Biscoe,45.1,14.4,210,4400,female,2008\nGentoo,Biscoe,50.1,15,225,5000,male,2008\nGentoo,Biscoe,46.5,14.4,217,4900,female,2008\nGentoo,Biscoe,45,15.4,220,5050,male,2008\nGentoo,Biscoe,43.8,13.9,208,4300,female,2008\nGentoo,Biscoe,45.5,15,220,5000,male,2008\nGentoo,Biscoe,43.2,14.5,208,4450,female,2008\nGentoo,Biscoe,50.4,15.3,224,5550,male,2008\nGentoo,Biscoe,45.3,13.8,208,4200,female,2008\nGentoo,Biscoe,46.2,14.9,221,5300,male,2008\nGentoo,Biscoe,45.7,13.9,214,4400,female,2008\nGentoo,Biscoe,54.3,15.7,231,5650,male,2008\nGentoo,Biscoe,45.8,14.2,219,4700,female,2008\nGentoo,Biscoe,49.8,16.8,230,5700,male,2008\nGentoo,Biscoe,46.2,14.4,214,4650,NA,2008\nGentoo,Biscoe,49.5,16.2,229,5800,male,2008\nGentoo,Biscoe,43.5,14.2,220,4700,female,2008\nGentoo,Biscoe,50.7,15,223,5550,male,2008\nGentoo,Biscoe,47.7,15,216,4750,female,2008\nGentoo,Biscoe,46.4,15.6,221,5000,male,2008\nGentoo,Biscoe,48.2,15.6,221,5100,male,2008\nGentoo,Biscoe,46.5,14.8,217,5200,female,2008\nGentoo,Biscoe,46.4,15,216,4700,female,2008\nGentoo,Biscoe,48.6,16,230,5800,male,2008\nGentoo,Biscoe,47.5,14.2,209,4600,female,2008\nGentoo,Biscoe,51.1,16.3,220,6000,male,2008\nGentoo,Biscoe,45.2,13.8,215,4750,female,2008\nGentoo,Biscoe,45.2,16.4,223,5950,male,2008\nGentoo,Biscoe,49.1,14.5,212,4625,female,2009\nGentoo,Biscoe,52.5,15.6,221,5450,male,2009\nGentoo,Biscoe,47.4,14.6,212,4725,female,2009\nGentoo,Biscoe,50,15.9,224,5350,male,2009\nGentoo,Biscoe,44.9,13.8,212,4750,female,2009\nGentoo,Biscoe,50.8,17.3,228,5600,male,2009\nGentoo,Biscoe,43.4,14.4,218,4600,female,2009\nGentoo,Biscoe,51.3,14.2,218,5300,male,2009\nGentoo,Biscoe,47.5,14,212,4875,female,2009\nGentoo,Biscoe,52.1,17,230,5550,male,2009\nGentoo,Biscoe,47.5,15,218,4950,female,2009\nGentoo,Biscoe,52.2,17.1,228,5400,male,2009\nGentoo,Biscoe,45.5,14.5,212,4750,female,2009\nGentoo,Biscoe,49.5,16.1,224,5650,male,2009\nGentoo,Biscoe,44.5,14.7,214,4850,female,2009\nGentoo,Biscoe,50.8,15.7,226,5200,male,2009\nGentoo,Biscoe,49.4,15.8,216,4925,male,2009\nGentoo,Biscoe,46.9,14.6,222,4875,female,2009\nGentoo,Biscoe,48.4,14.4,203,4625,female,2009\nGentoo,Biscoe,51.1,16.5,225,5250,male,2009\nGentoo,Biscoe,48.5,15,219,4850,female,2009\nGentoo,Biscoe,55.9,17,228,5600,male,2009\nGentoo,Biscoe,47.2,15.5,215,4975,female,2009\nGentoo,Biscoe,49.1,15,228,5500,male,2009\nGentoo,Biscoe,47.3,13.8,216,4725,NA,2009\nGentoo,Biscoe,46.8,16.1,215,5500,male,2009\nGentoo,Biscoe,41.7,14.7,210,4700,female,2009\nGentoo,Biscoe,53.4,15.8,219,5500,male,2009\nGentoo,Biscoe,43.3,14,208,4575,female,2009\nGentoo,Biscoe,48.1,15.1,209,5500,male,2009\nGentoo,Biscoe,50.5,15.2,216,5000,female,2009\nGentoo,Biscoe,49.8,15.9,229,5950,male,2009\nGentoo,Biscoe,43.5,15.2,213,4650,female,2009\nGentoo,Biscoe,51.5,16.3,230,5500,male,2009\nGentoo,Biscoe,46.2,14.1,217,4375,female,2009\nGentoo,Biscoe,55.1,16,230,5850,male,2009\nGentoo,Biscoe,44.5,15.7,217,4875,NA,2009\nGentoo,Biscoe,48.8,16.2,222,6000,male,2009\nGentoo,Biscoe,47.2,13.7,214,4925,female,2009\nGentoo,Biscoe,NA,NA,NA,NA,NA,2009\nGentoo,Biscoe,46.8,14.3,215,4850,female,2009\nGentoo,Biscoe,50.4,15.7,222,5750,male,2009\nGentoo,Biscoe,45.2,14.8,212,5200,female,2009\nGentoo,Biscoe,49.9,16.1,213,5400,male,2009\nChinstrap,Dream,46.5,17.9,192,3500,female,2007\nChinstrap,Dream,50,19.5,196,3900,male,2007\nChinstrap,Dream,51.3,19.2,193,3650,male,2007\nChinstrap,Dream,45.4,18.7,188,3525,female,2007\nChinstrap,Dream,52.7,19.8,197,3725,male,2007\nChinstrap,Dream,45.2,17.8,198,3950,female,2007\nChinstrap,Dream,46.1,18.2,178,3250,female,2007\nChinstrap,Dream,51.3,18.2,197,3750,male,2007\nChinstrap,Dream,46,18.9,195,4150,female,2007\nChinstrap,Dream,51.3,19.9,198,3700,male,2007\nChinstrap,Dream,46.6,17.8,193,3800,female,2007\nChinstrap,Dream,51.7,20.3,194,3775,male,2007\nChinstrap,Dream,47,17.3,185,3700,female,2007\nChinstrap,Dream,52,18.1,201,4050,male,2007\nChinstrap,Dream,45.9,17.1,190,3575,female,2007\nChinstrap,Dream,50.5,19.6,201,4050,male,2007\nChinstrap,Dream,50.3,20,197,3300,male,2007\nChinstrap,Dream,58,17.8,181,3700,female,2007\nChinstrap,Dream,46.4,18.6,190,3450,female,2007\nChinstrap,Dream,49.2,18.2,195,4400,male,2007\nChinstrap,Dream,42.4,17.3,181,3600,female,2007\nChinstrap,Dream,48.5,17.5,191,3400,male,2007\nChinstrap,Dream,43.2,16.6,187,2900,female,2007\nChinstrap,Dream,50.6,19.4,193,3800,male,2007\nChinstrap,Dream,46.7,17.9,195,3300,female,2007\nChinstrap,Dream,52,19,197,4150,male,2007\nChinstrap,Dream,50.5,18.4,200,3400,female,2008\nChinstrap,Dream,49.5,19,200,3800,male,2008\nChinstrap,Dream,46.4,17.8,191,3700,female,2008\nChinstrap,Dream,52.8,20,205,4550,male,2008\nChinstrap,Dream,40.9,16.6,187,3200,female,2008\nChinstrap,Dream,54.2,20.8,201,4300,male,2008\nChinstrap,Dream,42.5,16.7,187,3350,female,2008\nChinstrap,Dream,51,18.8,203,4100,male,2008\nChinstrap,Dream,49.7,18.6,195,3600,male,2008\nChinstrap,Dream,47.5,16.8,199,3900,female,2008\nChinstrap,Dream,47.6,18.3,195,3850,female,2008\nChinstrap,Dream,52,20.7,210,4800,male,2008\nChinstrap,Dream,46.9,16.6,192,2700,female,2008\nChinstrap,Dream,53.5,19.9,205,4500,male,2008\nChinstrap,Dream,49,19.5,210,3950,male,2008\nChinstrap,Dream,46.2,17.5,187,3650,female,2008\nChinstrap,Dream,50.9,19.1,196,3550,male,2008\nChinstrap,Dream,45.5,17,196,3500,female,2008\nChinstrap,Dream,50.9,17.9,196,3675,female,2009\nChinstrap,Dream,50.8,18.5,201,4450,male,2009\nChinstrap,Dream,50.1,17.9,190,3400,female,2009\nChinstrap,Dream,49,19.6,212,4300,male,2009\nChinstrap,Dream,51.5,18.7,187,3250,male,2009\nChinstrap,Dream,49.8,17.3,198,3675,female,2009\nChinstrap,Dream,48.1,16.4,199,3325,female,2009\nChinstrap,Dream,51.4,19,201,3950,male,2009\nChinstrap,Dream,45.7,17.3,193,3600,female,2009\nChinstrap,Dream,50.7,19.7,203,4050,male,2009\nChinstrap,Dream,42.5,17.3,187,3350,female,2009\nChinstrap,Dream,52.2,18.8,197,3450,male,2009\nChinstrap,Dream,45.2,16.6,191,3250,female,2009\nChinstrap,Dream,49.3,19.9,203,4050,male,2009\nChinstrap,Dream,50.2,18.8,202,3800,male,2009\nChinstrap,Dream,45.6,19.4,194,3525,female,2009\nChinstrap,Dream,51.9,19.5,206,3950,male,2009\nChinstrap,Dream,46.8,16.5,189,3650,female,2009\nChinstrap,Dream,45.7,17,195,3650,female,2009\nChinstrap,Dream,55.8,19.8,207,4000,male,2009\nChinstrap,Dream,43.5,18.1,202,3400,female,2009\nChinstrap,Dream,49.6,18.2,193,3775,male,2009\nChinstrap,Dream,50.8,19,210,4100,male,2009\nChinstrap,Dream,50.2,18.7,198,3775,female,2009\n";

  // studio/examples.mjs
  function example(key, station = "") {
    if (key === "revenue") {
      const s = parseCSV(
        t("Weekly stores.csv", "门店周报.csv"),
        t(
          "Region,Store,Revenue,Orders,Date\nEast,River,18600,124,2026-06-01\nSouth,Park,12200,87,2026-06-01\nNorth,Old Town,8400,60,2026-06-02\nWest,Hill,6700,54,2026-06-02\nEast,Harbor,15700,112,2026-06-03\nSouth,Palm,9100,64,2026-06-03\nWest,Valley,4400,27,2026-06-04\nNorth,Lake,11500,88,2026-06-04\nEast,Market,10500,76,2026-06-05\nNorth,Central,6900,43,2026-06-05\nSouth,Garden,11500,78,2026-06-06\nWest,Plaza,5500,36,2026-06-06\nNorth,Station,,42,2026-06-07",
          "区域,门店,销售额,订单数,日期\n华东,滨江店,18600,124,2026-06-01\n华南,公园店,12200,87,2026-06-01\n华北,老城店,8400,60,2026-06-02\n西南,山城店,6700,54,2026-06-02\n华东,海港店,15700,112,2026-06-03\n华南,棕榈店,9100,64,2026-06-03\n西南,溪谷店,4400,27,2026-06-04\n华北,湖畔店,11500,88,2026-06-04\n华东,市集店,10500,76,2026-06-05\n华北,中心店,6900,43,2026-06-05\n华南,花园店,11500,78,2026-06-06\n西南,广场店,5500,36,2026-06-06\n华北,车站店,,42,2026-06-07"
        )
      );
      s.warnings = [t("Fictional stores for practice.", "练习用虚构门店数据。")];
      const report = draft(
        [s],
        t("Sum revenue by region. Flag incomplete records.", "按区域汇总销售额，找出缺报的门店。"),
        "table",
        t("Weekly sales review", "门店销售周报")
      );
      if (typeof station === "string" && /^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(station)) {
        report.edits.push({
          source: s.id,
          line: s.rows.at(-1).line,
          col: 2,
          value: station,
          note: t("Late sales entry from the interactive example", "交互示例中的门店补报")
        });
      }
      return report;
    }
    if (key === "nature") {
      const s = parseCSV("penguins.csv", penguins_default);
      s.warnings = [
        t(
          "Palmer Station LTER · Gorman et al. · palmerpenguins (CC0). Body mass in grams.",
          "Palmer Station LTER · Gorman 等 · palmerpenguins（CC0）。体重单位为克。"
        )
      ];
      const d = draft(
        [s],
        t(
          "Compare mean body mass in grams by species. Exclude missing weights.",
          "按物种比较平均体重，体重单位为克，排除缺失的测量值。"
        ),
        "table",
        t("Palmer penguins · body mass", "帕尔默群岛企鹅 · 平均体重")
      );
      Object.assign(d.views[0], { key: 0, metric: 5, op: "avg", period: "raw" });
      return d;
    }
    if (key === "launch") {
      const s = makeText(
        t("Launch notes.md", "发布会纪要.md"),
        t(
          "Product launch · meeting notes\nDecision: Open the preview to returning customers first.\nAction: @Mina finish the bilingual invitation by 2027-01-04.\nAction: @Sam confirm the venue by 2027-01-05.\n- [x] @Noah confirm the demo laptop.\nAction: prepare a fallback recording by 2027-01-08.\nRisk: The venue has not confirmed the network connection.",
          "新品发布会 · 项目例会\n决定：先邀请老用户参加小范围体验。\n待办：@林夕 在 1月4日 前交付中英文邀请函。\n待办：@周舟 在 1月5日 前确认场地。\n- [x] @陈曦 确认演示电脑。\n待办：在 1月8日 前准备一份备用录屏。\n风险：场地还没有确认网络条件。"
        )
      );
      s.warnings = [t("Fictional meeting for practice.", "练习用虚构会议。")];
      return draft(
        [s],
        t(
          "Prepare an action list and identify missing owners or dates.",
          "整理行动清单，标出缺少负责人或截止日期的事项。"
        ),
        "actions",
        t("Launch checklist", "新品发布 · 行动清单")
      );
    }
    const sources = zh ? [
      [
        "门店访谈.txt",
        "门店负责人访谈\n每天闭店后要花二十分钟对账。\n现在的表格没告诉我漏填了哪笔订单。\n最想要的是直接定位差异。"
      ],
      [
        "运营访谈.txt",
        "运营负责人访谈\n周报的汇总已经够用了，但月末才发现费用没有分摊。\n希望每项差异都能看到负责人和原始单据。"
      ]
    ] : [
      [
        "Store interview.txt",
        "Store lead\nClosing out the books takes twenty minutes each day.\nThe spreadsheet does not show which order is missing.\nI want to jump to the discrepancy."
      ],
      [
        "Operations interview.txt",
        "Operations lead\nThe weekly totals work, but I only notice unallocated costs at month end.\nI want to see an owner and the source receipt for each discrepancy."
      ]
    ];
    return draft(
      sources.map(
        ([name, body]) => makeText(name, body, "line", [t("Fictional interview for practice.", "练习用虚构访谈。")])
      ),
      t(
        "Compare the two accounts. Cite the original observations.",
        "找出双方共同遇到的问题，保留原话作为依据。"
      ),
      "brief",
      t("Field interviews", "用户访谈摘要")
    );
  }
  __name(example, "example");

  // web/icons.mjs
  var paths = {
    plus: '<path d="M5 12h14" />\n  <path d="M12 5v14" />',
    minus: '<path d="M5 12h14" />',
    check: '<path d="M20 6 9 17l-5-5" />',
    "circle-check": '<circle cx="12" cy="12" r="10" />\n  <path d="m16 9-5.5 5.5L8 12" />',
    "circle-check-big": '<path d="M21.801 10A10 10 0 1 1 17 3.335" />\n  <path d="m9 11 3 3L22 4" />',
    "circle-x": '<circle cx="12" cy="12" r="10" />\n  <path d="m15 9-6 6" />\n  <path d="m9 9 6 6" />',
    "circle-alert": '<circle cx="12" cy="12" r="10" />\n  <line x1="12" x2="12" y1="8" y2="12" />\n  <line x1="12" x2="12.01" y1="16" y2="16" />',
    "circle-dot": '<circle cx="12" cy="12" r="1" />\n  <circle cx="12" cy="12" r="10" />',
    "circle-pause": '<circle cx="12" cy="12" r="10" />\n  <line x1="10" x2="10" y1="15" y2="9" />\n  <line x1="14" x2="14" y1="15" y2="9" />',
    "loader-circle": '<path d="M21 12a9 9 0 1 1-6.219-8.56" />',
    "arrow-up": '<path d="m5 12 7-7 7 7" />\n  <path d="M12 19V5" />',
    "arrow-right": '<path d="M5 12h14" />\n  <path d="m12 5 7 7-7 7" />',
    "arrow-left": '<path d="m12 19-7-7 7-7" />\n  <path d="M19 12H5" />',
    "arrow-up-right": '<path d="M7 7h10v10" />\n  <path d="M7 17 17 7" />',
    "arrow-down": '<path d="M12 5v14" />\n  <path d="m19 12-7 7-7-7" />',
    "arrow-right-left": '<path d="m16 3 4 4-4 4" />\n  <path d="M20 7H4" />\n  <path d="m8 21-4-4 4-4" />\n  <path d="M4 17h16" />',
    "arrow-down-to-line": '<path d="M12 17V3" />\n  <path d="m6 11 6 6 6-6" />\n  <path d="M19 21H5" />',
    "chevron-right": '<path d="m9 18 6-6-6-6" />',
    "chevron-down": '<path d="m6 9 6 6 6-6" />',
    "chevron-left": '<path d="m15 18-6-6 6-6" />',
    x: '<path d="M18 6 6 18" />\n  <path d="m6 6 12 12" />',
    "rotate-ccw": '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />\n  <path d="M3 3v5h5" />',
    "refresh-cw": '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />\n  <path d="M21 3v5h-5" />\n  <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />\n  <path d="M8 16H3v5" />',
    "rotate-cw": '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />\n  <path d="M21 3v5h-5" />',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />',
    "folder-git-2": '<path d="M18 19a5 5 0 0 1-5-5v8" />\n  <path d="M9 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v5" />\n  <circle cx="13" cy="12" r="2" />\n  <circle cx="20" cy="19" r="2" />',
    "folder-open": '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />',
    "folder-plus": '<path d="M12 10v6" />\n  <path d="M9 13h6" />\n  <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />',
    folders: '<path d="M20 5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2.5a1.5 1.5 0 0 1 1.2.6l.6.8a1.5 1.5 0 0 0 1.2.6z" />\n  <path d="M3 8.268a2 2 0 0 0-1 1.738V19a2 2 0 0 0 2 2h11a2 2 0 0 0 1.732-1" />',
    "git-branch": '<path d="M15 6a9 9 0 0 0-9 9V3" />\n  <circle cx="18" cy="6" r="3" />\n  <circle cx="6" cy="18" r="3" />',
    "git-fork": '<circle cx="12" cy="18" r="3" />\n  <circle cx="6" cy="6" r="3" />\n  <circle cx="18" cy="6" r="3" />\n  <path d="M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9" />\n  <path d="M12 12v3" />',
    "git-merge": '<circle cx="18" cy="18" r="3" />\n  <circle cx="6" cy="6" r="3" />\n  <path d="M6 21V9a9 9 0 0 0 9 9" />',
    "git-compare-arrows": '<circle cx="5" cy="6" r="3" />\n  <path d="M12 6h5a2 2 0 0 1 2 2v7" />\n  <path d="m15 9-3-3 3-3" />\n  <circle cx="19" cy="18" r="3" />\n  <path d="M12 18H7a2 2 0 0 1-2-2V9" />\n  <path d="m9 15 3 3-3 3" />',
    "git-commit-horizontal": '<circle cx="12" cy="12" r="3" />\n  <line x1="3" x2="9" y1="12" y2="12" />\n  <line x1="15" x2="21" y1="12" y2="12" />',
    "git-pull-request": '<circle cx="18" cy="18" r="3" />\n  <circle cx="6" cy="6" r="3" />\n  <path d="M13 6h3a2 2 0 0 1 2 2v7" />\n  <line x1="6" x2="6" y1="9" y2="21" />',
    "file-code": '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />\n  <path d="M14 2v5a1 1 0 0 0 1 1h5" />\n  <path d="M10 12.5 8 15l2 2.5" />\n  <path d="m14 12.5 2 2.5-2 2.5" />',
    "file-diff": '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />\n  <path d="M9 10h6" />\n  <path d="M12 13V7" />\n  <path d="M9 17h6" />',
    "file-text": '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />\n  <path d="M14 2v5a1 1 0 0 0 1 1h5" />\n  <path d="M10 9H8" />\n  <path d="M16 13H8" />\n  <path d="M16 17H8" />',
    files: '<path d="M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8" />\n  <path d="M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z" />\n  <path d="M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1" />',
    logs: '<path d="M3 5h1" />\n  <path d="M3 12h1" />\n  <path d="M3 19h1" />\n  <path d="M8 5h1" />\n  <path d="M8 12h1" />\n  <path d="M8 19h1" />\n  <path d="M13 5h8" />\n  <path d="M13 12h8" />\n  <path d="M13 19h8" />',
    "list-checks": '<path d="M13 5h8" />\n  <path d="M13 12h8" />\n  <path d="M13 19h8" />\n  <path d="m3 17 2 2 4-4" />\n  <path d="m3 7 2 2 4-4" />',
    "clipboard-list": '<rect width="8" height="4" x="8" y="2" rx="1" ry="1" />\n  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />\n  <path d="M12 11h4" />\n  <path d="M12 16h4" />\n  <path d="M8 11h.01" />\n  <path d="M8 16h.01" />',
    "clipboard-check": '<rect width="8" height="4" x="8" y="2" rx="1" ry="1" />\n  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />\n  <path d="m9 14 2 2 4-4" />',
    "shield-check": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />\n  <path d="m9 12 2 2 4-4" />',
    play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />',
    square: '<rect width="18" height="18" x="3" y="3" rx="2" />',
    "square-terminal": '<path d="m7 11 2-2-2-2" />\n  <path d="M11 13h4" />\n  <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />',
    terminal: '<path d="M12 19h8" />\n  <path d="m4 17 6-6-6-6" />',
    "code-xml": '<path d="m18 16 4-4-4-4" />\n  <path d="m6 8-4 4 4 4" />\n  <path d="m14.5 4-5 16" />',
    "panels-top-left": '<rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M3 9h18" />\n  <path d="M9 21V9" />',
    "panel-left": '<rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M9 3v18" />',
    "panel-right": '<rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M15 3v18" />',
    settings: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" />\n  <circle cx="12" cy="12" r="3" />',
    "settings-2": '<path d="M14 17H5" />\n  <path d="M19 7h-9" />\n  <circle cx="17" cy="17" r="3" />\n  <circle cx="7" cy="7" r="3" />',
    search: '<path d="m21 21-4.34-4.34" />\n  <circle cx="11" cy="11" r="8" />',
    "list-filter": '<path d="M2 5h20" />\n  <path d="M6 12h12" />\n  <path d="M9 19h6" />',
    keyboard: '<path d="M10 8h.01" />\n  <path d="M12 12h.01" />\n  <path d="M14 8h.01" />\n  <path d="M16 12h.01" />\n  <path d="M18 8h.01" />\n  <path d="M6 8h.01" />\n  <path d="M7 16h10" />\n  <path d="M8 12h.01" />\n  <rect width="20" height="16" x="2" y="4" rx="2" />',
    command: '<path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />',
    network: '<rect x="16" y="16" width="6" height="6" rx="1" />\n  <rect x="2" y="16" width="6" height="6" rx="1" />\n  <rect x="9" y="2" width="6" height="6" rx="1" />\n  <path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" />\n  <path d="M12 12V8" />',
    cable: '<path d="M17 19a1 1 0 0 1-1-1v-2a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2a1 1 0 0 1-1 1z" />\n  <path d="M17 21v-2" />\n  <path d="M19 14V6.5a1 1 0 0 0-7 0v11a1 1 0 0 1-7 0V10" />\n  <path d="M21 21v-2" />\n  <path d="M3 5V3" />\n  <path d="M4 10a2 2 0 0 1-2-2V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2a2 2 0 0 1-2 2z" />\n  <path d="M7 5V3" />',
    languages: '<path d="m5 8 6 6" />\n  <path d="m4 14 6-6 2-3" />\n  <path d="M2 5h12" />\n  <path d="M7 2h1" />\n  <path d="m22 22-5-10-5 10" />\n  <path d="M14 18h6" />',
    unplug: '<path d="m19 5 3-3" />\n  <path d="m2 22 3-3" />\n  <path d="M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4Z" />\n  <path d="M7.5 13.5 10 11" />\n  <path d="M10.5 16.5 13 14" />\n  <path d="m12 6 6 6 2.3-2.3a2.4 2.4 0 0 0 0-3.4l-2.6-2.6a2.4 2.4 0 0 0-3.4 0Z" />',
    plug: '<path d="M12 22v-5" />\n  <path d="M15 8V2" />\n  <path d="M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z" />\n  <path d="M9 8V2" />',
    zap: '<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z" />',
    cpu: '<path d="M12 20v2" />\n  <path d="M12 2v2" />\n  <path d="M17 20v2" />\n  <path d="M17 2v2" />\n  <path d="M2 12h2" />\n  <path d="M2 17h2" />\n  <path d="M2 7h2" />\n  <path d="M20 12h2" />\n  <path d="M20 17h2" />\n  <path d="M20 7h2" />\n  <path d="M7 20v2" />\n  <path d="M7 2v2" />\n  <rect x="4" y="4" width="16" height="16" rx="2" />\n  <rect x="8" y="8" width="8" height="8" rx="1" />',
    bot: '<path d="M12 8V4H8" />\n  <rect width="16" height="12" x="4" y="8" rx="2" />\n  <path d="M2 14h2" />\n  <path d="M20 14h2" />\n  <path d="M15 13v2" />\n  <path d="M9 13v2" />',
    workflow: '<rect width="8" height="8" x="3" y="3" rx="2" />\n  <path d="M7 11v4a2 2 0 0 0 2 2h4" />\n  <rect width="8" height="8" x="13" y="13" rx="2" />',
    activity: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />',
    "messages-square": '<path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />\n  <path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1" />',
    "message-square": '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" />',
    "message-square-plus": '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" />\n  <path d="M12 8v6" />\n  <path d="M9 11h6" />',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />\n  <path d="M3 3v5h5" />\n  <path d="M12 7v5l4 2" />',
    "scroll-text": '<path d="M15 12h-5" />\n  <path d="M15 8h-5" />\n  <path d="M19 17V5a2 2 0 0 0-2-2H4" />\n  <path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3" />',
    "text-search": '<path d="M21 5H3" />\n  <path d="M10 12H3" />\n  <path d="M10 19H3" />\n  <circle cx="17" cy="15" r="3" />\n  <path d="m21 19-1.9-1.9" />',
    save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />\n  <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" />\n  <path d="M7 3v4a1 1 0 0 0 1 1h7" />',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2" />\n  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />',
    "copy-check": '<path d="m12 15 2 2 4-4" />\n  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />\n  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />',
    download: '<path d="M12 15V3" />\n  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />\n  <path d="m7 10 5 5 5-5" />',
    "external-link": '<path d="M15 3h6v6" />\n  <path d="M10 14 21 3" />\n  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />',
    "key-round": '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" />\n  <circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />',
    "lock-keyhole": '<circle cx="12" cy="16" r="1" />\n  <rect x="3" y="10" width="18" height="12" rx="2" />\n  <path d="M7 10V7a5 5 0 0 1 10 0v3" />',
    eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />\n  <circle cx="12" cy="12" r="3" />',
    "eye-off": '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49" />\n  <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />\n  <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />\n  <path d="m2 2 20 20" />',
    "trash-2": '<path d="M10 11v6" />\n  <path d="M14 11v6" />\n  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />\n  <path d="M3 6h18" />\n  <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />',
    "undo-2": '<path d="M9 14 4 9l5-5" />\n  <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11" />',
    pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />\n  <path d="m15 5 4 4" />',
    "pencil-line": '<path d="M13 21h8" />\n  <path d="m15 5 4 4" />\n  <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />',
    "triangle-alert": '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />\n  <path d="M12 9v4" />\n  <path d="M12 17h.01" />',
    info: '<circle cx="12" cy="12" r="10" />\n  <path d="M12 16v-4" />\n  <path d="M12 8h.01" />',
    "clock-3": '<circle cx="12" cy="12" r="10" />\n  <path d="M12 6v6h4" />',
    timer: '<line x1="10" x2="14" y1="2" y2="2" />\n  <line x1="12" x2="15" y1="14" y2="11" />\n  <circle cx="12" cy="14" r="8" />',
    radio: '<path d="M16.247 7.761a6 6 0 0 1 0 8.478" />\n  <path d="M19.075 4.933a10 10 0 0 1 0 14.134" />\n  <path d="M4.925 19.067a10 10 0 0 1 0-14.134" />\n  <path d="M7.753 16.239a6 6 0 0 1 0-8.478" />\n  <circle cx="12" cy="12" r="2" />',
    "circle-help": '<circle cx="12" cy="12" r="10" />\n  <path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5" />\n  <path d="M12 17h.01" />',
    "circle-play": '<path d="M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z" />\n  <circle cx="12" cy="12" r="10" />',
    laptop: '<path d="M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z" />\n  <path d="M20.054 15.987H3.946" />',
    ellipsis: '<circle cx="12" cy="12" r="1" />\n  <circle cx="19" cy="12" r="1" />\n  <circle cx="5" cy="12" r="1" />',
    bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0" />\n  <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />',
    "hard-drive": '<path d="M10 16h.01" />\n  <path d="M2.212 11.577a2 2 0 0 0-.212.896V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.527a2 2 0 0 0-.212-.896L18.55 5.11A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />\n  <path d="M21.946 12.013H2.054" />\n  <path d="M6 16h.01" />',
    layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />\n  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />\n  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />',
    "layers-2": '<path d="M13 13.74a2 2 0 0 1-2 0L2.5 8.87a1 1 0 0 1 0-1.74L11 2.26a2 2 0 0 1 2 0l8.5 4.87a1 1 0 0 1 0 1.74z" />\n  <path d="m20 14.285 1.5.845a1 1 0 0 1 0 1.74L13 21.74a2 2 0 0 1-2 0l-8.5-4.87a1 1 0 0 1 0-1.74l1.5-.845" />',
    "gallery-horizontal-end": '<path d="M2 7v10" />\n  <path d="M6 5v14" />\n  <rect width="12" height="18" x="10" y="3" rx="2" />',
    split: '<path d="M16 3h5v5" />\n  <path d="M8 3H3v5" />\n  <path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3" />\n  <path d="m15 9 6-6" />',
    shuffle: '<path d="m18 14 4 4-4 4" />\n  <path d="m18 2 4 4-4 4" />\n  <path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22" />\n  <path d="M2 6h1.972a4 4 0 0 1 3.6 2.2" />\n  <path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45" />',
    "chart-no-axes-column": '<path d="M5 21v-6" />\n  <path d="M12 21V3" />\n  <path d="M19 21V9" />',
    "receipt-text": '<path d="M13 16H8" />\n  <path d="M14 8H8" />\n  <path d="M16 12H8" />\n  <path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z" />',
    tickets: '<path d="m3.173 8.18 11-5a2 2 0 0 1 2.647.993L18.56 8" />\n  <path d="M6 10V8" />\n  <path d="M6 14v1" />\n  <path d="M6 19v2" />\n  <rect x="2" y="8" width="20" height="13" rx="2" />',
    ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />\n  <path d="M13 5v2" />\n  <path d="M13 17v2" />\n  <path d="M13 11v2" />',
    "ticket-check": '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />\n  <path d="m9 12 2 2 4-4" />',
    users: '<path d="M14 22v-1a3 3 0 0 0-3-3H5a3 3 0 0 0-3 3v1" />\n  <path d="M22 16v-1a3 3 0 0 0-3-3h-4" />\n  <circle cx="16" cy="5" r="3" />\n  <circle cx="8" cy="11" r="3" />',
    "user-round": '<circle cx="12" cy="8" r="5" />\n  <path d="M20 21a8 8 0 0 0-16 0" />',
    "music-2": '<path d="m19 6-5.2-3.9a.5.5 0 0 0-.8.4V18" />\n  <circle cx="9" cy="18" r="4" />',
    "audio-lines": '<path d="M2 10v3" />\n  <path d="M6 6v11" />\n  <path d="M10 3v18" />\n  <path d="M14 8v7" />\n  <path d="M18 5v13" />\n  <path d="M22 10v3" />',
    "scan-line": '<path d="M3 7V5a2 2 0 0 1 2-2h2" />\n  <path d="M17 3h2a2 2 0 0 1 2 2v2" />\n  <path d="M21 17v2a2 2 0 0 1-2 2h-2" />\n  <path d="M7 21H5a2 2 0 0 1-2-2v-2" />\n  <path d="M7 12h10" />',
    sparkle: '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />',
    "book-open": '<path d="M12 5v16" />\n  <path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" />',
    package: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />\n  <path d="M12 22V12" />\n  <polyline points="3.29 7 12 12 20.71 7" />\n  <path d="m7.5 4.27 9 5.15" />',
    "maximize-2": '<path d="M15 3h6v6" />\n  <path d="m21 3-7 7" />\n  <path d="m3 21 7-7" />\n  <path d="M9 21H3v-6" />',
    "minimize-2": '<path d="m14 10 7-7" />\n  <path d="M20 10h-6V4" />\n  <path d="m3 21 7-7" />\n  <path d="M4 14h6v6" />',
    "badge-check": '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76" />\n  <path d="m16 9-5.5 5.5L8 12" />',
    braces: '<path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1" />\n  <path d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1" />',
    "align-left": '<path d="M21 5H3" />\n  <path d="M15 12H3" />\n  <path d="M17 19H3" />',
    "step-forward": '<path d="M10.029 4.285A2 2 0 0 0 7 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z" />\n  <path d="M3 4v16" />',
    "git-graph": '<circle cx="5" cy="6" r="3" />\n  <path d="M5 9v6" />\n  <circle cx="5" cy="18" r="3" />\n  <path d="M12 3v18" />\n  <circle cx="19" cy="6" r="3" />\n  <path d="M16 15.7A9 9 0 0 0 19 9" />',
    gauge: '<path d="m12 14 4-4" />\n  <path d="M3.34 19a10 10 0 1 1 17.32 0" />',
    archive: '<rect width="20" height="5" x="2" y="3" rx="1" />\n  <path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" />\n  <path d="M10 12h4" />',
    library: '<path d="m16 6 4 14" />\n  <path d="M12 6v14" />\n  <path d="M8 8v12" />\n  <path d="M4 4v16" />',
    "rows-2": '<rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M3 12h18" />',
    "list-tree": '<path d="M8 5h13" />\n  <path d="M13 12h8" />\n  <path d="M13 19h8" />\n  <path d="M3 10a2 2 0 0 0 2 2h3" />\n  <path d="M3 5v12a2 2 0 0 0 2 2h3" />',
    "layout-grid": '<rect width="7" height="7" x="3" y="3" rx="1" />\n  <rect width="7" height="7" x="14" y="3" rx="1" />\n  <rect width="7" height="7" x="14" y="14" rx="1" />\n  <rect width="7" height="7" x="3" y="14" rx="1" />',
    hand: '<path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2" />\n  <path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2" />\n  <path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8" />\n  <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />',
    "play-circle": '<path d="M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z" />\n  <circle cx="12" cy="12" r="10" />',
    "file-search": '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />\n  <path d="M14 2v5a1 1 0 0 0 1 1h5" />\n  <circle cx="11.5" cy="14.5" r="2.5" />\n  <path d="M13.3 16.3 15 18" />',
    "sliders-horizontal": '<path d="M10 5H3" />\n  <path d="M12 19H3" />\n  <path d="M14 3v4" />\n  <path d="M16 17v4" />\n  <path d="M21 12h-9" />\n  <path d="M21 19h-5" />\n  <path d="M21 5h-7" />\n  <path d="M8 10v4" />\n  <path d="M8 12H3" />',
    send: '<path d="M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z" />\n  <path d="M20.7 3.3 9.34 14.66" />',
    compass: '<circle cx="12" cy="12" r="10" />\n  <path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z" />',
    "square-pen": '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />\n  <path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />',
    link: '<path d="m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13" />\n  <path d="m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11" />\n  <path d="m9 15 6-6" />',
    "monitor-smartphone": '<path d="M10 14v4" />\n  <path d="M18 5a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h7" />\n  <path d="M7 18h4" />\n  <rect x="15" y="9" width="7" height="12" rx="2" />',
    server: '<rect width="20" height="8" x="2" y="2" rx="2" ry="2" />\n  <rect width="20" height="8" x="2" y="14" rx="2" ry="2" />\n  <line x1="6" x2="6.01" y1="6" y2="6" />\n  <line x1="6" x2="6.01" y1="18" y2="18" />',
    "git-compare": '<circle cx="18" cy="18" r="3" />\n  <circle cx="6" cy="6" r="3" />\n  <path d="M13 6h3a2 2 0 0 1 2 2v7" />\n  <path d="M11 18H8a2 2 0 0 1-2-2V9" />'
  };
  function icon(name, size2 = 17) {
    return `<svg class="icon" aria-hidden="true" width="${size2}" height="${size2}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name] ?? paths.info}</svg>`;
  }
  __name(icon, "icon");

  // web/tickets.mjs
  function original2(holder, queue) {
    return { holder, queue };
  }
  __name(original2, "original");
  function quick(holder, queue) {
    return { holder: null, queue };
  }
  __name(quick, "quick");
  function firstTry(holder, queue) {
    const [next, ...rest] = queue;
    return { holder: next ?? null, queue: rest };
  }
  __name(firstTry, "firstTry");
  function fixed(holder, queue) {
    const [next, ...rest] = new Set(queue);
    return { holder: next ?? null, queue: rest };
  }
  __name(fixed, "fixed");
  function evaluate(release) {
    const first = release("Lin", ["Mia", "Noah"]);
    const duplicate = release("Lin", ["Mia", "Mia", "Noah"]);
    const empty2 = release("Lin", []);
    return [
      first.holder === "Mia" && first.queue.join(",") === "Noah",
      duplicate.holder === "Mia" && duplicate.queue.join(",") === "Noah",
      empty2.holder === null && empty2.queue.length === 0
    ];
  }
  __name(evaluate, "evaluate");
  function source(fn) {
    return "export " + String(fn).replace("function " + fn.name, "function release") + "\n";
  }
  __name(source, "source");

  // site/demo.mjs
  var zh2 = document.documentElement.lang === "zh-CN";
  var t2 = /* @__PURE__ */ __name((en, cn) => zh2 ? cn : en, "t");
  var el = /* @__PURE__ */ __name((id2) => document.getElementById(id2), "el");
  var i = icon;
  var names = { Lin: t2("Lin", "小林"), Mia: t2("Mia", "小米"), Noah: t2("Noah", "阿诺") };
  var empty = t2("Available", "空座");
  var start = ["Mia", "Mia", "Noah"];
  var description = [
    t2("Next fan gets the seat", "第一位候补拿到票"),
    t2("Nobody can queue twice", "一个人只能排一次"),
    t2("No waitlist? Release the seat", "无人候补时释放座位")
  ];
  var answers = [
    t2("A · Free up the seat", "方案 A · 直接放票"),
    t2("B · Take the first in line", "方案 B · 顺序补位")
  ];
  var label = [
    t2("One seat, three rules", "一张票，三条规则"),
    t2("Pick a version to inspect", "点一份方案看哪里错了"),
    t2("B now passes all three checks", "方案 B 修好了"),
    t2("Mia gets the ticket!", "小米拿到票了！")
  ];
  var ctas = [
    t2("Compare two solutions", "对比两份方案"),
    t2("Fix the duplicate in B", "修复 B 的重复候补"),
    t2("Apply B to the ticket", "采用 B，交出这张票"),
    t2("Undo the change", "撤回这次改动")
  ];
  var step = 0;
  var preview = 1;
  var run = /* @__PURE__ */ __name((fn) => fn("Lin", start.slice()), "run");
  var list = /* @__PURE__ */ __name((result) => description.map(
    (text, j) => `<li class="${result ? result[j] ? "good" : "bad" : ""}">${i(result ? result[j] ? "circle-check" : "circle-x" : "circle-dot", 16)}<span>${text}</span></li>`
  ).join(""), "list");
  function compare() {
    return [quick, firstTry].map((fn, j) => {
      const passed = evaluate(fn).filter(Boolean).length;
      const msg = j === 0 ? t2("The ticket is vacant. Nobody moves up.", "座位空了，候补的人没拿到票。") : t2("Mia gets the seat but stays in line.", "小米拿到了票，却还在排队。");
      return `<button type="button" data-preview="${j}" aria-pressed="${j === preview}">
      <b>${answers[j]} <em class="bad">${i("circle-x", 15)} ${t2(3 - passed + " failed", 3 - passed + " 项没过")}</em></b><span>${msg}</span></button>`;
    }).join("");
  }
  __name(compare, "compare");
  function show() {
    const fn = step === 0 ? original2 : step === 1 ? [quick, firstTry][preview] : fixed;
    const result = run(fn);
    el("owner").textContent = names[result.holder] || empty;
    el("queue").innerHTML = result.queue.map((id2, k) => `<b class="${step === 1 && preview === 1 && k === 0 ? "bad" : ""}">${names[id2]}</b>`).join(i("chevron-right", 14));
    const initial = t2("Before return", "退票前");
    const repaired = t2("B · Fixed preview", "方案 B · 修复预览");
    const status = [
      initial,
      answers[preview] + t2(" · Preview", " · 预览"),
      repaired,
      t2("Applied in this example", "已在示例中采用")
    ][step];
    el("pass").dataset.state = step;
    el("scene").innerHTML = i(step === 3 ? "ticket-check" : "eye", 15) + status;
    const body = step === 1 ? `<div class="compare">${compare()}</div>` : step === 3 ? `<p class="complete">${t2("Mia left the waitlist. Noah is next. In the local app, applying a verified solution writes the changes to your project.", "小米退出了候补队列，阿诺成为下一位。在本地工作台里，采用会把验收通过的改动写回你的项目。")}</p>` : `<ul class="checklist">${list(step === 2 ? evaluate(fn) : null)}</ul>`;
    el("demo-state").innerHTML = `<h3>${label[step]}</h3>${body}`;
    el("code").textContent = "// " + status + "\n" + source(fn) + "\n" + String(evaluate);
    el("next").innerHTML = ctas[step] + i(step === 3 ? "undo-2" : step === 2 ? "git-merge" : "arrow-right", 17);
    el("next").classList.toggle("subtle", step === 3);
    el("restart").hidden = step === 0 || step === 3;
    el("download-now").hidden = step !== 3;
    el("steps").querySelectorAll("span").forEach((part, k) => {
      part.className = k === Math.max(0, step - 1) ? "on" : k < step - 1 ? "done" : "";
    });
  }
  __name(show, "show");
  el("demo-state").addEventListener("click", (e) => {
    const item = e.target.closest("[data-preview]");
    if (!item) return;
    preview = Number(item.dataset.preview);
    show();
    document.querySelector('[data-preview="' + preview + '"]').focus({ preventScroll: true });
  });
  el("next").addEventListener("click", () => {
    step = (step + 1) % 4;
    preview = 1;
    show();
  });
  el("restart").addEventListener("click", () => {
    step = 0;
    show();
    el("next").focus({ preventScroll: true });
  });
  show();

  // site/landing.mjs
  language(document.documentElement.lang.startsWith("zh"));
  var get = /* @__PURE__ */ __name((id2) => document.getElementById(id2), "get");
  var amount = get("station");
  var open = get("open-example");
  var destination = open.href;
  var chosen = "";
  var last;
  function source2(name) {
    chosen = name;
    const rows = workingTable(last, last.views[0].source).rows.filter((r) => r.cells[0] === name);
    const n = rows.filter((r) => r.cells[2] !== "").length;
    get("detail-label").textContent = t(
      `${name} · ${n} of ${rows.length} stores included`,
      `${name} · 计入 ${n} / ${rows.length} 家门店`
    );
    get("breakdown").innerHTML = rows.map(
      ({ line, cells }) => `<li><span>${esc(cells[1])}</span><small>${t("Row ", "第 ") + line + t("", " 行")}</small><b>${cells[2] === "" ? t("Missing", "缺报") : fmt(Number(cells[2]))}</b></li>`
    ).join("");
    for (const b of get("bars").querySelectorAll("button"))
      b.setAttribute("aria-pressed", String(b.dataset.label === name));
  }
  __name(source2, "source");
  function recalc(useNorth = false) {
    const value = amount.value.trim().replaceAll("，", ",");
    const normal = /^(?:0|[1-9]\d{0,7}|[1-9]\d{0,2}(?:,\d{3}){1,2})(?:\.\d{1,2})?$/;
    if (value && (!normal.test(value) || Number(value.replaceAll(",", "")) >= 1e8)) {
      get("input-warning").hidden = false;
      amount.setAttribute("aria-invalid", "true");
      open.removeAttribute("href");
      return;
    }
    amount.removeAttribute("aria-invalid");
    get("input-warning").hidden = true;
    const money = value.replaceAll(",", "");
    last = example("revenue", money);
    const a = analyze(workingTable(last, last.views[0].source), last.views[0]);
    const top = a.highest;
    const names2 = a.groups.filter((g) => g.value === top.value).map((g) => g.label).join(t(" and ", "和"));
    get("finding").textContent = a.ties > 1 ? t(names2 + " tie for first", names2 + "并列第一") : t(names2 + " takes the lead", names2 + "销售额最高");
    get("total").textContent = t(
      `${a.reasons.used} stores · ${fmt(a.total)} in sales`,
      `已计入 ${a.reasons.used} 家，合计销售额 ${fmt(a.total)} 元`
    );
    get("bars").innerHTML = a.groups.map(
      (g, i2) => `<button type="button" data-label="${esc(g.label)}"><span>${esc(g.label)}</span><svg aria-hidden="true" viewBox="0 0 100 12" preserveAspectRatio="none"><rect x="0" y="0" width="100" height="12" class="track"/><rect x="0" y="0" width="${100 * g.value / top.value}" height="12" class="level${top.value === g.value ? " high" : ""}"/></svg><strong>${fmt(g.value)}</strong>${icon("chevron-right", 15)}</button>`
    ).join("");
    const region = last.sources[0].rows.at(-1).cells[0];
    source2(useNorth ? region : chosen || top.label);
    open.href = destination + (money ? "#station=" + money : "");
  }
  __name(recalc, "recalc");
  get("bars").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) source2(b.dataset.label);
  });
  amount.addEventListener("input", () => recalc(true));
  get("add-sale").onclick = () => {
    amount.value = "19,800";
    recalc(true);
  };
  get("clear-sale").onclick = () => {
    amount.value = "";
    chosen = "";
    recalc();
  };
  recalc();
  var selectors = [...document.querySelectorAll(".switches button")];
  function select(index) {
    const target = selectors[index];
    for (const x of selectors) x.setAttribute("aria-pressed", String(x === target));
    for (const p of document.querySelectorAll(".workspace-view"))
      p.hidden = target.getAttribute("aria-controls") !== p.id;
  }
  __name(select, "select");
  selectors.forEach((b, i2) => {
    b.onclick = () => select(i2);
    b.onkeydown = (e) => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      const next = (i2 + (e.key === "ArrowLeft" ? selectors.length - 1 : 1)) % selectors.length;
      select(next);
      selectors[next].focus();
    };
  });
  var locale = get("locale");
  var address = locale.href;
  function links() {
    locale.href = address + location.hash;
    if (location.hash === "#tickets") get("tickets").open = true;
  }
  __name(links, "links");
  addEventListener("hashchange", links);
  links();
  var film = matchMedia("(prefers-reduced-motion: no-preference)");
  if (film.matches && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.classList.add("arrived");
            observer.unobserve(e.target);
          }
      },
      { rootMargin: "0px 0px -3% 0px" }
    );
    for (const el2 of document.querySelectorAll(".reveal")) observer.observe(el2);
  }
})();
