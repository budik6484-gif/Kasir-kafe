// Keep the laptop edition self-contained, including fonts and the starter gallery.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const dir = process.argv[2] || "dist";
const read = (path) => readFileSync(dir + "/" + path);
const base64 = (path) => read(path).toString("base64");
const images = Object.fromEntries(
  readdirSync(dir + "/menu")
    .filter((x) => x.endsWith(".webp"))
    .sort()
    .map((x) => [
      "/menu/" + x,
      "data:image/webp;base64," + base64("menu/" + x),
    ]),
);
let html = read("index.html").toString();
const js = read(html.match(/src="\/([^"]+\.js)"/)[1]).toString();
const css = read(html.match(/href="\/([^"]+\.css)"/)[1])
  .toString()
  .replace(
    /url\(\/([^)]+\.woff2)\)/g,
    (_, path) => "url(data:font/woff2;base64," + base64(path) + ")",
  );
html = html
  .replace(/<script[^>]*><\/script>/, "")
  .replace(/<link rel="stylesheet"[^>]*>/, () => "<style>" + css + "</style>");
html = html.replace(
  "</body>",
  () =>
    '<script type="module">window.laptopImages=' +
    JSON.stringify(images) +
    ";\n" +
    js.replace(/<\/script/gi, "<\\/script") +
    "</script></body>",
);
writeFileSync("KopiKita-Laptop.html", html);
