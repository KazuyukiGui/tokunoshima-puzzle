"use strict";

// 写真。撮影者と使用条件を、必ず写真と同じ所に出す。選んだ理由・加工・条件の確かめ方は photos-notes.md
// 観光スポットの写真は、スポットの id で引く。それ以外は、quiz-data.js の photo から名前で呼ぶ
// caption: その場所そのものを写した写真でないとき、何の写真かを書く
const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const PAKUTASO = "https://www.pakutaso.com/";
const ENV_PARK = "https://www.env.go.jp/nature/nationalparks/list/amami-gunto/spot/";
const gsiMap = (at) => `https://maps.gsi.go.jp/#17/${at}/&base=std&ls=std%7Cseamlessphoto`; // 国土地理院の地図で、同じ写真を開く
const PHOTOS = {
  // ----- 観光スポット -----
  "s-mushiroze": { file: "mushiroze", by: "clear_and_sunny", license: "CC BY 3.0", page: COMMONS + "%E3%83%A0%E3%82%B7%E3%83%AD%E7%80%AC%E3%82%92%E7%A9%BA%E3%81%8B%E3%82%89_-_panoramio.jpg", alt: "空から見たムシロ瀬。ひび割れた平たい岩が重なって、波の打ちよせる海まで続いている" },
  "s-yonama": { file: "yonama", caption: "空から", by: "国土地理院", license: "公共データ利用規約", page: gsiMap("27.869350/128.887450"), alt: "空から見た与名間ビーチ。遠くまで続く浅い海と、白い砂浜" },
  "s-unbuki": { file: "unbuki", by: "Indiana jo", license: "CC BY-SA 4.0", page: COMMONS + "%E3%82%A6%E3%83%B3%E3%83%96%E3%82%AD_03.jpg", alt: "ウンブキの洞くつの口。つららのような岩の下に、緑色の水が奥へ続いている" },
  "s-innojofuta": { file: "innojofuta", caption: "メガネ岩", by: "ブルーノ・プラス", license: "CC BY 4.0", page: COMMONS + "In_no_jhofuta_Meganeiwa.jpg", alt: "ごつごつした岩に、めがねのような穴が2つならび、海が見えている" },
  "s-usagi": { file: "usagi-hut", by: "Asset utilitist", license: "CC0", page: COMMONS + "%E3%82%A2%E3%83%9E%E3%83%9F%E3%83%8E%E3%82%AF%E3%83%AD%E3%82%A6%E3%82%B5%E3%82%AE%E8%A6%B3%E5%AF%9F%E5%B0%8F%E5%B1%8B.jpg", alt: "木の看板が立つ、小さなクロウサギ観察小屋" },
  "s-kanami": { file: "kanami-tunnel", by: "すしぱく", license: "ぱくたそ", page: PAKUTASO + "20180849241post-17208.html", alt: "両側から太いソテツの幹と葉がおおいかぶさる、砂の小道" },
  "s-aze": { file: "aze", by: "clear_and_sunny", license: "CC BY 3.0", page: COMMONS + "%E5%86%AC%E3%81%AE%E7%95%A6%E3%83%97%E3%83%AA%E3%83%B3%E3%82%B9%E3%83%93%E3%83%BC%E3%83%81%E6%B5%B7%E6%B5%9C%E5%85%AC%E5%9C%92_-_panoramio.jpg", alt: "丘の上から見た畦プリンスビーチ。白い砂浜と、エメラルド色の浅い海" },
  "s-sekai": { file: "sekai", by: "Asset utilitist", license: "CC0", page: COMMONS + "Tokunoshima_World_Heritage_Center_01.jpg", alt: "木の壁の世界遺産センター。入り口に、しま模様のトカゲモドキのかざりがある" },
  "s-inokawadake": { file: "inokawadake", caption: "畦プリンスビーチから", by: "Snap55", license: "CC BY 3.0", page: COMMONS + "Mt.Inokawa.jpg", alt: "砂浜と海の向こうに、なだらかな井之川岳がそびえている" },
  "s-gorilla": { file: "gorilla", by: "すしぱく", license: "ぱくたそ", page: PAKUTASO + "20180839239post-17157.html", alt: "海辺に立つゴリラ岩。右を向いたゴリラの横顔に見える" },
  "s-inutabu": { file: "inutabu", by: "環境省ホームページ", license: "公共データ利用規約", page: ENV_PARK, alt: "空から見た犬田布岬。海につき出たがけの上の広場に、戦艦大和の慰霊塔が立っている" },
  "s-seta": { file: "seta", caption: "空から", by: "国土地理院", license: "公共データ利用規約", page: gsiMap("27.679350/128.920750"), alt: "空から見た瀬田海海浜公園。サンゴ礁をまっすぐにくりぬいた水色のプールと、白い砂浜" },
  "s-nakusami": { file: "nakusami", by: "Nao Iizuka", license: "CC BY 2.0", page: COMMONS + "Nakusami_kan(17234887515_75220c0829_o).jpg", alt: "なくさみ館の中。屋根のある丸い闘牛場を、観客席がかこんでいる" },
  "s-kinen": { file: "kinen", caption: "空から", by: "国土地理院", license: "公共データ利用規約", page: gsiMap("27.685600/128.999000"), alt: "空から見た喜念浜。松林にそって長く続く白い砂浜と、沖に立つ白い波" },
  // ----- クイズの話 -----
  "togyu-1895": { file: "togyu-1895", kind: "絵", caption: "昔の闘牛", by: "『徳之島事情』（1895年・吉満義志信 編）", license: "パブリックドメイン", page: COMMONS + "%E5%BE%B7%E4%B9%8B%E5%B3%B6%E4%BA%8B%E6%83%852.jpg", alt: "昔の闘牛の絵。2頭の黒い牛が角をつき合わせ、そばで人が声をかけている" },
  "nakusami-1895": { file: "nakusami-1895", kind: "絵", caption: "昔の闘牛", by: "『徳之島事情』（1895年・吉満義志信 編）", license: "パブリックドメイン", page: COMMONS + "%E5%BE%B7%E4%B9%8B%E5%B3%B6%E4%BA%8B%E6%83%853.jpg", alt: "昔の闘牛の絵。水辺で角をつき合わせる2頭の牛を、大ぜいの人が見物している" },
  "sumo-1895": { file: "sumo-1895", kind: "絵", caption: "昔の島の相撲", by: "『徳之島事情』（1895年・吉満義志信 編）", license: "パブリックドメイン", page: COMMONS + "%E5%BE%B7%E4%B9%8B%E5%B3%B6%E4%BA%8B%E6%83%854.jpg", alt: "昔の島の相撲の絵。まわしをしめた2人が組み合っている" },
  bullfight: { file: "bullfight", caption: "闘牛の取組", by: "すしぱく", license: "ぱくたそ", page: PAKUTASO + "20180950255post-17439.html", alt: "砂の上で角をつき合わせる、2頭の大きな黒い牛" },
  bull: { file: "bull", caption: "松原闘牛場の牛", by: "CyberOyaji", license: "CC BY-SA 4.0", page: COMMONS + "%E6%9D%BE%E5%8E%9F%E9%97%98%E7%89%9B%E5%A0%B4.jpg", alt: "闘牛場のさくの前に立つ、つのの長い黒い牛" },
  usagi: { file: "usagi", caption: "アマミノクロウサギ", by: "環境省ホームページ", license: "公共データ利用規約", page: ENV_PARK, alt: "夜の道ばたにいるアマミノクロウサギ。黒っぽい毛で、耳と足が短い" },
  sign: { file: "sign", caption: "徳之島の道の看板", by: "Indiana jo", license: "CC BY-SA 4.0", page: COMMONS + "%E5%8B%95%E7%89%A9%E4%BA%A4%E9%80%9A%E5%AE%89%E5%85%A8%E6%A8%99%E8%AD%98.jpg", alt: "道ばたの看板。「注意 アマミのクロウサギ 夜間とびだし」の字と、走るウサギの絵" },
  gajumaru: { file: "gajumaru", caption: "伊仙小学校のガジュマル", by: "clear_and_sunny", license: "CC BY 3.0", page: COMMONS + "%E4%BC%8A%E4%BB%99%E5%B0%8F%E5%AD%A6%E6%A0%A1%E3%81%AE%E3%82%AC%E3%82%B8%E3%83%A5%E3%83%9E%E3%83%AB_-_panoramio.jpg", alt: "校庭に枝を大きく広げたガジュマルの木" },
};
