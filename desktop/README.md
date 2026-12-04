# 隔离桌面视觉层（SC-20261112-005）

这是未来 Tauri 2 壳可复用的 React 原组件预览，**不是可用的新客户端**。不修改旧 Swift/Node 构建入口、已安装应用、权限、运行配置或加密历史；无麦克风/聊天/文件/IPC/网络访问。默认所有效果隐藏，仅用户在预览控件中显式切换时显示。Esc 只是本地页面隐藏，不是已接入全局听写取消。

## 当前重点：libraries.dev 主语音界面（SC-20261113-011）

重构重点是 voice-ring / beam / voice / orbs 的主流程，不是托盘与设置诊断。预览页默认隐藏；点击 **播放完整语音流程（合成）** 可查看收音环 → 分段识别 → 思考 → 分段回复 → 回到收音 → 隐藏。SC-20261113-012：播放按钮按当前所选模式运行，不再强制切回唤醒；切换模式立即显示收音外观。选择“按键听写”再播放可查看 voice 长条收音 → orbs 思考 → 隐藏，无回复播报阶段，未绑定右 Ctrl 或写入输入框。播放期间手动控件禁用，隐藏按钮或任意页面焦点下 Esc 可停止并清除全部待执行帧。所有文字、电平均为合成，不启动麦克风、服务或原生热键。

原版环容器保持 240×240，去掉把全部直接子 div 拉宽的规则；beam/voice 直接子内容保持圆角，长文本在 112px 内容区滚动。React 分词 key 保留增量前缀；回复与识别分离入场。原版环/光谱参数不变，文字入场/流程编排仍为本地补充，不能宣称逐帧还原。构建产物中的完整脚本供浏览器预览与 Tauri 壳共享（播放控件仅浏览器预览）；本批未替换正在运行的临时 probe。验证见 [主视觉记录](../docs/verification/2026-11-13-reference-scene.md)。

## 构建和预览

```sh
npm ci
npm run build:desktop:preview
# 用本地静态服务器打开 dist/desktop-preview/index.html；不要使用外部 CDN。
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist/desktop-preview
```

**部署原生探针到 /tmp bundle 前必须先 `cargo build`**：`cargo test`、`cargo clippy` 与 `check-native.mjs`（其自身声明不构建）都不会刷新 `target/debug/moss-desktop-probe` 产物；SC-20261113-007 曾因复制过期产物误判 SIGUSR1 钩子无效。诊断钩子会在 stderr 打印 `USR1_HOOK_REGISTERED` / `USR1_RECEIVED`，可用于确认二进制确实是新版。

在浏览器访问 `http://127.0.0.1:8765`。所有电平/文字均为手动样例；不连接后台。输出含实际前端构建图中各包根许可文本 `THIRD_PARTY_LICENSES.txt`（不是完整产品许可批准），构建产物不提交。CSP 禁止连接外部服务；组件需要动态 inline 样式，因此仅样式允许 unsafe-inline，脚本不允许。

## 上游核查与直接集成

核查来源：四个参考页、npm 包 README/类型声明/LICENSE 与 package-lock.json；共同源码仓库为 https://github.com/Jakubantalik/Libraries.dev 。

| 页面 | npm 原组件 | 本批引用 | 许可证 |
| --- | --- | --- | --- |
| https://libraries.dev/voice-ring | voice-ring 0.2.0 / VoiceRing | listening / processing / speaking，240px；保持原版配色和运动参数 | MIT, Jakub Antalik |
| https://libraries.dev/beam | border-beam 1.4.1 / BorderBeam | 原版默认 md 边框；包裹文本卡片 | MIT, Jakub Antalik |
| https://libraries.dev/voice | voice-glow 0.3.0 / VoiceBeam | 对话文字卡片及听写长条底部声音光效，手动电平 | MIT, Jakub Antalik |
| https://libraries.dev/orbs | thinking-orbs 0.3.2 / ThinkingOrb | 听写处理态 working / 64px | MIT, Jakub Antalik |

React / React DOM 19.2.0 与 scheduler 为 MIT，许可证一并保留。thinking-orbs 继续使用仓库既有锁定版本，旧 HUD 的非 React engine 子集入口未改变。未下载或加入情绪/位置模型及 Pro 资源。

### 已知差异，不能宣称完全还原

- 参考页面示例带 `processing={thinking}`，但安装的 **voice-glow 0.3.0 类型声明和实现没有此属性**。README 的 Motion 一节将 `useVoiceProcessing(thinking)` 扫动处理态明确列为 Libraries Pro。不得把该属性传给 DOM，也未复制 Pro hook。听写思考按需求使用开源 orbs；如后续必须同样扫动，需另核实合法资源与集成条件。
- voice 是声音驱动底部光效，**不是文字逐词浮现组件**。本地 TextReveal 用 Intl.Segmenter 中文分词、React 转义和 CSS 淡入补充文字入场；不代表参考站逐词时序已还原，也不包含实时转写 Pro 能力。无分词接口时回退 Unicode 字符。
- 当前卡片尺寸、留白与控制面板为预览布局，不是最终浮层位置/交互。没有逐帧视觉对照、WKWebView/WebView2 比对、帧率或无障碍全面验收。

## 验证边界

`node --test test/desktop-effects.test.mjs`：离线 bundle 确实引用四个上游实现、运行时许可齐全、默认隐藏/非法状态/电平钳制、全部状态 SSR、文本转义、无录音或服务调用。

本批另以隔离临时 Chromium 执行本地页面冒烟检查：状态切换、中文显示、原组件 DOM、Esc 卸载、零外部请求和零控制台错误；合成截图只保存在临时目录，未提交。此检查不等于原生 WebView 或真机语音验收。

后续依赖顺序不变：T0 验证 Tauri 透明置顶/非激活/托盘/热键，T1 实现受限 IPC 和宿主适配，再接业务。不要将当前预览误作为产品入口发布。

## T0 隔离 Tauri 验证壳（SC-20261112-006）

上文无 IPC 的承诺适用于 **browser preview**。新增 probe 是独立入口，仅接本地合成 IPC，**仍不是可用的新助理**。

```sh
# 使用现有依赖；首次全新检出才需要 npm ci。需要 Rust >=1.90 / Xcode。
npm run desktop:probe          # 常规启动隐藏，只显示临时菜单栏图标
# 如工具无法点菜单栏，可显式展示按钮组（不代表托盘已验收）：
npm run desktop:probe -- -- --show-chooser
npm run build:desktop:check    # debug 可执行文件，不打包、不安装
# 仅检查 probe 前端离线构建：
npm run build:desktop:probe
# macOS 直接运行 Cargo 测试需传平台配置（CLI 构建会自动合并）：
cd desktop/src-tauri
TAURI_CONFIG='{"app":{"macOSPrivateApi":true}}' cargo test --locked
```

CLI/API、Rust crates 精确版本见两个 lock 文件。Rust 2.12.5 与 JS 2.12.4 属同一 Tauri 2 系列，不采用搜索结果中的 3 alpha。前端构建 API MIT 通知一起复制；完整原生分发许可审计、Windows 构建与签名/公证尚未完成。`macos-private-api` 是透明窗口所需特性，当前不承诺 App Store 发布。

- 历史页面仅有未接入说明，不是读取失败或清空真实历史。
- 设置页只有效果演示、临时测试热键、输入验证框和退出，无真实产品配置。
- Cmd/Ctrl+Shift+F8 必须手动启用，状态仅内存保存；退出自动释放。不注册右 Ctrl，不启动第二个麦克风，不启动新旧业务宿主。
- 全局 Esc 仅效果可见期间尝试注册，隐藏时注销；注册失败显示错误，不声称可用。非激活/鼠标穿透为窗口配置，必须实测确认。
- 正常启动所有窗口隐藏；`--show-chooser` 仅是开发入口。真实左键入口按下文托盘位置锚定；诊断自动显示在托盘矩形不可用时可居中回退，不代替真实点击。

SC-20261124-007补充macOS后台重开：已有应用的窗口全隐藏时，再次打开该应用会恢复托盘入口；已有可见窗口时保留当前页，显式自检忽略重开事件。初始CLI启动仍为隐藏模式。当前临时包已观察到重开入口及历史页，完整重开/退出与剩余平台行为继续按[现场记录](../docs/verification/2026-11-12-tauri-t0-manual.md#物理按键与默认模式核心交互sc-20261124-007)验收。

本机 debug 构建与区域截图观察到原生按钮组，但桌面工具不能确认该窗口/焦点，已停止自动输入。焦点、热键、Esc、菜单栏点击、多屏/全屏和最终精确视觉仍未验收。见 [T0 验证记录](../docs/verification/2026-11-12-tauri-t0.md)。


### 图标资产（SC-20261113-008）

- `icons/icon.png`（1024 squircle）与 `icons/icon.icns`：来自 `images/20261110032644-macOS-app-icon-design-ro.png` 设计稿（柔粉液态玻璃语音气泡），用 `assets/generate-icons.swift` 裁切遮罩生成；iconset 需手动 `iconutil -c icns /tmp/moss.iconset -o desktop/src-tauri/icons/icon.icns`。
- `assets/tray-moss.rgba`：菜单栏模板字形（36×36 原始 RGBA，黑色三竖条声波 + alpha），同一脚本生成，`main.rs` `include_bytes!` 内嵌；tauri tray-icon 在 macOS 强制 18pt 高渲染，36px 位图即 2x 清晰度，`icon_as_template(true)` 自动适配深浅色菜单栏。
- 运行时不访问外部图像资源；bundle 声明在 `tauri.conf.json` `bundle.icon`，临时 /tmp bundle 的 Dock 图标经 Info.plist `CFBundleIconFile` 指向同源 icns。

### 显式普通控制窗口诊断模式（SC-20261112-007）

开发辅助标志：`--show-chooser`（启动后锚定显示入口条）、`--show-page <history|settings>`（跳过入口条直接以生产路径 `open_page` 打开页面，用于只读视觉核对）；两者与 `--diagnostic-controls` 可叠加，`--show-page` 时入口条不自动显示，且均与 `--self-check` 互斥。

```sh
npm run desktop:probe -- -- --diagnostic-controls
```

仅该参数启用时，macOS 应用改为 Regular 激活策略、自动显示 chooser、窗口标题追加 `diagnostic` 后缀，并安装 **SIGUSR1 诊断钩子（SC-20261113-006）**：向进程发 `kill -USR1 <pid>` 会重放与真实托盘点击完全相同的生产切换路径 `toggle_chooser_from_tray`（隐藏/锚定/显示/聚焦），用于无注入验证锚定与开关行为；普通运行永不安装该钩子。SC-20261113-001 起**所有窗口（含诊断）一律无边框、透明、置顶、无系统标题栏**，不再有带标题栏的普通窗口或 40px 补偿。模式不持久化，下次普通启动恢复隐藏的 accessory 壳；不改变产品默认入口。**overlay 始终保持原有透明、置顶、不可聚焦和鼠标穿透配置**，不会为绕过焦点保护而使浮层可输入。

## 菜单栏入口与页面（SC-20261113-001）

- 左键点击托盘图标：在**托盘图标正下方**弹出220×160逻辑点无边框整体Beam菜单，纵向两行“历史记录 / 设置”。位置由 `TrayIconEvent::Click` 事件矩形的物理像素加显示器工作区计算（`anchored_window_origin` 纯函数：居中、工作区钳制、按缩放乘间隙），不做逐平台单位换算。
- 点击任一按钮：先隐藏入口条，再打开对应无边框Beam玻璃页（入口、历史、设置共用 border-beam@1.4.1，设置页保留 beUI Switch/Button/Input 控件）；入口条与页面在失去焦点时自动收起（macOS 真机行为待验收）。Esc 只关浮层；CloseRequested 仅隐藏；退出仅经设置页“退出验证壳”。诊断/`--show-chooser` 自动显示也优先锚定托盘图标正下方（`TrayIcon::rect()` 可用时），否则保持居中回退。
- beUI motion 组件为本地适配（MIT，© 2026 Saurabh Chauhan；来源 https://beui.dev/components/motion ，仓库 starc007/ui-components）：Tailwind 类替换为本地 CSS（`desktop/frontend/beui.jsx`/`beui.css`），未逐像素复制，许可文本见 `licenses/beui-motion-MIT.txt` 与 `THIRD_PARTY_NOTICES.md`；运行时不访问 beui.dev，`motion@14.12.0` 精确锁定。BorderBeam 外框仅保留在浮层内部动效中，chooser 与页面不再使用。

只读 CoreGraphics 检查发现默认 chooser 确实在屏、共享可见、浮动层 layer 5，但工具列表不识别；普通诊断模式能列出窗口、单窗截图和观察 Tab 焦点。后续受控输入仍因焦点变化中止，未验收 IPC、页面切换/输入或热键。不能断言 layer 5 是工具故障的唯一原因。停止重复输入；手工步骤见 [T0 验证记录](../docs/verification/2026-11-12-tauri-t0.md#sc-20261112-007-诊断控制窗口与手工验收)。普通诊断页不是目标透明置顶页的视觉/行为验收，T0 仍未完成。


### 显式原生合成自检（SC-20261112-008）

```sh
npm run build:desktop:check
npm run check:desktop:native
```

先构建隔离 debug 可执行文件，再单独运行自检；`npm test` 不会自行启动原生窗口。runner 传 `--self-check`，只接受九个有序检查点及 `T0_SELF_CHECK PASS`、进程退出码 0；缺失、超时或失败均返回非零。原生 watchdog 为 20 秒，runner 上限 30 秒。不可与 `--diagnostic-controls` 或 `--show-chooser` 混用，避免将普通诊断页当作目标透明页面。

SC-20261124-006补充原生关闭回归：结束时调用仅自检模式、且仅chooser可用的`probe_check_close`，触发真实CloseRequested，再核对浮层状态清空、Esc注销与DOM卸载。自检辅助命令增至五个；普通运行拒绝新命令。系统关闭浮层与显式隐藏复用相同清理逻辑。

**此命令会短暂显示合成历史/设置页及四种效果，并在浮层可见期间注册 Esc；请勿在正在输入或处理重要操作时运行。** 临时 Cmd/Ctrl+Shift+F8 始终关闭，不注册右 Ctrl，不注入键盘/鼠标或操作其他应用输入框，不触发权限申请，不访问真实数据/麦克风/服务。模式不持久化，正常启动没有自检参数，四个新增自检命令会被后端拒绝。

已在本机实际 WKWebView 验证：四窗初始化/默认隐藏、非法枚举及错误调用窗口拒绝、历史/设置命令显隐、四种合成状态事件→React DOM/Canvas 确认、隐藏卸载及 Esc 注册表释放、进程结束和重复启动自检。新增命令仍为有限枚举/布尔参数，按 Tauri 注入的真实窗口身份校验；不是通用执行接口。结果是**原生合成 IPC 工程证据**，不是物理热键、真实点击、外部焦点、鼠标穿透或动画精确视觉验收。T0 仍未验收，T1 真实服务未接入；详见 [验证记录](../docs/verification/2026-11-12-tauri-t0.md#sc-20261112-008-原生合成-ipc-自检)。


### 当前下一步：SC-20261117-003 修复后真实交互复测

[SC-20261122-001 复测记录](../docs/verification/2026-11-22-tauri-t0-retest.md)区分了安装副本预检失败、仓库内 release 对照及各项真实行为未测；未重复抢焦点或绕过输入保护。安装包与开发版的命令、来源确认和退出方式见[手测单](../docs/verification/2026-11-12-tauri-t0-manual.md)。先满足制品和受保护输入条件，再分别验证诊断 D01～D02 与默认 P01～P08；T0 仍未验收，T1 未启动。


### 主视觉状态衔接 · SC-20261113-013

用户已确认按键合成预览可见；不代表真实右 Ctrl 通过。两种效果的长文字自动跟随末尾，读者上翻时暂停跟随，回到底部恢复。听写为 orbs 预留 64px 槽位，长文限高 112px；避免从收音切换思考时短文本长条突然变高。浮层入场为本地 220ms 淡入，系统减少动态效果时禁用本地入场/文字动画；不声称关闭上游 Canvas 动画。隐藏保持立即卸载，避免 Esc 后延迟隐藏或空闲 Canvas 消耗。

可复现的隔离浏览器验收（需要本机可用 Chromium 与 Playwright；不加入默认 npm test，不下载依赖）：

```sh
npm run build:desktop:preview
# 如本项目未安装 playwright，显式指向既有安装的模块入口
MOSS_PLAYWRIGHT_PATH=/absolute/path/to/playwright/index.mjs node desktop/check-effects-browser.mjs
```

覆盖跟随/上翻保位、orbs 槽位高度、长文字限高、分词节点保留、减少动态效果、听写播放/Esc/零外部请求与控制台错误。只打开本地合成页面，不向系统桌面注入输入，不能代替 WKWebView/物理热键验收。


### 圆环位置与空文字状态 · SC-20261113-014

再次核对 libraries.dev 公开 voice-ring/voice 示例：listening 和 speaking 驱动实时电平，processing 使用原版状态，文字框不添加本地包不支持的 Pro processing。对话始终预留 112px 字幕空间；收音无文字时只显示圆环，文字到达、变长、切换思考/回复时圆环保持原位。无文字的思考/回复分别显示状态提示，避免空白；processing 显式置零声学电平。圆环 Canvas 保持挂载，回复字幕独立重新入场。

本地浏览器检查新增圆环 y 坐标跨空文字/首段/长文/思考/回复一致、Canvas 身份保留、空文字提示与回复组重新挂载检查。尚未进行参考站逐帧对比或 WKWebView 本批目验。


### 目标画布尺寸与边界 · SC-20261113-015

浏览器预览默认使用与原生 overlay 一致的 **620×440 CSS px** 画布，24px 内边距；可在“画布尺寸”切换 **320×440** 窄屏。SC-20261113-018 按用户要求移除样例画布虚线与深色底板，画布/根节点均透明，不改原生窗口尺寸；页面可滚动到画布，不能把浏览器页高误认为浮层高度。

仓库浏览器脚本复用生产 probe.css 在 620/390/320×440 视口检查对话与听写全部支持状态、空文字及无空格长文、16px/32px 字体。实际检查容器/圆环/卡片矩形包含于视口且无页面横向溢出；之前 2000 字级长文滚动检查保留。容器边界通过不代表发光每个像素、原生全屏/多屏或 Windows 已验收。


### 取消/迟到事件演练 · SC-20261113-016

新增默认关闭、显式点击的“测试取消与迟到事件（合成）”：对话取消后收到旧回复不重现，新听写不被旧回合覆盖，忙时对话开始被拒绝而不抢占，结束后保持隐藏。重放与 Esc 卸载会清理演练定时器。原手动控制和完整视觉流程保留，两种演练不并行。

`voice-view-state.mjs` 是无副作用的拟议视图协议（run/seq/模式/电平源/文本上限），仅用于隔离实验，不是现有服务 wire format。真实服务缺口及取消职责见 [事件映射准备](../docs/verification/2026-11-13-voice-view-events.md)。尤其不能把 assistant message 当成音频已播放，或把视图隐藏当成录音/插入已取消；这些后续仍需宿主接线与验收。

### 回复与播放分离 · SC-20261113-017

新增“播放分支”及“测试回复与播放状态（合成）”按钮：正常播放后恢复收音 / 关闭朗读 / 播放失败 / 生成中取消。所有音频确认均为合成事件，没有声音输出。文字到达显示“回复文字已就绪”，TTS 显示“正在生成语音”，仅播放开始确认进入说话光效；失败/静音/完成保留文字并清零电平。提示与字幕在同一限高滚动卡片内，回复组不会因播放开始/结束重复入场。

`activity` 表示语义，`phase` 仅选用原版上游外观。ready/muted/failed/completed 复用 listening 零电平外观，**不代表正在录音**；只在 activity=listening 接受输入电平。继续收音需先结束旧回合，再显式新 begin（未来须宿主输入就绪确认），取消分支不恢复。既有完整流程按钮仍为原直接外观合成序列，下一批统一到事件层。未接真实服务，不能声称真实播放/录音已验收。


### 透明背景 · SC-20261113-018

主语音画布无矩形底板或边界线，html/body/root 与画布透明；原版圆环和文字/听写卡片保留自身配色及深色可读表面，控制栏仍为浏览器测试工具而非浮层内容。浏览器检查计算样式与透明截图四角 alpha=0，并验证圆环 Canvas 角点透明。普通浏览器的默认页面底色不代表 Tauri 背景；透明网页不会穿过浏览器窗口显示桌面。原生现有 `.transparent(true)` 与 probe 透明根背景未改，本批未部署或验收真实桌面透底，T0/T1 状态不变。


### 完整流程统一事件层 · SC-20261113-019

“播放完整语音流程（合成）”按当前模式进入 EventRehearsal，与取消演练/播放四分支共用 reduceVoiceView 和唯一计时器所有者，不再直接写 phase。对话：输入→增量提问→思考→增量回复就绪→TTS→播放开始确认→输出电平→播放结束保留文字→旧 run 结束→新 run 收音→隐藏。增量回复只在 ready 阶段，未扩展 TTS/播放期间流式分块。听写：输入→增量文字→orbs→结束隐藏，无 TTS 或插入确认。

结束后保留隐藏的演练状态，可点击“返回手动外观检查”解锁模式/阶段/文字/电平；演练开始会清空手动样例，返回后不恢复旧文字。Esc/隐藏、重播和切换到其他演练均卸载旧实例并清理计时器。手动阶段仅检查外观，不代表服务语义。四分支按钮继续使用自身固定对话样例，主流程不受“播放分支”选择影响。背景透明不变，未连接麦克风/声音/原生 IPC，默认不播放。所有 input/player 确认均为合成，不代表硬件行为。


### 隐藏文字滚动条 · SC-20261113-020

对话文字卡片和听写文字区不再显示滚动条（scrollbar-width:none + WebKit scrollbar 隐藏），仍保留 112px 限高和 overflow-y:auto。浏览器可用滚轮/触控板阅读长文字，原有尾部跟随、上翻保位逻辑未改。规则仅作用于两个文字区，不隐藏设置/历史页或整个网页的滚动条。实际原生 overlay 仍保持鼠标穿透，本批不改变事件接收方式或声称原生可交互滚动。透明背景不变，WKWebView 真机观感待验收。


### 主流程取消矩阵 · SC-20261114-001

浏览器已覆盖对话 7 阶段及听写 2 阶段 × Esc/隐藏/返回手动，共 27 组：立即卸载、越过旧期限不重现、后续手动模式/文字不被覆盖；纯 reducer 对每个活动前缀取消并拒绝同回合后续事件。测试矩阵用快进时钟检查一次性事件，不代表动画逐帧、物理全局 Esc 或真实音频取消。详见 [验证记录](../docs/verification/2026-11-13-reference-scene.md)。T0 未验收、T1 未启动，框架仍为 Tauri，未安装 NSH。


### 接线前契约与缺口 · SC-20261114-002

已核对 Node 无标签播放结束、Rust playbackId 和 Swift 播放对象守卫之间的差异；已有结束回调不等于已具备真实 started/正常结束/失败/取消语义。详见[适配器契约与 G1～G6 缺口](../docs/verification/2026-11-14-voice-adapter-contract.md)，包括 epoch/run/UUID/attempt、串行 seq、录音/播放确认、逐资源取消、最终 ASR 晚到与写入/复制边界。仅文档与离线契约测试，未新增适配器或订阅。T0 未验收、T1 未启动。下一步建立纯合成协调器契约模型；不接硬件、不改已安装应用，当前无需用户操作。


### 纯合成协调器契约模型 · SC-20261114-003

新增[离线模型与验证边界](../docs/verification/2026-11-14-voice-coordinator-model.md)：模型只放在 test-helpers，仅测试显式启用，不被应用/预览导入。验证 epoch/UUID/attempt、统一 seq、24 种资源释放顺序、取消立即隐藏但保持门闩、旧回调不能影响新 run/epoch。模型对象身份不等于 IPC 认证，停止确认只是合成调用；G1～G6 与 T0/T1 仍未验收。下一步补完整恢复/断连组合轨迹，不接服务/硬件，当前无需用户操作。


### 恢复与断连合成矩阵 · SC-20261114-004

[离线协调器记录](../docs/verification/2026-11-14-voice-coordinator-model.md)新增 112 条完成/静音/播放或合成失败→end/drain→下一模式输入确认轨迹，以及 10 个断连阶段。仅模型增加 disconnected 门闩，drain 后仍不自动恢复，需新 epoch 显式重建；迟到确认来自保留的本地 owner ticket，不是断开通道的业务事件。停止确认、输入恢复均为测试调用，不是硬件验收；T0/T1、G1～G6 未验收。下一步交叉验证耗尽/断连与离线 meter 合并契约，不接服务，当前无需用户操作。


### 离线采样调度与耗尽边界 · SC-20261114-005

[模型验证记录](../docs/verification/2026-11-14-voice-coordinator-model.md)补充显式 coalesceMeters 实验：默认关闭，手工 flush，一万条电平只留一槽，缓冲不分配 seq；文字/播放结果优先，取消/结束/断连直接清槽，不等 flush。合并采样保留最后普通序号和终结序号；缩小计数上限交叉检查断连与缺失资源确认。没有自动计时器/生产队列、真实订阅或设备验证；G1～G6、T0/T1 仍未验收。下一步对照主流程夹具的合成确认边界，当前无需用户操作。


### 主语音夹具与协调器边界 · SC-20261114-006

[主流程协调器对照](../docs/verification/2026-11-14-voice-reference-coordination.md)在测试内导入现有完整对话/听写及四种播放分支，逐帧与协调器比较；即时/手工合并共 12 条轨迹。另用七组缺确认反例核对输入就绪、capture stop、chat/TTS/player 原 owner、结束后的 drain/新输入和最终 ASR/writer 边界。仅合成假设，不是适配器，不接真实服务；T0/T1、G1～G6 未验收。下一步定义 processing 后最终 ASR 展示契约，当前无需用户操作。


### Rust 协议测试等待修正 · SC-20261114-007

[验证记录](../docs/verification/2026-11-14-rust-relay-event-wait.md)：用户消息与后续 thinking 状态可能分 stdout 回调到达。测试改为等待原相邻位置存在，再严格断言 type/name，不跳过中间错误事件。七项确定性测试覆盖拆行/半行、超时、顺序与解析错误；没有产品协议或服务行为修改，T0/T1、G1～G6 未验收。


### processing 后最终识别展示契约 · SC-20261114-008

[最终 ASR 独立投影提案](../docs/verification/2026-11-14-final-asr-contract.md)仅由测试启用：最终业务结果（可能已润色）与 listening 增量转写分开，不修改 reducer；展示 ≤8000 UTF-16 且不切 grapheme，完整业务正文 ≤16000 UTF-16 独立保留。原 ASR 身份、一次性结果、原 writer/receipt、取消/断连/跨 run 迟到均有离线验证；没有 React 接线、粘贴或复制，不代表真实最终文字已可见。T0/T1 与 G1～G6 仍未验收；下一步定义写入结果/显式复制候选规则，当前无需用户操作。


### 写入结果与显式复制契约 · SC-20261114-009

[写入结果提案](../docs/verification/2026-11-14-dictation-outcomes.md)仅测试启用：区分 issued/not-issued/unknown，已发出不代表目标接受；只有确认未发出才创建显式复制候选，复制失败需新用户动作，不补发粘贴。取消/end/断连清候选，旧 handle 不可复制新结果，业务结果不替代资源停止证明。没有剪贴板/真实输入或 UI 接线，旧产品回退行为未改；T0/T1、G1～G6 未验收。下一步交叉验证单槽结果/关闭/drain 生命周期，当前无需用户操作。


### 听写组合生命周期 · SC-20261114-010

[组合矩阵证据](../docs/verification/2026-11-14-dictation-lifecycle.md)：原三个模型不变，144 条完整分支/close-stop-next-mode 轨迹，720 条 final/result/stop/close 乱序；旧回调不能覆盖新回合，缺停止证明不放行。明确 outcome dismiss/issued 不会清除独立 final 投影，尚非统一展示仲裁或全局写入授权。仅合成测试，不操作剪贴板/真实设备；T0/T1、G1～G6 未验收。下一步定义单一只读展示选择契约，当前无需用户操作。


### 听写单一展示选择 · SC-20261114-011

[只读选择契约](../docs/verification/2026-11-14-dictation-presentation.md)与默认关闭的纯测试函数：单一状态优先级，只有 thinking 显示 orbs，final/writer/复制终局不伪装收音，终局不展示正文；当前原 session dismiss marker 可隐藏本轮但不释放资源。canCopy 只是提示，原候选与显式动作仍必需；同 session 旧快照新鲜度与主动 marker 生命周期尚未实现。没有 React/服务接线或真实验收，T0/T1、G1～G6 未验收；下一步一致帧采样/dismissal 离线验证，当前无需用户操作。


### 听写一致帧采样/投递 · SC-20261114-012

[一致帧模型](../docs/verification/2026-11-14-dictation-frames.md)默认关闭、仅测试导入：单槽最新原 record/安全递增采样 revision，commit/snapshot 重读原模型，原 session dismissal 不跨新轮，关闭后方法访问即隐藏。不是主动订阅/渲染器，采样 revision 不是业务转换 revision，未观察 ABA 仍可能接受同值旧帧；没有真实 UI/IPC 接线或资源释放，T0/T1/G1～G6 未验收。下一步唯一转换入口/逐转换 revision 离线验证，当前无需用户操作。


### 听写逐接受操作版本 · SC-20261114-013

[唯一转换入口实验](../docs/verification/2026-11-14-dictation-transitions.md)默认关闭、仅测试：内部私有持有原模型，成功操作统一递增版本，即使 ABA 返回同值也拒绝旧 record；失败不消耗版本，dismiss 记录本轮 marker，耗尽隐藏但 close/disconnect/原 stop 清理仍可用。未实现生产唯一消费者、身份认证、异常恢复或主动 DOM 更新。T0/T1/G1～G6 仍未验收；下一步完整轨迹/终止/复制/耗尽交叉验证，当前无需用户操作。


### 转换入口完整轨迹 · SC-20261114-014

[生命周期矩阵](../docs/verification/2026-11-14-dictation-transition-lifecycle.md)仅新增离线测试：144 条完整分支/下一模式、720 条 final/result/停止/close 重排、192 条逐前缀耗尽/清理轨迹，逐接受/拒绝校验 revision 与展示，原模型和产品代码不改。不是硬件/目标接受证明；T0/T1/G1～G6 仍未验收。下一步候选有界寿命与主动失效契约，当前无需用户操作。


### 候选寿命/失效提案 · SC-20261114-015

[默认关闭的离线策略](../docs/verification/2026-11-14-dictation-lifetime.md)使用显式逻辑时钟：not-issued 候选绝对截止，复制失败/重试不续命；锁屏/设置关闭门闩独立恢复，旧资源仍需停止确认。没有生产 timer/系统监听/剪贴板操作，原代码与旧跨结束复制回退不改，T0/T1/G1～G6 未验收。下一步验证同刻回调/截止/全局事件排列与陈旧事件契约，无需用户操作。


### 全局事件版本与截止优先 · SC-20261114-016

[仅测试接收提案](../docs/verification/2026-11-14-dictation-event-order.md)初始 lock/settings 均未知阻止工作，逐通道拒绝旧/重复生成版本，操作入口先检查逻辑截止；96 条复制/tick/lock/disable 排列验证原 lease 保留。未到达的锁屏事实仍不可推断，非系统源认证/生产定时器。下一步通知源断连/重新同步握手；T0/T1/G1～G6 未验收，无需用户操作。


### 通知源失联/重新同步 · SC-20261114-017

[离线握手提案](../docs/verification/2026-11-14-dictation-source-sync.md)新增默认关闭模型：显式源失联关闭 run、旧 query token 撤销，两路新快照和原资源 stop/drain 分别确认；48 条排列逐前缀验证。无真实通知/心跳/系统查询，静默失联不能自动发现；T0/T1/G1～G6 未验收。下一步逻辑活性期限及副作用前复查契约，无需用户操作。


### 通知源逻辑活性期限 · SC-20261114-018

[仅测试期限提案](../docs/verification/2026-11-14-dictation-source-lease.md)默认关闭，lock/settings 独立预算，可信 observedAt 完整快照才续对应通道，普通活动与 update 不续命；96 条续期/截止/复制排列。显式逻辑时间，不是自动 timer/原生授权，TOCTOU 未解决；T0/T1/G1～G6 未验收。下一步副作用前复查/发出边界，无需用户操作。


### 显式复制复查/执行器边界 · SC-20261114-019

[默认关闭离线提案](../docs/verification/2026-11-14-dictation-copy-effect.md)：原 session/copy 一次性 check，交接前失效为 not-issued，handoff 起为 unknown；真实 written/not-written/unknown 回报与 executor stopped 独立，480 条重排。不是实际 OS 复查或自动粘贴协议，TOCTOU 未解决；T0/T1/G1～G6 未验收。下一步 executor/源/语音恢复组合验证，无需用户操作。


### 显式复制组合恢复 · SC-20261114-020

[离线恢复矩阵](../docs/verification/2026-11-14-dictation-copy-recovery.md)只加测试，不改原模型：4320 条源/voice/executor 重排与 288 条 epoch 重建路径，fresh、原 stop/drain、inputReady、executor stopped 分开。缺停止证明不超时成功；未接真实 OS、未解决 TOCTOU，T0/T1/G1～G6 未验收。下一步明确局部执行结果的展示归属，无需用户操作。


### 原回合复制结果徽标 · SC-20261114-021

[默认关闭离线提案](../docs/verification/2026-11-14-dictation-copy-result.md)私有持有原 copy-effect，成功 prepare 绑定当前原 session，只有原 job 回报影响本任务徽标；新轮/重试不借旧成功。144 条排列与失联/epoch/隐藏/耗尽反例；hidden 不代表全局空闲，也不授权复制。未接前端，TOCTOU 与 T0/T1/G1～G6 未验收。下一步展示与等待提示组合，无需用户操作。


### 工具链恢复检查点 · SC-20261115-001

[官方源站恢复与回归证据](../docs/verification/2026-11-15-rust-toolchain-recovery.md)：独立 Rust 1.100.0 已可运行，默认 stable 中断状态保留；完整回归仍 729 pass/6 fail/1 cancelled，缩小复测 10 pass/3 fail。先定位控制子进程阻塞，不以工具可用代替 SC021 验收，不叠加等待提示功能。


### 控制子进程诊断 · SC-20261115-002

[仅测试诊断增强](../docs/verification/2026-11-15-control-subprocess-diagnostics.md)保留原异常与时限，不记录参数/业务正文。无业务同步子进程也观测到秒级延迟；完整回归 739 pass/4 fail，根因未定位，非功能修复或 SC021 验收。


SC-20261115-003 [设备描述符对照](../docs/verification/2026-11-15-devnull-descriptor-probe.md)：Python 也复现 /dev/null 秒级操作延迟；新增显式手动探针而非改产品 stdio。初次原回归740 pass/4 fail，最终749项743 pass/5 fail/1 cancelled，根因与验收仍未完成。


SC-20261115-004：[同一描述符对照](../docs/verification/2026-11-15-devnull-descriptor-probe.md#sc-20261115-004-独立打开与已有描述符对照环境阻塞检查点)再次复现Python独立/dev/null open达15.5/22.5秒，dup快速；系统根因未定，目标复测13 pass/5 fail。停止叠加诊断代码；待正常环境复核或经同意的环境维护，不自动重启/停进程，不声称产品修复。


SC-20261115-005 只读资源检查观察到8核load约571、/dev/null close约6387ms，而top/ps未完成；无进程归责证据，不自动停进程或重启。待正常环境复核，不称项目代码已修复。


SC-20261115-006：[stop 测试隔离修正](../docs/verification/2026-11-15-control-stop-isolation.md)。临时 HOME 不能隔离 gui/UID 的真实 launchd 域，旧 stop 对照不可视为必然安全空操作；历史影响未核实。本批 Node/Rust stop 共用已有 MOSS_LAUNCHCTL，生产默认 /bin/launchctl 不变；假命令严格核对倒序 bootout 和状态 print。首次完整回归755/755，最终756/756，Mac非安装构建通过；不是设备延迟修复或真机交互验收，SC021整批、T0、T1、G1～G6仍未验收。


SC-20261115-007：[离线结果/执行器等待组合](../docs/verification/2026-11-15-dictation-copy-composition.md)。默认关闭、未导入产品；samplePresentation输出当前结果或copy-waiting，等待禁用复制但不挡新轮收音，不自动排队或复制。返回值不是可提交帧，会替换业务pending frame；保留值不自刷新，canCopy不授予权限。专项111/111、完整784/784、文档与组合53/53通过，仅离线验证；SC021整批、T0/T1与G1～G6仍未验收。

SC-20261115-008：[组合帧离线投递实验](../docs/verification/2026-11-15-dictation-copy-frames.md)。新默认关闭私有封装只接受最新原帧一次commit；所有写入口先清掉pending/shown，包括拒绝和抛错。离线专项151/151、含文档178/178、完整825/825通过。不新增数字generation，不接产品；保留引用不自刷新，未交付真实DOM或IPC，不授权复制。SC021整批、T0/T1、G1～G6仍未验收。

SC-20261115-009：[主控/子进程离线投递](../docs/verification/2026-11-15-dictation-parent-child.md)。默认关闭，主进程独占原frame与提交，固定worker仅验证有限展示数据并ACK；本地消费者先hidden后新原帧，一处理中/一最新槽。controller51/51、含相关与文档230/230、完整877/877通过；包含实际fork、异常退出、协议拒绝与close测试；不接产品/真实剪贴板，不把展示worker退出当复制执行器stop。SC021整批、T0/T1、G1～G6仍未验收。
SC-20261115-010：[组合帧主动消费者投递边界与生产差距审查](../docs/verification/2026-11-15-dictation-consumer-boundary.md)。只做离线审查文档：复用 SC-20261115-008/009 模型证据，逐条列出已验证投递/失效边界、生产差距（DOM/IPC 事务、真实输入/clipboard、单消费者认证等）与不可推断事实反例；不接真实 UI、输入或剪贴板，不改默认关闭行为。SC021整批、T0/T1、G1～G6仍未验收。
SC-20261115-012：[renderer/IPC 回执协议与单消费者认证设计](../docs/verification/2026-11-15-renderer-ack-protocol.md)。按差距第1/3条新增默认关闭离线模型：prepare→展示更新→确认回执（rendered/hidden-ack 白名单、精确字段/id 校验），迟到/重复/陌生/畸形回执 fail-closed 锁存；单消费者唯一绑定、退役不可逆、第二消费者/冒充拒绝。专项12/12通过；不接真实UI/输入/剪贴板，生产接线未实现、未验收，SC021整批、T0/T1、G1～G6仍未验收。
SC-20261115-013：[真实输入/clipboard 执行器与 TOCTOU 复查接线准备](../docs/verification/2026-11-15-wiring-input-clipboard-readiness.md)、[真实 timer/锁屏/设置监听与真实 fork 策略](../docs/verification/2026-11-15-wiring-timer-fork-readiness.md)。只做接线准备评估文档：逐条已验证边界（只读引用）、生产差距（未实现、未验收）与解除条件（T0/T1、G1～G6、用户正常授权流程，不自动授予）；不接真实输入/剪贴板/timer/监听，不 fork 生产进程，不改默认关闭行为。SC021整批、T0/T1、G1～G6仍未验收。
SC-20261115-019：[执行器边界 TOCTOU 复查与 timer/锁屏/fork 时机约束离线模型](../docs/verification/2026-11-15-wiring-recheck-timing-models.md)。新增两个默认关闭的离线接线准备模型：执行器边界同刻显式证据复查（拒绝即确定 not-written、mid-flight 失败保持 unknown 不可升级、一槽等待不排队）与单调时钟回退永久锁存、期限先于工作入口检查、挂起/恢复不自动复活、fork 默认关闭单槽 term→grace→kill→close 升级序列。专项 15/15 通过；不接真实输入/剪贴板/监听/权限，生产接线未实现、未验收，SC021整批、T0/T1、G1～G6仍未验收。
SC-20261115-020：[单实例与数据安全离线接线准备模型](../docs/verification/2026-11-15-single-instance-model.md)。新增默认关闭的离线模型：单实例互斥认领/自愿释放、重复启动 duplicate-startup fail-closed 永久锁存、实例退役不可逆、写请求仅 (path,kind) 且 API 无内容参数、仅加密记录白名单精确路径可写、明文与新文件一律拒绝。专项 7/7 通过；不覆盖真实文件锁与磁盘加密实现，生产接线未实现、未验收，SC021整批、T0/T1、G1～G6仍未验收。

SC-20261115-021：[接线准备链路组合离线测试](../docs/verification/2026-11-15-wiring-chain.md)。把既有默认关闭组件组合为一条完整离线链路：presentation-controller/worker（主控+子进程）→ renderer-ack-protocol 回执 → executor-recheck 复查 → timing-fork-constraint 期限门控，共享单一逻辑时钟；验证跨组件身份/回执/截止一致、任一环失效整链 fail-closed、旧帧/旧回执不能穿越新一代。专项 4/4 通过；复用现有模型不改行为，生产接线未实现、未验收，SC021整批、T0/T1、G1～G6仍未验收。

SC-20261115-022：[单实例数据安全与接线链路组合汇总](../docs/verification/2026-11-15-single-instance-wiring-chain.md)。汇总 SC-20261115-020/021 已验证边界、生产差距与不可推断事实及反例；纯文档同步批次，不改模型、测试或生产源码；SC021整批、T0/T1、G1～G6仍未验收。

SC-20261117-001：T0 探针已启用受控 .app 打包（targets 仅 app）并本机安装为 /Applications/MOSS T0 Probe.app；ad-hoc 签名、无公证，仅供本机手测。守卫测试改为断言该打包形态；隔离身份、隐藏窗口、受限 ACL、无服务插件不变。与旧沐言（~/Applications/MuYan.app）并存，未删除旧应用或 launchd 项。

### SC-20261124-014 副屏浮层定位

隔离探针每次显示效果时，按鼠标所在屏幕工作区居中并保持620×440逻辑尺寸；换屏测试请先隐藏，再把鼠标放到目标屏唤出。不是持续跟随鼠标，也不是跟随任意键盘焦点窗口。macOS归一化主屏cursor倍率，使用目标屏逻辑桌面坐标避免旧屏倍率换算；原非激活/穿透配置保持。几何回归和完整940/940、两种非安装构建、原生自检通过；新临时包副屏物理按键/实际位置与大小待反馈，T0未验收，T1未启动。详见[现场记录](../docs/verification/2026-11-12-tauri-t0-manual.md#副屏浮层定位修正sc-20261124-014)。

### SC-20261126-001 可追溯隔离探针包

执行 `node desktop/package-probe.mjs`：使用仓库锁定的 Tauri CLI 创建 debug `.app`，复制到全新临时目录（不合并旧包），验证独立身份、固定可执行文件、复制后与本次构建二进制 SHA-256 一致；对全新副本做 ad-hoc 整包签名，再执行 `codesign --verify --deep --strict`（签名前后摘要分别记录）。不会安装、启动或替换沐言，不调整权限和后台服务。工具链仍由调用方进程级指定，例如 `RUSTUP_TOOLCHAIN=1.100.0`。

输出目录内 `manifest.json` 记录 commit、dirty、源码文件及整个 bundle 的摘要；源码在构建期间变化则失败并清除本次临时副本，不发成功凭据。临时产物不入库。复测前执行：

```sh
node desktop/package-probe.mjs --verify /path/to/moss-t0-artifact-directory
```

该清单仅提供本地构建追溯和意外修改检测，不是经过认证的供应链证明；清单与包同时被篡改不能由本机制识别。源码摘要不包括被忽略的依赖/构建缓存，不声明可复现构建。严格 ad-hoc 校验**不是公证、发行签名或真机验收**。重新校验后仍需确认安全空闲桌面及精确 PID/路径，再做双屏/焦点/托盘手测；T0 未验收、T1 未启动。

### SC-20261128-001 整体 Beam 面板

按用户指定的 https://libraries.dev/beam 统一入口、历史与设置外框；复用锁定MIT组件，不声称像素级一致。入口为连续表面而非独立胶囊；页面可滚动，四周留16逻辑点给光晕。旧安装与真实数据不变。

可选检查：`MOSS_CHROMIUM_PATH=<已有Chromium可执行路径> node desktop/check-probe-browser.mjs`。临时profile、固定尺寸iframe及合成IPC，不验证macOS焦点；当前启动超时，尚未通过。实际动效/裁切/托盘外点需新包手测。

## T1 受管通信首批（SC-20261129-001）

仅开发版：从可信开发终端以绝对Node路径设置MOSS_T1_NODE后启动新构建壳，在设置页显式点击“启用T1通信”。默认关闭；没有自动启动服务，不读取真实历史/配置、不录音。发布版拒绝启动，待随包运行时验签/分发方案完成；不要求最终用户安装Node。

真实子进程专项：`node desktop/check-sidecar.mjs`（需既有Cargo工具链）；完整Rust测试时显式设置MOSS_T1_NODE为测试Node绝对路径。首次运行会编译，失败/超时不算通过。

仅settings窗口可调用start/ping/stop，固定嵌入bootstrap，清空继承环境、私有stdio、有限帧和序号、进程回收。未订阅真实语音、未导入旧服务、未实现系统数据锁；仍需WKWebView端到端操作验证。见 [首批证据](../docs/verification/2026-11-29-tauri-t1-transport.md)。

### T1隔离租约（SC-20261129-002）

macOS显式启用后由原生OS数据目录下固定dev.starcore.moss.t1-sandbox承载隔离目录；不使用生产配置。0700目录/0600锁文件错误权限直接拒绝，不修复用户文件。进程间flock在spawn前获得，Node继承fd3，父端退出仍由子端持锁直到真实结束。Windows尚未实现，失败关闭；当前是开发隔离消费者锁，不是生产迁移或整个应用单例。check-sidecar现在运行全部原生测试以覆盖锁。真实GUI崩溃与业务接线未验收，见 [证据和限制](../docs/verification/2026-11-29-tauri-t1-isolation.md)。

### T1显式服务适配（SC-20261130-001）

`sidecar/service-adapter.mjs`是尚未接入bootstrap的本地服务接口。创建无IO，start才在调用方提供的私有规范根目录下建唯一会话、实例化真实加密记忆；网络/音频/Codex均拒绝。调用方须持有原生租约直到close完成；cancel不代表drain，关闭后不得重用。该模块不是完整业务IPC，也不迁移或恢复旧历史；见 [证据与限制](../docs/verification/2026-11-30-tauri-t1-service-adapter.md)。

### T1固定本地服务检查（SC-20261130-002）

后续接线已将适配器经`build-sidecar.mjs`打包并由Cargo嵌入。先显式启用T1通信，再点“检查本地服务”，仅创建新会话、确认空历史并关闭数据库；不接收聊天正文或路径，不启用网络/音频/Codex。回执与进程退出分离，超时仍强制回收；未安装与未完成新增按钮WebView验收。旧`bootstrap.cjs`仅保留为纯传输测试fixture。见 [证据](../docs/verification/2026-11-30-tauri-t1-service-ipc.md)。

### T1 WebView检查与停止结果（SC-20261130-003）

构建后运行`node desktop/check-sidecar-webview.mjs`：仅debug macOS显式模式，由原生新建临时根目录，实际页面按钮程序化激活两轮start/service/ping/stop，核对页面结果与原生进度并验证释放锁后清理本次目录。非OS输入、非视觉验收；普通启动不自动运行。停止结果区分正常/强制/提前或异常退出/未运行，不能把forced当drain。详见 [验证证据及缺口](../docs/verification/2026-11-30-tauri-t1-webview.md)。

### 存活Node整壳退出检查（SC-20261130-004）

`node desktop/check-sidecar-webview.mjs --exit`在临时隔离目录完成start/service/ping后，不点停止，而激活原退出按钮，由实际RunEvent::Exit确认graceful并释放锁。Rust另有独立父进程SIGKILL/kqueue退出通知/重新争锁测试；不是整GUI SIGKILL或在途业务drain验收。并发锁重取曾两轮失败后重跑通过，根因未定位，详见 [证据和阻碍](../docs/verification/2026-11-30-tauri-t1-exit.md)。

### fork/exec窗口诊断（SC-20261130-005）

Rust新增独立夹具重现无关pre_exec子进程继承锁和stdin写端：CLOEXEC不等于fork时关闭，可能使Node停止走强制路径且回收后锁仍占用。本批未修复生产实现，不更改原并发或超时。详见 [可重复机制与阻碍](../docs/verification/2026-11-30-tauri-t1-fork-window.md)。

### macOS受管spawn（SC-20261202-001）

当前Node启动采用posix_spawn + CLOEXEC_DEFAULT + 显式0/1/2/3映射，已移除生产pre_exec。租约取得/close与并发spawn短窗口互斥，但spawn相互并行、子进程运行不持进程内边界。不是进程间flock的替代，不修改500ms退出宽限/3秒协议期限。两真实Node同时运行及失败回收测试、原并发重复回归与实际WebView检查见 [证据与限制](../docs/verification/2026-12-02-tauri-t1-spawn.md)。外部不受管fork的诊断反例仍有效，T1未整体验收，未安装。完整聊天/语音/听写/数据/提醒及macOS、Windows交付范围继续保留。

### 隔离请求协议（SC-20261202-002）

实际Node入口支持显式SESSION_OPEN及text/poll/ack/cancel。会话与命令/请求/事件身份严格匹配；事件有界、先投递后ACK、取消不等于drain。旧128字节传输不变，显式升级后65536字节帧，禁网络/音频/Codex。Rust/UI尚未接线，T1未整体验收、未安装，完整新版范围不变。见 [证据](../docs/verification/2026-12-02-tauri-t1-requests.md)。

### 原生请求接线（SC-20261202-003）

settings-only sidecar_session_open/sidecar_request已接入真实Node，严格会话身份、类型、字节上限和回执投影。页面尚未接线，业务展示ACK/真实网络语音/旧数据仍未验收；未安装。见 [证据及首次WebView失败记录](../docs/verification/2026-12-02-tauri-t1-native-requests.md)。

### 隔离文本页面（SC-20261203-002）

设置页启用通信后可显式打开隔离会话、提交测试文字并显示实际服务消息；React DOM提交后才ACK。默认关闭、禁网络/音频/旧数据，未安装，T1未整体验收。两轮实际WebView业务检查通过不等于物理交互/真实在线聊天。见 [页面证据](../docs/verification/2026-12-03-tauri-request-ui.md)。

### 会话联网（SC-20261203-004）

隔离设置页可以显式输入云桥密钥/模型并启用当前会话联网，默认关闭、固定原网关、密钥不保存，不读取旧产品配置。启用后发送文字可能收费；停止后失效。旧生产产品、语音/Codex/提醒未切换。真实服务商未验收；合成网络/实际WebView配置证据见 [联网设置](../docs/verification/2026-12-03-tauri-chat-opt-in.md)。

### 当前会话历史（SC-20261203-005，实际验收受阻）

隔离会话侧卡可显式读取当前加密历史并分页，每页4条/每条1000码点预览，截断不修改原记录。失败不当作空历史，不读取旧产品历史或恢复之前会话。最终WebView第二轮ping后超时，未整体验收；证据见 [会话历史](../docs/verification/2026-12-03-tauri-session-history.md)。

### 同步提交ACK（SC-20261203-006）

原事件在publish同步提交时，ACK最多保留一项，等待当前IPC释放后发送；取消/销毁/失败使其失效。实际WebView仍有间歇FAIL/TIMEOUT，未整体验收，见 [重入修复与限制](../docs/verification/2026-12-03-tauri-ack-reentry.md)。

### 隐藏WebView请求调度（SC-20261203-007）

业务轮询由可失效微任务推进，原50ms节流移到原生Poll工作线程（Bridge锁外）。服务快照同步DOM提交，ACK仍由匹配的layout effect产生。两次最终实际两轮PASS不抹去中间失败或证明全部历史超时根治；未整体验收。见 [调度证据](../docs/verification/2026-12-03-tauri-request-scheduling.md)。

### 显式隔离会话恢复基础（SC-20261203-008）

适配器支持明确隔离ID的关闭后重开，先只读校验全部密文/密钥/模式，异常不修复不回退新建；默认仍新会话，恢复不恢复网络凭据。尚未接恢复协议/UI，未验收迁移、崩溃恢复、清理或大库期限。调用者必须持有原隔离根租约。见[恢复基础证据](../docs/verification/2026-12-03-tauri-retained-session.md)。

### 恢复取消与启动drain（SC-20261203-009）

校验首次及每64行让出事件循环并检查取消，close等待starting与业务pending实际完成；单行/SQLite打开仍同步，不是耗时上限。尚未接恢复协议/UI、未验收大库或崩溃恢复，实际WebView仍TIMEOUT。见[证据与边界](../docs/verification/2026-12-03-tauri-restore-drain.md)。

### 显式隔离恢复入口（SC-20261203-010）

打开隔离会话后可查询并自行保存当前编号；关闭联网后填写已保存编号恢复，不扫描旧产品。恢复异步验证全库，允许取消但切换后取消不保证回滚；可重新查询编号。随后启用联网将发送恢复上下文。保留清理/崩溃恢复/旧数据迁移仍未完成；实际WebView检查TIMEOUT，尚未端到端验收。见[证据](../docs/verification/2026-12-03-tauri-restore-entry.md)。

### 恢复查询的本次提交确认（SC-20261203-011）

编号查询自检现在要求新的storageRevision与按钮重新可用，避免第二轮恢复后已有编号使等待提前结束。当前构建两轮WebView包含恢复历史PASS；历史FAIL/TIMEOUT仍保留，不证明稳定性根治或完整交付。见[证据](../docs/verification/2026-12-03-tauri-storage-commit.md)。

### 显式恢复支持边界（SC-20261203-012）

恢复只接受当前隔离库的精确结构，拒绝额外触发器/视图/索引；上限64 MiB数据库、50000条、单条密文256 KiB、累计密文64 MiB、10秒协作认证预算。超限不截断原文，不自动修复或新建；正常写入不受本次恢复限制约束，因此后续超限恢复/导出仍需另行实现。同步文件/SQLite调用不能被预算强制打断。当前构建两轮WebView PASS不等于稳定性根治或完整产品交付。见[证据与限制](../docs/verification/2026-12-03-tauri-restore-bounds.md)。

### 全库认证线程与真实退出（SC-20261203-013）

显式恢复认证在固定嵌入worker执行；取消或10秒监控请求terminate，仍等实际exit才结束startup/drain。真实50000条认证成功/50001条拒绝、同步停住线程取消退出以及当前构建WebView两轮PASS；系统I/O不能保证即时终止，后续服务构造与历史读取仍同步，不能当作完整恢复/迁移或产品交付。上轮7e349b1已补推并独立核对远端。见[证据](../docs/verification/2026-12-03-tauri-restore-worker.md)。

### 显式rollback journal副本恢复（SC-20261203-014）

新增默认不执行的recover命令与按钮：离线、非当前隔离编号，保留原库/key/journal，只在私有副本上触发SQLite恢复并完整认证，再以新编号切换。真实热日志和打包子进程恢复已提交合成历史通过；WebView覆盖失败候选不改权威，成功热日志UI仍未验收。WAL/SHM、旧产品迁移、崩溃残留清理不支持；取消不等于副本发布/权威切换回滚，系统I/O不能保证即时终止。见[证据](../docs/verification/2026-12-03-tauri-recovery-copy.md)。完整目标不缩减、未交付未安装。

### WAL副本恢复增量（SC-20261203-015）

上一节WAL不支持描述为当时边界：现支持完整WAL，SHM安全验证后只在副本重建；逐帧checksum、盐值、完整尾部和数据库header匹配检查，checkpoint精确确认已提交帧全部应用，再完整schema/密文认证。源四文件不改。截断损坏/空WAL仍拒绝，绝不静默忽略后发布旧历史；不是全部崩溃恢复或成功按钮实机验收。固定嵌入bundle现在将所有warning视为失败，纠正上轮警告消失的过早结论。见[证据](../docs/verification/2026-12-03-tauri-wal-recovery.md)。完整新版未交付未安装，完整目标不缩减。

### 请求自检完成身份（SC-20261203-016）

快速完成可早于MutationObserver交付，不能等待已经消失的取消按钮enabled。自检现核对本次新request完成ID及实际排空，观察到active才尝试取消，不把完成冒充取消；原ACK和4秒/20秒/30秒期限不变。一次当前WebView两轮PASS，仍不证明所有间歇超时根治或成功WAL按钮物理验收。见[证据](../docs/verification/2026-12-03-tauri-request-completion.md)。完整目标不缩减，未交付未安装。

### 串行IPC就绪（SC-20261203-017）

本轮诊断先实际得到resend deadline；排队cancel仍在途时，旧按钮可提前显示可用而controller拒绝重发。业务按钮现同时等待transportPending释放，cancel/ACK链不短暂公开idle，原取消和ACK/drain期限保留。自检仅失败输出闭合stage/reason枚举，不含原错误或聊天内容；修改后一次WebView两轮PASS不覆盖既有FAIL/TIMEOUT。成功WAL恢复按钮与完整新版仍未验收交付或安装；完整目标不缩减。见[证据](../docs/verification/2026-12-03-tauri-transport-readiness.md)。

### 配置自检（SC-20261203-019）

配置自检必须观察新请求身份和实际排空，不接受旧联网标签；正常DOM超时仅输出固定细分类。当前构建一次实际WebView首轮ping后原生TIMEOUT，未得到细分信息；disable deadline及完整稳定性尚未修复验收，不重复运行求PASS。见[证据](../docs/verification/2026-12-03-tauri-configuration-check.md)。完整新版未交付、未安装，成功WAL按钮及全范围仍待完成。

### 隐藏请求调度（SC-20261203-021）

仅settings请求所有者在受支持macOS14+显式Disabled后台暂停，其余页面Suspend；不显示/抢焦点、不自动启动服务、不改变默认关闭联网。当前唯一WebView两轮PASS不是长期稳定、功耗或完整交付验收；前一TIMEOUT及原生poll returned 1110证据保留。[验证与限制](../docs/verification/2026-12-03-tauri-background-scheduling.md)。T1未整体验收、完整新版未交付、未安装。

### 页面等待边界（SC-20261203-022）
独立第20轮仍history事件返回后TIMEOUT，不能认定后台策略已修复。仅显式debug macOS自检增加settings闭合页面检查点，最多512次/原生16条，无payload、默认关闭；新增诊断会改变时序，当前唯一WebView PASS不证明修复。[证据](../docs/verification/2026-12-03-tauri-renderer-boundary.md)。完整新版未交付、未安装。

### 成功WAL恢复按钮（SC-20261203-023）
显式自检在专属临时目录创建SIGKILL合成WAL源，当前两轮实际DOM按钮恢复新副本、唯一已提交历史、联网关闭、子进程回收后原DB/WAL/SHM/key逐字节不变通过；不是物理输入或完整恢复矩阵。[证据](../docs/verification/2026-12-03-tauri-wal-button.md)。历史间歇停滞未解决，完整新版未交付、未安装。

### 热journal按钮检查（SC-20261203-024，未验收）
自检增加固定SIGKILL热journal、七源文件不变和唯一已提交历史断言。当前唯一WebView第二轮authority deadline失败，最后poll worker未返回，不重复至通过；第一轮到stop不代表完整验收。Rust57/57、完整1141/1141，[失败证据](../docs/verification/2026-12-03-tauri-journal-button.md)。完整新版未交付、未安装。

### 等待边界及恢复证据（SC-20261203-025）
仅自检新增原生pacing/锁/写入/接收/校验/退休边界，最大行测试固定阶段耗时；未改期限或业务。当前构建一次WebView两轮WAL+热journal及七源文件不变PASS，取得程序驱动恢复按钮分项证据；历史authority失败与15秒测试超时仍未解释，非长期稳定/物理验收。见[验证记录](../docs/verification/2026-12-03-tauri-wait-boundaries.md)，完整新版未交付、未安装。

### 恢复认证单次扫描（SC-20261203-026）
SQLite CASE只返回合规尺寸blob，所有行仍逐条认证、受原预算/取消约束；移除每行额外主键查询，非全表物化。当前两轮恢复及源不变PASS，但不是历史超时/停滞修复或性能比例证据。见[有界扫描](../docs/verification/2026-12-03-tauri-restore-scan.md)，完整新版未交付、未安装。

### 恢复清理异常（SC-20261203-027）
本次stage/未发布空目录清理错误不再覆盖发布ID或原验证/取消结果；无残留扫描或自动删除，清理失败仍可能留存。当前变化构建WebView第一轮resend deadline失败，ACK returned 1010后推进未确认，不继承上轮PASS；完整新版未交付、未安装。见[证据](../docs/verification/2026-12-03-tauri-recovery-cleanup.md)。

第26轮 SC-20261203-028 仅新增最大行测试侧worker生命周期及一次8秒CPU/ELU观测，完整1152/1152通过；产品未变，没有新WebView验收，不撤销上轮10秒失败或resend deadline。不是超时修复，完整新版未交付。见 [观测证据](../docs/verification/2026-12-03-tauri-worker-observation.md)。

第27轮 SC-20261203-029 收敛显式自检诊断为一条在途、最近16待发、512有效事实预算；诊断拒绝停止不重试，不改变业务ACK/期限。变化构建唯一WebView仍原生TIMEOUT/Poll returned1110，未验收、完整新版未交付。见 [诊断单在途证据](../docs/verification/2026-12-03-tauri-diagnostic-flight.md)。

第28轮 SC-20261203-030 macOS普通与自检窗口共同通过公开invoke_system采用原生postMessage，保持Tauri密钥/ACL/ACK及原期限、无重试。变化构建唯一普通WebView两轮恢复源不变PASS，T0和退出场景PASS；不代表历史根因或长期稳定解决。完整新版未交付。见 [原生消息路径证据](../docs/verification/2026-12-03-tauri-native-message.md)。

SC-20261203-031 扩充隔离原生恢复自检：4行Unicode/截断/转义历史逐项DOM核对，变化构建两轮ACK排空与源文件不变PASS，非物理操作或全产品验收。源码纠正：Tauri2.12.5 macOS消息JSON回执本来就直接eval，不存在此前描述的大回执fetch-channel切换。见[证据](../docs/verification/2026-12-03-tauri-history-payload.md)。

SC-20261203-032：共享ConversationMemory非搜索分页按所需条数读取密文，4条历史/16条上下文不再预读200条；搜索保留原扫描行为。变化WebView两轮恢复历史ACK排空/源不变PASS，不代表完整迁移语音性能验收。见[按需读取](../docs/verification/2026-12-03-tauri-history-read-bounds.md)。
完整回归补记：SC-20261203-032为未验收检查点，1167通过/1取消（最大行原15秒外层期限），不以分项WebView通过代替完整回归通过。

SC-20261203-034：隔离恢复单次复用KeyObject，每行独立GCM/IV/AAD/tag，全量认证预算不变；真实变化WebView两轮恢复历史/ACK/排空/源不变通过，尚未证明性能或旧超时根因修复。见[密钥对象复用](../docs/verification/2026-12-03-tauri-restore-key.md)。

### 离线候选Node运行时（SC-20261204-006）

显式执行 `node desktop/stage-node-runtime.mjs --archive /absolute/path/node-v24.15.0-darwin-arm64.tar.xz`，只接受源码固定官方归档hash，创建新的临时私有目录并提取固定node及完整LICENSE，输出NODE_RUNTIME_STAGED。`--verify /absolute/staged/directory`只做离线完整性核对。工具不下载/安装/签名/修改产品配置，结果不是release可用声明。当前仅macOS ARM64；发布启动仍拒绝bundled runtime not available，签名封装可信路径接线和完整产品许可仍待完成。见[证据](../docs/verification/2026-12-04-tauri-node-runtime.md)。

### 内嵌运行时封装练习（SC-20261204-008）

`node desktop/package-runtime-probe.mjs --probe /absolute/isolated/Probe.app --runtime /absolute/staged/runtime` 只验证隔离探针并复制到新临时目录，内嵌固定Node/完整许可证、保留Node签名，对外包做ad-hoc封印。不会构建/安装/启动GUI，源应用必须严格签名有效且不含链接，既有运行时槽位拒绝覆盖。输入旧探针不是当前源码构建证明，release选择内嵌Node尚未接线；不是产品Developer ID、公证或完整交付。见[证据](../docs/verification/2026-12-04-tauri-runtime-package.md)。

### 当前源码内嵌运行时构建（SC-20261204-009）

`node desktop/build-runtime-probe.mjs --runtime /absolute/staged/runtime` 使用仓库固定Tauri CLI构建debug应用，复制并封印后调用内嵌运行时封装。build.json记录Git起点、限定desktop/src/package.json/package-lock.json构建输入hash、dirty、构建原始主程序/两次签名后摘要；不读取无关.local/。构建前后输入必须一致，dirty=true不是最终提交证明；依赖安装目录和系统工具链不在该hash范围。仅新临时副本，不安装/启动GUI，不启用release。此构建不同于上节使用任意旧探针的封装练习。

### 包内原生运行时选择（SC-20261204-010）

macOS ARM64 debug隔离包可显式设置`MOSS_T1_BUNDLED=1`，同时必须不设置`MOSS_T1_NODE`。原生从current_exe的固定.app/Contents/MacOS布局选择node，对Node与完整LICENSE做固定SHA256、有界流式/末级非链接读取；缺失/冲突/非法值失败关闭，不回退PATH或外部Node。settings授权不变，验证位于阻塞worker；恢复自检使用同一选择器。默认仍不启用，release仍拒绝。该路径尚未进行启动时整包签名或manifest验证，不是恶意同账户竞态隔离或正式发行安全证明，产品签名策略仍待完成。

### 原生运行时清单（SC-20261204-011）

包内debug选择在Node/LICENSE校验前增加manifest.json验证：打开描述符限4096字节、末级链接/非普通/FIFO拒绝，严格JSON UTF-8及固定字段/版本/平台/归档与成员hash，重复/未知/缺失字段拒绝。原生接受字段重排及JSON空白（离线工具仍要求字段顺序），不将清单用作可执行路径或release授权；启动时整包签名及产品发行信任仍未完成。

### 启动时本地封印检查（SC-20261204-012）

包内debug启动在固定Node/LICENSE和manifest校验后，直接使用macOS Security框架进行all-architectures/nested-code/strict静态有效性校验，并要求代码标识、Info.plist的CFBundleIdentifier及CFBundleExecutable为固定探针身份。每次启动重验，无外部shell、无成功缓存；不跳过资源或主程序。系统验证调用没有硬超时，仍在阻塞worker内；原IPC/DOM期限不变。本地ad-hoc封印不构成Developer ID发布者信任/Gatekeeper公证，也不防同账户重新签名或验证后替换，release依旧关闭。

### 离线原生许可盘点（SC-20261204-013）

使用已有Rust工具链运行 `node desktop/audit-native-licenses.mjs --offline`，需要有效HOME或绝对CARGO_HOME。固定macOS ARM64 Cargo解析图包含build依赖，新建临时私有目录保存许可原始文本及内容hash、缺失项和锁文件摘要。不执行包脚本、不下载、不安装；本地文本未经注册表认证，完整产品许可审查与包内分发尚未完成，complete始终false。详见docs/verification/2026-12-04-tauri-native-licenses.md。

SC-20261204-014：离线许可盘点增加仓库内精确版本上游补充材料，验证metadata/VCS与文本hash/blob；说明型材料不解除缺文本状态。当前缺全文12项，complete:false。来源与限制见licenses/native-supplements/README.md及docs/verification/2026-12-04-tauri-license-supplements.md。

SC-20261204-015：selectors@0.38.0官方MPL2.0全文通过固定authority/hash及源码声明接入；无需联网，其他许可分支不变。缺全文11项（objc2），MPL源码提供/通知/最终分发pending，complete:false；见docs/verification/2026-12-04-tauri-mpl-authority.md。

SC-20261204-016：`node desktop/stage-native-sources.mjs --inventory /absolute/path/inventory.json` 只离线保存当前Cargo.lock匹配的crate完整原字节到新私有临时目录；设置绝对CARGO_HOME。逐项hash、16MiB/包及128MiB总限，无解包/执行/网络/安装。sources.json绑定输入摘要并标complete:false/published:false；成员完整性、构建缓存修改和最终产物对应/通知/收件人访问另验。见docs/verification/2026-12-04-tauri-source-archives.md。

SC-20261204-017：`python3 -B desktop/check-native-sources.py --staged /absolute/staged --cache /absolute/cargo/registry/src/index.crates.io-1949cf8c6b5b557f` 只读比较完整归档成员与缓存字节/集合，输出观察报告，拒绝大小写折叠等成员差异，不提取/执行/修复。实际243包9842文件匹配；static_vcruntime@3.0.0的README.md/Readme.md在macOS缓存碰撞，完整核对未通过。见docs/verification/2026-12-04-tauri-source-comparison.md；不作为最终构建输入或源码分发证明。

SC-20261204-018：`python3 -B desktop/materialize-native-sources.py --staged /absolute/staged --parent /absolute/private-parent` 校验归档后只写新私有目录，复用严格比较器，拒绝覆盖/链接/路径越界/超限。文件0600、不恢复可执行位，不是Cargo vendor配置或已验证构建树。不会挂载卷/运行代码/安装。实际大小写敏感临时卷244包9854文件匹配，已卸载并保留镜像；旧共享缓存碰撞仍未通过，built:false/complete:false/published:false。见docs/verification/2026-12-04-tauri-source-materialization.md。

SC-20261204-019：`python3 -B desktop/prepare-native-vendor.py --staged /absolute/staged --sources /absolute/source-tree --parent /absolute/private-parent` 在原树严格核对后创建新私有Cargo目录源，附逐文件/归档checksum及显式offline配置，不修改工作区配置、不运行构建。244包副本核验与合成Cargo编译/篡改拒绝通过，但产品解析缺objc2-ui-kit，完整离线解析缺bit-set，仍built:false/complete:false/published:false；需完整锁定解析集合和构建验收。见docs/verification/2026-12-04-tauri-native-vendor.md。

SC-20261204-020：`node desktop/collect-locked-sources.mjs --lock /absolute/Cargo.lock --cache /absolute/cache --output /absolute/private-empty-directory --download` 显式收集整个锁文件的注册表归档；默认无网络，--download才从固定HTTPS取缺项，hash核对后私有写入，失败保留已验证材料供显式续收。实际442包74811554字节通过锁hash核验，原244字节保持；licenseReview pending、built:false/complete:false/published:false。全量展开超旧还原工具限额，未放宽或冒充产品解析通过，见docs/verification/2026-12-04-tauri-lock-archives.md。

SC-20261204-022：`python3 -B desktop/materialize-locked-vendor.py --staged /absolute/collection --parent /absolute/private-parent --lock /absolute/Cargo.lock` 为完整锁归档创建流式Cargo目录源。64KiB块、有界GNU长名、192MiB单包/1GiB完整解压流、16MiB单文件，写入前检查容量；拒绝PAX/链接/特殊/冲突，owner执行位保留，其余0600。旧工具限额不变，不自动挂载/构建/安装。实际442包完整离线解析及路径核验通过；许可扩展盘点33缺全文仍待审查，built:false/complete:false/published:false。见docs/verification/2026-12-04-tauri-locked-vendor.md。

SC-20261204-023补齐完整锁集合九个版本的上游许可全文，完整442包库存现有24项全文缺口；不是release许可放行。上一轮.d实际在build/.../out，313份中311引用新目录源，之前只查deps的失败保留并校正；最终npm/前端/系统输入对应仍未验收。见docs/verification/2026-12-04-tauri-expanded-license-texts.md。

SC-20261204-024新增selectors0.41.0独立声明绑定及r-efi两版本AUTHORS全文材料；原表达式保留，不自动选择许可，21项全文缺口与完整分发审查仍待完成。JNI Apache保留原字节，精确Git属性豁免其EOF空行，其他空白检查仍有效。见docs/verification/2026-12-04-tauri-license-declarations.md。

SC-20261204-028: `node desktop/build-javascript-evidence.mjs --isolated` creates a new temporary frontend/worker/sidecar build with input graphs, post-build byte hashes, npm manifest/lock version associations and output hashes. It does not install, build native code or establish immutable inputs/npm archive integrity/complete build provenance. See `docs/verification/2026-12-04-tauri-javascript-inputs.md`.

SC-20261204-029: `python3 -B desktop/check-npm-build-inputs.py --evidence <evidence.json> --root <repository> --archives <directory>` checks explicit local SHA512-named npm archives against the lock and recorded selected input bytes, without extraction, downloads or package execution. It does not certify whole node_modules, publishers, immutable build inputs or final application provenance. See `docs/verification/2026-12-04-tauri-npm-inputs.md`.

SC-20261204-030: Frontend notices now follow actual esbuild package inputs, including transitive Motion licenses and all Tauri root license/declaration files. Missing or unsafe root notices fail the build. This is not a complete product license audit. See `docs/verification/2026-12-04-tauri-frontend-notices.md`.

SC-20261204-031: Tauri explicitly maps the generated frontend notices into `Contents/Resources/THIRD_PARTY_LICENSES.txt` on macOS. Current-source packaging paths verify exact bytes after sealing and record the scoped hash; missing/different resources fail. This is not a complete product license audit, UI acceptance or release signing. See `docs/verification/2026-12-04-tauri-bundle-notices.md`.

SC-20261204-032: Both current-source packagers now use `build-input-stamp.mjs` with the same fixed desktop/src/root-manifest scope. `sourceStamp()` no longer enumerates unrelated untracked/private workspace files; build manifests declare `buildInputScope`. These stamps exclude dependencies, environment and toolchains and are not immutable build attestations. See `docs/verification/2026-12-04-tauri-scoped-packaging.md`.

SC-20261204-033: `node desktop/audit-locked-licenses.mjs --metadata /absolute/metadata.json --lock /absolute/Cargo.lock --sources /absolute/vendor --supplements /absolute/licenses/native-supplements` collects an all-lock inventory from existing offline inputs. Use real paths (macOS `/private/tmp`, not the `/tmp` symlink). It verifies supplied metadata membership against the lock, not dependency resolution, archive integrity, immutable source or distribution clearance. The macOS-only CLI remains unchanged. See `docs/verification/2026-12-04-tauri-locked-license-entry.md`.

SC-20261204-034: `node desktop/package-source-review.mjs --lock /absolute/Cargo.lock --inventory /absolute/inventory --archives /absolute/staged-archives` assembles a new private offline review packet from existing all-lock inputs. It copies and checks original locked archives and license materials without extraction or network. `complete:false`, `published:false` and `distributionCleared:false`: not a formal source offer, legal clearance or product release. See `docs/verification/2026-12-04-tauri-source-review-packet.md`.
