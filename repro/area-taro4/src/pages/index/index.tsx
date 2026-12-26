import { useState, useEffect } from 'react'
import { View } from '@tarojs/components'
import Before from '../../fixture/before/area'
import OldPopup from '../../fixture/before/popup'
import Fixed from '../../fixture/fixed/area'
import Popup from '../../fixture/fixed/popup'

// The two builds share the data, runtime, viewport, and event loop.
// No mocks, React test renderer or synthetic clock.
const areaList = {
  province_list: { 110000: '甲省', 120000: '乙省' },
  city_list: { 110100: '甲一市', 110200: '甲二市', 120100: '乙一市' },
  county_list: { 110101: '甲一东', 110102: '甲一西', 110201: '甲二北', 120101: '乙一南', 120102: '乙一北' },
}
const north = ['乙省', '乙一市', '乙一北']
const central = ['甲省', '甲二市', '甲二北']
const pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))
const all = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector))
const selected = () => all('.active-class').map(el => el.textContent)
const click = (selector: string) => {
  const element = all(selector)[0]
  if (!element) throw new Error('Missing element ' + selector)
  element.click()
}
function Example({ after, kind, value, onConfirm }) {
  const Picker = after ? Fixed : Before
  const Modal = after ? Popup : OldPopup
  const [show, setShow] = useState(false)
  const props = { value, areaList, title: '所在地', onConfirm }
  if (kind === 'external') {
    // As in #715, a page control opens a Popup containing a normal Area.
    return <>
      <View className="open" onClick={() => setShow(true)}>请选择地区</View>
      <Modal show={show} position="bottom" onClose={() => setShow(false)}>
        <Picker {...props} onCancel={() => setShow(false)}
          onConfirm={event => { setShow(false); onConfirm(event) }} />
      </Modal>
    </>
  }
  return <Picker {...props} mode={kind} />
}

async function exercise(setState) {
  const report = document.getElementById('report')!
  const out = ['Area · H5 · Taro 4.0.7 / React 18.3.1']
  const write = (line: string) => {
    out.push(line)
    report.textContent = out.join('\n')
  }
  const errors: string[] = []
  const rejected = (event: PromiseRejectionEvent) => errors.push(String(event.reason?.message ?? event.reason))
  const failed = (event: ErrorEvent) => errors.push(event.message)
  window.addEventListener('unhandledrejection', rejected)
  window.addEventListener('error', failed)
  let serial = 0
  try {
    for (const after of [false, true]) {
      let count = 0, passed = 0
      const title = after ? 'PR 807' : 'main a5818d3'
      write('\n' + title)
      const confirmed: string[][] = []
      function render(kind: string, value: string | string[], fresh = true) {
        if (fresh) serial++
        setState({ key: serial, after, kind, value,
          onConfirm: e => confirmed.push(e.detail.value.map(v => v.code)) })
      }
      function check(label: string, actual: unknown, expected: unknown) {
        const ok = JSON.stringify(actual) === JSON.stringify(expected)
        count++
        if (ok) passed++
        write((ok ? 'PASS  ' : 'FAIL  ') + label + '   ' + JSON.stringify(actual))
      }
      async function unmount() {
        setState(null)
        await pause(470)
      }
      render('normal', '120102')
      await pause(500)
      check('initial', selected(), north)
      render('normal', '110201', false)
      await pause(410)
      check('updated', selected(), central)
      await unmount()
      check('stable normal', errors.splice(0), [])

      render('normal', '110102')
      await pause(55)
      check('columns before unmount', all('.van-picker-column').length, 3)
      await unmount()
      check('normal unmount', errors.splice(0), [])

      for (const delay of [85, 240]) {
        render('content', '120102')
        await pause(100)
        click('.van-picker-content')
        await pause(delay)
        check('content open +' + delay, all('.van-picker-column').length, 3)
        await unmount()
        check('content unmount +' + delay, errors.splice(0), [])
      }

      render('external', '120102')
      await pause(120)
      click('.open')
      await pause(550)
      check('external selection', selected(), north)
      click('.van-picker__confirm')
      await pause(500)
      check('external confirm', confirmed.splice(0), [['120000', '120100', '120102']])
      await unmount()
      check('external confirm errors', errors.splice(0), [])

      render('external', '110201')
      await pause(100)
      click('.open')
      await pause(85)
      check('external open +85', all('.van-picker-column').length, 3)
      await unmount()
      check('external unmount +85', errors.splice(0), [])

      render('content', ['110000', '110200', '110201'])
      await pause(100)
      click('.van-picker-content')
      await pause(570)
      check('content selection', selected(), central)
      click('.van-picker__confirm')
      await pause(500)
      check('content confirm', confirmed.splice(0), [['110000', '110200', '110201']])
      await unmount()
      check('content confirm errors', errors.splice(0), [])
      write(title + '   ' + passed + '/' + count)
    }
    write('\nFinished. Reload to repeat in a foreground tab.')
  } catch (error) {
    write('INCOMPLETE ' + String(error))
    write('Errors: ' + JSON.stringify(errors))
  } finally {
    setState(null)
    window.removeEventListener('unhandledrejection', rejected)
    window.removeEventListener('error', failed)
  }
}

export default function Index() {
  const [sample, setSample] = useState<any>(null)
  useEffect(() => { exercise(setSample) }, [])
  if (!sample) return <View />
  const { key, ...props } = sample
  return <Example key={key} {...props} />
}
