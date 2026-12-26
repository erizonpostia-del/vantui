// Serve only the generated H5 application, on an ephemeral loopback port.
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const root = fs.realpathSync(path.join(__dirname, 'dist'))
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' }
const files = new Map()
for (const name of fs.readdirSync(root, { recursive: true })) {
  if (!Object.hasOwn(types, path.extname(name))) continue
  const file = fs.realpathSync(path.join(root, name))
  if (file.startsWith(root + path.sep) && fs.statSync(file).isFile()) {
    files.set('/' + name.split(path.sep).join('/'), file)
  }
}
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0]
  const file = files.get(url === '/' ? '/index.html' : url)
  if (!file || req.method !== 'GET' || req.headers.host !== '127.0.0.1:' + server.address().port) {
    res.writeHead(404)
    res.end()
    return
  }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] + '; charset=utf-8',
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
  res.end(fs.readFileSync(file))
})
server.listen(0, '127.0.0.1', () => console.log('http://127.0.0.1:' + server.address().port + '/'))
setTimeout(() => server.close(), 600000).unref()
