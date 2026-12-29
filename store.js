"use strict";

// コース1回分の途中経過の、最初の状態。
// ms: 遊んだ時間(ミリ秒)。計っていない回は null / missed: 正しい場所に置くまでに、まちがえた場所
const newRun = () => ({ placed: [], miss: 0, hint: 0, ms: 0, missed: [] });

// 遊んだ記録を端末(localStorage)に保存する。
// プライベートブラウズなどで保存できないときも、そのまま遊べるようにする
const store = (() => {
  const KEY = "tokunoshima-puzzle:v1";
  const count = (n) => (Number.isInteger(n) && n > 0 ? n : 0);
  const list = (a) => (Array.isArray(a) ? [...new Set(a)] : []);
  const both = (a, b) => [...new Set([...a, ...b])];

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
      const inCourse = (id) => c.items.some((v) => v.id === id);
      const placed = list(r.placed).filter(inCourse);
      const run = data.courses[c.id] = { ...newRun(), stars: Math.min(3, count(r.stars)) };
      // 全部置き終わった記録が残っていたら、次は最初から
      if (placed.length === c.items.length) continue;
      Object.assign(run, { placed, miss: count(r.miss), hint: count(r.hint), missed: list(r.missed).filter(inCourse) });
      // 時間を計る前の版から途中だった回は、最後まで「計っていない」のままにする。置いた数が0でも、まちがいだけ残っていることがある
      const started = placed.length > 0 || run.miss > 0 || run.hint > 0;
      if (Number.isInteger(r.ms) && r.ms >= 0) run.ms = r.ms;
      else if (started) run.ms = null;
    }
    return data;
  }

  function write(records) {
    try { localStorage.setItem(KEY, JSON.stringify(records)); } catch (_) { /* 保存できなくても続ける */ }
  }

  const data = load();

  // どちらも、保存されている最新の記録を読み直し、このタブで変わった分だけを書く。
  // このタブが覚えている全体を書くと、古いタブで遊んだときに、別のタブで進めた図鑑や星が消える
  return {
    data,
    // id: いま遊んでいるコース。ほかのコースの途中経過は、最新のまま残す
    save(id) {
      const latest = load();
      const run = data.courses[id];
      if (run) latest.courses[id] = { ...run, stars: Math.max(run.stars, latest.courses[id].stars) };
      write({ ...latest, sound: data.sound, found: both(data.found, latest.found), stories: both(data.stories, latest.stories) });
    },
    // 画面を離れるときに、遊んだ時間だけを書き足す
    saveTime(id) {
      const latest = load();
      const run = data.courses[id];
      const saved = latest.courses[id];
      if (["placed", "miss", "hint"].some((key) => String(run[key]) !== String(saved[key]))) return; // 別のタブで進んでいる
      saved.ms = run.ms;
      write(latest);
    },
    erase() {
      const sound = data.sound;
      try { localStorage.removeItem(KEY); } catch (_) { /* 同上 */ }
      Object.assign(data, load(), { sound });
      this.save();
    },
  };
})();
