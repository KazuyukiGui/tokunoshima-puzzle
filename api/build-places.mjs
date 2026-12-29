// サイトの data.js から、コースごとの場所の一覧（src/places.js）を作る。
// data.js の集落・観光スポット・コースを変えたら: node api/build-places.mjs → API を配備し直す
// --check を付けると、書きかえずに、ずれていないかだけを確かめる
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const courses = vm.runInNewContext(read("../data.js") + "\n;COURSES.map((c) => [c.id, c.items.map((v) => v.id)])");
const text = `// build-places.mjs が ../../data.js から作ったファイル。手で直さない
export const PLACES = {
${courses.map(([id, places]) => `  ${id}: ${JSON.stringify(places)},`).join("\n")}
};
`;

if (process.argv.includes("--check")) {
  if (read("./src/places.js") !== text) {
    console.error("src/places.js が data.js とずれています。node api/build-places.mjs を動かしてください");
    process.exit(1);
  }
  console.log("src/places.js は data.js と合っています");
} else {
  writeFileSync(new URL("./src/places.js", import.meta.url), text);
  console.log(courses.map(([id, places]) => `${id} ${places.length}`).join(" / "));
}
