# DS Bot 0.5.0 加载边界准备（2027-01-01）

[DS Bot v0.5.0](https://github.com/Fei-Craft/DS-Bot/releases/tag/v0.5.0) 于 2026-12-31 发布。标签对应 `22a99ffa0f06482004e2a65cdf9ca346d528f2c5`，本记录使用该版本原始 `app/ui/src/dsh-client-bridge.js`。这是对新宿主的隔离准备，不是完整兼容认证或真实账户验收。

## 新旧来源与包

| 来源 | bytes | SHA-256 |
| --- | ---: | --- |
| 0.4.15 bridge（同 0.4.14） | 40940 | `f451dd5f102704f6513b14479a101b18ffe2bcc8e19c33c1dce28eafa5fe59cd` |
| 0.5.0 bridge | 48672 | `a22bc7fa5dc6b42a5b2c0b560634f0bdca2ed78c4aa5559d523198bd27b1dcd3` |
| npm 0.3.10 实际包内 lib/client.js | — | `b8a88d4523efc3f11a4269fa8b2631bb20eefefa21624f048ec39a3fb1cedb25` |

独立下载精确 npm 0.3.10 并验证 registry SHA-512，tgz SHA-256 为 `bfa313ced148e9612ff9dc95b85f454ab00a58997a9d48c6dcc79ca105bf7373`，与正式发布记录一致。使用包内实际客户端，不是重建或裁剪后的组件。

新版 bridge 不同于旧版：新增 import URL 处理，script 的取消信号、owner generation、seed epoch、失效注册及样式挂载/恢复逻辑均有变化，且服务声明通过 `Cordis.Inject.resolve` 检查。不能沿用“桥接未变”的旧结论。

## 本次变更和独立检查

可选脚本 `scripts/test-dsbot-bridge-boundary.mjs` 保留旧允许项，增加新 bridge 精确 hash 和 10 条静态导入检查。loader 函数体保持原样，静态导入边界仍显式替换。

新增 Cordis 声明桩只接受本插件实际使用的数组服务名 `slots`、`locale`、`sessions`、`modelDirectories`，遇到对象形式或其他名称即失败；不是通用 Cordis 实现。新增 `bustImportUrl` 桩会直接抛错，防止误执行默认 script 装载后仍声称该路径已验证。最初以旧的空 Cordis 桩运行新 bridge 时失败，补齐这个明确的测试边界后再运行，未将桩缺失认定为插件或宿主缺陷。

本机 Node 24.24.0，对原始 0.4.11、0.4.14/0.4.15、0.5.0 bridge 与实际发布客户端均通过：

- 加载与 apply，footer、overlay、main 注册，实际 React 组件 SSR 徽章。
- 两次清理、失效、重载；注册项、locale、计时器、监听器及插件样式均清理。
- 对 0.5.0 再调用已经失效的旧 apply，不能新增 effect、注册、计时器或监听器。
- 错误客户端 hash、被改动的 bridge 在加载前拒绝；脚本语法检查通过。

复跑时需自行取得上述版本的原始 bridge 和 npm 包内客户端，并先核验其 hash，再执行：

```sh
node scripts/test-dsbot-bridge-boundary.mjs /path/to/dsh-client-bridge.js /path/to/package/lib/client.js b8a88d4523efc3f11a4269fa8b2631bb20eefefa21624f048ec39a3fb1cedb25
```

这是有输入前提的可选离线检查，不在默认 npm test 或 CI 中；CI 绿色不能替代上述显式复跑。未改 npm 打包清单、运行时、版本、发布完整性、市场或默认请求目标。

## 剩余最小验收

静态 imports、宿主服务、DOM、primitives/slots seed 为桩；没有运行默认 seed/chunk、真实 Cordis 服务、metadata stylesheet、import URL 缓存破除、加载中取消及晚到 script、实际 CSS 布局。SSR 不是点击交互，清理模型不是浏览器 DOM 行为保证。

下一步在隔离的 DS Bot 0.5.0 中安装精确插件 0.3.10，检查原生按钮、Bot/经典模式切换、侧栏折叠、备用入口、重复启停及扩展刷新；分别记录源码构建版和正式 Windows/macOS 安装包，不能混为同一验收。

[#174](https://github.com/Ychris12138/dsh-usage-stats/issues/174) 仍需 Windows 独立版及真实 DeepSeek Account 脱敏证据：宿主/插件版本、status、reason、lastAttemptAt 是否为空，以及入口能否打开。无需金额、Key、Cookie、Authorization、完整配置或 HAR。本次未访问真实账户，没有发送催办评论或代替用户验收。
