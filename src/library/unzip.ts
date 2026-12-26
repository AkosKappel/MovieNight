const DIRECTORY_END = 0x06054b50
const DIRECTORY_ENTRY = 0x02014b50
const DEFLATED = 8
/** Far above any real export; stops a file made to fill the memory. */
const MAX_FILE_SIZE = 50 * 1024 * 1024

/** The text files of a ZIP archive whose name is wanted. */
export async function unzip(
  archive: ArrayBuffer,
  wanted: (name: string) => boolean,
) {
  const view = new DataView(archive)
  const files = new Map<string, string>()

  // The directory is announced at the end, before a comment of up to 64 KB.
  let end = view.byteLength - 22
  while (end >= 0 && view.getUint32(end, true) !== DIRECTORY_END) end--
  if (end < 0) throw new Error('Not a ZIP archive')

  const count = view.getUint16(end + 10, true)
  let at = view.getUint32(end + 16, true)
  for (let i = 0; i < count; i++) {
    if (view.getUint32(at, true) !== DIRECTORY_ENTRY) {
      throw new Error('Broken ZIP archive')
    }
    const method = view.getUint16(at + 10, true)
    const packed = view.getUint32(at + 20, true)
    const size = view.getUint32(at + 24, true)
    const nameLength = view.getUint16(at + 28, true)
    const name = decode(archive.slice(at + 46, at + 46 + nameLength))
    const start = view.getUint32(at + 42, true)
    at +=
      46 +
      nameLength +
      view.getUint16(at + 30, true) +
      view.getUint16(at + 32, true)

    if (!wanted(name)) continue
    if (size > MAX_FILE_SIZE) throw new Error(`${name} is too large`)
    // The entry repeats its name, and has extra fields of its own.
    const from =
      start +
      30 +
      view.getUint16(start + 26, true) +
      view.getUint16(start + 28, true)
    const data = archive.slice(from, from + packed)
    files.set(name, decode(method === DEFLATED ? await inflate(data) : data))
  }
  return files
}

const decode = (data: ArrayBuffer) => new TextDecoder().decode(data)

const inflate = (data: ArrayBuffer) =>
  new Response(
    new Blob([data])
      .stream()
      .pipeThrough(new DecompressionStream('deflate-raw')),
  ).arrayBuffer()
