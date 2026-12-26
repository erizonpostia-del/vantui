# Area 与 Picker 回填校验

切到这个复现分支后，在本目录执行以下命令。使用 Node 24.15 和 npm，依赖只装在本目录，主补丁没有新增运行时依赖。

```sh
npm ci --ignore-scripts --legacy-peer-deps
npm test
npm run test:dom
npm run typecheck
```

要与原版对照，可以在另一个目录检出 `a5818d35bdf6a0fcd8139c1bfe1c19b54029c267`。将 `VANTUI_SRC` 环境变量设为该版本 `packages/vantui/src` 的绝对路径，再依次运行两个测试命令。清除变量后回到本分支代码。类型检查始终针对本分支。

| 检查 | 原版 | 修复后 |
| --- | --- | --- |
| React 18 测试渲染器，受控时钟 | 5 / 22 | 22 / 22 |
| ReactDOM，jsdom，真实计时器 | 5 / 10 | 10 / 10 |

核心复现用例先给平铺组件传入 `120102`，再改为 `110201`。原版第一次选中 `110101`，第二次选中上一次的 `120102`。另一个用例在弹层打开后约 85 毫秒或 240 毫秒卸载组件，观察是否还有未处理的 Promise 拒绝。

两个脚本直接编译仓库内的 Area、Picker、PickerColumn、Popup 和过渡逻辑。数据为虚构地名。第二组用 Taro 3.5.7 的 H5 React 适配器挂载 `taro-view-core`，在 jsdom 下触发点击并读取选中样式和确认事件。测试替代了 Taro 的 nextTick、遮罩、门户、图标和加载动画。没有运行完整 H5 应用、原生小程序或真机触控。两个脚本共用本目录的 `.fixture`，请顺序运行。

另有独立的 [Taro 4.0.7 H5 对照应用](../area-taro4)，可以在浏览器中重跑外层 Popup、内置弹窗和确认事件的 17 项检查。

本验证工具及对应补丁由账号持有人授权的 OpenAI Codex 编写，沿用仓库 MIT 许可。
