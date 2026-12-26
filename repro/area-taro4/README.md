# 在 Taro 4.0.7 H5 中复现 Area 问题

在本分支 `repro/area-selection` 的 `repro/area-taro4` 目录执行以下命令。需要 Node.js、npm 和含有基准提交 `a5818d35bdf6a0fcd8139c1bfe1c19b54029c267` 的 Git 工作树。测试环境为 Windows、Node 24.15.0 和 npm 11.12.1。

```sh
npm ci --ignore-scripts
npm run build
npm run serve
```

打开打印出的本机链接，保持页面在前台，等两组测试结束。刷新可以重跑。静态服务只监听 127.0.0.1，运行十分钟后自动退出。按 Ctrl+C 也可以提前结束。应用包同时装入两版组件，构建时 webpack 会提示体积超出建议值。

## 测试范围

`fixture.cjs` 读取本仓库源码，用 `git show` 取出修改前的 Area 和 Picker 两个文件作为对照。在没有 Git 历史的副本中，可将 `VANTUI_BASE_SRC` 指向原版 `packages/vantui/src` 目录的绝对路径。两组共享同一套 React 18.3.1、Taro 4.0.7 H5 运行时和虚构地名。测试运行实际的 View、Popup、Overlay、RootPortal 和 nextTick，没有替换计时器或组件。

测试页读取每列选中项、确认事件、未捕获异常和未处理的 Promise 拒绝，并在每次卸载后继续等候 470 ms。过早卸载的用例先检查三列已经挂载，避免没有打开弹窗却算通过。原版的异常会正常出现在控制台。

| 本地两次运行的检查结果 | main a5818d3 | 补丁 2dd53ac |
| --- | --- | --- |
| 平铺显示、父级更新、短时间内卸载 | 2/5 | 5/5 |
| 内置弹窗打开约 85 ms 或 240 ms 后卸载 | 2/4 | 4/4 |
| 外层 Popup 打开、选值、确认、提前卸载 | 1/5 | 5/5 |
| 内置弹窗用数组选值并确认 | 2/3 | 3/3 |
| 合计 | 7/17 | 17/17 |

外层弹窗采用 [#715 的示例](https://github.com/AntmJS/vantui/issues/715) 中的嵌套方式。传入 `120102`，等待 550 ms 后确认，原版回传了 `110101`，还产生了 `setColumnIndex: 对应列不存在`。补丁回传 `120102`，该用例未产生未处理异常。

此用例验证仓库源码的 H5 交互逻辑。没有复原原帖整个 MobX 工程、VantUI 3.5.1 发布包、组件样式和微信真机环境。受系统负载和浏览器后台限速影响，个别延时窗口可能随运行环境变化。确定性测试和 Taro 3.5.7 适配器测试见[另一个目录](../area-selection)。

验证工具与补丁由账号持有人授权的 OpenAI Codex 编写，沿用仓库 MIT 许可。
