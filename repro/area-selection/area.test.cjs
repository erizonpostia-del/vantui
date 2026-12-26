const { test, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const React = require('react')
const { act, create } = require('react-test-renderer')
const FakeTimers = require('@sinonjs/fake-timers')
const { Area } = require('./load.cjs')
const { Picker } = require('./.fixture/picker')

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
let clock, ref, view, props, confirmed, changed
beforeEach(() => {
  clock = FakeTimers.install({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
  global.requestAnimationFrame = (cb) => setTimeout(cb, 16)
  ref = React.createRef()
  confirmed = []
  changed = []
  props = {
    ref,
    areaList,
    onConfirm: (e) => confirmed.push(e.detail.value.map((item) => item.code)),
    onChange: (e) => changed.push(e.detail.index),
  }
})
// Flush React's effects between browser frames and drain nextTick microtasks.
async function tick(ms) {
  for (let left = ms; left > 0; left -= 10) {
    await act(async () => {
      await clock.tickAsync(Math.min(left, 10))
    })
  }
}
function render(update = {}) {
  props = { ...props, ...update }
  const element = React.createElement(Area, props)
  act(() => {
    if (view) view.update(element)
    else view = create(element)
  })
}
function unmount() {
  if (view) act(() => view.unmount())
  view = undefined
}
afterEach(async () => {
  unmount()
  await tick(1200)
  delete global.requestAnimationFrame
  clock.uninstall()
})
const find = (cls) =>
  view.root.findAll(
    (n) => n.type === 'view' && n.props.className?.split(' ').includes(cls),
  )
const click = (cls, index = 0, type) =>
  act(() => {
    const target = find(cls)[index]
    assert.ok(target, 'missing ' + cls)
    target.props.onClick({ currentTarget: { dataset: { type } } })
  })
const selected = () => find('active-class').map((el) => el.children[0])
const open = () => click('van-picker-content')
const confirm = () => click('van-picker__confirm', 0, 'confirm')
const code = () => ref.current.getDetail().code

test('flat: default options and confirm', async () => {
  render()
  await tick(500)
  assert.deepEqual(selected(), ['甲省', '甲一市', '甲一东'])
  confirm()
  assert.deepEqual(confirmed, [['110000', '110100', '110101']])
})
test('flat: unmount during the old 120 ms index delay', async () => {
  render({ value: '120102' })
  await tick(30)
  unmount()
  await tick(300)
})
test('flat: initial non-first county is selected', async () => {
  render({ value: '120102' })
  await tick(500)
  assert.equal(code(), '120102')
  assert.deepEqual(selected(), ['乙省', '乙一市', '乙一北'])
  confirm()
  assert.deepEqual(confirmed, [['120000', '120100', '120102']])
})
test('flat: changing the value updates all three columns', async () => {
  render({ value: '110101' })
  await tick(400)
  render({ value: '120102' })
  await tick(400)
  assert.equal(code(), '120102')
  assert.deepEqual(selected(), ['乙省', '乙一市', '乙一北'])
})
test('flat: stable placeholder array and changing controlled value', async () => {
  render({ value: '110101', columnsPlaceholder: [] })
  await tick(400)
  render({ value: '120102' })
  await tick(400)
  assert.equal(code(), '120102')
})
test('content: show existing value and confirm', async () => {
  render({ value: '120102', mode: 'content' })
  await tick(500)
  open()
  await tick(530)
  assert.deepEqual(selected(), ['乙省', '乙一市', '乙一北'])
  confirm()
  assert.deepEqual(confirmed, [['120000', '120100', '120102']])
})
test('content: unmount after show but before applying indexes', async () => {
  render({ value: '120102', mode: 'content' })
  await tick(100)
  open()
  await tick(235)
  unmount()
  await tick(450)
})
test('flat: reset does not emit a user change', async () => {
  render()
  await tick(400)
  act(() => {
    ref.current.reset('110102')
  })
  await tick(400)
  assert.equal(code(), '110102')
  assert.deepEqual(changed, [])
})
test('content: unmount during the 200 ms opening delay', async () => {
  render({ value: '110102', mode: 'content' })
  await tick(100)
  open()
  await tick(90)
  unmount()
  await tick(450)
})
test('content: close the popup before restoring indexes, then reopen', async () => {
  render({ mode: 'content', value: ['120000', '120100', '120102'] })
  await tick(100)
  open()
  await tick(220)
  click('van-picker__cancel', 0, 'cancel')
  await tick(42)
  const popup = find('van-popup')[0]
  act(() => popup.props.onTransitionEnd())
  await tick(10)
  assert.equal(find('van-picker__columns').length, 0)
  await tick(500)
  open()
  await tick(520)
  assert.deepEqual(selected(), ['乙省', '乙一市', '乙一北'])
  assert.deepEqual(confirmed, [])
  confirm()
  assert.deepEqual(confirmed, [['120000', '120100', '120102']])
})
test('content: cancel in the opening delay, then reopen', async () => {
  render({ mode: 'content', value: '120102' })
  await tick(80)
  open()
  await tick(70)
  click('van-picker__cancel', 0, 'cancel')
  await tick(42)
  const popup = find('van-popup')[0]
  act(() => popup.props.onTransitionEnd())
  await tick(10)
  assert.equal(find('van-picker__columns').length, 0)
  await tick(440)
  open()
  await tick(450)
  assert.deepEqual(selected(), ['乙省', '乙一市', '乙一北'])
  assert.deepEqual(confirmed, [])
})
test('flat: array input with all placeholders', async () => {
  render({
    value: ['110000', '110200', '110201'],
    columnsPlaceholder: ['省', '市', '区'],
  })
  await tick(400)
  assert.deepEqual(selected(), ['甲省', '甲二市', '甲二北'])
  assert.equal(code(), '110201')
})
test('flat: one column', async () => {
  render({ value: '120000', columnsNum: 1 })
  await tick(400)
  assert.deepEqual(selected(), ['乙省'])
  assert.equal(code(), '120000')
})
test('flat: two columns', async () => {
  render({ value: '110200', columnsNum: 2 })
  await tick(400)
  assert.deepEqual(selected(), ['甲省', '甲二市'])
  assert.equal(code(), '110200')
})
test('flat: clearing a populated value returns to the default', async () => {
  render({ value: '120102' })
  await tick(400)
  render({ value: '' })
  await tick(400)
  assert.equal(code(), '110101')
  assert.deepEqual(changed, [])
})
test('flat: two quick resets never apply the superseded index', async () => {
  render()
  await tick(400)
  act(() => {
    ref.current.reset('110102')
  })
  await tick(65)
  act(() => {
    ref.current.reset('110101')
  })
  await tick(80)
  assert.equal(code(), '110101')
  await tick(110)
  assert.equal(code(), '110101')
  assert.deepEqual(changed, [])
})
test('flat: late area data still selects the externally supplied code', async () => {
  render({ areaList: undefined, value: '120102' })
  await tick(220)
  render({ areaList })
  await tick(260)
  assert.deepEqual(selected(), ['乙省', '乙一市', '乙一北'])
})
test('flat: changing province by hand cascades and emits one change', async () => {
  render()
  await tick(400)
  click('van-picker-column__item', 1)
  await tick(360)
  assert.deepEqual(selected(), ['乙省', '乙一市', '乙一南'])
  assert.deepEqual(changed, [0])
  confirm()
  assert.deepEqual(confirmed, [['120000', '120100', '120101']])
})
test('flat: unmount before the column update promise resolves', async () => {
  render({ value: '120102' })
  unmount()
  await tick(400)
})
test('flat: a new controlled value supersedes the previous load', async () => {
  render({ value: '110102' })
  await tick(35)
  render({ value: '110201' })
  await tick(30)
  render({ value: '120102' })
  await tick(310)
  assert.deepEqual(selected(), ['乙省', '乙一市', '乙一北'])
  assert.deepEqual(changed, [])
})
test('plain Picker: closing while opening cancels onShow, reopening runs it once', async () => {
  let shown = 0
  const columns = [{ values: ['a', 'b'] }]
  act(() => {
    view = create(
      React.createElement(Picker, {
        mode: 'content',
        columns,
        value: ['b'],
        onShow: () => {
          shown += 1
        },
      }),
    )
  })
  await tick(60)
  open()
  await tick(75)
  click('van-picker__cancel', 0, 'cancel')
  await tick(430)
  assert.equal(shown, 0)
  open()
  await tick(400)
  assert.equal(shown, 1)
  assert.deepEqual(selected(), ['b'])
})
test('plain Picker: only the latest value is applied while opening', async () => {
  let shown = 0
  const columns = [{ values: ['a', 'b'] }]
  const update = (value) =>
    React.createElement(Picker, {
      mode: 'content',
      columns,
      value,
      onShow: () => {
        shown += 1
      },
    })
  act(() => {
    view = create(update(['a']))
  })
  await tick(50)
  open()
  await tick(80)
  act(() => {
    view.update(update(['b']))
  })
  await tick(150)
  assert.equal(shown, 0)
  await tick(150)
  assert.equal(shown, 1)
  assert.deepEqual(selected(), ['b'])
})
