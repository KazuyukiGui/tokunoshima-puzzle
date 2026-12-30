"use strict";

const svgNS = "http://www.w3.org/2000/svg";
const $ = (id) => document.getElementById(id);
const SITE_URL = "https://kazuyukigui.github.io/tokunoshima-puzzle/";
const ALL_PLACES = [...SPOTS, ...VILLAGES];

const el = {
  courses: $("courses"), slots: $("slots"), tray: $("tray"), map: $("map"), mapWrap: $("map-wrap"),
  askName: $("ask-name"), askTail: $("ask-tail"), askSub: $("ask-sub"), hint: $("hint"),
  toast: $("toast"), clear: $("clear"), confirm: $("confirm"), srLive: $("sr-live"),
};

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
// style.css の横並びレイアウトと同じ条件にそろえること
const sideLayout = window.matchMedia("(min-width: 820px), (orientation: landscape) and (max-height: 540px)");

// 遊んでいるコースの状態。null ならゲーム画面ではない
let game = null; // { course, record, slots: Map(id → {v, g, solved}), hints: Map(id → 候補のid[]と段階), missOn, over: 全部置き終わったか }
let selected = null; // 選んでいるカードの場所

// ---------------------------------------------------------------- 共通

function make(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

function makeSvg(tag, attrs) {
  const n = document.createElementNS(svgNS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
}

// 同じ文言でも読み上げが走るよう、一度空にしてから入れ直す
function announce(msg) {
  el.srLive.textContent = "";
  requestAnimationFrame(() => { el.srLive.textContent = msg; });
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function ask(text, yes, onYes) {
  $("confirm-text").textContent = text;
  $("confirm-yes").textContent = yes;
  $("confirm-yes").onclick = () => { el.confirm.close(); onYes(); };
  el.confirm.showModal();
  $("confirm-no").focus();
}
$("confirm-no").addEventListener("click", () => el.confirm.close());

function starText(n) { return "★".repeat(n) + "☆".repeat(3 - n); }

// 別の画面で開くリンク
function outLink(href, text, label) {
  const a = make("a", "", text);
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener";
  a.setAttribute("aria-label", label);
  return a;
}

// 地図アプリへのリンク。位置を確かめたスポットは地点で、それ以外は名前で開く
function mapLink(v) {
  if (v.noMap) return null;
  let q;
  if (v.lat) q = `${v.lat},${v.lng}`;
  else if (v.id.startsWith("s-")) q = `${v.name} 鹿児島県${TOWNS[v.town]}`;
  else q = `鹿児島県大島郡${TOWNS[v.town]}${v.name.split("・")[0]}`;
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
}

// 写真1枚。読めなかったときは取りのぞき、写真が無いときと同じ見た目にする
function photo(p, className) {
  const img = make("img", className);
  Object.assign(img, { src: photoSrc(p), alt: p.alt, width: 800, height: 533, loading: "lazy", decoding: "async" });
  img.addEventListener("error", () => img.remove());
  return img;
}
const photoSrc = (p) => `photos/${p.file}.jpg`;
const creditText = (p) => `${p.kind || "写真"}: ${p.caption ? p.caption + "／" : ""}${p.by}（${p.license}）`;
// 撮影者と使用条件。元のページには、条件の全文へのリンクがある
function creditLink(p) {
  const a = outLink(p.page, creditText(p), creditText(p));
  a.className = "credit";
  return a;
}

// ---------------------------------------------------------------- 画面の切り替え
// #play-コース名 / #quiz / #minna / #zukan / それ以外はホーム。スマホの「戻る」でもホームに戻れる

let cameFromHome = false;

function route(event) {
  const hash = location.hash.slice(1);
  const course = hash.startsWith("play-") && COURSES.find((c) => c.id === hash.slice(5));
  const screen = course ? "play" : ["quiz", "minna", "zukan"].includes(hash) ? hash : "home";
  if (event) cameFromHome = !$("home").hidden && screen !== "home";
  if (el.clear.open) el.clear.close();
  if (el.confirm.open) el.confirm.close();
  leaveGame();
  for (const id of ["home", "play", "quiz", "minna", "zukan"]) $(id).hidden = id !== screen;
  document.body.dataset.screen = screen;
  window.scrollTo(0, 0);
  if (screen === "home") renderHome();
  if (screen === "zukan") renderZukan();
  if (screen === "quiz") startQuiz();
  if (screen === "minna") document.dispatchEvent(new CustomEvent("minna-open")); // 中身は minna.js が出す
  if (screen === "play") startCourse(course);
  if (event) {
    // 画面が変わったことが読み上げでも分かるよう、見出しへ移る
    const card = screen === "play" && kbd && trayCards()[0];
    if (card) focusTrayCard(card);
    else document.querySelector(`#${screen} :is(h1, h2)[tabindex]`).focus({ preventScroll: true });
  }
}

for (const a of document.querySelectorAll("[data-back]")) {
  a.addEventListener("click", (e) => {
    e.preventDefault();
    if (cameFromHome) history.back();
    else location.hash = "";
  });
}
window.addEventListener("hashchange", route);

// ---------------------------------------------------------------- 効果音のスイッチ

function renderSound() {
  for (const b of document.querySelectorAll("[data-sound]")) b.setAttribute("aria-pressed", String(store.data.sound));
}
for (const b of document.querySelectorAll("[data-sound]")) {
  b.addEventListener("click", () => {
    store.data.sound = !store.data.sound;
    store.save();
    renderSound();
    sound.play("correct");
  });
}

// ---------------------------------------------------------------- ホーム

function overallTitle() {
  const won = (id) => store.data.courses[id].stars > 0;
  for (const id of ["all", "tokunoshima", "isen", "amagi", "spot", "first"]) {
    if (won(id)) return COURSES.find((c) => c.id === id).title;
  }
  return "";
}

function renderHome() {
  const found = new Set(store.data.found);
  $("home-found").textContent = found.size;
  $("home-total").textContent = ALL_PLACES.length;
  $("home-title").textContent = overallTitle() ? `称号: ${overallTitle()}` : "見つけた場所の写真と豆知識が集まります";

  // 見つけた場所が、表紙の島に灯っていく
  const hero = $("hero-map");
  hero.replaceChildren(makeSvg("path", { d: ISLAND_PATH, class: "hero-island" }));
  for (const v of ALL_PLACES) {
    const on = found.has(v.id);
    hero.append(makeSvg("circle", { cx: v.x, cy: v.y, r: on ? 2.6 : 1.2, class: on ? "hero-on" : "hero-off" }));
  }

  el.courses.replaceChildren();
  for (const c of COURSES) {
    const r = store.data.courses[c.id];
    const a = make("a", "course");
    a.href = "#play-" + c.id;
    a.dataset.course = c.id;
    const body = make("span", "course-body");
    body.append(make("b", "course-name", c.name), make("span", "course-sub", c.sub));
    const side = make("span", "course-side");
    side.append(make("span", "course-count", `${c.items.length}${c.unit}`));
    if (r.placed.length) side.append(make("span", "course-resume", `つづき ${r.placed.length}/${c.items.length}`));
    else if (r.stars) {
      const s = make("span", "course-stars", starText(r.stars));
      s.setAttribute("role", "img");
      s.setAttribute("aria-label", `クリア済み、星${r.stars}つ`);
      side.append(s);
    }
    a.append(body, side);
    el.courses.append(a);
    if (c.id === "first") el.courses.append(quizCard());
  }
  el.courses.append(linkCard("minna", "みんなが迷う場所", "まちがいの多かった場所ベスト5"));
}

// コース以外の入口。見た目はコースにそろえる
function linkCard(id, name, sub) {
  const a = make("a", "course");
  a.href = "#" + id;
  a.dataset.course = id;
  const body = make("span", "course-body");
  body.append(make("b", "course-name", name), make("span", "course-sub", sub));
  a.append(body);
  return a;
}

// 島クイズの入口。はじめてのコースのすぐ次に置く
function quizCard() {
  const a = linkCard("quiz", "島クイズ", "闘牛・ウサギ・妖怪・島ことば");
  const side = make("span", "course-side");
  side.append(make("span", "course-count", `${QUIZ.length}話`));
  const read = store.data.stories.length;
  if (read) side.append(make("span", "course-resume", `読んだ ${read}/${QUIZ.length}`));
  a.append(side);
  return a;
}

$("erase").addEventListener("click", () => {
  ask("図鑑と星、途中のゲームの記録をすべて消します。元にはもどせません。", "消す", () => {
    store.erase();
    renderHome();
  });
});

// ---------------------------------------------------------------- 図鑑

function renderZukan() {
  const found = new Set(store.data.found);
  $("zukan-found").textContent = found.size;
  $("zukan-total").textContent = ALL_PLACES.length;
  const groups = [
    ["観光スポット", SPOTS],
    ...["amagi", "isen", "tokunoshima"].map((t) => [`${TOWNS[t]}の集落`, VILLAGES.filter((v) => v.town === t)]),
  ];
  const list = $("zukan-list");
  list.replaceChildren(...storyEntries());
  for (const [title, items] of groups) {
    const h = make("h3", "", title);
    h.append(make("span", "", `${items.filter((v) => found.has(v.id)).length} / ${items.length}`));
    const ul = make("ul");
    for (const v of items) {
      const on = found.has(v.id);
      const li = make("li", on ? "entry" : "entry locked");
      const head = make("p", "entry-head");
      head.append(make("b", "", v.name), make("span", "", v.kana));
      li.append(head);
      if (!on) {
        li.append(make("p", "entry-note", "まだ見つけていません"));
      } else {
        if (v.note) li.append(make("p", "entry-note", v.note));
        if (v.caution) li.append(make("p", "entry-note caution", v.caution));
        const links = make("p", "entry-links");
        for (const [href, text] of [[mapLink(v), "地図アプリで見る"], [v.source, "出典"]]) {
          if (href) links.append(outLink(href, text, `${v.name}: ${text}`));
        }
        const p = PHOTOS[v.id];
        if (p) {
          li.prepend(photo(p, "entry-photo"));
          links.append(creditLink(p));
        }
        li.append(links);
      }
      ul.append(li);
    }
    list.append(h, ul);
  }
}

// 島クイズで読んだ話。問いを並べ、押すと答えと話が開く。まだの話は、数だけ知らせる
function storyEntries() {
  const read = QUIZ.filter((q) => store.data.stories.includes(q.id));
  const h = make("h3", "", "島の話");
  h.append(make("span", "", `${read.length} / ${QUIZ.length}`));
  const ul = make("ul");
  for (const item of read) {
    const li = make("li", "entry story");
    const d = make("details");
    const summary = make("summary");
    summary.append(rubyNode("span", "", item.q));
    d.append(summary, rubyNode("p", "story-answer", item.a[0]));
    if (storyPhoto(item)) d.append(photo(storyPhoto(item), "entry-photo"));
    d.append(rubyNode("p", "entry-note", item.story));
    appendStoryNotes(d, item, ALL_PLACES.find((v) => v.id === item.place));
    li.append(d);
    ul.append(li);
  }
  if (read.length < QUIZ.length) {
    const li = make("li", "entry locked");
    const a = make("a", "", read.length ? "つづきを読みに行く" : "島クイズへ");
    a.href = "#quiz";
    const links = make("p", "entry-links");
    links.append(a);
    li.append(make("p", "entry-note", `あと${QUIZ.length - read.length}話。島クイズに答えると、ここに集まります。`), links);
    ul.append(li);
  }
  return [h, ul];
}

// ---------------------------------------------------------------- 地図の表示範囲(拡大・移動)
// view.s は「viewBoxの1単位が画面の何pxか」。○や文字は 1/s 倍して、拡大しても画面上の大きさを保つ

const view = { x: 0, y: 0, w: 1, h: 1, s: 1, min: 1, max: 1, box: null };

function courseBox(course) {
  if (!TOWNS[course.id] || course.id === "all") return { x0: 5, y0: 4, x1: 95, y1: 152.5 };
  const xs = course.items.map((v) => v.x);
  const ys = course.items.map((v) => v.y);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

// keepZoom: 画面の大きさが変わっただけのとき。拡大して見ている場所を保つ
function fitView(keepZoom) {
  if (!game) return;
  const w = el.mapWrap.clientWidth;
  const h = el.mapWrap.clientHeight;
  if (!w || !h) return;
  const b = view.box;
  const pad = game.course.id in TOWNS && game.course.id !== "all" ? 34 : 10;
  const s = Math.min((w - pad * 2) / (b.x1 - b.x0), (h - pad * 2) / (b.y1 - b.y0));
  const zoomed = keepZoom === true && view.s > view.min * 1.01 && view.s > s;
  Object.assign(view, { w, h, min: s, max: Math.max(s * 1.5, 16) });
  if (!zoomed) Object.assign(view, { s, x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 });
  drawView();
}

function drawView() {
  const b = view.box;
  // 画面の外まで行ってしまわないよう、中心をコースの範囲の中に保つ
  const keep = (c, lo, hi, half) => (hi - lo <= half * 2 ? (lo + hi) / 2 : Math.min(hi - half, Math.max(lo + half, c)));
  const m = 24 / view.s;
  view.x = keep(view.x, b.x0 - m, b.x1 + m, view.w / view.s / 2);
  view.y = keep(view.y, b.y0 - m, b.y1 + m, view.h / view.s / 2);
  const vw = view.w / view.s;
  const vh = view.h / view.s;
  el.map.setAttribute("viewBox", `${view.x - vw / 2} ${view.y - vh / 2} ${vw} ${vh}`);
  const r = slotRadius();
  for (const slot of game.slots.values()) {
    slot.g.setAttribute("transform", `translate(${slot.v.x} ${slot.v.y}) scale(${1 / view.s})`);
    slot.dot.setAttribute("r", slot.solved ? Math.min(r, 7) : r);
  }
  for (const t of $("town-labels").children) {
    t.setAttribute("transform", `translate(${t.dataset.x} ${t.dataset.y}) scale(${1 / view.s})`);
  }
  focusRing.setAttribute("r", r + 6);
  el.mapWrap.classList.toggle("zoomed", view.s > view.min * 1.01);
  document.querySelector('[data-zoom="out"]').disabled = view.s <= view.min * 1.01;
  document.querySelector('[data-zoom="in"]').disabled = view.s >= view.max * 0.99;
  layoutLabels();
}

// ○どうしが重ならない範囲で、できるだけ大きく
function slotRadius() {
  return Math.max(5, Math.min(11, game.gap * view.s * 0.48));
}

function minGap(items) {
  let d = Infinity;
  items.forEach((a, i) => items.slice(i + 1).forEach((b) => { d = Math.min(d, Math.hypot(a.x - b.x, a.y - b.y)); }));
  return d;
}

function toScreen(v) {
  return { x: (v.x - view.x) * view.s + view.w / 2, y: (v.y - view.y) * view.s + view.h / 2 };
}

// (px, py) は地図の左上からの位置。そこを動かさずに拡大する
function zoomAt(px, py, factor) {
  const s = Math.min(view.max, Math.max(view.min, view.s * factor));
  const ux = view.x + (px - view.w / 2) / view.s;
  const uy = view.y + (py - view.h / 2) / view.s;
  view.s = s;
  view.x = ux - (px - view.w / 2) / s;
  view.y = uy - (py - view.h / 2) / s;
  drawView();
}

for (const b of document.querySelectorAll("[data-zoom]")) {
  b.addEventListener("click", () => zoomAt(view.w / 2, view.h / 2, b.dataset.zoom === "in" ? 1.6 : 1 / 1.6));
}

// 地名の文字は、ほかの文字や○に重ならない向きに出す。置き場所が無いときは拡大するまで隠す
function layoutLabels() {
  const boxes = [];
  const r = slotRadius();
  const open = [];
  const solved = [];
  for (const s of game.slots.values()) {
    const p = toScreen(s.v);
    if (s.solved) solved.push({ s, p });
    else open.push(p);
  }
  solved.sort((a, b) => b.s.order - a.s.order);
  const hits = (b) =>
    b.x0 < 2 || b.y0 < 2 || b.x1 > view.w - 2 || b.y1 > view.h - 2 ||
    boxes.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0) ||
    open.some((p) => b.x0 < p.x + r && b.x1 > p.x - r && b.y0 < p.y + r && b.y1 > p.y - r) ||
    solved.some(({ p }) => b.x0 < p.x + 5 && b.x1 > p.x - 5 && b.y0 < p.y + 5 && b.y1 > p.y - 5);
  solved.forEach(({ s, p }, i) => {
    const w = s.v.name.length * 13 + 4;
    const places = [[0, -11, "middle"], [0, 22, "middle"], [11, 5, "start"], [-11, 5, "end"]];
    let put = null;
    for (const [dx, dy, anchor] of places) {
      const x0 = p.x + dx - (anchor === "middle" ? w / 2 : anchor === "end" ? w : 0);
      const box = { x0, x1: x0 + w, y0: p.y + dy - 12, y1: p.y + dy + 3 };
      if (!hits(box)) { put = { dx, dy, anchor, box }; break; }
    }
    // いま置いたばかりの名前は、重なっても必ず見せる
    if (!put && i === 0) {
      const anchor = p.x < w / 2 ? "start" : p.x > view.w - w / 2 ? "end" : "middle";
      put = { dx: 0, dy: p.y < 26 ? 22 : -11, anchor, box: null };
    }
    s.label.style.display = put ? "" : "none";
    if (!put) return;
    if (put.box) boxes.push(put.box);
    s.label.setAttribute("x", put.dx);
    s.label.setAttribute("y", put.dy);
    s.label.setAttribute("text-anchor", put.anchor);
  });
}

// ---- 指1本で移動、2本で拡大、軽く触れたら「そこに置く」 ----
const fingers = new Map();
let mapMoved = false;

el.map.addEventListener("pointerdown", (e) => {
  if (fingers.size === 0) mapMoved = false;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
  if (fingers.size > 1) mapMoved = true;
});

document.addEventListener("pointermove", (e) => {
  const f = fingers.get(e.pointerId);
  if (!f || !game) return;
  const others = [...fingers].filter(([id]) => id !== e.pointerId).map(([, p]) => p);
  if (others.length) {
    const o = others[0];
    const rect = el.map.getBoundingClientRect();
    const before = Math.hypot(f.x - o.x, f.y - o.y);
    const after = Math.hypot(e.clientX - o.x, e.clientY - o.y);
    view.x -= (e.clientX - f.x) / 2 / view.s;
    view.y -= (e.clientY - f.y) / 2 / view.s;
    zoomAt((e.clientX + o.x) / 2 - rect.left, (e.clientY + o.y) / 2 - rect.top, before > 0 ? after / before : 1);
  } else if (mapMoved || Math.hypot(e.clientX - f.sx, e.clientY - f.sy) > 8) {
    mapMoved = true;
    view.x -= (e.clientX - f.x) / view.s;
    view.y -= (e.clientY - f.y) / view.s;
    drawView();
  }
  f.x = e.clientX;
  f.y = e.clientY;
});
for (const type of ["pointerup", "pointercancel"]) {
  document.addEventListener(type, (e) => fingers.delete(e.pointerId));
}

el.map.addEventListener("wheel", (e) => {
  e.preventDefault();
  const rect = el.map.getBoundingClientRect();
  zoomAt(e.clientX - rect.left, e.clientY - rect.top, Math.exp(-e.deltaY * 0.002));
}, { passive: false });

new ResizeObserver(() => fitView(true)).observe(el.mapWrap);

// ---------------------------------------------------------------- 遊んだ時間
// 「みんなの記録とくらべる」のために、ゲーム画面が見えている間だけ足す。急がせないよう、遊んでいる間は出さない

let clockFrom = null; // 動き始めた時刻。止まっているときは null

// on: ここまでを足して、動かし続ける / それ以外: 足して止める。何度呼んでも、二重には足さない
function runClock(on) {
  try {
    const now = performance.now();
    if (clockFrom !== null && game.record.ms !== null) game.record.ms += Math.round(now - clockFrom);
    clockFrom = on && game && !game.over && !document.hidden ? now : null;
  } catch (_) {
    // 計れなくても遊びは続ける。この回は、くらべられないだけ
    clockFrom = null;
    if (game) game.record.ms = null;
  }
}

// ゲーム画面を離れるとき。ここまでの時間を残して止める
function stopClock() {
  if (!game) return;
  runClock(false);
  store.saveTime(game.course.id);
}
document.addEventListener("visibilitychange", () => (document.hidden ? stopClock() : runClock(true)));
window.addEventListener("pagehide", stopClock);
window.addEventListener("pageshow", () => runClock(true));

// ---------------------------------------------------------------- コースを始める

function leaveGame() {
  stopClock();
  clearTimeout(clearTimer);
  endDrag();
  fingers.clear();
  hideToast();
  game = null;
  selected = null;
}

function startCourse(course) {
  leaveGame();
  const record = store.data.courses[course.id];
  game = { course, record, slots: new Map(), hints: new Map(), missOn: 0, gap: minGap(course.items), over: false };
  view.box = courseBox(course);
  // 町のコースでは、その町の名前だけを地図に出す
  for (const t of $("town-labels").children) {
    t.style.display = course.id in TOWNS && course.id !== "all" && t.textContent !== course.name ? "none" : "";
  }
  $("course-name").textContent = course.name;
  $("total-num").textContent = course.items.length;
  el.map.setAttribute("aria-label", `徳之島の地図（${course.name}）`);

  el.slots.replaceChildren();
  // 番号は場所の並び順と関係なくし、答えの手がかりにならないようにする
  shuffle(course.items).forEach((v, i) => {
    const g = makeSvg("g", { class: "slot", role: "button", tabindex: "-1", "aria-label": `配置場所 ${i + 1}` });
    g.dataset.id = v.id;
    const dot = makeSvg("circle", { class: "slot-dot", r: 9 });
    g.append(dot);
    el.slots.append(g);
    game.slots.set(v.id, { v, g, dot, solved: false, order: 0, label: null });
  });
  el.slots.append(focusRing);
  hideFocusRing();
  for (const id of record.placed) markSolved(game.slots.get(id));

  el.tray.replaceChildren();
  const rest = course.items.filter((v) => !record.placed.includes(v.id));
  for (const v of shuffle(rest)) {
    const card = make("button", "card");
    card.type = "button";
    card.dataset.id = v.id;
    card.setAttribute("aria-label", `${v.name} ${v.kana}`);
    card.append(make("span", "name", v.name));
    if (v.kana !== v.name) card.append(make("span", "kana", v.kana));
    el.tray.append(card);
  }
  el.tray.scrollTo(0, 0);
  fitView();
  updateProgress();
  setRovingSlot(firstOpenSlot());
  select(trayCards()[0]);
  nudgeTray();
  runClock(true);
}

// 「横に続きがある」ことを、最初に少し動かして見せる
function nudgeTray() {
  if (reducedMotion.matches || sideLayout.matches || el.tray.scrollWidth <= el.tray.clientWidth + 4) return;
  const current = game;
  const go = (left, wait) => setTimeout(() => {
    if (game === current && !drag) el.tray.scrollTo({ left, behavior: "smooth" });
  }, wait);
  go(70, 400);
  go(0, 1000);
}

function updateProgress() {
  const done = game.record.placed.length;
  const total = game.course.items.length;
  $("done-num").textContent = done;
  $("progress-fill").style.width = `${(done / total) * 100}%`;
  $("restart").classList.toggle("off", done === 0);
  // 少ないカードは1段に並べ、地図を広く使う
  el.tray.classList.toggle("one-row", total - done <= 4);
}

function restartCourse() {
  runClock(false); // 前の回の時間が、新しい回に入らないように、先に止める
  Object.assign(game.record, newRun());
  store.save(game.course.id);
  startCourse(game.course);
}

$("restart").addEventListener("click", () => {
  ask("このコースを最初からやり直しますか？ 図鑑の記録は残ります。", "最初から", () => {
    restartCourse();
    trayCards()[0].focus();
  });
});

// ---------------------------------------------------------------- カードを選ぶ・問いかけ・ヒント

function trayCards() { return [...el.tray.querySelectorAll(".card")]; }
function cardOf(id) { return el.tray.querySelector(`.card[data-id="${id}"]`); }

function select(card, scroll = true) {
  if (!game) return;
  const v = card ? game.slots.get(card.dataset.id).v : null;
  if (v !== selected) game.missOn = 0;
  selected = v;
  for (const c of trayCards()) {
    c.classList.toggle("selected", c === card);
    c.setAttribute("aria-pressed", String(c === card));
  }
  if (card) {
    // 置いたときにすぐ出せるよう、選んだ場所の写真を先に読んでおく
    if (PHOTOS[v.id]) new Image().src = photoSrc(PHOTOS[v.id]);
    refreshTrayRoving(card);
    if (scroll) {
      const t = el.tray;
      const opt = { behavior: reducedMotion.matches ? "auto" : "smooth" };
      if (card.offsetLeft < t.scrollLeft + 16 || card.offsetLeft + card.offsetWidth > t.scrollLeft + t.clientWidth - 16) {
        t.scrollTo({ left: card.offsetLeft - 16, ...opt });
      }
      if (card.offsetTop < t.scrollTop || card.offsetTop + card.offsetHeight > t.scrollTop + t.clientHeight) {
        t.scrollTo({ top: card.offsetTop - 8, ...opt });
      }
    }
  }
  renderAsk();
}

function renderAsk(message) {
  const v = selected;
  const h = v && game.hints.get(v.id);
  el.askName.textContent = v ? v.name : "";
  el.askName.parentNode.classList.toggle("long", !!v && v.name.length > 7);
  el.askTail.textContent = v ? "はどこ？" : "カードをえらんでください";
  let sub = v ? "○をタップ、またはカードを動かす" : "";
  if (h) sub = h.level === 1 ? h.text : "光っている○が答えです";
  el.askSub.textContent = message || sub;
  el.askSub.classList.toggle("is-miss", !!message);
  el.hint.disabled = !v || (!!h && h.level === 2);
  el.hint.textContent = !h ? "ヒント" : h.level === 1 ? "答えを見る" : "ヒント";
  // 続けて間違えたら、ヒントのボタンを目立たせる
  el.hint.classList.toggle("nudge", !!v && game.missOn >= 2 && !el.hint.disabled);
  for (const s of game.slots.values()) {
    s.g.classList.toggle("dim", !!h && !s.solved && !h.ids.includes(s.v.id));
    s.g.classList.toggle("answer", !!h && h.level === 2 && s.v.id === v.id);
  }
}

el.hint.addEventListener("click", () => {
  if (!selected || drag) return;
  const v = selected;
  const h = game.hints.get(v.id);
  const others = shuffle([...game.slots.values()].filter((s) => !s.solved && s.v !== v)).map((s) => s.v.id);
  if (!h && others.length > 2) {
    const mixed = new Set(game.course.items.map((x) => x.town)).size > 1;
    game.hints.set(v.id, {
      level: 1,
      ids: [v.id, ...others.slice(0, 2)],
      text: (mixed ? `${TOWNS[v.town]}にあります。` : "") + "3つのうちのどれかです",
    });
  } else {
    game.hints.set(v.id, { level: 2, ids: [v.id] });
  }
  game.record.hint++;
  game.missOn = 0;
  runClock(true);
  store.save(game.course.id);
  sound.play("hint");
  // 拡大していると候補が画面の外にあるかもしれないので、全体に戻す
  fitView();
  renderAsk();
  announce(el.askSub.textContent + (game.hints.get(v.id).level === 2 ? `。${game.slots.get(v.id).g.getAttribute("aria-label")}です` : ""));
  if (kbd && el.hint.disabled) focusSlotForPlacement();
});

// 触った○から見て、正解がどちらにあるか
function directionTo(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const names = ["東", "南東", "南", "南西", "西", "北西", "北", "北東"];
  const dir = names[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
  return Math.hypot(dx, dy) < 12 ? `おしい！ すぐ近くの${dir}です` : `もっと${dir}のほうです`;
}

// ---------------------------------------------------------------- 置く

// (x, y) に近い○を返す。狭い所では狙った○のすぐ隣に触れやすいので、
// 正解がほとんど同じ近さにあれば、そちらを狙ったとみなす
function slotAt(clientX, clientY, wanted) {
  const rect = el.map.getBoundingClientRect();
  const px = clientX - rect.left;
  const py = clientY - rect.top;
  if (px < -20 || py < -20 || px > rect.width + 20 || py > rect.height + 20) return null;
  let best = null;
  let bestDist = Infinity;
  let wantedDist = Infinity;
  for (const s of game.slots.values()) {
    const p = toScreen(s.v);
    const d = Math.hypot(px - p.x, py - p.y);
    if (wanted && s.v === wanted) wantedDist = d;
    if (d < bestDist) { best = s; bestDist = d; }
  }
  if (wantedDist < 24 && wantedDist - bestDist < 5) return game.slots.get(wanted.id);
  return bestDist < 30 ? best : null;
}

function tryPlace(v, slot, viaKeyboard) {
  if (slot.v === v) {
    place(slot, viaKeyboard);
    return;
  }
  game.record.miss++;
  if (!game.record.missed.includes(v.id)) game.record.missed.push(v.id);
  game.missOn++;
  runClock(true);
  store.save(game.course.id);
  sound.play("wrong");
  const card = cardOf(v.id);
  for (const n of [card, slot.g]) {
    n.classList.remove("shake");
    n.getBoundingClientRect(); // 続けて間違えたときも、もう一度揺らす
    n.classList.add("shake");
    setTimeout(() => n.classList.remove("shake"), 450);
  }
  const text = directionTo(slot.v, v);
  renderAsk(text);
  announce(`ここは${v.name}ではありません。${text}`);
}

function markSolved(slot) {
  slot.solved = true;
  slot.order = [...game.slots.values()].filter((s) => s.solved).length;
  slot.g.classList.add("solved");
  slot.g.classList.remove("dim", "answer", "near");
  slot.g.setAttribute("aria-label", `${slot.v.name}（配置済み）`);
  slot.label = makeSvg("text", { class: "slot-label" });
  slot.label.textContent = slot.v.name;
  slot.g.append(slot.label);
}

let clearTimer = null;

function place(slot, viaKeyboard) {
  const { v } = slot;
  const card = cardOf(v.id);
  const index = trayCards().indexOf(card);
  markSolved(slot);
  game.record.placed.push(v.id);
  if (!store.data.found.includes(v.id)) store.data.found.push(v.id);
  runClock(true);
  store.save(game.course.id);
  sound.play("correct");
  if (!reducedMotion.matches) {
    const ripple = makeSvg("circle", { class: "ripple", r: 10 });
    slot.g.prepend(ripple);
    setTimeout(() => ripple.remove(), 900);
  }
  el.slots.append(slot.g); // 名前がほかの○の下に隠れないように
  drawView();
  updateProgress();

  // 解けた○にキーボードの起点が残らないよう、次の未配置へ移す
  if (slot.g.getAttribute("tabindex") === "0" && firstOpenSlot()) setRovingSlot(firstOpenSlot());

  const hadFocus = card.contains(document.activeElement);
  card.remove();
  const rest = trayCards();
  const next = rest[Math.min(index, rest.length - 1)];
  select(next || null);
  showToast(v, false);

  if (!next) {
    finish();
    return;
  }
  announce(`正解、${v.name}。のこり${rest.length}。つぎは${game.slots.get(next.dataset.id).v.name}`);
  if (viaKeyboard) focusTrayCard(next);
  else if (hadFocus) next.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- 豆知識

let toastTimer = null;

// detail: 地図の印を自分で押して開いたとき。地図アプリへのリンクも出し、閉じるまで残す
function showToast(v, detail) {
  const q = (c) => el.toast.querySelector(c);
  q(".toast-name").textContent = v.name;
  q(".toast-kana").textContent = v.kana;
  q(".toast-town").textContent = TOWNS[v.town];
  q(".toast-note").textContent = v.note || "";
  q(".toast-note").hidden = !v.note;
  q(".toast-caution").textContent = v.caution || "";
  q(".toast-caution").hidden = !v.caution;
  const old = q(".toast-photo");
  if (old) old.remove();
  // 置いた直後は、地図が小さい画面なら写真を出さない(つぎの○を隠さないため)
  const p = (detail || view.h >= 380) && PHOTOS[v.id];
  if (p) el.toast.prepend(photo(p, "toast-photo"));
  q(".toast-credit").textContent = p ? creditText(p) : "";
  // 印を押して読み直すときは、写真を大きく出す。地図より大きくはしない
  el.toast.classList.toggle("detail", !!detail);
  el.toast.style.setProperty("--photo-max", `${Math.round(view.h * 0.36)}px`);
  const link = mapLink(v);
  q(".map-link").hidden = !detail || !link;
  if (link) q(".map-link").href = link;
  // 置いた場所を隠さないよう、反対側に出す
  el.toast.classList.toggle("top", toScreen(v).y > view.h / 2);
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  if (!detail) toastTimer = setTimeout(hideToast, v.note ? 6000 : 2500);
}

function hideToast() {
  clearTimeout(toastTimer);
  el.toast.hidden = true;
}
el.toast.querySelector(".toast-close").addEventListener("click", () => {
  hideToast();
  if (kbd) document.querySelector('#slots .slot[tabindex="0"]').focus();
});
// 地図か説明に触れたら消す。下に隠れた○に、うっかり置いてしまわないよう、説明の上では消すだけにする
el.map.addEventListener("pointerdown", hideToast);
el.toast.addEventListener("click", (e) => { if (!e.target.closest(".map-link")) hideToast(); });

// ---------------------------------------------------------------- クリア

function starsFor(record, total) {
  const slips = record.miss + record.hint;
  if (slips <= Math.max(1, Math.floor(total * 0.15))) return 3;
  return slips <= Math.ceil(total * 0.6) ? 2 : 1;
}

// いま終わった1回分を、記録を最初に戻す前に取っておく。作れなくても、クリアの処理は続ける
function takeRun() {
  game.over = true;
  runClock(false);
  try {
    const { course, record } = game;
    return { course: course.id, ms: record.ms, slips: record.miss + record.hint, missed: [...record.missed] };
  } catch (_) {
    return null;
  }
}

function finish() {
  const { course, record } = game;
  const run = takeRun();
  const total = course.items.length;
  const stars = starsFor(record, total);
  const nextCourse = COURSES[(COURSES.indexOf(course) + 1) % COURSES.length];
  $("clear-stage").textContent = `${course.name} ${total}${course.unit}、ぜんぶ正解！`;
  $("clear-stars").textContent = starText(stars);
  $("clear-stars").setAttribute("aria-label", `星${stars}つ`);
  $("clear-award").querySelector("b").textContent = course.title;
  $("clear-score").textContent = `まちがい ${record.miss}回・ヒント ${record.hint}回`;
  $("next-stage").textContent = `つぎは「${nextCourse.name}」`;
  $("next-stage").onclick = () => {
    // 履歴を置きかえ、「戻る」ではいつもホームに戻るようにする
    history.replaceState(null, "", "#play-" + nextCourse.id);
    const fromHome = cameFromHome;
    route(true);
    cameFromHome = fromHome;
  };
  $("share").textContent = "結果を友だちに送る";
  $("share").onclick = () => share(
    `徳之島集落パズル「${course.name}」${total}${course.unit}をクリア！ ${starText(stars)}\n称号「${course.title}」`, SITE_URL, $("share"),
  );
  record.stars = Math.max(record.stars, stars);
  // 次に開いたときは最初から。画面の表示には影響しないよう、別の配列にする
  Object.assign(record, newRun());
  store.save(course.id);
  $("done-num").textContent = total;
  el.askTail.textContent = "ぜんぶ置けました！";
  el.askSub.textContent = "印をタップすると、豆知識が読めます";

  clearTimer = setTimeout(() => {
    hideToast();
    confetti();
    document.dispatchEvent(new CustomEvent("clear-open", { detail: run })); // 「みんなの記録とくらべる」は minna.js が出す
    el.clear.showModal();
    $("next-stage").focus();
    sound.play("clear");
  }, 1600); // 最後の1枚の場所と名前を見る時間を取る
}

function confetti() {
  const box = $("confetti");
  box.replaceChildren();
  if (reducedMotion.matches) return;
  const colors = ["#ff7a5c", "#ffd166", "#54c6d6", "#9fca6d", "#ffffff"];
  for (let i = 0; i < 36; i++) {
    const p = make("i");
    p.style.left = Math.random() * 100 + "%";
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = Math.random() * 0.9 + "s";
    p.style.animationDuration = 2.2 + Math.random() * 1.6 + "s";
    box.append(p);
  }
}

// button: 押されたボタン。送れたか・送れなかったかを、その文字で知らせる
async function share(text, url, button) {
  if (navigator.share) {
    try {
      await navigator.share({ text, url });
      return;
    } catch (e) {
      if (e.name === "AbortError") return; // 自分でやめたとき
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    button.textContent = "コピーしました。はりつけて送れます";
  } catch (_) {
    button.textContent = "この端末では送れませんでした";
  }
}

$("retry").addEventListener("click", () => {
  el.clear.close();
  restartCourse();
  trayCards()[0].focus({ preventScroll: true });
});
$("see-map").addEventListener("click", () => el.clear.close());
el.clear.addEventListener("close", () => {
  if (!game || trayCards().length) return;
  $("restart").classList.remove("off");
  $("course-name").focus({ preventScroll: true });
});

// ---------------------------------------------------------------- 操作: タップ

let suppressClick = false; // ドラッグの直後に来る click を無視する

el.tray.addEventListener("click", (e) => {
  const card = e.target.closest(".card");
  if (!card || suppressClick) return;
  select(card);
  sound.play("pick");
});

el.map.addEventListener("click", (e) => {
  if (mapMoved) return;
  // 読み上げソフトの操作では座標が無いことがあるので、押された○そのものを優先する
  const g = e.target.closest(".slot");
  const slot = e.clientX || e.clientY ? slotAt(e.clientX, e.clientY, selected) : g && game.slots.get(g.dataset.id);
  if (!slot) return;
  if (slot.solved) showToast(slot.v, true);
  else if (selected) tryPlace(selected, slot, false);
});

// ---------------------------------------------------------------- 操作: ドラッグ
// カードの列が動く向き(スマホは横、横長の画面は縦)の指の動きは、ブラウザのスクロールに任せる(CSSの touch-action)。
// それ以外の向きに動かしたら、カードを持ち上げる

let drag = null; // { card, v, startX, startY, ghost }

// タッチのときは、判定する点(照準リング)を指より上に出して見えるようにする
const TOUCH_AIM_OFFSET = 44;

function aimPoint(e) {
  return { x: e.clientX, y: e.clientY - (e.pointerType === "mouse" ? 0 : TOUCH_AIM_OFFSET) };
}

el.tray.addEventListener("pointerdown", (e) => {
  suppressClick = false;
  const card = e.target.closest(".card");
  if (!card || drag || e.button) return;
  drag = { card, id: e.pointerId, v: game.slots.get(card.dataset.id).v, startX: e.clientX, startY: e.clientY, ghost: null };
});

document.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.ghost) {
    const dx = Math.abs(e.clientX - drag.startX);
    const dy = Math.abs(e.clientY - drag.startY);
    if (Math.hypot(dx, dy) < 6) return;
    if (e.pointerType !== "mouse" && (sideLayout.matches ? dy > dx : dx > dy)) {
      drag = null; // スクロール
      suppressClick = true;
      return;
    }
    select(drag.card, false);
    // 指がカードの外に出ても、最後まで動きを受け取る
    try { drag.card.setPointerCapture(e.pointerId); } catch (_) { /* 古いブラウザは無視 */ }
    drag.ghost = drag.card.cloneNode(true);
    drag.ghost.className = "card ghost";
    drag.ghost.setAttribute("aria-hidden", "true");
    document.body.append(drag.ghost);
    drag.card.classList.add("lifted");
    hideToast();
  }
  const aim = aimPoint(e);
  drag.ghost.style.left = aim.x + "px";
  drag.ghost.style.top = aim.y + "px";
  const near = slotAt(aim.x, aim.y);
  clearNear();
  if (near && !near.solved) near.g.classList.add("near");
});

document.addEventListener("pointerup", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const { v, ghost } = drag;
  endDrag();
  if (!ghost) return;
  suppressClick = true;
  const aim = aimPoint(e);
  const slot = slotAt(aim.x, aim.y, v);
  if (slot && !slot.solved) tryPlace(v, slot, false);
});

document.addEventListener("pointercancel", (e) => {
  if (drag && e.pointerId === drag.id) endDrag();
});

function endDrag() {
  if (!drag) return;
  drag.card.classList.remove("lifted");
  if (drag.ghost) drag.ghost.remove();
  drag = null;
  clearNear();
}

function clearNear() {
  for (const n of el.slots.querySelectorAll(".near")) n.classList.remove("near");
}

// マウスのホイールでも、横に並んだカードを送れるようにする
el.tray.addEventListener("wheel", (e) => {
  if (sideLayout.matches || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  e.preventDefault();
  el.tray.scrollLeft += e.deltaY;
}, { passive: false });

// ---------------------------------------------------------------- 操作: キーボード
// 流れ: Tabでカードへ → 矢印で選ぶ → Enterで地図へ移動
//       → 矢印で○を移動 → Enterで配置 → 自動でカードに戻る（Escでもカードに戻る）

let kbd = false; // キーボード操作中だけ、フォーカスリングと操作の案内を出す

function setKeyboardMode(on) {
  if (kbd === on) return;
  kbd = on;
  document.body.classList.toggle("using-keyboard", on);
  if (!on) hideFocusRing();
}

// SVGの:focus-visibleは環境差が大きいので、フォーカス位置は専用のリングで示す
const focusRing = makeSvg("circle", { id: "slot-focus-ring", "aria-hidden": "true" });

function showFocusRing(g) {
  const { v } = game.slots.get(g.dataset.id);
  // 拡大中に画面の外へ出たら、追いかける
  const p = toScreen(v);
  if (p.x < 20 || p.y < 20 || p.x > view.w - 20 || p.y > view.h - 20) {
    view.x = v.x;
    view.y = v.y;
    drawView();
  }
  focusRing.style.display = "";
  g.append(focusRing);
}

function hideFocusRing() { focusRing.style.display = "none"; el.slots.append(focusRing); }

// カードのうちTabで入れるものを1枚だけにする(ロービングtabindex)
function refreshTrayRoving(target) {
  for (const c of trayCards()) c.setAttribute("tabindex", c === target ? "0" : "-1");
}

function focusTrayCard(card) {
  select(card);
  card.focus({ preventScroll: true });
}

function openSlots() { return [...game.slots.values()].filter((s) => !s.solved).map((s) => s.g); }
function firstOpenSlot() { return openSlots()[0]; }

function setRovingSlot(g) {
  for (const s of game.slots.values()) s.g.setAttribute("tabindex", s.g === g ? "0" : "-1");
}

// 押した矢印の方向にある○のうち、まっすぐ近いものを選ぶ。
// 押した向きを軸とした90度の円錐(横ズレ<=前進量)に絞り、その中で
// 前進量 + 横ズレ×2 が最小のものを取る。
// 円錐を絞らないと、右を押したのに大きく横へ飛んで目的地から遠ざかることがある
// (57集落で「押すたびに近づく」が破綻する割合: 円錐なし17.6% → 90度1.3%)。
// 60度まで狭めると今度は行き先の無い○が出て島の端で詰まるため、90度が上限かつ下限。
// ただし残りの○が少なくなって円錐の中に何も無いときは、その方向側にある○まで広げて、必ずたどり着けるようにする。
function nextSlotInDirection(from, dx, dy, candidates) {
  return nearestInCone(from, dx, dy, candidates, 1) || nearestInCone(from, dx, dy, candidates, Infinity);
}

function nearestInCone(from, dx, dy, candidates, width) {
  let best = null;
  let bestScore = Infinity;
  for (const s of candidates) {
    const vx = s.v.x - from.x;
    const vy = s.v.y - from.y;
    const along = vx * dx + vy * dy;
    if (along <= 0) continue; // 逆方向・真横は対象外
    const across = Math.abs(vx * -dy + vy * dx);
    if (across > along * width) continue; // 円錐から外れる
    const score = along + across * 2;
    if (score < bestScore) {
      best = s;
      bestScore = score;
    }
  }
  return best;
}

function focusSlotForPlacement() {
  const current = el.slots.querySelector('.slot[tabindex="0"]:not(.solved):not(.dim)');
  const target = current || openSlots().find((g) => !g.classList.contains("dim"));
  if (!target) return;
  setRovingSlot(target);
  target.focus({ preventScroll: true });
}

const ARROWS = Object.assign(Object.create(null), {
  ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
});

function isEnterOrSpace(e) { return e.key === "Enter" || e.key === " "; }

// 段の数が画面によって変わるので、見た目の位置から隣のカードを探す
function cardInDirection(card, dx, dy) {
  const a = card.getBoundingClientRect();
  const ax = a.left + a.width / 2;
  const ay = a.top + a.height / 2;
  let best = null;
  let bestScore = Infinity;
  for (const c of trayCards()) {
    if (c === card) continue;
    const b = c.getBoundingClientRect();
    const vx = b.left + b.width / 2 - ax;
    const vy = b.top + b.height / 2 - ay;
    const along = vx * dx + vy * dy;
    const across = Math.abs(vx * dy) + Math.abs(vy * dx);
    if (along < 8 || (dx && across > a.height / 2)) continue;
    const score = along + across * 3;
    if (score < bestScore) { best = c; bestScore = score; }
  }
  return best;
}

el.tray.addEventListener("keydown", (e) => {
  const card = e.target.closest(".card");
  if (!card) return;
  const cards = trayCards();
  const dir = ARROWS[e.key];
  if (dir) {
    e.preventDefault();
    const next = cardInDirection(card, dir[0], dir[1]);
    if (next) focusTrayCard(next);
  } else if (e.key === "Home" || e.key === "End") {
    e.preventDefault();
    focusTrayCard(e.key === "Home" ? cards[0] : cards[cards.length - 1]);
  } else if (isEnterOrSpace(e)) {
    e.preventDefault();
    if (e.repeat) return;
    select(card);
    announce(`${selected.name} を選びました。矢印キーで地図の○を選び、Enterで置きます`);
    focusSlotForPlacement();
  }
});

el.slots.addEventListener("keydown", (e) => {
  const g = e.target.closest(".slot");
  if (!g) return;
  const slot = game.slots.get(g.dataset.id);
  const dir = ARROWS[e.key];
  if (dir) {
    e.preventDefault();
    // カードを選んでいる間は、置ける○だけを移動する
    const targets = [...game.slots.values()].filter((s) => s !== slot && !(selected && (s.solved || s.g.classList.contains("dim"))));
    const next = nextSlotInDirection(slot.v, dir[0], dir[1], targets);
    if (next) {
      setRovingSlot(next.g);
      next.g.focus({ preventScroll: true });
    }
  } else if (isEnterOrSpace(e)) {
    e.preventDefault();
    if (e.repeat) return;
    if (slot.solved) showToast(slot.v, true);
    else if (selected) tryPlace(selected, slot, true);
  } else if (e.key === "Escape" && selected) {
    e.preventDefault();
    announce("カードにもどりました");
    focusTrayCard(cardOf(selected.id));
  }
});

el.slots.addEventListener("focusin", (e) => {
  const g = e.target.closest(".slot");
  if (!g) return;
  setRovingSlot(g);
  if (kbd) showFocusRing(g);
});
el.slots.addEventListener("focusout", hideFocusRing);

// 情報提供フォームへの文字入力はゲーム操作ではないので、対象から外す
document.addEventListener("keydown", (e) => {
  if (/^(TEXTAREA|INPUT)$/.test(e.target.tagName) && e.key !== "Tab") return;
  if (e.key === "Tab" || e.key === "Escape" || e.key in ARROWS || isEnterOrSpace(e)) setKeyboardMode(true);
}, true);
document.addEventListener("pointerdown", () => setKeyboardMode(false), true);

// ---- devモード: ?dev=1 で地図クリック座標をviewBox座標で出力 ----
if (new URLSearchParams(location.search).get("dev") === "1") {
  el.map.addEventListener("click", (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(el.map.getScreenCTM().inverse());
    console.log(`x: ${p.x.toFixed(1)}, y: ${p.y.toFixed(1)}`);
  });
}

// ---------------------------------------------------------------- 地図の絵を流し込んで開始

$("island").setAttribute("d", ISLAND_PATH);
$("island-clip").setAttribute("d", ISLAND_PATH);
// 浅瀬エコー・等高線バンドは同じ島パスを重ね描き(太さはCSS側で指定)
for (const id of ["shore", "contours"]) {
  for (let i = 0; i < 3; i++) $(id).append(makeSvg("path", { d: ISLAND_PATH }));
}
for (const d of BORDER_PATHS) $("borders").append(makeSvg("path", { d, class: "border" }));
for (const [name, x, y] of [["徳之島町", 67, 92], ["天城町", 27, 49], ["伊仙町", 52, 128]]) {
  const g = makeSvg("g", {});
  g.dataset.x = x;
  g.dataset.y = y;
  const t = makeSvg("text", { class: "town-label", "text-anchor": "middle" });
  t.textContent = name;
  g.append(t);
  $("town-labels").append(g);
}

// quiz.js まで全部読み終えてから、最初の画面を出す
document.addEventListener("DOMContentLoaded", () => {
  renderSound();
  route();
});
