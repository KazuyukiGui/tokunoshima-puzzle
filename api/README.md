# みんなの記録の API

パズルをクリアした人が「みんなの記録とくらべる」を押したときに、合計に1回分を足して順位を返す小さな API です。
Cloudflare Workers と D1（どちらも無料プラン）で動きます。止まっても、消しても、パズルとクイズは今までどおり遊べます。

## 残す物・残さない物
| 表 | 中身 |
|---|---|
| `clears` | コースごとに集まった記録の数 |
| `times` | くらべる時間の段ごとの数（10分までは1秒、その先は10秒きざみ、60分以上は1つ） |
| `misses` | その場所をまちがえた記録の数（1回の記録につき1まで） |
| `quota` | 今日使った点数（いつも1行） |

- **残すのは合計だけです。** 名前・IPアドレス・送った時刻・1回ごとの記録は残しません。Workers のログも切っています
- IPアドレスは、送信が続きすぎるのを防ぐために、通信のときだけ使います
- 合計は、だれでも読めます

## 使い方
### `POST /v1/clears`
```json
{ "course": "isen", "sec": 192, "slips": 3, "missed": ["agon", "bane"] }
```
`sec` は遊んだ秒数、`slips` はまちがいとヒントの回数、`missed` はまちがえた場所。項目はこの4つだけです。
くらべる時間は `sec + 10 × slips` 秒です。

返事: `{ "count": 48, "rank": 12 }`（自分を含めて48回分の記録があり、12番目に速い）

断るときの返事には `"counted": false` が付きます。「まだ何も数えていない」の約束で、画面はこれがあるときだけ押し直しを許します。
数えた後の失敗かもしれない 500 には付きません。

### `GET /v1/totals`
`{ "clears": { "first": 48 }, "misses": { "first": { "tete": 5 } } }`。
API とブラウザがそれぞれ5分ずつ覚えるので、最大で10分ほど前の合計です。

## 1日の点数
無料枠（1日に書き10万行・読み500万行。UTC の0時に戻る）を使い切らないための目安です。
1回の送信は `max(20, 3 + まちがえた場所の数)` 点で、1日 50,000 点（最大 2,500 回）に達すると、その日は受け付けません。
無料枠を超えても課金はされず、D1 がエラーを返すだけです。

連打は1分に30回をめやすに断りますが、Cloudflare の数え方は大ざっぱです。守りの要は点数のほうです。

## 試験
```bash
api/test.sh
```
手元の D1 だけを使います。本番にはつながりません。

## 配備
```bash
export CLOUDFLARE_API_TOKEN=…   # リポジトリには書かない
api/deploy.sh
```
初めてのときだけ、先に DB を作ります: `npx wrangler d1 create tokunoshima-minna --location apac`

DB の id・鍵は、リポジトリに書きません。id は配備のときに名前から引きます。

## コースの中身を変えたとき
`data.js` で、コースに入る場所を変えたら:
1. `node api/build-places.mjs` で一覧を作り直す
2. `src/index.js` と `minna.js` の `v1` を `v2` に上げる（古い画面からの送信を混ぜないため）
3. 下の「直し方」で、変えたコースの合計を消す
4. 配備してから、サイトを公開する

名前・ふりがな・豆知識だけの変更なら、何もしなくてかまいません。

## おかしな記録が入ったときの直し方
時間はブラウザが測るので、作り物の記録を完全には防げません。1回分だけを選んで消すこともできません（合計しか無いため）。
直す単位は「コースまるごと」です。`wrangler d1 execute tokunoshima-minna --remote --command "…"` で動かします。

1. **止める**。1分待つ（処理中の送信が終わるのを待つ）。日本時間の朝9時（UTC の0時）に自動で戻るので、朝9時をまたぐときはもう一度止める
   ```sql
   INSERT INTO quota VALUES (1, date('now'), 50000) ON CONFLICT(id) DO UPDATE SET day = date('now'), used = 50000;
   ```
2. **見る**。`記録` と `時間` は同じ数、`最多のまちがい` は `記録` 以下のはず
   ```sql
   SELECT course, SUM(c) AS 記録, SUM(t) AS 時間, MAX(m) AS 最多のまちがい FROM (
     SELECT course, n AS c, 0 AS t, 0 AS m FROM clears UNION ALL SELECT course, 0, n, 0 FROM times UNION ALL SELECT course, 0, 0, n FROM misses
   ) GROUP BY course;
   ```
3. **集め直す**（例: はじめての徳之島）。3つの表を必ず1回の命令でいっしょに消す（途中で失敗すると、全部取り消される）
   ```sql
   DELETE FROM clears WHERE course = 'first'; DELETE FROM times WHERE course = 'first'; DELETE FROM misses WHERE course = 'first';
   ```
   7日以内なら、DB 全体を前の時刻に戻すこともできます（`wrangler d1 time-travel restore tokunoshima-minna --timestamp=…`）。後の正しい記録も消え、点数も戻るので、1 をもう一度動かして止めておきます
4. **もう一度配備する**。実行場所が覚えていた合計（最大5分）を捨てるため

受け付けは、次の朝9時に自動で戻るのを待ちます。
その場で点数を0に戻すと、1日の点数を2回使えてしまい、無料枠を超えることがあります。

ずっと止めるなら、API を消します: `npx wrangler delete --name tokunoshima-api`。サイトは「送れたか確認できませんでした」「いまは見られません」と出すだけになります。
