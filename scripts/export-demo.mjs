// Export the presentation as a single file that also works under file://.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { extname } from "node:path"

const source = new URL("../apps/next-web/public/estadio/", import.meta.url)
const review = process.argv.includes("--review")
const filename = review
  ? "portfolio-stadium-revision.html"
  : "portfolio-stadium.html"
const output = new URL("../dist/" + filename, import.meta.url)
const read = (name) => readFileSync(new URL(name, source), "utf8")
const mime = {
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp3": "audio/mpeg",
  ".woff2": "font/woff2",
}
function embed(name) {
  const type = mime[extname(name)]
  if (!type) throw new Error("Unsupported asset: " + name)
  return (
    "data:" +
    type +
    ";base64," +
    readFileSync(new URL(name, source)).toString("base64")
  )
}

let html
if (review) {
  const viewer = read("visor.html").match(/<body>([\s\S]+?)<\/body>/)
  if (!viewer) throw new Error("Could not find the stadium viewer body.")
  html = readFileSync(
    new URL("./encounter-review.html", import.meta.url),
    "utf8"
  ).replace("<!-- stadium-viewer -->", () => viewer[1])
} else {
  html = read("index.html")
}
const css = read("stadium.css").replace(
  /url\(["']?(\.\/assets\/[^"')]+)["']?\)/g,
  (_, name) => "url(" + embed(name) + ")"
)
html = html.replace(
  /<link\b[^>]*href="\.\/stadium\.css"[^>]*>/,
  () => "<style>\n" + css + "\n</style>"
)
html = html.replace(
  /(src|href)="(\.\/assets\/[^"]+\.(?:webp|svg|mp3))"/g,
  (_, attr, name) => attr + '="' + embed(name) + '"'
)

// Deferred scripts in the source become ordinary inline scripts after the body content.
const scripts = []
html = html.replace(
  /<script\b[^>]*src="(\.\/[^"]+)"[^>]*>\s*<\/script>/g,
  (_, name) => {
    const js = read(name).replace(
      /"(\.\/assets\/(?:encounters\/[a-z-]+\.gif|cries\/[a-z-]+\.mp3))"/g,
      (_, path) => JSON.stringify(embed(path))
    )
    scripts.push(
      "<script>\n" + js.replace(/<\/script/gi, "<\\/script") + "\n</script>"
    )
    return ""
  }
)
const notices = [
  "assets/vendor/three-LICENSE.txt",
  "assets/fonts/Barlow-LICENSE.txt",
  "assets/fonts/BarlowCondensed-LICENSE.txt",
  "assets/fonts/IBMPlexMono-LICENSE.txt",
].map(read)
html = html.replace(
  "</body>",
  () =>
    scripts.join("\n") +
    '\n<script type="text/plain" id="third-party-notices">\n' +
    notices.join("\n\n") +
    "\n</script>\n</body>"
)
mkdirSync(new URL("./", output), { recursive: true })
writeFileSync(output, html)
console.log(
  "dist/" +
    filename +
    " · " +
    (Buffer.byteLength(html) / 1e6).toFixed(2) +
    " MB"
)
