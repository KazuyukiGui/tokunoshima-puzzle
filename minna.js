"use strict";

// みんなの記録。通信するのは、「みんなの記録とくらべる」を押したときと「みんなが迷う場所」を開いたときだけ。
// パズル本体(game.js)は合図(CustomEvent)を出すだけで、返事を待たない。
// このファイルが読めなくても、中で失敗しても、遊びは止まらない。最初の画面も、これを待たずに出る。
// API の説明は api/README.md
(() => {
  const API = "https://tokunoshima-api.guikazu.workers.dev/v1/";
  const WAIT = 10000; // 返事を待つ時間(ミリ秒)
  const ENOUGH = 20; // これだけ集まるまでは、順位も迷う場所も出さない
  const SLOWEST = 3600; // くらべる時間の上限(秒)。API と同じ
  const SLIP_SECONDS = 10; // まちがい・ヒント1回につき足す秒数。API と同じ

  // 通信する。返事が読めなければ null
  async function call(path, options) {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), WAIT);
    try {
      const res = await fetch(API + path, { ...options, signal: stop.signal });
      return { ok: res.ok, body: await res.json() };
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  // 文の「/」は、折り返してよい所(quiz.js の rubyNode と同じ)
  const note = (text) => rubyNode("p", "compare-note", text);
  const lead = (text) => rubyNode("p", "minna-text", text);

  function timeText(sec) {
    if (sec >= SLOWEST) return "60分以上";
    const min = Math.floor(sec / 60);
    return (min ? `${min}分` : "") + (sec % 60 || !min ? `${sec % 60}秒` : "");
  }

  // ---------------------------------------------------------------- クリア画面: みんなの記録とくらべる

  const box = $("compare");
  let current = null; // いまクリア画面に出ている1回分。画面が変わった後に届いた返事は、これと比べて捨てる

  document.addEventListener("clear-open", (e) => {
    current = e.detail;
    box.hidden = !current;
    if (!current) return;
    if (current.ms === null) show(note("今回は、前のつづきから/遊んだので、/くらべられません。/つぎのゲームから/くらべられます。"));
    else offer(current, "コース・/遊んだ時間・/まちがいの/場所と回数・/ヒントの回数を/送ります。/名前は送りません。");
  });

  $("clear").addEventListener("close", () => {
    current = null;
    box.hidden = true;
    box.replaceChildren();
  });

  function offer(run, text) {
    const button = make("button", "secondary", "みんなの記録とくらべる");
    button.type = "button";
    button.addEventListener("click", () => send(run), { once: true });
    show(button, note(text));
  }

  // 中身を入れかえる。画面が伸び縮みして下のボタンが動かないよう、前の高さを保つ。
  // 押したボタンは消えるので、ここを操作していたときは、読み上げとキーボードの位置を新しい中身へ移す
  function show(...nodes) {
    const here = box.contains(document.activeElement);
    box.style.minHeight = `${box.offsetHeight}px`;
    box.replaceChildren(...nodes);
    if (here) (box.querySelector("button") || box).focus({ preventScroll: true });
  }

  async function send(run) {
    const refused = "いまは、くらべられません。/ゲームはこのまま遊べます。";
    if (navigator.onLine === false) return offer(run, refused);
    show(note("くらべています…"));
    const res = await call("clears", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        course: run.course,
        sec: Math.min(SLOWEST, Math.ceil(run.ms / 1000)),
        slips: Math.min(999, run.slips),
        missed: run.missed,
      }),
    });
    if (run !== current) return;
    const body = (res && res.body) || {};
    if (res && res.ok && Number.isInteger(body.count) && Number.isInteger(body.rank) && body.rank >= 1 && body.rank <= body.count) {
      showRank(run, body);
    } else if (body.counted === false) {
      offer(run, refused);
    } else {
      // 数えられたかもしれないので、もう一度は送らせない(1回のクリアを2回数えないため)
      show(note("記録を送れたか/確認できませんでした。/ゲームはこのまま遊べます。"));
    }
  }

  function showRank(run, { count, rank }) {
    const played = Math.ceil(run.ms / 1000);
    const extra = run.slips * SLIP_SECONDS;
    let text = `このコースの記録が、/${count}回分集まりました。`;
    if (count < ENOUGH) text = `記録を集めています。/いま${count}回分です。`;
    // 順位は上の半分だけに出す。いちばん遅い段(59分51秒から)は、まとめて数えているので出さない
    else if (rank * 2 <= count && played + extra <= SLOWEST - 10) text = `集まった${count}回の/記録のうち、/${rank}番目の速さです！`;
    const nodes = [make("p", "compare-time", timeText(played + extra)), rubyNode("p", "compare-rank", text)];
    if (extra) nodes.push(note(`遊んだ時間 ${timeText(played)} ＋/まちがいとヒント ${run.slips}回ぶん ${timeText(extra)}`));
    show(...nodes);
  }

  // ---------------------------------------------------------------- みんなが迷う場所(#minna)

  const list = $("minna-body");
  let turn = 0; // 何回目の読みこみか。読み直した後に届いた、前の返事を捨てる

  document.addEventListener("minna-open", read);

  async function read() {
    const mine = ++turn;
    list.replaceChildren(lead("読みこんでいます…"));
    const res = await call("totals");
    if (mine !== turn) return;
    const top = res && res.ok ? hardest(res.body) : null;
    if (!top) {
      const again = make("button", "secondary", "もう一度ためす");
      again.type = "button";
      again.addEventListener("click", read);
      list.replaceChildren(lead("いまは見られません。/ゲームはこのまま遊べます。"), again);
    } else if (top.length < 3) {
      const first = make("a", "text-button", `${COURSES[0].name}で遊ぶ`);
      first.href = "#play-" + COURSES[0].id;
      list.replaceChildren(lead("記録を集めています。/コースを/クリアしたあとに/「みんなの記録と/くらべる」を/押すと、/ここに/集まります。"), first);
    } else {
      list.replaceChildren(lead("まちがいの/多かった場所です。/どこにあるか、/わかりますか？"), hardList(top));
    }
  }

  // 出た回数とまちがえた回数を、その場所が出る全部のコースで合計し、割合の高い順に5つ。
  // 返事の形がおかしければ null
  function hardest(body) {
    if (!body || !body.clears || !body.misses) return null;
    const count = (n) => (n === undefined ? 0 : Number.isInteger(n) && n >= 0 ? n : NaN);
    const rows = ALL_PLACES.map((v) => {
      const row = { v, seen: 0, wrong: 0 };
      for (const c of COURSES) {
        if (!c.items.includes(v)) continue;
        const seen = count(body.clears[c.id]);
        const wrong = count((body.misses[c.id] || {})[v.id]);
        row.seen += seen;
        row.wrong += wrong <= seen ? wrong : NaN; // まちがいは、1回の記録につき1まで
      }
      return row;
    });
    if (rows.some((r) => Number.isNaN(r.wrong))) return null;
    return rows
      .filter((r) => r.seen >= ENOUGH && r.wrong > 0)
      .sort((a, b) => b.wrong / b.seen - a.wrong / a.seen || b.wrong - a.wrong)
      .slice(0, 5);
  }

  function hardList(top) {
    const ol = make("ol", "hard-list");
    top.forEach(({ v, seen, wrong }, i) => {
      const li = make("li", "entry");
      const head = make("p", "entry-head");
      head.append(make("span", "rank", String(i + 1)), make("b", "", v.name), make("span", "", v.kana));
      const rate = make("div", "rate");
      rate.setAttribute("aria-hidden", "true");
      rate.append(make("i"));
      rate.firstChild.style.width = `${(wrong / seen) * 100}%`;
      // 答えになるので、地図の位置は出さない
      const course = COURSES.find((c) => c.id === (SPOTS.includes(v) ? "spot" : v.town));
      const link = make("a", "", `${course.name}のコースでさがす`);
      link.href = "#play-" + course.id;
      const links = make("p", "entry-links");
      links.append(link);
      li.append(head, rate, make("p", "entry-note", `${seen}回のうち${wrong}回、まちがえました`), links);
      ol.append(li);
    });
    return ol;
  }

  // 本体はこのファイルを待たずに始まるので、もうこの画面が開いていることがある
  if (!$("minna").hidden) read();
})();
