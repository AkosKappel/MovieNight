// The preview for Lighthouse, with compressed answers: Cloudflare compresses
// them, `vite preview` does not, and the difference decides the result.
import { createServer, request } from 'node:http'
import { createGzip } from 'node:zlib'
import { preview } from 'vite'

const PORT = 3200
const inner = PORT + 1

await preview({ preview: { port: inner, strictPort: true } })

createServer((asked, answer) => {
  const { url, method, headers } = asked
  const forwarded = request(
    { host: 'localhost', port: inner, path: url, method, headers },
    (from) => {
      const { 'content-length': _, ...rest } = from.headers
      const compress =
        from.statusCode === 200 &&
        !rest['content-encoding'] &&
        /text|javascript|json|svg/.test(rest['content-type'] ?? '')
      if (compress) {
        answer.writeHead(200, { ...rest, 'content-encoding': 'gzip' })
        from.pipe(createGzip()).pipe(answer)
      } else {
        answer.writeHead(from.statusCode, from.headers)
        from.pipe(answer)
      }
    },
  )
  forwarded.on('error', () => answer.destroy())
  asked.pipe(forwarded)
}).listen(PORT, () => console.log(`Compressed preview on port ${PORT}`))
