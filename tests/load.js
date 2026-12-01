// Carrega data.js + engine.js num contexto isolado (sem DOM), com localStorage falso.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
module.exports = function load() {
  const store = {};
  const ctx = {
    module: { exports: {} }, console, Math, Date, Number, String, Object, Array, Set, JSON, crypto: require('crypto'),
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => delete store[k] },
  };
  const src = ['data.js', 'engine.js'].map((f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8')).join('\n');
  vm.runInNewContext(src, ctx);
  return { ...ctx.module.exports, store };
};
