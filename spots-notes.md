# 観光スポットの出典と位置の根拠

`data.js` の `SPOTS`（15か所）の根拠。豆知識の決まりは `village-notes-design.md` と同じ（20〜35字目安、出典の無いことは書かない）。
作成: 2026-12-29

| id | 出典 | 位置の根拠 |
|---|---|---|
| s-mushiroze | [観光庁](https://www.mlit.go.jp/tagengo-db/R1-02994.html)・[天城町](https://www.town.amagi.lg.jp/tourism/mushiroze.html) | 27.8934, 128.8964 |
| s-yonama | [観光連盟](https://www.tokunoshima-kanko.com/tourist_spot/yonama-beach/) | 27.8693, 128.8866 |
| s-unbuki | [観光連盟](https://www.tokunoshima-kanko.com/tourist_spot/unbuki/)・[天城町](https://www.town.amagi.lg.jp/tourism/unbuki.html) | 27.8270, 128.8811 |
| s-innojofuta | [観光庁](https://www.mlit.go.jp/tagengo-db/R1-02992.html)・[天城町](https://www.town.amagi.lg.jp/tourism/innojofuta.html) | 27.8023, 128.8877 |
| s-usagi | [観光庁](https://www.mlit.go.jp/tagengo-db/R1-03005.html)・[天城町](https://www.town.amagi.lg.jp/tourism/amaminokurousagi-kansatsugoya.html) | 27.7897, 128.9425 |
| s-kanami | [徳之島町](https://www.tokunoshima-town.org/omotenashikanko/kanko/area/kanami.html) | 27.8902, 128.9667 |
| s-aze | [徳之島町](https://www.tokunoshima-town.org/omotenashikanko/kanko/area/aze.html) | 27.8482, 128.9698 |
| s-sekai | [徳之島町](https://www.tokunoshima-town.org/omotenashikanko/kankouspot/tokunosimasekaisizennisannsennta-.html) | 27.8268, 128.9545 |
| s-inokawadake | [観光連盟](https://www.tokunoshima-kanko.com/tourist_spot/inokawadake/) | 27.7787, 128.9832 |
| s-gorilla | [徳之島町](https://www.tokunoshima-town.org/omotenashikanko/kankouspot/goriraiwa.html) | 27.7134, 129.0131 |
| s-inutabu | [観光庁](https://www.mlit.go.jp/tagengo-db/R5-00539.html)・[鹿児島県](https://www.pref.kagoshima.jp/suisuinavi/22292.html) | 27.7240, 128.8810 |
| s-seta | [観光庁](https://www.mlit.go.jp/tagengo-db/R5-00552.html) | 公式の座標なし。27.6790, 128.9213（[離島ドットコム](https://www.ritou.com/spot/view2-tokunoshima-tk47.html)の地図リンク）。[別サイト](http://lagooooon.jp/attractions/4023)とは約230m差 |
| s-gajumaru | [観光連盟](http://www.tokunoshima-kanko.com/tourist_spot/300years-gajumaru/)・[伊仙町](https://www.town.isen.kagoshima.jp/documents/1760/isen_map.pdf) | 座標は見つからず、阿権集落の位置で代用 |
| s-nakusami | [観光庁](https://www.mlit.go.jp/tagengo-db/R5-00535.html) | 27.6855, 128.9818（NAVITIME） |
| s-kinen | [観光庁](https://www.mlit.go.jp/tagengo-db/R5-00554.html) | 公式の座標なし。27.6857, 128.9981（[海天気.jp](https://www.umitenki.jp/tenki/5649)の地図リンク1件のみ） |

## 決めごと
- 位置が確かでない瀬田海海浜公園と喜念浜は、地図アプリを座標でなく名前の検索で開く
- 300年ガジュマルは個人宅の庭にあり、観光連盟も敷地への立ち入りを断っている。地図アプリへのリンクは出さず、注意書きを添える（`noMap` / `caution`）
- ムシロ瀬は「むしろぜ」「むしろせ」の両方の表記がある。観光庁の英語表記 Mushiroze に合わせた
- 徳之島町の公式ページに町内に海水浴場はないとあるため、畦プリンスビーチの説明では「海水浴場」と書かない
