// Build the same H5 app with two copies of the component. The only
// differences are the two files in the patch. Do not modify the checkout.
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const src = path.resolve(__dirname, process.env.VANTUI_SRC || '../../packages/vantui/src')
const base = 'a5818d35bdf6a0fcd8139c1bfe1c19b54029c267'
const readBase = file => process.env.VANTUI_BASE_SRC
  ? fs.readFileSync(path.join(process.env.VANTUI_BASE_SRC, file))
  : execFileSync('git', ['show', base + ':packages/vantui/src/' + file], { cwd: src })
for (const part of ['area', 'picker', 'picker-column', 'popup', 'wxs', 'default-props',
  'common', 'mixins', 'icon', 'loading', 'root-portal', 'overlay', 'info', 'transition']) {
  for (const file of fs.readdirSync(path.join(src, part))) {
    if (!/\.tsx?$/.test(file) || file.endsWith('.d.ts')) continue
    const name = part + '/' + file
    const fixed = fs.readFileSync(path.join(src, name))
    const before = ['area/index.tsx', 'picker/index.tsx'].includes(name) ? readBase(name) : fixed
    for (const [key, data] of [['before', before], ['fixed', fixed]]) {
      const folder = path.join(__dirname, 'src', 'fixture', key, part)
      fs.mkdirSync(folder, { recursive: true })
      fs.writeFileSync(path.join(folder, file), data)
    }
  }
}
