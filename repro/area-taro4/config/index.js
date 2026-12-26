module.exports = {
  projectName: 'area-h5-repro',
  date: '2026-12-26',
  designWidth: 750,
  deviceRatio: { 640: 1.17, 750: 1, 828: 0.905 },
  sourceRoot: 'src',
  outputRoot: 'dist',
  framework: 'react',
  compiler: { type: 'webpack5', prebundle: { enable: false } },
  cache: { enable: false },
  plugins: ['@tarojs/plugin-platform-h5'],
  h5: {
    publicPath: '/',
    router: { mode: 'hash' },
    htmlPluginOption: { title: 'Area H5 regression' },
    postcss: { autoprefixer: { enable: true }, pxtransform: { enable: false } }
  }
}
