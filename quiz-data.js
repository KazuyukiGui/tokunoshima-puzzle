// 島クイズの問題（24問）
// 根拠の文と確認日は quiz-notes.md が正本。問題を足す・直すときは、先に出典を開いて quiz-notes.md に書く
//
// q: 問い / a: 選択肢。先頭が正解（画面では毎回まぜて出す） / story: 答えた後に読める「島の話」
// place: 話の場所（data.js の id）。島の地図に印を出す。1か所に決められない話には付けない
// note: 話の下に添える注意書き / sources: [出典の名前, URL] の並び
// {漢字|かな} と書くと、ふりがなが付く。問いは「/」で言葉のまとまりに区切る。行はその切れ目で変わる（「/」は画面に出ない）

const SOURCE = {
  togyu: ["観光庁", "https://www.mlit.go.jp/tagengo-db/R2-00880.html"],
  nakusami: ["徳之島観光連盟", "https://www.tokunoshima-kanko.com/tourist_spot/nakusamikan/"],
  isen: ["伊仙町", "https://www.town.isen.kagoshima.jp/mirai/ijuu.html"],
  usagi: ["環境省", "https://www.env.go.jp/nature/kisho/hogozoushoku/amaminokurousagi.html"],
  usagiCount: ["環境省（2023年の発表）", "https://kyushu.env.go.jp/okinawa/awcc/pdf/20230601.pdf"],
  usagiHut: ["観光庁", "https://www.mlit.go.jp/tagengo-db/R1-03005.html"],
  gajumaru: ["徳之島観光連盟", "http://www.tokunoshima-kanko.com/tourist_spot/300years-gajumaru/"],
  kenmun: ["鹿児島県", "https://www.pref.kagoshima.jp/ad13/kurashi-kankyo/kankyo/amami/documents/1777_20190620092437-1.pdf"],
  wordAnimal: ["鹿児島県 方言マップ（いきもの編）", "https://www.pref.kagoshima.jp/aq01/chiiki/oshima/kyoiku/documents/17569_20120202133619-1.pdf"],
  wordGreeting: ["鹿児島県 方言マップ（あいさつ編）", "https://www.pref.kagoshima.jp/aq01/chiiki/oshima/kyoiku/documents/17569_20120202133840-1.pdf"],
  wordDay: ["鹿児島県", "https://www.pref.kagoshima.jp/aq01/chiiki/oshima/kyoiku/oosimatikuhougennnohi.html"],
  asashio: ["徳之島町", "https://www.tokunoshima-town.org/omotenashikanko/kanko/area/asashio.html"],
  saigo: ["鹿児島県", "https://www.pref.kagoshima.jp/af23/segodonyukari.html"],
  saigoStone: ["天城町", "https://www.town.amagi.lg.jp/docs/160.html"],
  inno: ["観光庁", "https://www.mlit.go.jp/tagengo-db/R1-02992.html"],
  inokawadake: ["徳之島観光連盟", "https://www.tokunoshima-kanko.com/tourist_spot/inokawadake/"],
  skytree: ["東京スカイツリー", "https://www.tokyo-skytree.jp/about/"],
  unbuki: ["徳之島観光連盟", "https://www.tokunoshima-kanko.com/tourist_spot/unbuki/"],
  heritage: ["環境省", "https://www.env.go.jp/press/109818.html"],
  heritageArea: ["環境省（地域の紹介）", "https://www.env.go.jp/nature/isan/worldheritage/amami/area/index.html"],
};

const WORD_NOTE = "島のことばは、集落によって違います。これは一つの例です。";

const QUIZ = [
  // ----- 闘牛 -----
  {
    id: "togyu-lose", genre: "闘牛", place: "s-nakusami", photo: "togyu-1895", sources: [SOURCE.togyu],
    q: "{徳之島|とくのしま}の/{闘牛|とうぎゅう}で、/負けになるのは/どんなとき？",
    a: ["先に背を向けたとき", "先に鳴いたとき", "角が相手にふれたとき"],
    story: "{角|つの}をつき合わせて力をくらべ、先に背を向けるか、にげた牛の負け。数秒で決まることもあれば、長く続くこともある。「{勢子|せこ}」とよばれる人が、そばで牛をはげます。",
  },
  {
    id: "togyu-month", genre: "闘牛", place: "s-nakusami", photo: "bullfight", sources: [SOURCE.togyu],
    q: "島でいちばん/強い牛を/決める大会は、/いつ？",
    a: ["1月・5月・10月", "3月・6月・9月", "4月・8月・12月"],
    story: "年に3回、体の重さごとに強さをきそう。いちばん重い組で勝ち上がった牛は「{横綱|よこづな}」とよばれる。{太鼓|たいこ}やラッパ、{指笛|ゆびぶえ}の{応援|おうえん}で、会場は大にぎわいになる。",
  },
  {
    id: "togyu-nakusami", genre: "闘牛", place: "s-nakusami", photo: "nakusami-1895", sources: [SOURCE.nakusami],
    q: "島では昔、/{闘牛|とうぎゅう}を/「なくさみ」と/よんだ。/もとの意味は？",
    a: ["なぐさめる", "なぐる", "なくす"],
    story: "畑しごとや毎日のくらしのつらさを、なぐさめてくれるもの。{闘牛|とうぎゅう}だけでなく、{島唄|しまうた}や魚つりも「なくさみ」とよんだ。今は{闘牛場|とうぎゅうじょう}「なくさみ館」の名前に残っている。",
  },
  {
    id: "togyu-song", genre: "闘牛", place: "s-nakusami", sources: [SOURCE.nakusami],
    q: "{闘牛|とうぎゅう}に/勝ったとき、/お祝いに/歌うのは？",
    a: ["ワイド{節|ぶし}", "ソーラン{節|ぶし}", "{炭坑節|たんこうぶし}"],
    story: "勝つと「ワイド{節|ぶし}」を歌い、牛の背にまたがってお祝いする。お正月や成人式、{卒業|そつぎょう}や{収穫|しゅうかく}など、お祝いのたびに{闘牛大会|とうぎゅうたいかい}が開かれる。",
  },
  {
    id: "togyu-mawashi", genre: "闘牛", place: "s-kinen", photo: "bull", sources: [SOURCE.togyu, SOURCE.isen],
    q: "試合の前、/牛が/力士のように/身につけるものは？",
    a: ["{化粧|けしょう}まわし", "わらじ", "ちょうネクタイ"],
    story: "牛は家族のように、だいじに育てられる。毎日ブラシをかけ、{砂浜|すなはま}や浅い海を歩いて足をきたえる。{喜念浜|きねんはま}では、朝や夕方に散歩する牛に会えることも。",
  },

  // ----- クロウサギ -----
  {
    id: "usagi-island", genre: "クロウサギ", place: "s-usagi", photo: "usagi", sources: [SOURCE.usagi, SOURCE.usagiHut],
    q: "アマミノクロウサギが/すんでいるのは、/どこ？",
    a: ["{徳之島|とくのしま}と{奄美大島|あまみおおしま}だけ", "日本じゅうの山", "{沖縄|おきなわ}とハワイ"],
    story: "世界で、この2つの島にしかいない。足は短く、{穴|あな}をほるのに向いた大きなつめをもつ。夜に活動する、国の{特別|とくべつ}{天然|てんねん}{記念物|きねんぶつ}。",
  },
  {
    id: "usagi-mother", genre: "クロウサギ", place: "s-usagi", photo: "usagi", sources: [SOURCE.usagiHut],
    q: "母ウサギは/{巣穴|すあな}から/出かけるとき、/中の子どもを/どうやって/守る？",
    a: ["入り口を土でふさぐ", "仲間に見はりをたのむ", "入り口に水をまく"],
    story: "土でふさいだうえに、草木でかくして出かける。子どもとは{離|はな}れてくらし、だいたい1日おきにもどって世話をする。一度にうむ子は、たいてい1{匹|ぴき}。",
  },
  {
    id: "usagi-increase", genre: "クロウサギ", photo: "usagi", sources: [SOURCE.usagiCount, SOURCE.usagi],
    q: "島のクロウサギは、/2015年ごろから/大きくふえた。/助けになったと/考えられているのは？",
    a: ["{野生|やせい}化したネコへの{対策|たいさく}", "毎日のえさやり", "ほかの島からの引っこし"],
    story: "森でくらすようになったネコが、クロウサギをおそうことがある。{徳之島|とくのしま}では2014年度に{対策|たいさく}が始まり、{環境省|かんきょうしょう}は、その{効果|こうか}でふえたと考えている。",
  },
  {
    id: "usagi-number", genre: "クロウサギ", photo: "sign", sources: [SOURCE.usagiCount, SOURCE.usagi],
    q: "{徳之島|とくのしま}の/クロウサギは、/およそ/{何匹|なんびき}？/（2021年度の{推定|すいてい}）",
    a: ["約2,800{匹|ぴき}", "約30{匹|ぴき}", "約3万{匹|びき}"],
    story: "カメラやふんの数から計算した数で、1,500〜4,700{匹|ひき}ほどの{幅|はば}がある。車の{事故|じこ}は、クロウサギをおびやかす原因の一つ。夜の山道は、ゆっくり走ろう。",
  },

  // ----- 妖怪ケンムン -----
  {
    id: "kenmun-tree", genre: "妖怪ケンムン", place: "s-gajumaru", photo: "gajumaru", sources: [SOURCE.gajumaru, SOURCE.isen],
    q: "{妖怪|ようかい}ケンムンが/すむと/いわれるのは、/何の木？",
    a: ["ガジュマル", "ソテツ", "マツ"],
    story: "ケンムンは、島に古くから伝わる{精霊|せいれい}。{伊仙町|いせんちょう}の{阿権|あごん}にある、{樹齢|じゅれい}300年といわれるガジュマルにも、{宿|やど}っているという。",
  },
  {
    id: "kenmun-like", genre: "妖怪ケンムン", photo: "sumo-1895", sources: [SOURCE.kenmun],
    q: "ケンムンが/大好きだと/いわれることは？",
    a: ["{相撲|すもう}", "{昼寝|ひるね}", "かけっこ"],
    story: "{奄美|あまみ}の島々に伝わる{妖怪|ようかい}で、子どものように小さく、{髪|かみ}はまっ赤。人の手伝いをすることもあれば、森に入った人を道に{迷|まよ}わせることもあるという。",
  },
  {
    id: "kenmun-okinawa", genre: "妖怪ケンムン", photo: "gajumaru", sources: [SOURCE.gajumaru],
    q: "ケンムンに/よく{似|に}た、/{沖縄|おきなわ}の/{精霊|せいれい}は？",
    a: ["キジムナー", "シーサー", "なまはげ"],
    story: "どちらも、ガジュマルの木にすむといわれる。ケンムンは魚や貝が好きで、漁の船に乗りこんだり、人をからかったりするという。",
  },

  // ----- 島ことば -----
  {
    id: "word-inu", genre: "島ことば", note: WORD_NOTE, sources: [SOURCE.wordAnimal],
    q: "島のことばで/「イン」とは、/どの動物？",
    a: ["{犬|いぬ}", "{猫|ねこ}", "牛"],
    story: "{徳之島|とくのしま}と{奄美大島|あまみおおしま}では「イン」。{喜界島|きかいじま}では「インガー」、{与論島|よろんじま}では「イヌ」と、島ごとに少しずつ違う。",
  },
  {
    id: "word-neko", genre: "島ことば", note: WORD_NOTE, sources: [SOURCE.wordAnimal],
    q: "島のことばで/「ニャウ」や/「マユ」とは、/どの動物？",
    a: ["{猫|ねこ}", "馬", "ヤギ"],
    story: "同じ{徳之島|とくのしま}でも、「ニャウ」という所と「マユ」という所がある。{奄美大島|あまみおおしま}では「マヤ」、{与論島|よろんじま}では「ミャンカ」。",
  },
  {
    id: "word-thanks", genre: "島ことば", note: WORD_NOTE, sources: [SOURCE.wordGreeting],
    q: "島の人に/「オボラダレン」と/言われた。/どんな意味？",
    a: ["ありがとうございます", "おなかがすきました", "また来てください"],
    story: "お礼のことば。「オボラダーニ」という所もある。{沖永良部島|おきのえらぶじま}では「ミヘディロ」、{与論島|よろんじま}では「トートゥガナシ」と、島ごとに大きく変わる。",
  },
  {
    id: "word-hello", genre: "島ことば", note: WORD_NOTE, sources: [SOURCE.wordGreeting],
    q: "「キューガメラ」は、/どんな/あいさつ？",
    a: ["こんにちは", "さようなら", "いただきます"],
    story: "昼のあいさつ。朝は「シゥトゥメティ ウガメラ」、夜は「ヨーニ ウガメラ」。島で会った人に、言ってみよう。",
  },
  {
    id: "word-day", genre: "島ことば", sources: [SOURCE.wordDay],
    q: "{奄美|あまみ}の島々の/「方言の日」は、/いつ？",
    a: ["2月18日", "5月5日", "11月3日"],
    story: "使う人がへっている島のことばを、伝えていくための日。{徳之島|とくのしま}では「シマグチの日」とよぶ。{与論島|よろんじま}では「ことば」を「フトゥバ」といい、2・10・8の{語呂|ごろ}合わせになる。",
  },

  // ----- 人と歴史 -----
  {
    id: "asashio", genre: "人と歴史", place: "inokawa", sources: [SOURCE.asashio],
    q: "{徳之島|とくのしま}の/{井之川|いのかわ}で/生まれた、/第46代{横綱|よこづな}は？",
    a: ["{朝潮太郎|あさしおたろう}", "{大鵬|たいほう}", "{千代の富士|ちよのふじ}"],
    story: "けいこの相手にけがをさせないよう、力を{加減|かげん}する「{優|やさ}しい{巨人|きょじん}」だった。1959年に{横綱|よこづな}になり、{優勝|ゆうしょう}は5回。{井之川|いのかわ}に{記念像|きねんぞう}が立つ。",
  },
  {
    id: "saigo", genre: "人と歴史", place: "okazen", sources: [SOURCE.saigo, SOURCE.saigoStone],
    q: "{江戸|えど}時代の/終わりごろ、/{岡前|おかぜん}の家に/身をよせた人は？",
    a: ["{西郷隆盛|さいごうたかもり}", "{坂本龍馬|さかもとりょうま}", "{福沢諭吉|ふくざわゆきち}"],
    story: "{岡前|おかぜん}にいたのは2か月足らず。それでも、子どもたちに学問を教えた様子が、今も語りつがれている。島の人と力だめしをしたという「{力石|ちからいし}」も残る。",
  },
  {
    id: "choju", genre: "人と歴史", place: "asan-shikaura", sources: [SOURCE.isen],
    q: "{伊仙町|いせんちょう}の/{泉重千代|いずみしげちよ}さんは、/1976年に/何の世界一と/された？",
    a: ["長生き", "大食い", "足の速さ"],
    story: "{泉|いずみ}さんは、{阿三|あさん}で生まれ育った。1982年には{長寿|ちょうじゅ}をたたえる像が建てられ、今も長生きを願う人がおとずれる。",
  },

  // ----- 島の自然 -----
  {
    id: "inno", genre: "島の自然", place: "s-innojofuta", sources: [SOURCE.inno],
    q: "海の名所/「犬の門蓋」。/なんと読む？",
    a: ["いんのじょうふた", "いぬのもんぶた", "けんのもんがい"],
    story: "サンゴ{礁|しょう}が持ち上がってできたがけを、雨風と波がけずった。「めがね岩」が目印。1〜3月ごろは、沖にクジラが来ることも。名前の本当の{由来|ゆらい}は、わかっていない。",
  },
  {
    id: "inokawadake", genre: "島の自然", place: "s-inokawadake", sources: [SOURCE.inokawadake, SOURCE.skytree],
    q: "島で/いちばん高い/{井之川岳|いのかわだけ}。/{東京|とうきょう}スカイツリー/（634m）と/くらべると？",
    a: ["少しだけ高い", "半分くらい", "2倍くらい"],
    story: "高さは645m。{奄美|あまみ}の島々では、{奄美大島|あまみおおしま}の{湯湾岳|ゆわんだけ}の次に高い。クロウサギもすむ山で、登るには前もって{届|とど}け出などがいる。",
  },
  {
    id: "unbuki", genre: "島の自然", place: "s-unbuki", sources: [SOURCE.unbuki],
    q: "空港の近くにある/「ウンブキ」とは、/何？",
    a: ["海とつながる{洞|どう}くつ", "島でいちばん大きな木", "昔のお城のあと"],
    story: "{鍾乳洞|しょうにゅうどう}がしずんで、400m先の海の底とつながった。海の水と陸の水がまじり合う、めずらしい場所。",
  },
  {
    id: "heritage", genre: "島の自然", place: "s-sekai", sources: [SOURCE.heritage, SOURCE.heritageArea],
    q: "{徳之島|とくのしま}が/世界自然{遺産|いさん}に/なったのは、/いつ？",
    a: ["2021年", "1993年", "2011年"],
    story: "2021年7月、{奄美大島|あまみおおしま}、{沖縄島|おきなわじま}北部、{西表島|いりおもてじま}といっしょに{登録|とうろく}が決まった。雨の多い{亜熱帯|あねったい}の森は、世界でもめずらしい。",
  },
];
