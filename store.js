"use strict";

// 遊んだ記録を端末(localStorage)に保存する。
// プライベートブラウズなどで保存できないときも、そのまま遊べるようにする
const store = (() => {
  const KEY = "tokunoshima-puzzle:v1";
  const count = (n) => (Number.isInteger(n) && n > 0 ? n : 0);

  // 壊れた記録や、データの変更で無くなったIDを読み込まないよう、必要なものだけ拾う
  function load() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (_) { /* 初回と同じ扱い */ }
    if (!raw || typeof raw !== "object") raw = {};
    const known = new Set([...VILLAGES, ...SPOTS].map((v) => v.id));
    const data = {
      sound: raw.sound === true,
      found: Array.isArray(raw.found) ? [...new Set(raw.found)].filter((id) => known.has(id)) : [],
      // 島クイズで読んだ話
      stories: Array.isArray(raw.stories) ? [...new Set(raw.stories)].filter((id) => QUIZ.some((q) => q.id === id)) : [],
      courses: {},
    };
    for (const c of COURSES) {
      const r = (raw.courses && raw.courses[c.id]) || {};
      const ids = new Set(c.items.map((v) => v.id));
      const placed = Array.isArray(r.placed) ? [...new Set(r.placed)].filter((id) => ids.has(id)) : [];
      data.courses[c.id] = {
        // 全部置き終わった記録が残っていたら、次は最初から
        placed: placed.length < c.items.length ? placed : [],
        miss: placed.length < c.items.length ? count(r.miss) : 0,
        hint: placed.length < c.items.length ? count(r.hint) : 0,
        stars: Math.min(3, count(r.stars)),
      };
    }
    return data;
  }

  const data = load();

  return {
    data,
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (_) { /* 保存できなくても続ける */ }
    },
    erase() {
      const sound = data.sound;
      try { localStorage.removeItem(KEY); } catch (_) { /* 同上 */ }
      Object.assign(data, load(), { sound });
      this.save();
    },
  };
})();
