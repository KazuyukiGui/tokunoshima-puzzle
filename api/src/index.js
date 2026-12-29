// みんなの記録の API（Cloudflare Workers + D1）。説明と直し方は ../README.md
// 残すのは合計だけ。1回ごとの記録・送った時刻・IPアドレスは残さず、ログにも出さない

import { PLACES } from "./places.js";

const SITE = "https://kazuyukigui.github.io";
// v1 はコースの中身の版。場所を入れ替えたら v2 に上げ、古い画面からの送信を断る
const ROUTES = { "/v1/clears": "POST", "/v1/totals": "GET" };

const MAX_BODY = 2000; // バイト
const SLOWEST = 3600; // くらべる時間の上限（秒）
const SLIP_SECONDS = 10; // まちがい・ヒント1回につき足す秒数（minna.js と同じ）
const DAY_POINTS = 50000; // 1日に受け付ける点数。無料枠を使い切らないため
const TOTALS_SECONDS = 300; // 合計を覚えておく秒数

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin");
    // DEV_ORIGIN は、手元で試すときだけ渡す
    const allowed = origin !== null && (origin === SITE || origin === env.DEV_ORIGIN);
    const reply = (status, body, headers) => new Response(body && JSON.stringify(body), {
      status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        Vary: "Origin",
        ...(allowed && { "Access-Control-Allow-Origin": origin }),
        ...headers,
      },
    });
    // counted: false は「まだ何も数えていない」の約束。画面は、これがあるときだけ押し直しを許す
    const refuse = (status, error, headers) => reply(status, { error, counted: false }, headers);

    try {
      const path = new URL(req.url).pathname;
      const method = Object.hasOwn(ROUTES, path) && ROUTES[path];
      if (!method) return refuse(404, "not_found");
      if (req.method === "OPTIONS") {
        if (!allowed) return refuse(403, "origin");
        return reply(204, null, {
          "Access-Control-Allow-Methods": method,
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
        });
      }
      if (req.method !== method) return refuse(405, "method", { Allow: `${method}, OPTIONS` });
      const visitor = { key: req.headers.get("CF-Connecting-IP") || "unknown" };

      if (method === "GET") {
        if (!(await env.READ_LIMIT.limit(visitor)).success) return refuse(429, "busy");
        return reply(200, await totals(env), { "Cache-Control": `public, max-age=${ttl(env)}` });
      }

      if (!allowed) return refuse(403, "origin");
      if (!/^application\/json\s*(;|$)/i.test(req.headers.get("Content-Type") || "")) return refuse(415, "type");
      if (!(await env.SEND_LIMIT.limit(visitor)).success) return refuse(429, "busy");
      const text = await readText(req);
      if (text === null) return refuse(413, "too_large");
      const run = parseRun(text);
      if (!run) return refuse(400, "bad_request");
      if (!(await takePoints(env, run))) return refuse(503, "full");
      return reply(200, await count(env, run));
    } catch {
      // 数えた後の失敗かもしれないので、counted は付けない
      return reply(500, { error: "failed" });
    }
  },
};

// 本文を、MAX_BODY を超えたところで読むのをやめる。超えたら null
async function readText(req) {
  if (!req.body) return "";
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for await (const chunk of req.body) {
    size += chunk.byteLength;
    if (size > MAX_BODY) return null;
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

// 送られた1回分を確かめる。決めた形でなければ null
function parseRun(text) {
  let run;
  try { run = JSON.parse(text); } catch { return null; }
  if (run === null || typeof run !== "object" || Object.keys(run).sort().join() !== "course,missed,sec,slips") return null;
  const { course, sec, slips, missed } = run;
  if (typeof course !== "string" || !Object.hasOwn(PLACES, course)) return null;
  const places = PLACES[course];
  const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  // 1か所0.7秒より速くは遊べないとみなす
  if (!whole(sec, Math.ceil(places.length * 0.7), SLOWEST) || !whole(slips, 0, 999)) return null;
  if (!Array.isArray(missed) || missed.length > slips || new Set(missed).size !== missed.length) return null;
  if (!missed.every((id) => places.includes(id))) return null;
  return { course, missed, step: step(sec + slips * SLIP_SECONDS) };
}

// 10分までは1秒、その先は10秒きざみ（切り上げ）。順位を調べるときに読む行を減らすため
function step(sec) {
  return Math.min(SLOWEST, sec <= 600 ? sec : Math.ceil(sec / 10) * 10);
}

// 今日の点数を使う。残りが足りなければ false。行はいつも1つで、日付が進んだときだけ数え直す
async function takePoints(env, { missed }) {
  const day = new Date().toISOString().slice(0, 10); // 無料枠と同じ UTC の日付
  const row = await env.DB.prepare(
    `INSERT INTO quota (id, day, used) VALUES (1, ?1, ?2)
     ON CONFLICT(id) DO UPDATE SET used = CASE WHEN day = ?1 THEN used + ?2 ELSE ?2 END, day = ?1
     WHERE ?1 > day OR (day = ?1 AND used + ?2 <= ?3)
     RETURNING used`,
  ).bind(day, Math.max(20, 3 + missed.length), DAY_POINTS).first();
  return row !== null;
}

// 合計に1を足し、集まった数と順位を返す。batch は1つの取引なので、途中で失敗したら何も足されない
async function count(env, { course, missed, step }) {
  const add = [
    env.DB.prepare("INSERT INTO clears (course, n) VALUES (?1, 1) ON CONFLICT(course) DO UPDATE SET n = n + 1").bind(course),
    env.DB.prepare("INSERT INTO times (course, sec, n) VALUES (?1, ?2, 1) ON CONFLICT(course, sec) DO UPDATE SET n = n + 1").bind(course, step),
  ];
  if (missed.length) {
    const rows = missed.map((_, i) => `(?1, ?${i + 2}, 1)`).join(", ");
    add.push(env.DB.prepare(`INSERT INTO misses (course, place, n) VALUES ${rows} ON CONFLICT(course, place) DO UPDATE SET n = n + 1`).bind(course, ...missed));
  }
  const results = await env.DB.batch([
    ...add,
    env.DB.prepare("SELECT n FROM clears WHERE course = ?1").bind(course),
    env.DB.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM times WHERE course = ?1 AND sec < ?2").bind(course, step),
  ]);
  const [all, faster] = results.slice(-2).map((r) => r.results[0].n);
  return { count: all, rank: faster + 1 };
}

function ttl(env) { return Number(env.TOTALS_SECONDS ?? TOTALS_SECONDS); }

let saved = { until: 0, body: null }; // 実行場所ごとに覚えておき、その間は DB を読まない

async function totals(env) {
  if (Date.now() < saved.until) return saved.body;
  const [clears, misses] = await env.DB.batch([
    env.DB.prepare("SELECT course, n FROM clears"),
    env.DB.prepare("SELECT course, place, n FROM misses"),
  ]);
  const body = { clears: {}, misses: {} };
  for (const { course, n } of clears.results) body.clears[course] = n;
  for (const { course, place, n } of misses.results) (body.misses[course] ??= {})[place] = n;
  saved = { until: Date.now() + ttl(env) * 1000, body };
  return body;
}
