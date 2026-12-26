// Exercise ReactDOM's concurrent root and actual timers. No network calls or fake clock.
process.env.NODE_ENV = 'production'
process.env.AREA_DOM = '1'
const { JSDOM } = require('jsdom')
const { window } = new JSDOM('<main></main>', { pretendToBeVisual: true })
global.window = window
global.document = window.document
global.CustomEvent = window.CustomEvent
global.HTMLElement = window.HTMLElement
global.Element = window.Element
global.requestAnimationFrame = window.requestAnimationFrame.bind(window)
const React = require('react')
const { flushSync } = require('react-dom')
const { createRoot } = require('react-dom/client')
const assert = require('node:assert/strict')
const { setTimeout: wait } = require('node:timers/promises')
const { Area } = require('./load.cjs')
const areaList = {
  province_list: { 110000: '甲省', 120000: '乙省' },
  city_list: { 110100: '甲一市', 110200: '甲二市', 120100: '乙一市' },
  county_list: {
    110101: '甲一东',
    110102: '甲一西',
    110201: '甲二北',
    120101: '乙一南',
    120102: '乙一北',
  },
}
const selected = () =>
  [...document.querySelectorAll('.active-class')].map((el) => el.textContent)
const errors = []
const rejections = (reason) => {
  errors.push(reason.message)
  console.error('unhandledRejection:', reason.message)
}
const check = (name, actual, expected) => {
  try {
    assert.deepEqual(actual, expected)
    console.log('PASS', name, JSON.stringify(actual))
  } catch (error) {
    console.error('FAIL', name, error.message)
    process.exitCode = 1
  }
}
const mount = (props) => {
  const root = createRoot(document.querySelector('main'))
  const update = (next) =>
    flushSync(() =>
      root.render(React.createElement(Area, { areaList, ...next })),
    )
  update(props)
  return { update, unmount: () => root.unmount() }
}
async function run() {
  process.on('unhandledRejection', rejections)
  let app = mount({ value: '120102' })
  await wait(350)
  check('first render', selected(), ['乙省', '乙一市', '乙一北'])
  app.update({ value: '110201' })
  await wait(350)
  check('parent changes value', selected(), ['甲省', '甲二市', '甲二北'])
  app.unmount()
  app = mount({ value: '110102' })
  await wait(35)
  app.unmount()
  await wait(230)
  check('unmount in index delay', errors.splice(0), [])
  for (const delay of [85, 240]) {
    app = mount({ mode: 'content', value: '120102' })
    await wait(60)
    document.querySelector('.van-picker-content').click()
    await wait(delay)
    check(
      'popup mounted at ' + delay,
      document.querySelectorAll('.van-picker-column').length,
      3,
    )
    app.unmount()
    await wait(410)
    check('no orphan callback after ' + delay, errors.splice(0), [])
  }
  const confirmed = []
  app = mount({
    mode: 'content',
    value: ['110000', '110200', '110201'],
    onConfirm: (event) =>
      confirmed.push(event.detail.value.map((item) => item.code)),
  })
  await wait(50)
  document.querySelector('.van-picker-content').click()
  await wait(550)
  check('popup selection', selected(), ['甲省', '甲二市', '甲二北'])
  document.querySelector('.van-picker__confirm').click()
  await wait(460)
  check('confirm', confirmed, [['110000', '110200', '110201']])
  app.unmount()
  await wait(250)
  check('no trailing rejection', errors.splice(0), [])
  process.off('unhandledRejection', rejections)
}
run()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => window.close())
