import { lookup } from "node:dns/promises"
import { get as httpGet } from "node:http"
import { get as httpsGet } from "node:https"
import { isIP } from "node:net"
import { Parser } from "htmlparser2"
import ipaddr from "ipaddr.js"
import sharp from "sharp"
import { unstable_cache } from "next/cache"

// Resolve and pin each connection, including redirects, to a public address.
async function download(
  source: URL,
  limit: number,
  accept: string,
  signal: AbortSignal
) {
  let url = source
  for (let hop = 0; hop <= 4; hop++) {
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.port
    )
      throw new Error("Unsupported preview URL")
    const host = url.hostname.replace(/^\[|\]$/g, "")
    const addresses = isIP(host)
      ? [{ address: host, family: isIP(host) }]
      : await lookup(host, { all: true })
    signal.throwIfAborted()
    if (
      !addresses.length ||
      addresses.some(
        ({ address }) => ipaddr.process(address).range() !== "unicast"
      )
    )
      throw new Error("Non-public preview address")
    const address = addresses.find((a) => a.family === 4) ?? addresses[0]
    const get = url.protocol === "https:" ? httpsGet : httpGet
    const response = await new Promise<import("node:http").IncomingMessage>(
      (resolve, reject) => {
        get(
          url,
          {
            signal,
            agent: false,
            family: address.family,
            lookup: (_host, _options, callback) =>
              callback(null, address.address, address.family),
            headers: {
              Accept: accept,
              "Accept-Encoding": "identity",
              "User-Agent": "PortfolioStadium-Preview/1.0",
            },
          },
          resolve
        ).once("error", reject)
      }
    )
    if (
      [301, 302, 303, 307, 308].includes(response.statusCode ?? 0) &&
      response.headers.location
    ) {
      response.destroy()
      url = new URL(response.headers.location, url)
      continue
    }
    try {
      if (response.statusCode !== 200) throw new Error("Preview unavailable")
      const chunks: Buffer[] = []
      let length = 0
      const html = accept.startsWith("text/html")
      let tail = ""
      for await (const chunk of response) {
        if (html) {
          // Only the document head is needed, even for very large portfolios.
          const part = chunk.subarray(0, limit - length)
          chunks.push(part)
          length += part.length
          const text = tail + part.toString("latin1")
          if (/<\/head\s*>/i.test(text) || length === limit) break
          tail = text.slice(-16)
          continue
        }
        length += chunk.length
        if (length > limit) throw new Error("Preview too large")
        chunks.push(chunk)
      }
      return {
        url,
        body: Buffer.concat(chunks),
        type: response.headers["content-type"] ?? "",
      }
    } finally {
      response.destroy()
    }
  }
  throw new Error("Too many redirects")
}

export function openGraphImage(html: string, documentUrl: URL) {
  let base = documentUrl
  let hasBase = false
  let source: string | undefined
  const parser = new Parser({
    onopentag(tag, attrs) {
      if (tag === "body") {
        parser.pause()
        return
      }
      if (tag === "base" && attrs.href && !hasBase) {
        base = new URL(attrs.href, documentUrl)
        hasBase = true
      }
      const property = (attrs.property ?? attrs.name ?? "").trim().toLowerCase()
      if (
        tag === "meta" &&
        !source &&
        ["og:image", "og:image:url", "og:image:secure_url"].includes(property)
      )
        source = attrs.content?.trim()
    },
  })
  parser.end(html)
  return source ? new URL(source, base) : null
}

export const cachedOpenGraphPreview = unstable_cache(
  async (url: string) => {
    try {
      const signal = AbortSignal.timeout(6500)
      const html = await download(
        new URL(url),
        1024 * 1024,
        "text/html,application/xhtml+xml",
        signal
      )
      if (!/^(text\/html|application\/xhtml\+xml)\b/i.test(html.type))
        return null
      const imageUrl = openGraphImage(html.body.toString("utf8"), html.url)
      if (!imageUrl) return null
      const image = await download(imageUrl, 5 * 1024 * 1024, "image/*", signal)
      const pipeline = sharp(image.body, { limitInputPixels: 32000000 })
      const { format } = await pipeline.metadata()
      if (!["jpeg", "png", "webp", "gif", "avif", "heif"].includes(format))
        return null
      const preview = await pipeline
        .rotate()
        .resize({
          width: 800,
          height: 480,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 76 })
        .toBuffer()
      return preview.toString("base64")
    } catch {
      return null
    }
  },
  ["portfolio-og-thumbnail-v1"],
  { revalidate: 3600 }
)
