// API の試験。test.sh から動かす（手元の D1 だけを使い、本番にはつながない）
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { PLACES } from "./src/places.js";

const BASE = process.env.API;
const SITE = "https://kazuyukigui.github.io";
let visitor = 0;

// 連打止めに当たらないよう、ふだんは毎回ちがう相手からの送信にする
function send(body, { headers = {}, method = "POST", path = "/v1/clears", ip = `10.0.${visitor >> 8}.${visitor++ & 255}` } = {}) {
  const init = { method, headers: { Origin: SITE, "Content-Type": "application/json", "CF-Connecting-IP": ip, ...headers } };
  for (const k in init.headers) if (init.headers[k] === null) delete init.headers[k];
  if (body !== undefined && method !== "GET") init.body = typeof body === "string" ? body : JSON.stringify(body);
  return fetch(BASE + path, init);
}

function sql(command) {
  const out = execFileSync("npx", ["--yes", process.env.WRANGLER, "d1", "execute", "DB", "--local", "--json", "--command", command], { stdio: ["ignore", "pipe", "ignore"] });
  return JSON.parse(out).at(-1).results;
}
const empty = () => sql("DELETE FROM clears; DELETE FROM times; DELETE FROM misses; DELETE FROM quota;");
const sums = () => sql("SELECT (SELECT COALESCE(SUM(n), 0) FROM clears) AS clears, (SELECT COALESCE(SUM(n), 0) FROM times) AS times, (SELECT COALESCE(SUM(n), 0) FROM misses) AS misses, (SELECT COALESCE(SUM(used), 0) FROM quota) AS used")[0];

const ok = { course: "first", sec: 60, slips: 2, missed: ["tete", "isen"] };
const today = new Date().toISOString().slice(0, 10);

// 断られた時の返事には、必ず「まだ数えていない」が付く（画面が、押し直しを許してよいかを見分ける）
async function refused(res, status, name) {
  assert.equal(res.status, status, name);
  assert.equal((await res.json()).counted, false, name);
}

test("1回目は「1回のうち1番目」。合計だけが増える", async () => {
  empty();
  const res = await send(ok);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { count: 1, rank: 1 });
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), SITE);
  assert.deepEqual(sums(), { clears: 1, times: 1, misses: 2, used: 20 });
  assert.deepEqual(sql("SELECT course, sec, n FROM times"), [{ course: "first", sec: 80, n: 1 }]); // 60秒 + 10秒×2
});

test("順位: 速いほど上。同じ時間は同じ順位。コースごとに別々", async () => {
  empty();
  const rank = async (sec, slips = 0, course = "first") => (await (await send({ course, sec, slips, missed: [] })).json());
  assert.deepEqual(await rank(50), { count: 1, rank: 1 });
  assert.deepEqual(await rank(40), { count: 2, rank: 1 });
  assert.deepEqual(await rank(60), { count: 3, rank: 3 });
  assert.deepEqual(await rank(50), { count: 4, rank: 2 });
  assert.deepEqual(await rank(40, 1), { count: 5, rank: 2 }); // 40秒でも、まちがい1回で50秒の扱い
  assert.deepEqual(await rank(30, 0, "amagi"), { count: 1, rank: 1 });
});

test("時間の段: 10分までは1秒、その先は10秒、60分以上は1つ", async () => {
  empty();
  for (const [sec, slips] of [[600, 0], [601, 0], [609, 0], [611, 0], [3591, 0], [3600, 0], [3600, 999]]) assert.equal((await send({ course: "all", sec, slips, missed: [] })).status, 200);
  assert.deepEqual(sql("SELECT sec, n FROM times ORDER BY sec").map((r) => [r.sec, r.n]), [[600, 1], [610, 2], [620, 1], [3600, 3]]);
});

test("どのコースも、いちばん速い時間は受け取り、1秒でも速ければ断る", async () => {
  empty();
  for (const course in PLACES) {
    const min = Math.ceil(PLACES[course].length * 0.7);
    assert.equal((await send({ course, sec: min, slips: 0, missed: [] })).status, 200, course);
    await refused(await send({ course, sec: min - 1, slips: 0, missed: [] }), 400, course);
  }
  assert.equal(sums().clears, 6);
});

test("いちばん多いまちがい（57か所すべて）", async () => {
  empty();
  assert.equal((await send({ course: "all", sec: 900, slips: 57, missed: PLACES.all })).status, 200);
  assert.deepEqual(sums(), { clears: 1, times: 1, misses: 57, used: 60 });
});

test("でたらめな中身は断り、何も足さない", async () => {
  empty();
  const bad = {
    "知らないコース": { ...ok, course: "osaka" }, "継承した名前": { ...ok, course: "constructor" }, "コースが無い": { sec: 60, slips: 0, missed: [] },
    "余分な項目": { ...ok, name: "たろう" }, "時間が小数": { ...ok, sec: 60.5 }, "時間が文字": { ...ok, sec: "60" }, "時間が無い": { ...ok, sec: null },
    "時間が大きい": { ...ok, sec: 3601 }, "時間がマイナス": { ...ok, sec: -60 }, "回数がマイナス": { ...ok, slips: -1 }, "回数が大きい": { ...ok, slips: 1000 }, "回数が真偽値": { ...ok, slips: true },
    "場所が配列でない": { ...ok, missed: "tete" }, "ほかのコースの場所": { ...ok, missed: ["s-usagi"] }, "場所の重なり": { ...ok, missed: ["tete", "tete"] }, "場所が数字": { ...ok, missed: [1] },
    "まちがいの回数より場所が多い": { ...ok, slips: 1 },
  };
  for (const [name, body] of Object.entries(bad)) await refused(await send(body), 400, name);
  for (const body of ["", "{", "null", "[]", "1", '"first"', "[1,2]"]) await refused(await send(body), 400, body);
  assert.deepEqual(sums(), { clears: 0, times: 0, misses: 0, used: 0 });
});

test("ほかのサイトから・種類ちがい・大きすぎる送信を断る", async () => {
  empty();
  for (const origin of [null, "https://example.com", "https://kazuyukigui.github.io.example.com", "http://kazuyukigui.github.io", "null"]) {
    const res = await send(ok, { headers: { Origin: origin } });
    assert.equal(res.headers.get("Access-Control-Allow-Origin"), null);
    await refused(res, 403, String(origin));
  }
  for (const type of ["text/plain", "application/x-www-form-urlencoded", "application/jsonp"]) await refused(await send(ok, { headers: { "Content-Type": type } }), 415, type);
  assert.equal((await send(ok, { headers: { "Content-Type": "application/json; charset=utf-8" } })).status, 200);
  const text = JSON.stringify(ok);
  assert.equal((await send(text + " ".repeat(2000 - text.length))).status, 200);
  await refused(await send(text + " ".repeat(2001 - text.length)), 413);
  await refused(await send("x".repeat(200000)), 413);
  assert.equal(sums().clears, 2);
});

test("住所とメソッド・事前確認", async () => {
  assert.equal((await send(undefined, { method: "GET", path: "/" })).status, 404);
  assert.equal((await send(ok, { path: "/v2/clears" })).status, 404); // コースの中身が変わったら版を上げ、古い画面からの送信はここで止まる
  assert.equal((await send(undefined, { method: "GET", path: "/v1/clears" })).status, 405);
  assert.equal((await send(ok, { path: "/v1/totals" })).status, 405);
  assert.equal((await send(undefined, { method: "DELETE" })).status, 405);
  const pre = await send(undefined, { method: "OPTIONS", headers: { "Access-Control-Request-Method": "POST" } });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get("Access-Control-Allow-Origin"), SITE);
  assert.match(pre.headers.get("Access-Control-Allow-Headers"), /content-type/i);
  assert.equal((await send(undefined, { method: "OPTIONS", headers: { Origin: "https://example.com" } })).status, 403);
});

test("エラーの返事も、画面側が読める（許可した住所には CORS を付ける）", async () => {
  const res = await send({ ...ok, sec: 1 });
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), SITE);
  assert.deepEqual(await res.json(), { error: "bad_request", counted: false });
});

test("同時に20回送っても、合計は正確に20ずつ増える", async () => {
  empty();
  const all = await Promise.all(Array.from({ length: 20 }, () => send(ok).then((r) => r.json())));
  assert.deepEqual(all.map((r) => r.count).sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.ok(all.every((r) => r.rank === 1)); // 全員同じ時間
  assert.deepEqual(sums(), { clears: 20, times: 20, misses: 40, used: 400 });
  assert.deepEqual(sql("SELECT place, n FROM misses ORDER BY place"), [...ok.missed].sort().map((place) => ({ place, n: 20 })));
});

test("1日の点数: 残り5回分に20回が同時に来ても、5回だけ受け付ける", async () => {
  empty();
  sql(`INSERT INTO quota VALUES (1, '${today}', 49900)`);
  const all = await Promise.all(Array.from({ length: 20 }, () => send(ok)));
  assert.equal(all.filter((r) => r.status === 200).length, 5);
  for (const res of all) if (res.status !== 200) await refused(res, 503);
  assert.deepEqual(sums(), { clears: 5, times: 5, misses: 10, used: 50000 });
});

test("日付が進むと点数を数え直す。行はいつも1つ。日付が戻った送信は断る", async () => {
  empty();
  sql("INSERT INTO quota VALUES (1, '2020-01-01', 50000)");
  assert.equal((await send(ok)).status, 200);
  assert.deepEqual(sql("SELECT id, day, used FROM quota"), [{ id: 1, day: today, used: 20 }]);
  sql("UPDATE quota SET day = '2999-01-01', used = 0");
  await refused(await send(ok), 503);
  assert.deepEqual(sql("SELECT day, used FROM quota"), [{ day: "2999-01-01", used: 0 }]);
});

test("数える途中で失敗したら、合計はどれも変わらない。返事では「数えていない」と約束しない", async () => {
  empty();
  await send(ok);
  sql("ALTER TABLE misses RENAME TO misses_away");
  const res = await send(ok);
  assert.equal(res.status, 500);
  assert.deepEqual(await res.json(), { error: "failed" }); // 中の事情も出さない
  sql("ALTER TABLE misses_away RENAME TO misses");
  assert.deepEqual(sums(), { clears: 1, times: 1, misses: 2, used: 40 }); // 点数は「処理の枠」なので戻さない
});

test("同じ相手の連打は、1分に30回をめやすに断る", async () => {
  empty();
  let passed = 0;
  for (let i = 0; i < 40; i++) {
    const res = await send(ok, { ip: "10.9.9.9" });
    if (res.status === 200) passed++;
    else await refused(res, 429);
  }
  assert.equal(passed, 30);
  assert.equal(sums().clears, 30);
});

test("合計を読む", async () => {
  empty();
  await send(ok);
  await send({ ...ok, missed: ["tete"] });
  await send({ course: "spot", sec: 100, slips: 0, missed: [] });
  const res = await send(undefined, { method: "GET", path: "/v1/totals" });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { clears: { first: 2, spot: 1 }, misses: { first: { isen: 1, tete: 2 } } });
  empty();
  assert.deepEqual(await (await send(undefined, { method: "GET", path: "/v1/totals" })).json(), { clears: {}, misses: {} });
});

test("保存されている表と列は、決めた物だけ", () => {
  const cols = sql("SELECT m.name AS t, group_concat(c.name) AS c FROM sqlite_master m JOIN pragma_table_info(m.name) c WHERE m.type = 'table' AND m.name NOT LIKE '\\_%' ESCAPE '\\' AND m.name NOT LIKE 'sqlite%' AND m.name NOT LIKE 'd1%' GROUP BY m.name ORDER BY m.name");
  assert.deepEqual(cols, [{ t: "clears", c: "course,n" }, { t: "misses", c: "course,place,n" }, { t: "quota", c: "id,day,used" }, { t: "times", c: "course,sec,n" }]);
});
