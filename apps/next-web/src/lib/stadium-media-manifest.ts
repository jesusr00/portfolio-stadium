import { createHash } from "node:crypto"
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { isStadiumMedia } from "./stadium-media-selection"

const root = path.join(process.cwd(), "public", "estadio")
export const workerSource = () =>
  readFile(path.join(process.cwd(), "src/lib/stadium-media-worker.js"), "utf8")

async function listFiles(folder: string): Promise<string[]> {
  const entries = await readdir(path.join(root, folder), {
    withFileTypes: true,
  })
  const files = await Promise.all(
    entries.map((entry) => {
      const name = path.posix.join(folder, entry.name)
      if (entry.isDirectory()) return listFiles(name)
      return entry.isFile() && !name.endsWith(".txt") ? [name] : []
    })
  )
  return files.flat()
}

// Both static routes are produced at build time from the shipped media.
export async function stadiumMediaManifest() {
  const files: Record<string, [number, string]> = {}
  const names = (await listFiles("assets"))
    .filter((name) => isStadiumMedia("/estadio/" + name))
    .sort()
  for (const name of names) {
    const bytes = await readFile(path.join(root, name))
    files["/estadio/" + name] = [
      bytes.length,
      createHash("sha256").update(bytes).digest("hex").slice(0, 20),
    ]
  }
  const version = createHash("sha256")
    .update(JSON.stringify(files))
    .update(await workerSource())
    .digest("hex")
    .slice(0, 20)
  return { files, version }
}
