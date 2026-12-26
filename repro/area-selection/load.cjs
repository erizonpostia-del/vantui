// Compile just this checkout's sources. Nothing is copied from a published VantUI build.
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const src = path.resolve(
  __dirname,
  process.env.VANTUI_SRC || '../../packages/vantui/src',
)
const out = path.join(__dirname, '.fixture')
const write = (file, code) => {
  const target = path.join(out, file)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, code)
}
for (const part of [
  'area',
  'picker',
  'picker-column',
  'popup',
  'wxs',
  'default-props',
  'common',
  'mixins',
]) {
  for (const file of fs.readdirSync(path.join(src, part))) {
    if (!/\.tsx?$/.test(file) || file.endsWith('.d.ts')) continue
    if (part === 'mixins' && file !== 'transition.ts') continue
    if (
      part === 'common' &&
      !['utils.ts', 'version.ts', 'validator.ts'].includes(file)
    )
      continue
    const source = fs.readFileSync(path.join(src, part, file), 'utf8')
    const { outputText } = ts.transpileModule(source, {
      fileName: file,
      compilerOptions: {
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.CommonJS,
        esModuleInterop: true,
        jsx: ts.JsxEmit.ReactJSX,
      },
    })
    write(part + '/' + file.replace(/\.tsx?$/, '.js'), outputText)
  }
}
if (process.env.AREA_DOM) {
  const adapter = require.resolve(
    '@tarojs/components/dist-h5/react/utils/reactify-wc.js',
  )
  const { outputText } = ts.transpileModule(fs.readFileSync(adapter, 'utf8'), {
    fileName: 'reactify-wc.js',
    compilerOptions: {
      allowJs: true,
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
    },
  })
  write('node_modules/@tarojs/components/reactify-wc.js', outputText)
  write(
    'node_modules/@tarojs/components/index.js',
    "exports.View = require('./reactify-wc').default('taro-view-core')",
  )
} else {
  write('node_modules/@tarojs/components/index.js', "exports.View = 'view'")
}
write(
  'node_modules/@tarojs/taro/index.js',
  'exports.nextTick = cb => setTimeout(cb, 1)',
)
write('overlay/index.js', "module.exports = 'overlay'")
write('root-portal/index.js', 'module.exports = props => props.children')
write('icon/index.js', "exports.Icon = 'icon'")
write('loading/index.js', "exports.Loading = 'loading'")
module.exports = require('./.fixture/area')
