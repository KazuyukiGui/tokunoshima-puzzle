// ゲームのデータ: 集落マスタ・観光スポット・コース定義
// 徳之島 集落マスタ（公式集落区分ベース: 徳之島町26/天城町11/伊仙町20 = 57カード）
// 集落一覧の出典: 徳之島町 集落別人口表(30集落)・伊仙町公式(31集落を20地域に統合)・Wikipedia天城町(11大字)
//   徳之島町は 亀津=南区+中区+北区+東区 / 大原=大原1+大原2 の統合で30→26。
//   母間・花徳・山は大字名（行政区は池間/反川/大当/花時名・前川/新村/上花徳・港川/内千川/山里/畦）のためカードにしない
// 座標: OSM placeノード・国土地理院AddressSearch・国勢調査境界図形中心(e-Stat/Geoshape)・施設位置から
//       WGS84経緯度を取得し、map-paths.js と同じ正距円筒投影で viewBox(0 0 100 157.5) に変換。
//       操作性のため近接集落のみ最小間隔4.0(約640m)まで押し広げるデフォルメあり
// approx: true は公的座標が無く周辺情報から推定した集落（現在は上晴のみ）
// note: 正解時に表示する1行の特徴。出典・注記は village-notes-draft.md が正本。
//       無い集落（内千川・山里）は表示なしにフォールバックする
const TOWNS = {
  isen: "伊仙町",
  amagi: "天城町",
  tokunoshima: "徳之島町",
  all: "全島",
};

const VILLAGES = [
  // ===== 徳之島町 =====
  { id: "tete", name: "手々", kana: "てて", town: "tokunoshima", x: 36.0, y: 9.0   , note: "盆に白装束で練り歩く伝統行事「むちたぼり」" },
  { id: "kanami", name: "金見", kana: "かなみ", town: "tokunoshima", x: 54.3, y: 8.1   , note: "防風のソテツが約200mのトンネルになった岬の里" },
  { id: "minatogawa", name: "港川", kana: "みなとがわ", town: "tokunoshima", x: 48.3, y: 24.5   , note: "魚を網に追い込む伝統漁「漁なくさみ」の里" },
  { id: "sansato", name: "山里", kana: "さんさと", town: "tokunoshima", x: 41.6, y: 22.8 },
  { id: "uchikawa", name: "内千川", kana: "うちかわ", town: "tokunoshima", x: 51.2, y: 21.5 },
  { id: "aze", name: "畦", kana: "あぜ", town: "tokunoshima", x: 53.1, y: 36.1   , note: "白砂が約1.5km続く畦プリンスビーチの里" },
  { id: "todoroki", name: "轟木", kana: "とどろき", town: "tokunoshima", x: 38.7, y: 43.1   , note: "三方を山に囲まれ万田川が流れる自然豊かな里" },
  { id: "maekawa", name: "前川", kana: "まえかわ", town: "tokunoshima", x: 45.3, y: 56.5   , note: "殿地屋敷跡が残る花徳三地区の一つ" },
  { id: "uekedoku", name: "上花徳", kana: "うえけどく", town: "tokunoshima", x: 42.3, y: 49.8   , note: "弥生前期の遺跡が見つかった高台「サト」の里" },
  { id: "kedokina", name: "花時名", kana: "けどきな", town: "tokunoshima", x: 59.1, y: 65.5   , note: "展望台から里久浜と集落を一望" },
  { id: "shinmura", name: "新村", kana: "しんむら", town: "tokunoshima", x: 53.7, y: 48.4   , note: "花徳三地区のうち海岸沿いに家並みが広がる" },
  { id: "tankawa", name: "反川", kana: "たんかわ", town: "tokunoshima", x: 64.7, y: 62.1   , note: "奄美伝統のトゥール墓が受け継がれる集落" },
  { id: "oatari", name: "大当", kana: "おおあたり", town: "tokunoshima", x: 62.5, y: 58.5   , note: "約170本のヒカンザクラが並ぶ花見の里" },
  { id: "ikema", name: "池間", kana: "いけま", town: "tokunoshima", x: 68.8, y: 62.5   , note: "町指定無形文化財・池間棒踊りを受け継ぐ集落" },
  { id: "shimokushi", name: "下久志", kana: "しもくし", town: "tokunoshima", x: 72.9, y: 64.7   , note: "サンゴ礁の潮だまり観察が楽しい下久志海浜公園" },
  { id: "inokawa", name: "井之川", kana: "いのかわ", town: "tokunoshima", x: 80.0, y: 77.7   , note: "第46代横綱・朝潮太郎の生誕地。記念像が立つ" },
  { id: "asahigaoka", name: "旭ケ丘", kana: "あさひがおか", town: "tokunoshima", x: 76.8, y: 75.3   , note: "昭和30年代、井之川岳の麓に入植で生まれた里" },
  { id: "shoda", name: "諸田", kana: "しょだ", town: "tokunoshima", x: 86.9, y: 87.2   , note: "渡り鳥が集う野鳥観察の名所・諸田池" },
  { id: "kaminomine", name: "神之嶺", kana: "かみのみね", town: "tokunoshima", x: 86.9, y: 82.1   , note: "集落の守護神を祀る祠カンニンウシシギャデラ" },
  { id: "tokuwase", name: "徳和瀬", kana: "とくわせ", town: "tokunoshima", x: 89.7, y: 90.0   , note: "レジャープールがある健康の森総合運動公園の里" },
  { id: "kametoku", name: "亀徳", kana: "かめとく", town: "tokunoshima", x: 85.8, y: 99.4   , note: "鹿児島〜沖縄航路のフェリーが発着する島の玄関口" },
  { id: "kametsu", name: "亀津", kana: "かめつ", town: "tokunoshima", x: 77.2, y: 113.4   , note: "飲食店が集まる島一番の繁華街。学士村の歴史も" },
  { id: "shirai", name: "白井", kana: "しらい", town: "tokunoshima", x: 53.3, y: 106.2   , note: "目手久からの移住伝承を伝える氏神・白井神社" },
  { id: "ohara", name: "大原", kana: "おおはら", town: "tokunoshima", x: 60.5, y: 102.2   , note: "井之川岳へ緩やかに登る大原ルートの玄関口" },
  { id: "nanbaru", name: "南原", kana: "なんばる", town: "tokunoshima", x: 74.2, y: 123.6   , note: "約1億年前の海底火山が生んだ枕状溶岩の海岸" },
  { id: "omo", name: "尾母", kana: "おも", town: "tokunoshima", x: 67.4, y: 117.8   , note: "松明を掲げて踊る伝統行事「アキムチ」の里" },

  // ===== 天城町 =====
  { id: "yonama", name: "与名間", kana: "よなま", town: "amagi", x: 16.3, y: 17.5   , note: "花崗岩の奇景ムシロ瀬と与名間ビーチ、尚子ロード" },
  { id: "matsubara", name: "松原", kana: "まつばら", town: "amagi", x: 16.9, y: 32.2   , note: "銅山跡の遊歩道から海を望む松原銅山跡地公園" },
  { id: "amagi", name: "天城", kana: "あまぎ", town: "amagi", x: 18.3, y: 55.6   , note: "島の歴史と「ユイ」の心を伝える町立ユイの館" },
  { id: "okazen", name: "岡前", kana: "おかぜん", town: "amagi", x: 15.1, y: 37.6   , note: "西郷隆盛の謫居跡と岡前西郷公園が残る" },
  { id: "hetono", name: "平土野", kana: "へとの", town: "amagi", x: 14.9, y: 57.7   , note: "町の中心地。商店街では壁画アート巡りも楽しい" },
  { id: "asama", name: "浅間", kana: "あさま", town: "amagi", x: 12.0, y: 44.3   , note: "徳之島子宝空港と海につながる水中洞窟ウンブキ" },
  { id: "kaneku", name: "兼久", kana: "かねく", town: "amagi", x: 26.0, y: 65.9   , note: "奇岩と海食崖が連なる景勝地「犬の門蓋」" },
  { id: "setaki", name: "瀬滝", kana: "せたき", town: "amagi", x: 24.8, y: 76.9   , note: "船や弓矢を岩に刻んだ希少な「戸森の線刻画」" },
  { id: "tobe", name: "当部", kana: "とうべ", town: "amagi", x: 36.5, y: 70.0   , note: "クロウサギ観察小屋と名水・東又泉がある癒しの里" },
  { id: "otsukawa", name: "大津川", kana: "おおつかわ", town: "amagi", x: 19.2, y: 71.0   , note: "当部へ抜ける道に桜を植え、桜街道を育てる集落" },
  { id: "nishiagina", name: "西阿木名", kana: "にしあぎな", town: "amagi", x: 32.1, y: 88.2   , note: "奄美群島最古級の土器が出た下原洞穴遺跡" },

  // ===== 伊仙町 =====
  { id: "inutabu", name: "犬田布", kana: "いぬたぶ", town: "isen", x: 18.2, y: 118.0   , note: "断崖の景勝地・犬田布岬を望む、海と暮らす里" },
  { id: "kinoko", name: "木之香", kana: "きのこ", town: "isen", x: 24.1, y: 120.9   , note: "かつて世界最高齢と認定された本郷かまとさんの故郷" },
  { id: "asan-shikaura", name: "阿三・鹿浦", kana: "あさん・しかうら", town: "isen", x: 32.9, y: 133.4   , note: "長寿世界一とされた泉重千代翁の故郷。カムィヤキ窯跡も" },
  { id: "agon", name: "阿権", kana: "あごん", town: "isen", x: 29.2, y: 124.5   , note: "石垣の里。樹齢約300年のガジュマルと石垣の家並み" },
  { id: "kawachi", name: "河地", kana: "かわち", town: "isen", x: 29.6, y: 105.4   , note: "県道沿いの無人市場で島の野菜に出会える" },
  { id: "sagibaru", name: "崎原", kana: "さぎばる", town: "isen", x: 22.2, y: 110.2   , note: "池の台公園から晴れた日は沖永良部島を望む" },
  { id: "kojima", name: "小島", kana: "こじま", town: "isen", x: 23.5, y: 99.1   , note: "小原海岸の温かな潮だまりはかつての湯治場" },
  { id: "itokina", name: "糸木名", kana: "いときな", town: "isen", x: 32.9, y: 107.6   , note: "二つの県道が交わる町北部の集落" },
  { id: "bane", name: "馬根", kana: "ばね", town: "isen", x: 42.4, y: 119.7   , note: "山々に囲まれ伊仙中部ダムを抱く集落" },
  { id: "uebaru", name: "上晴", kana: "うえばる", town: "isen", x: 25.8, y: 112.1, approx: true   , note: "崎原の隣、伊仙町西部ののどかな集落" },
  { id: "nakayama", name: "中山", kana: "なかやま", town: "isen", x: 48.3, y: 119.1   , note: "町内最小の集落。田植え歌と踊りを受け継ぐ" },
  { id: "isen", name: "伊仙", kana: "いせん", town: "isen", x: 39.2, y: 146.5   , note: "歴史民俗資料館と温水プールのほーらい館がある" },
  { id: "kenbuku", name: "検福", kana: "けんぶく", town: "isen", x: 47.3, y: 144.9   , note: "商店やゲストハウスがあり滞在の拠点にも便利" },
  { id: "gozendo", name: "御前堂", kana: "ごぜんどう", town: "isen", x: 41.2, y: 134.4   , note: "体育館やグラウンドを備えた義名山総合運動公園" },
  { id: "omonawa", name: "面縄", kana: "おもなわ", town: "isen", x: 54.7, y: 142.3   , note: "島最南端の海辺に縄文後期の面縄貝塚が残る" },
  { id: "furusato", name: "古里", kana: "ふるさと", town: "isen", x: 47.3, y: 138.3   , note: "浜に面した数少ない集落。車の入れない細道が残る" },
  { id: "meteku", name: "目手久", kana: "めてぐ", town: "isen", x: 61.8, y: 140.1   , note: "島内最大の観光闘牛場がある闘牛どころ" },
  { id: "yaezo", name: "八重竿", kana: "やえぞう", town: "isen", x: 40.6, y: 111.8   , note: "県道沿いにほぼ実物大の闘牛模型が立つ" },
  { id: "saben", name: "佐弁", kana: "さべん", town: "isen", x: 65.4, y: 137.5   , note: "約2400年前のトマチン遺跡。人骨やヒスイが出土" },
  { id: "kinen", name: "喜念", kana: "きねん", town: "isen", x: 68.6, y: 135.1   , note: "約1kmの砂丘が続く喜念浜。夕方は闘牛の散歩も" },
];

// ===== 観光スポット（15か所）=====
// 座標: 各町公式・観光連盟・観光庁の地図の経緯度を tools/proj.json の式で viewBox 座標に変換（集落のような間隔調整はしていない）
// note / source: 出典つきの説明だけを載せる（village-notes-design.md と同じ決まり）。位置の根拠は spots-notes.md
// lat/lng があるものは、地図アプリをその地点で開く。無いものは名前で検索する
// noMap: true は個人宅にあるため、地図アプリへのリンクを出さない
const SPOTS = [
  // ----- 天城町 -----
  { id: "s-mushiroze", name: "ムシロ瀬", kana: "むしろぜ", town: "amagi", x: 15.7, y: 6.4, lat: 27.8934, lng: 128.8964, note: "岩がむしろ（ござ）を敷いたように見えることが、名前の由来。", source: "https://www.town.amagi.lg.jp/tourism/mushiroze.html" },
  { id: "s-yonama", name: "与名間ビーチ", kana: "よなまビーチ", town: "amagi", x: 10.3, y: 21.4, lat: 27.8693, lng: 128.8866, note: "夕日の名所。6月のトライアスロンは、この海からスタートする。", source: "https://www.tokunoshima-kanko.com/tourist_spot/yonama-beach/" },
  { id: "s-unbuki", name: "ウンブキ", kana: "うんぶき", town: "amagi", x: 7.2, y: 47.8, lat: 27.8270, lng: 128.8811, note: "約400m先の海底とつながる洞くつ。ウンブキアナゴの名の由来。", source: "https://www.tokunoshima-kanko.com/tourist_spot/unbuki/" },
  { id: "s-innojofuta", name: "犬の門蓋", kana: "いんのじょうふた", town: "amagi", x: 10.9, y: 63.3, lat: 27.8023, lng: 128.8877, note: "めがねの形をした「メガネ岩」が目印。冬はクジラが見えることも。", source: "https://www.town.amagi.lg.jp/tourism/innojofuta.html" },
  { id: "s-usagi", name: "クロウサギ観察小屋", kana: "アマミノクロウサギかんさつごや", town: "amagi", x: 41.2, y: 71.1, lat: 27.7897, lng: 128.9425, note: "徳之島と奄美大島だけにすむウサギを見守る小屋。見学は要予約。", source: "https://www.town.amagi.lg.jp/tourism/amaminokurousagi-kansatsugoya.html" },
  // ----- 徳之島町 -----
  { id: "s-kanami", name: "金見崎ソテツトンネル", kana: "かなみざきソテツトンネル", town: "tokunoshima", x: 54.6, y: 8.4, lat: 27.8902, lng: 128.9667, note: "ソテツの並木が約200m続く。もとは畑を海風から守る木だった。", source: "https://www.tokunoshima-town.org/omotenashikanko/kanko/area/kanami.html" },
  { id: "s-aze", name: "畦プリンスビーチ", kana: "あぜプリンスビーチ", town: "tokunoshima", x: 56.3, y: 34.6, lat: 27.8482, lng: 128.9698, note: "約1.5kmの白い砂浜。1972年の皇太子ご夫妻の来島が名の由来。", source: "https://www.tokunoshima-town.org/omotenashikanko/kanko/area/aze.html" },
  { id: "s-sekai", name: "世界遺産センター", kana: "とくのしませかいいさんセンター", town: "tokunoshima", x: 47.8, y: 48.0, lat: 27.8268, lng: 128.9545, note: "世界自然遺産の島の自然を、ジオラマや映像で学べる。", source: "https://www.tokunoshima-town.org/omotenashikanko/kankouspot/tokunosimasekaisizennisannsennta-.html" },
  { id: "s-inokawadake", name: "井之川岳", kana: "いのかわだけ", town: "tokunoshima", x: 63.7, y: 78.0, lat: 27.7787, lng: 128.9832, note: "標高645m、島でいちばん高い山。奄美群島では2番目の高さ。", source: "https://www.tokunoshima-kanko.com/tourist_spot/inokawadake/" },
  { id: "s-gorilla", name: "ゴリラ岩", kana: "ゴリラいわ", town: "tokunoshima", x: 80.2, y: 118.8, lat: 27.7134, lng: 129.0131, note: "波と風がけずってできた、ゴリラの横顔そっくりの岩。", source: "https://www.tokunoshima-town.org/omotenashikanko/kankouspot/goriraiwa.html" },
  // ----- 伊仙町 -----
  { id: "s-inutabu", name: "犬田布岬", kana: "いぬたぶみさき", town: "isen", x: 7.2, y: 112.2, lat: 27.7240, lng: 128.8810, note: "断崖が続く夕日の名所。戦艦大和の慰霊塔が立つ。", source: "https://www.mlit.go.jp/tagengo-db/R5-00539.html" },
  { id: "s-seta", name: "瀬田海海浜公園", kana: "せたうみかいひんこうえん", town: "isen", x: 29.5, y: 140.3, note: "サンゴ礁をくりぬいた海のプール。深さは50〜100cm。", source: "https://www.mlit.go.jp/tagengo-db/R5-00552.html" },
  { id: "s-gajumaru", name: "300年ガジュマル", kana: "さんびゃくねんガジュマル", town: "isen", x: 29.2, y: 124.5, noMap: true, note: "樹齢300年といわれる大木。ケンムンがすむという言い伝えも。", caution: "個人のお宅の庭にあります。敷地には入らないでください。", source: "http://www.tokunoshima-kanko.com/tourist_spot/300years-gajumaru/" },
  { id: "s-nakusami", name: "徳之島なくさみ館", kana: "とくのしまなくさみかん", town: "isen", x: 62.9, y: 136.2, lat: 27.6855, lng: 128.9818, note: "雨でも楽しめる闘牛場。1月・5月・10月に全島大会がある。", source: "https://www.mlit.go.jp/tagengo-db/R5-00535.html" },
  { id: "s-kinen", name: "喜念浜", kana: "きねんはま", town: "isen", x: 71.9, y: 136.1, note: "東を向いた白い砂浜。海からのぼる朝日が見られる。", source: "https://www.mlit.go.jp/tagengo-db/R5-00554.html" },
];

// ===== コース =====
// unit: 数えるときの言い方 / title: 全部置けたときの称号
const FIRST_IDS = ["kametsu", "hetono", "isen", "tete", "inokawa", "inutabu"];
const COURSES = [
  { id: "first", name: "はじめての徳之島", sub: "まずは6つの集落から", unit: "集落", title: "島デビュー", items: FIRST_IDS.map((id) => VILLAGES.find((v) => v.id === id)) },
  { id: "spot", name: "観光スポット", sub: "海・山・闘牛の名所めぐり", unit: "か所", title: "島めぐり名人", items: SPOTS },
  { id: "amagi", name: "天城町", sub: "あまぎちょう", unit: "集落", title: "天城町マスター", items: VILLAGES.filter((v) => v.town === "amagi") },
  { id: "isen", name: "伊仙町", sub: "いせんちょう", unit: "集落", title: "伊仙町マスター", items: VILLAGES.filter((v) => v.town === "isen") },
  { id: "tokunoshima", name: "徳之島町", sub: "とくのしまちょう", unit: "集落", title: "徳之島町マスター", items: VILLAGES.filter((v) => v.town === "tokunoshima") },
  { id: "all", name: "全島", sub: "3つの町をまるごと", unit: "集落", title: "徳之島マスター", items: VILLAGES },
];
