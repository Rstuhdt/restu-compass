/* RESTU COMPASS - Anti-Prototype Pollution Safe JSON Utilities (src/security/safeJson.js) */
(function (global) {
  'use strict';

  var FORBIDDEN_KEYS = {
    __proto__: true,
    constructor: true,
    prototype: true
  };

  function isPlainObject(val) {
    if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
    var proto = Object.getPrototypeOf(val);
    return proto === Object.prototype || proto === null;
  }

  function sanitizePlainValue(val, depth) {
    if (depth > 28) return null;
    if (val === null || val === undefined) return val;
    var t = typeof val;
    if (t === 'string' || t === 'number' || t === 'boolean') return val;
    if (Array.isArray(val)) {
      var arr = [];
      for (var i = 0; i < val.length; i++) {
        arr.push(sanitizePlainValue(val[i], depth + 1));
      }
      return arr;
    }
    if (isPlainObject(val)) {
      var out = {};
      var keys = Object.keys(val);
      for (var j = 0; j < keys.length; j++) {
        var k = keys[j];
        if (Object.prototype.hasOwnProperty.call(FORBIDDEN_KEYS, k)) continue;
        var clean = sanitizePlainValue(val[k], depth + 1);
        if (clean !== undefined) {
          Object.defineProperty(out, k, {
            value: clean,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
      return out;
    }
    return undefined;
  }

  function safeReviver(key, value) {
    if (key && Object.prototype.hasOwnProperty.call(FORBIDDEN_KEYS, String(key))) {
      return undefined;
    }
    return value;
  }

  function safeJsonParse(rawText, fallback) {
    var hasFb = arguments.length >= 2;
    if (rawText === null || rawText === undefined) {
      return hasFb ? fallback : null;
    }
    if (typeof rawText === 'object') {
      return sanitizePlainValue(rawText, 0);
    }
    if (typeof rawText !== 'string') {
      return hasFb ? fallback : null;
    }
    var trimmed = rawText.trim();
    if (!trimmed) return hasFb ? fallback : null;
    try {
      var parsed = JSON.parse(trimmed, safeReviver);
      return sanitizePlainValue(parsed, 0);
    } catch (e) {
      if (hasFb) return fallback;
      throw e;
    }
  }

  function createLookupMap(initial) {
    var m = Object.create(null);
    if (initial && typeof initial === 'object') {
      var keys = Object.keys(initial);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (!Object.prototype.hasOwnProperty.call(FORBIDDEN_KEYS, k)) {
          m[k] = initial[k];
        }
      }
    }
    return m;
  }

  var api = {
    safeJsonParse: safeJsonParse,
    sanitizePlainValue: function (v) { return sanitizePlainValue(v, 0); },
    createLookupMap: createLookupMap,
    isForbiddenKey: function (k) {
      return Object.prototype.hasOwnProperty.call(FORBIDDEN_KEYS, String(k || ''));
    }
  };

  global.RC_SAFE_JSON = api;
})(typeof window !== 'undefined' ? window : globalThis);
