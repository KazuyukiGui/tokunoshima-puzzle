"use strict";

// 島クイズ。1回5問。答えると「島の話」が読めて、図鑑に集まる。
// make・announce・share など画面の共通部品は、game.js の物を使う

const QUIZ_LENGTH = 5;
let quiz = null; // { items: 出す問題, index: 何問目か, right: 正解の数 }

const quizEl = {
  num: $("quiz-num"), fill: $("quiz-fill"), body: $("quiz-body"), genre: $("quiz-genre"), q: $("quiz-q"),
  choices: $("quiz-choices"), feedback: $("quiz-feedback"), foot: $("quiz-foot"), next: $("quiz-next"), result: $("quiz-result"),
};

// {漢字|かな} をふりがな付きの文字にする。「/」で区切った文は、まとまりごとに箱に入れて、切れ目で折り返す
function ruby(text) {
  const out = document.createDocumentFragment();
  const phrases = text.split("/");
  for (const phrase of phrases) {
    const box = phrases.length > 1 ? make("span", "phrase") : out;
    for (const part of phrase.split(/(\{[^{}]+\})/)) {
      const m = part.match(/^\{(.+)\|(.+)\}$/);
      box.append(m ? rubyWord(m[1], m[2]) : part);
    }
    if (box !== out) out.append(box);
  }
  return out;
}

function rubyWord(word, kana) {
  const r = make("ruby", "", word);
  const rt = make("rt", "", kana);
  rt.setAttribute("aria-hidden", "true"); // 読み上げで同じ言葉が2回続かないように
  r.append(rt);
  return r;
}

function withoutRuby(text) { return text.replace(/\{([^{}|]+)\|[^{}]+\}/g, "$1").replaceAll("/", ""); }

function rubyNode(tag, className, text) {
  const n = make(tag, className);
  n.append(ruby(text));
  return n;
}

// まだ読んでいない話を先に出す。同じ題材が重ならないようにも選ぶ
function pickQuiz() {
  const read = new Set(store.data.stories);
  const rest = shuffle(QUIZ);
  const picked = [];
  while (picked.length < QUIZ_LENGTH) {
    const left = rest.filter((q) => !picked.includes(q));
    const unread = left.filter((q) => !read.has(q.id));
    const from = unread.length ? unread : left;
    picked.push(from.find((q) => !picked.some((p) => p.genre === q.genre)) || from[0]);
  }
  return shuffle(picked);
}

function startQuiz() {
  quiz = { items: pickQuiz(), index: 0, right: 0 };
  renderQuestion();
}

function renderQuestion() {
  const item = quiz.items[quiz.index];
  quizEl.num.textContent = quiz.index + 1;
  $("quiz-total").textContent = quiz.items.length;
  quizEl.fill.style.width = `${(quiz.index / quiz.items.length) * 100}%`;
  quizEl.genre.textContent = item.genre;
  quizEl.q.replaceChildren(ruby(item.q));
  quizEl.choices.replaceChildren();
  for (const text of shuffle(item.a)) {
    const b = make("button", "choice");
    b.type = "button";
    b.dataset.text = withoutRuby(text);
    b.append(rubyNode("span", "choice-text", text));
    b.addEventListener("click", () => answerQuiz(b));
    quizEl.choices.append(b);
  }
  quizEl.body.hidden = false;
  quizEl.feedback.hidden = true;
  quizEl.foot.hidden = true;
  quizEl.result.hidden = true;
  window.scrollTo(0, 0);
}

function markChoice(b, className, label) {
  b.classList.add(className);
  b.append(make("span", "choice-mark"));
  b.setAttribute("aria-label", `${b.dataset.text}（${label}）`);
}

function answerQuiz(button) {
  const item = quiz.items[quiz.index];
  const right = withoutRuby(item.a[0]);
  const correct = button.dataset.text === right;
  if (correct) quiz.right++;
  if (!store.data.stories.includes(item.id)) store.data.stories.push(item.id);
  store.save();
  sound.play(correct ? "correct" : "wrong");

  for (const b of quizEl.choices.children) {
    b.disabled = true;
    if (b.dataset.text === right) markChoice(b, "right", "正解");
    else if (b === button) markChoice(b, "wrong", "えらんだ答え");
  }
  quizEl.fill.style.width = `${((quiz.index + 1) / quiz.items.length) * 100}%`;
  renderFeedback(item, correct);
  announce(`${correct ? "正解" : `ざんねん。正解は、${right}`}。${withoutRuby(item.story)}`);

  quizEl.next.textContent = quiz.index + 1 < quiz.items.length ? "つぎの問題" : "結果を見る";
  quizEl.foot.hidden = false;
  if (kbd) quizEl.next.focus({ preventScroll: true });
  // 小さい画面でも、結果の言葉と話がすぐ目に入るようにする
  quizEl.feedback.scrollIntoView({ block: "nearest", behavior: reducedMotion.matches ? "auto" : "smooth" });
}

function renderFeedback(item, correct) {
  const box = quizEl.feedback;
  box.replaceChildren();
  box.classList.toggle("is-right", correct);
  box.append(make("p", "fb-head", correct ? "正解！" : "ざんねん！"));
  if (!correct) {
    const p = make("p", "fb-answer", "正解は「");
    p.append(ruby(item.a[0]), "」");
    box.append(p);
  }
  if (storyPhoto(item)) box.append(photo(storyPhoto(item), "fb-photo"));
  const place = item.place && ALL_PLACES.find((v) => v.id === item.place);
  if (place) box.append(islandMap(place));
  box.append(rubyNode("p", "fb-story", item.story));
  appendStoryNotes(box, item, place);
  box.hidden = false;
}

// 話に付ける写真。決めていなければ、その場所の写真
const storyPhoto = (item) => PHOTOS[item.photo || item.place];

// 話の下に続く、注意書き・出典・写真の撮影者（クイズの画面と図鑑で共通）
function appendStoryNotes(box, item, place) {
  if (item.note) box.append(make("p", "story-note", item.note));
  if (place && place.caution) box.append(make("p", "caution", place.caution));
  const links = make("p", "entry-links story-sources");
  links.append(make("span", "", "出典"));
  for (const [name, href] of item.sources) links.append(outLink(href, name, `出典: ${name}`));
  if (storyPhoto(item)) links.append(creditLink(storyPhoto(item)));
  box.append(links);
}

// 島のどこの話かを示す、小さな地図
function islandMap(v) {
  const fig = make("figure", "fb-map");
  const svg = makeSvg("svg", { viewBox: "0 0 100 157.5", "aria-hidden": "true" });
  svg.append(
    makeSvg("path", { d: ISLAND_PATH, class: "hero-island" }),
    makeSvg("circle", { cx: v.x, cy: v.y, r: 13, class: "fb-halo" }),
    makeSvg("circle", { cx: v.x, cy: v.y, r: 6, class: "hero-on" }),
  );
  fig.append(svg, make("figcaption", "", v.name));
  return fig;
}

// Enter を押し続けたときに、話を読む前に次へ進まないようにする
quizEl.next.addEventListener("keydown", (e) => { if (e.repeat) e.preventDefault(); });
quizEl.next.addEventListener("click", () => {
  quiz.index++;
  if (quiz.index < quiz.items.length) {
    renderQuestion();
    quizEl.q.focus({ preventScroll: true });
  } else {
    renderQuizResult();
  }
});

function renderQuizResult() {
  const { right, items } = quiz;
  const read = store.data.stories.length;
  const stars = right === items.length ? 3 : right >= 3 ? 2 : 1;
  quizEl.body.hidden = true;
  quizEl.foot.hidden = true;
  $("quiz-stars").textContent = starText(stars);
  $("quiz-stars").setAttribute("aria-label", `星${stars}つ`);
  $("quiz-score").textContent = `${items.length}問中 ${right}問 正解！`;
  $("quiz-read").textContent = read === QUIZ.length ? `島の話を、ぜんぶ読みました（${QUIZ.length}話）` : `読んだ島の話 ${read} / ${QUIZ.length}`;
  $("quiz-share").textContent = "結果を友だちに送る";
  $("quiz-share").onclick = () => share(
    `徳之島の島クイズで、${items.length}問中${right}問正解！ ${starText(stars)}\nあなたは何問わかる？`, SITE_URL + "#quiz", $("quiz-share"),
  );
  quizEl.result.hidden = false;
  window.scrollTo(0, 0);
  sound.play("clear");
  announce(`${$("quiz-score").textContent} ${$("quiz-read").textContent}`);
  (kbd ? $("quiz-again") : $("quiz-score")).focus({ preventScroll: true });
}

$("quiz-again").addEventListener("click", () => {
  startQuiz();
  quizEl.q.focus({ preventScroll: true });
});
