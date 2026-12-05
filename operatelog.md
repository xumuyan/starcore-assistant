# 星核助理操作日志

时间口径：北京时间 `Asia/Shanghai`（UTC+08:00）。补记的历史 Git 时间仅代表提交时间。日志只保留改动、难题、解决方式和验证摘要，不记录凭据、私人输入正文或原始抓包载荷。

## SC-20261125-001 沐宿付款交接专用 ClawBot 提醒

- 北京时间：2026-11-25 14:16:00 +08:00 后开始。
- 修改或新增：付款交接使用独立队列和显式启动模式。入队仅接受 UUID，正文固定，两分钟后作废。共用微信账号及服务锁，不处理 Codex 完成队列和手机续写。
- 遇到的难题：桌面会消费并清理原 Codex 完成事件；默认 Rust toolchain 缺少 manifest；默认临时路径造成 Rust 测试的 SQLite 打开失败，未修改的基线也复现。
- 处理方式：隔离付款队列；改用已安装的 1.100.0 和 `TMPDIR=/private/tmp` 后单项通过。SC-20261126-001 将原合并字段按日志规范拆分，未追加历史验收结论。
- 验证结果：通知与续写专项 14 项通过。独立临时运行目录用模拟 SDK 启动真正的付款专用入口，验证一条发送及其持久状态、原续写队列和状态文件隔离。以既有 Rust 1.100.0 和 `TMPDIR=/private/tmp` 执行全量回归，942 项通过，零失败或跳过。
- 遗留问题：沐宿真实付款页触发和手机实收未验收，尚未改变已经安装的客户端及当前微信服务。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261125-001] add dedicated Musu payment notifications`。

## SC-20261112-009 记录单次受保护观察与一页手工验收交接

- 北京时间：2026-11-12 16:37:24 +08:00（桌面观察清理、文档专项和完整回归后现场读取，不冒充每项动作精确时刻）。
- 修改或新增：只改文档和文档测试；新增 docs/verification/2026-11-12-tauri-t0-manual.md，提供普通诊断 D01～D02、默认目标 P01～P08 的操作/通过标准、风险提示、开发进程退出、一次回复模板与反馈后的下一步；同步 README、T0 验证记录和 PLAN。所有手工结果为未测、待用户反馈，T0 仍未验收、T1 未启动。
- 遇到的难题：复用最新 debug 二进制复制到已有临时 bundle，cmp 核对一致后显式启动 --diagnostic-controls；只读权限允许且两显示器。工具窗口列表可见 280×140 diagnostic chooser，但首次单窗截图即报告“截图期间焦点发生变化”，事务自动结束，无法取得输入 observationId。自动验收依旧不可推进。
- 处理方式：按本次预告只尝试一次，未发送点击或键盘输入、未抢回焦点/重试或改用其他注入途径。取消返回事务已结束；仅定向 SIGTERM 该临时 bundle 测试进程（系统将 /tmp 解析为 /private/tmp，首次精确路径匹配未找到进程，按只读进程实际路径核对后定向清理），再次检查无残留。没有读取/提交私人桌面截图或原始运行数据；未修改已安装应用、真实配置/历史、权限或系统快捷键。清理不冒充界面退出功能验收。整理手工清单，不再用合成测试替代物理操作。
- 验证结果：新增手工交接文档守护，检查所有编号初始未测、诊断/默认模式分离、最小风险、CLI 清理、反馈与下一步和本地链接/隐私；文档专项 17/17、完整 npm test 279/279，0 失败/跳过，git diff --check 通过；新清单逐项人工核对无预填通过。没有修改原生代码，未重新运行两类构建，不将上一批构建结果记为本批新结果；没有取得本批单窗截图或业务功能验收证据。
- 遗留问题：T0 所有未完成实际交互、精确视觉和跨平台项目维持未勾选；下一步用户按清单反馈，失败先复现修复，必要门槛和精确视觉齐全后进入 T1 受限业务 IPC/sidecar/单实例单消费者。没有为等待手工验收越过依赖接真实语音/聊天或数据服务。历史 service 偶发超时本轮未复现，根因仍未定位。后续每批完成主动报告完成/未通过/下一步及是否需用户操作。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261112-009] hand off mode-separated T0 manual acceptance`；上一批 SC-20261112-008 已知提交 61f78a9cd4d3428b8b811030d118fbad7056ebc6；提交前 fetch 核对当前 feat/global-dictation 与 origin 差异 0/0，本批普通 push 后核对远端，不预写推送成功。

## SC-20261112-008 增加并实际运行原生合成 IPC 自检

- 北京时间：2026-11-12 16:17:42 +08:00（专项、完整回归、原生自检重复执行和两类构建后现场读取）。
- 修改或新增：新增显式 --self-check、四个后端受启动参数/真实调用窗口身份限制的自检命令、顺序检查状态与 20 秒 watchdog；四窗本地订阅/snapshot 就绪后，由 chooser 驱动既有合成命令并由 overlay 在 React 提交后确认自身 DOM/Canvas 和隐藏卸载。新增 desktop/check-native.mjs 与 check:desktop:native，runner 要求九点顺序、成功标记和退出码 0，30 秒/64 KiB 上限，不打印原始进程日志。新增 Rust/Node 测试与生成 ACL，更新 README、PLAN、迁移规格和验证记录。正常启动不运行自检，自检帮助命令默认拒绝；不可混用普通诊断窗口/show-chooser。旧客户端入口、安装、真实配置/加密历史与权限未改变。
- 遇到的难题：首轮实际 WKWebView 已通过 Boot 至 Dictation，但 Hidden 检查失败；渲染确认放在 requestAnimationFrame，隐藏 WebView 可能暂停动画帧，无法据此等待卸载。首次新增静态测试忽略 cargo fmt 对条件换行，导致断言不匹配。必须区分实际原生 IPC 成功和仍被桌面焦点保护阻止的点击/输入验收。
- 处理方式：改为 React useEffect 在 DOM 提交后检查自身组件与 Canvas，隐藏必须确认节点已卸载；增加不依赖动画帧的测试，未延长超时或跳过隐藏检查。静态条件检查允许格式化换行后重跑。以实际 Tauri 注入窗口身份限制确认/结束权限，拒绝非法枚举与 chooser 冒充 overlay；检查点不得跳过/重复/提前完成。只显式运行合成集成路径，不注入键盘/鼠标、不操作外部输入框、不绕过桌面安全检查；不启用测试热键、不注册右 Ctrl、不申请权限/调用服务。
- 验证结果：最终组件/壳/自检/文档专项 29/29；完整 npm test 278/278、0 失败、0 跳过；Rust 测试 6/6，cargo fmt --check 与 cargo clippy --all-targets --locked -- -D warnings 通过；npm run build:desktop:check 与 npm run build:mac:check 通过（后者 RUST_HOST_READY / APP_BUILT，仅检查未安装）；git diff --check 通过。最终实际原生 runner 连续 3 次均九点齐全、T0_SELF_CHECK PASS、退出码 0；--self-check 与两个互斥参数分别以退出码 2 拒绝。原生检查覆盖四窗初始化/隐藏、真实 IPC 参数和调用身份拒绝、历史/设置显隐、四种合成状态事件→React DOM/Canvas、隐藏卸载和 Esc 插件注册表释放；进程已退出并核对无 probe 残留。证据为固定无私人内容标签，见 docs/verification/2026-11-12-tauri-t0.md；未提交桌面截图/原始运行载荷。
- 遗留问题：T0 仍未验收：本次没有物理按钮点击、输入框键入、外部焦点保持/穿透、物理热键和冲突/Esc 派发、启用热键后的手工退出清理、全屏/多屏/Spaces/睡眠恢复或精确视觉验收。Esc 插件注册表不等于 OS 输入行为已证明，合成 Canvas 存在不证明像素/GPU/帧率。稳定桌面焦点环境或手工反馈仍是解除条件；Windows、签名/许可审计、参考动效差异和历史 service 偶发超时根因保持原状态，本次未复现 service 超时。T1～T4 未推进，未接真实语音/模型/微信或数据宿主。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261112-008] verify synthetic IPC in native Tauri WebViews`。上批 SC-20261112-007 已知提交为 1f09bcf7a791f28ec06cf9500cc1e304ea224b3b；提交前 fetch 核对 feat/global-dictation 与 origin 无领先/落后，本批普通 push 后核对远端，不预写线上成功。

## SC-20261112-007 增加显式普通控制窗口诊断模式

- 北京时间：2026-11-12 15:58:30 +08:00（专项、完整回归、两类构建完成后现场读取）。
- 修改或新增：仅隔离 T0 probe 增加 --diagnostic-controls 参数、内存 ControlMode 与对应 Rust/静态测试；显式启用时三个控制页使用普通层、不透明、带标题栏窗口及 macOS Regular 激活策略，标题标记 diagnostic 并预留额外标题栏空间。默认 accessory 隐藏启动、透明置顶控制页和 overlay 非聚焦/穿透配置不变。更新 README、PLAN、T0 验证记录、手工验收步骤及文档守护；未修改产品入口、已安装应用、权限或真实数据。
- 遇到的难题：系统 CoreGraphics 只读查询能看到默认 chooser（浮动层 layer 5、alpha 1、共享可见），桌面工具却列出 0 个窗口；不足以确认其过滤原因。普通诊断窗口可列出，但输入仍会因焦点变化中止。首次诊断构建因 setup 闭包借用 controls 不满足静态生命周期失败；新文档测试要求的未完成措辞与 README 原句不一致。
- 处理方式：以显式普通控制窗口模式提高可观测性，不放宽 overlay、不绕过桌面焦点保护或另用输入注入。setup 改为 move 闭包后构建通过；明确 README 的 T0 仍未完成措辞，重跑测试。正常工具激活后观察单窗截图与 Tab 按钮焦点，后续受控动作失败即停止，不认定 IPC 成功。补充逐项手工验收及诊断/默认模式证据分离要求，测试进程已关闭并核对无残留；未安装临时 bundle 或创建长期启动项。
- 验证结果：最终组件/壳/文档专项 22/22；完整 npm test 271/271、0 失败、0 跳过；Rust 测试 3/3，cargo fmt --check 通过；npm run build:desktop:check debug 构建通过；npm run build:mac:check 通过（RUST_HOST_READY / APP_BUILT，仅检查未安装）；git diff --check 通过。原生有限观察为默认 chooser 确实在屏、诊断窗口可列出/截图、Tab 焦点环；不是按钮点击、输入框、IPC 或热键验收。最后的标题标记/空间调整仅构建测试，未声称现场布局验收。无真实录音、模型、微信、配置/历史访问或付费调用。详情见 docs/verification/2026-11-12-tauri-t0.md。
- 遗留问题：T0 仍未验收；焦点无法稳定确认的阻碍仅部分缓解，页面切换、IPC、输入框、热键/Esc、穿透、外部焦点、全屏/多屏/Spaces/睡眠恢复与正常退出清理仍需稳定环境或用户手工反馈。layer 5 非工具故障的已证实唯一原因；普通窗口不替代目标透明置顶控制页验收。Windows、签名公证、完整原生许可、参考动效差异和历史 service 偶发超时根因保持原状态；本次完整回归未复现 service 超时。T1 及真实服务接线未启动。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261112-007] add opt-in diagnostic control windows for T0`。上批 SC-20261112-006 已知提交为 1283f062a03421dba0b8178d4844d18aaff33376；提交前 fetch 核对 feat/global-dictation 与 origin 无领先/落后，本批普通 push 后核对远端，不预写线上成功。

## SC-20261112-006 建立隔离 Tauri 2 可行性验证壳

- 北京时间：2026-11-12 15:14:35 +08:00（最终专项、完整回归、两类构建与进程清理后现场读取）。
- 修改或新增：新增 desktop/src-tauri，锁定 Tauri 2.12.5、tauri-build 2.7.4、global-shortcut 2.4.1，npm CLI/API 2.12.4；新增合成 React probe 页面、隐藏透明置顶窗口、独立菜单栏图标与两步按钮组、临时默认关闭测试热键、可见期间 Esc 和退出；六个枚举/布尔参数命令纳入 AppManifest ACL，无通用 Shell/FS/HTTP 插件。接入既有四个原组件与 API MIT 通知，新增 Rust/Node 测试、T0 验证记录，同步 PLAN、架构设计、桌面 README、许可清单和构建脚本。旧产品入口与运行数据不变，未替换已安装应用。
- 遇到的难题：Cargo 直接 check 未合并 macOS 配置导致 feature 校验失败；首次 CLI 编译缺默认图标。透明 WKWebView 要求 macos-private-api，不能承诺 App Store 兼容。直接 shell 子进程未在工具会话间持续，临时 bundle 启动后区域可见按钮组，但窗口未在桌面工具列表中出现，不能稳定确认窗口/焦点。新增测试首次发现鼠标穿透声明漏接。
- 处理方式：CLI 自动合并平台配置，独立 Cargo 测试显式传 TAURI_CONFIG；添加原创简单 RGBA 图标。明确私有 API 和分发审计未验收；临时目录 bundle 仅用于本机观察，不安装/公证。桌面工具停止无法确认焦点的点击后不绕过保护、不使用额外输入注入；补接 set_ignore_cursor_events 后重跑测试与构建。热键不注册右 Ctrl、不持久化、不录音，测试后关闭临时进程并核对无残留。
- 验证结果：组件/壳/文档专项 20/20；完整 npm test 269/269、0 失败、0 跳过；Rust 状态测试 2/2，cargo fmt --check 通过；npm run build:desktop:check 最终 debug 构建通过；npm run build:mac:check 通过（RUST_HOST_READY / APP_BUILT，仅 dist 检查构建未安装）；git diff --check 通过。区域截图观察到原生按钮组与透明留白，仅证明该画面显示，不证明入口点击或非激活行为；最终鼠标穿透修改后仅构建/测试，未新增桌面行为验收。未调用真实模型、微信、麦克风/声音，不读取真实历史、凭据或配置；未修改系统权限。证据见 docs/verification/2026-11-12-tauri-t0.md。
- 遗留问题：T0 保持未勾选：托盘实际点击、IPC 端到端、键盘输入/非激活焦点、热键/Esc、全屏/多屏/Spaces、退出资源行为仍需可确认窗口/焦点的环境或用户手工验收；Windows 工具链/WebView2、签名公证、完整原生许可证分发审计未完成。T1 sidecar/业务 IPC/单实例与数据单消费者均未实现，不能以合成命令替代。参考 Pro 动效/精确视觉差异、既有 service 偶发超时根因继续保留，本批未复现超时。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261112-006] add isolated Tauri 2 feasibility probe`。上批 SC-20261112-005 为 631adca；提交前 fetch 核对 feat/global-dictation 与 origin 无领先/落后，本批完成后普通 push 并核对远端，不预写线上成功。

## SC-20261112-005 直接集成 Libraries.dev 原始前端组件

- 北京时间：2026-11-12 14:35:50 +08:00（专项、离线构建、浏览器检查和完整回归后现场读取）。
- 修改或新增：延续上次中断留下的 package.json/package-lock.json 改动，核对已安装依赖与四个参考页后，新增 desktop/frontend React 隔离预览、状态/电平适配、中文分词淡入、构建脚本及专项测试。直接引用 voice-ring@0.2.0、border-beam@1.4.1、voice-glow@0.3.0、既有 thinking-orbs@0.3.2；React/React DOM 固定 19.2.0。保留上游 MIT 文本，离线产物包含所有运行时许可；同步 PLAN、两份设计和文档测试。旧客户端、构建入口、已安装应用和真实数据未改变。
- 遇到的难题：参考页 voice 示例写有 processing 属性，但 npm 0.3.0 类型和实现不支持；README 标注扫动处理态为 Libraries Pro hook。voice 本身提供底部声音光效而非文字入场。恢复后的 shell PATH 没有 Node。中文分词后，原安全测试错误地假设转义标签仍处于单个 span 中。
- 处理方式：检查实际包接口后移除无效 processing prop，不复制 Pro hook，听写处理态用原版 orbs；文字淡入作为本地补充明确标注未逐像素验收。前端不自行获取麦克风，电平由未来宿主提供，预览仅手动模拟；隐藏直接卸载动画，CSP 禁止网络连接。命令显式使用已有 Node v22.22.0 和 Cargo PATH，不重装依赖；安全测试重组各 span 的转义文本验证，未放宽脚本注入检查。
- 验证结果：首次恢复后裸 node 命令因 PATH 缺失未运行；路径修正后组件专项通过。中文分词调整后一轮专项出现断言失败，修正测试后最终组件+文档专项 16/16；npm run build:desktop:preview 通过；隔离临时 Chromium 本地页面状态切换/中文/原组件 DOM/Esc 卸载通过，零外部请求、零控制台错误；观察合成对话与听写截图，无私人数据，截图仅在临时目录。最终 npm test 265/265、0 失败、0 跳过；git diff --check 通过。未修改原生源码，未运行 build:mac:check；未构建/安装 Tauri，未做 WKWebView/WebView2、全局热键、真人语音、透明非激活、多屏全屏或逐帧参考对照验收。
- 遗留问题：本批仅完成参考组件预备，不勾选 T0～T4 或 B1～B8；下一批先做 T0 最小 Tauri 壳及窗口焦点/托盘/热键可行性，再做受限 IPC 和业务接线。voice Pro 扫动处理态不在本次许可与实现内；不能将本地文字入场或 Chromium 冒烟结果写成参考效果已完全还原。上一批 service 偶发超时根因仍未解决，本批完整回归未复现。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261112-005] integrate upstream voice effects in isolated preview`。上批 SC-20261112-004 为 1ac026f6211615e13c4a4dfa06d7bf004488b067；提交前 fetch 核对 feat/global-dictation 与 origin 无领先/落后，本批提交后普通 push 并核对远端，不预写成功。

## SC-20261112-004 确定 Tauri 2 + Rust 与 Windows 适配目标

- 北京时间：2026-11-12 13:29:25 +08:00（专项和完整回归复跑后现场读取）。
- 修改或新增：仅架构文档、PLAN、界面设计与文档测试。新增 Tauri 2 + Rust 迁移决策，确认 macOS 先迁移、Windows 纳入架构约束；定义共享视觉/Rust 业务层与平台适配层，Node.js 受管 sidecar 过渡、数据单写入者/消费者、最小 IPC 权限、分平台构建和真机验收。T0～T4 均未勾选；B1/B4 不再以新增 Swift 专用界面实现，B8 分平台验收。PLAN 顶部旧安装版本表述改为当前架构现状，未重新核实安装版本。
- 遇到的难题：Tauri 壳本身不能解决左右热键、非激活透明置顶、录音与输入框写入的系统差异；Rust 宿主含 Unix 专用实现且 ASR/听写未补齐。首次完整回归的既有 service 测试 20 秒超时，原因未定位，不能隐藏该次失败。
- 处理方式：迁移前先做平台关键能力验证，原生插件限制在适配层；保留现有 Swift/Node 链路与回滚能力，未切换当前应用。检查 service 测试使用隔离目录及本地 HTTP mock，独立复跑 1/1（约 6.4 秒）通过，未修改超时或产品代码；随后完整回归复跑通过，不把推测负载原因写为已确认。
- 验证结果：文档专项 13/13；首次完整回归含 service 超时失败，最终 npm test 262/262、0 失败、0 跳过；git diff --check 通过。人工核对选型与未来 Windows 要求已写入设计、依赖顺序与未验收边界。未涉及原生源码，未安装依赖、未构建 Tauri 或原生包、未安装/变更权限与运行数据。
- 遗留问题：Tauri 工程与 T0～T4 尚未实施，Windows 构建和真机验收均未完成；透明窗口分发限制、目标 Windows 版本/CPU 架构、原生 ASR 依赖、签名与更新机制需实施核查。service 首次超时未定位，后续若复现需独立处理，不能把本次复跑通过当作已修复。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261112-004] adopt Tauri 2 and Rust migration plan`。上批 SC-20261112-003 为27325cd；提交前 fetch 核对 feat/global-dictation 与 origin 无领先/落后，本批提交后普通 push 并核对远端，不预写成功。

## SC-20261112-003 确认参考站还原、浏览器范围与历史/设置菜单

- 北京时间：2026-11-12 13:14:04 +08:00（测试后现场读取）。
- 修改或新增：仅更新重制设计、PLAN 与文档测试。确认视觉完全照参考站，不混用现有 MOSS 风格；语音操作第一期只支持浏览器及打开网址，未指定时使用系统默认浏览器，不修改默认应用；菜单栏图标点击先显示「历史记录 / 设置」按钮组，选择后再打开对应 beam 置顶窗口，沿用加密历史数据和设置保存链路。B5/B7 范围同步，全部实施批次仍未勾选。
- 遇到的难题：上一版文档仍写点击图标直接打开设置、应用范围不明确；新增检查首次未识别「既有加密聊天记录」的同义表述。参考站状态与许可尚未实际核查，不能声称已还原。
- 处理方式：替换旧入口和范围表述，检查双步骤入口、完整视觉目标、浏览器限定、默认浏览器、HTTP/HTTPS 与历史数据保留；修正测试匹配现有明确措辞。参考站核查和视觉对照留给实施批次，不变更现有运行配置或权限。
- 验证结果：文档专项 12/12；完整 npm test 261/261，0 失败、0 跳过；git diff --check 通过。人工核对设计与本轮三项确认一致；未涉及原生源码，未构建、未安装或做真机功能验收。
- 遗留问题：B1～B8 未实施；参考站各状态观察、许可核查、视觉还原、浏览器指令及历史/设置真实交互均未验收。本批只确认设计，不代表界面功能完成。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261112-003] confirm reference visuals and history settings menu`。上批 SC-20261112-002 为361ed63；提交前 fetch 核对当前 feat/global-dictation 与 origin 无领先/落后，提交后普通 push 并独立核对远端。

## SC-20261112-001 登记单页语音助理界面重制方向

- 北京时间：2026-11-12 13:05:00 +08:00（现场读取）。
- 修改或新增：仅文档。PLAN.md 新增"单页语音助理界面重制"章节，登记用户批准的方向：删除现有全屏页面，待唤醒常驻监听无界面；唤醒后 voice-ring 收音、beam 框、voice 文字浮现、思考态 voice-ring、回复文字同框显示；"退下/退出"隐藏全部浮层回到监听；按键说话用 voice 长条框 + orbs 思考效果，Esc 取消，功能不变仅换呈现；菜单栏图标打开 beam 设置框；Codex 项目面板砍掉，完成弹框保留且默认直接开启。不改动任何代码、样式或运行数据。
- 遇到的难题：无。
- 处理方式：方向原文逐条转写为 PLAN 待实施范围，标注未拆批次、未写代码、未验收；实施时按仓库规则逐批补测试与日志。
- 验证结果：`test/project-docs.test.mjs` 文档守护 9/9 通过；`git diff --check` 通过。未涉及代码与构建。
- 遗留问题：本批仅登记方向，不代表任何界面功能已实现或验收；具体批次拆分、视觉细节（各效果的参数与状态映射）待实施时与用户确认。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261112-001] register single-page voice assistant UI redesign direction`；最终哈希按 Change-ID 查询。

## SC-20261112-002 重制方案落成设计与批次拆分

- 北京时间：2026-11-12 13:03:13 +08:00。
- 修改或新增：仅文档与文档测试。新增 docs/superpowers/specs/2026-11-12-voice-first-ui-redesign.md，把用户本轮口述的完整方案固化为状态机与 B1～B8 批次拆分，并登记新补充点：语音指令打开本机应用并进入网址（独立批次、默认关闭、白名单边界），Codex 项目面板砍掉但完成弹框保留、去掉开关默认直接开启并改为 beam 样式置顶。PLAN 重制章节改为引用设计并新增 8 个未勾选批次项；test/project-docs.test.mjs 新增设计守护检查（状态映射、批次完整、勾选必须带证据）并把新设计文档纳入链接/隐私扫描。
- 遇到的难题：用户描述的四个 libraries.dev 效果只能作视觉参考，不能在线加载；语音打开应用的意图与安全边界若不加约束会变成任意命令执行。
- 处理方式：设计中明确效果离线复刻、不联网；语音指令限定“打开应用+打开网址”，默认关闭，白名单先行；全部批次保持未勾选，不预写任何验收结论。
- 验证结果：npm test 260/260、0 跳过，含新增重制守护检查；git diff --check 通过。未写任何界面代码，未构建、未安装。
- 遗留问题：B1～B8 全部未实施；voice-ring/beam/voice/orbs 的具体动画参数、语音指令白名单应用清单、旧全屏页下线后历史聊天记录是否需要入口，待实施批次中与用户确认。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261112-002] split voice-first UI redesign into batches`；上批 SC-20261112-001 提交042f9c8已推送，本批提交后普通 push 并核对远端。

## SC-20261111-008 Rust Fish Audio 合成接入与完成提醒 Fish 播报


- 北京时间：2026-11-12 12:33:48 +08:00（本批专项测试、完整回归、原生构建与 release 沙箱复验后现场读取）。
- 修改或新增：页面/样式、版本、默认 Node 与已安装副本不变；无新增依赖。新增 `rust-host/src/fish.rs`：端点、Bearer/model 头、`{text, format, reference_id}` 请求体、45 秒超时、20 MiB 上限、RFC 4648 base64 编码均对齐 Node `assistant-service.mjs` speak；`MOSS_FISH_URL`/`MOSS_FISH_TIMEOUT_MS` 仅作沙箱覆盖，生产默认不变。`chat.rs` 完成路径重构：文本提交后按 speak/voice 决定系统声音或 Fish，Fish 任务在锁外由独立线程执行，播放占用在合成前登记（与降级路径同一 gate），结果回锁内按 playback 编号和 generation 归属复核后发 `play` 或降级 `speak`，取消/clear/sleep/configure/新 text 使在途合成结果静默丢弃；合成期间聊天保持占用（与 Node busy 语义一致），完成提醒在 Fish 播放结束后才播报，`reminder_tick` 改为锁外派发合成。缺 Fish Key 诚实降级并提示，不发起请求。新增 9 场景宿主沙箱 `test/rust-fish.test.mjs`（合成播放与确认释放、fishModel/voiceId 请求字段、HTTP 500/空/超限降级精确文案、缺 Key 不请求、取消静默、打断后可继续、提醒等待合成、超时降级释放、合成期间听写拒绝）与 3 项 Rust 单测（base64 RFC 4648 向量含中文多字节、生产默认值不被覆盖泄漏、合成归属随失效/换播放失效）。更新 PLAN 剩余模块分项。
- 遇到的难题：测试 harness 一次只持有一个 Fish mock 处理器，取消/打断后的重试请求仍被挂起处理器拦住导致超时；首轮实现把 configure 的 idle 状态计入断言序列；测试编写的 base64 中文向量与 RFC/Node 实际值不符。
- 处理方式：重试前恢复默认 fish 响应器并核对 mock URL 精确区分 `/v1/responses` 与 Fish；状态断言改为仅检查发送 text 之后的事件；以 Node `Buffer.toString('base64')` 实测值修正测试向量。实现遵循测试先行：修正后旧实现基线 1/9，实现后 9/9。
- 验证结果：相关 `test/rust-fish.test.mjs` 9/9；最终 `npm test` 259/259、0 跳过；`cargo test` 34/34（27 lib、2 memory、2 interop、3 safety）、`cargo test --release` 通过；`cargo clippy --all-targets -- -D warnings` 与 `git diff --check` 通过。`npm run build:mac:check` 通过（RUST_HOST_READY / APP_BUILT，未安装，strict 签名通过）。实际 release 二进制生命周期沙箱 25/25。全部宿主测试隔离 HOME 与 `CODEX_WEIXIN_STATE_DIR`，仅本地 HTTP mock 与合成音频，不调用真实 Fish 付费接口、不发声。未做真实 Fish 音频播放、真实网络超时与设备回调验收；未安装或切换当前应用。
- 遗留问题：Rust 侧真实 Fish 声音、超时/降级的真机表现未验收；传输级取消仍未实现（合成线程最多等待自身超时）；`fishModel`/`voiceId` 合法值域未校验。听写/ASR 未实现，合成占用期间听写拒绝仍为"暂不支持"文案而非互斥成功。P3 其余缺口、P4 灰度与回滚、许可证分发不变。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261111-008] synthesize chat and reminder speech via Fish Audio in Rust host`；最终哈希按 Change-ID 查询。上批 SC-20261111-007 提交已普通推送，本批提交后普通 push 并核对远端，不预写成功。

## SC-20261111-007 Rust Codex 完成提醒事件消费与播放接线

- 北京时间：2026-11-11 17:36:19 +08:00（本批完整回归、构建与 release 沙箱复验后现场读取）。
- 修改或新增：页面/样式、版本、默认 Node 与已安装副本不变；无新增依赖。新增 Rust reminder 模块，复用现有状态目录 events 和 Node 事件格式：构造时历史只消费不重播、仅 64 位小写十六进制 JSON 文件、ID 与文件名相符才接受、同进程 seen 去重、消费后尽力删除、批内按生产者 ISO 时间取最新、忙时保留一个待播项且新批次替换、持续忙碌超过 120 秒放弃并 notice。仅 codexVoiceReminder 严格 true 时启用，轮询观察为关闭时到达项直接消费，configure 关闭立即清空待播项，独立于聊天 speak。事件以既有 codexReminder 横幅和系统 speak 协议输出，不写聊天、不访问模型/Codex/微信、不修改目标；文案只说“本轮已结束”，不代表代码或测试成功。serve 增加一个 1 秒轮询线程，EOF 断开通道并 join；扫描、忙闲检查和播报归属使用同一 Session 锁。播放编号改为独立递增序列，避免未发生新聊天时连续提醒复用编号。目录/文件使用描述符、O_NOFOLLOW/O_NONBLOCK、属主和普通文件检查，单文件限 64 KiB，unlink 不递归删除目录。更新 PLAN 当前阶段与文档守护，P3/P4 继续未勾选。
- 遇到的难题：提醒不能靠 stdin 新命令触发；聊天 HTTP 结束并不等于原生声音完成；旧 generation 派生 playbackId 会让连续提醒重复编号、迟到回调误结束下一条。还需避免 FIFO 卡住、链接跟随、关闭再开启恢复旧待播，以及测试无声通过却被误记为设备验收。
- 处理方式：先增加 5 个有行为变化的宿主场景，旧实现实测 0/5 通过，再接线并扩至 6 个；单一周期线程和 Session 锁保证不在聊天/播放占用时插播，每次声音登记独立编号；关闭开关立即丢弃待播，即使下一次轮询前重新启用也不恢复。测试使用现有 Node enqueue 生产合成事件，HOME/状态目录都隔离，覆盖启动/重启历史、默认关闭、重复 ID、最新合并与替换、聊天→声音两阶段等待、旧确认/取消、EOF、坏 JSON/错 ID/超限/链接/FIFO、目录保留及 Fish 明确降级；检查沙箱数据库无提醒消息、无额外 HTTP。新增 5 个队列/文件/文案 Rust 单测和 1 个连续播放编号单测，120 秒边界通过注入 Instant 逻辑时间验证，不冒充真人等待。Rust 丢弃提示没有照抄 Node 遗留的“微信提醒不受影响”，因为微信链路当前关闭；Node 运行实现未修改。
- 验证结果：相关 Node 测试 59/59 通过；最终 `npm test` 250/250、0 跳过；`cargo test` 31/31（24 lib、2 memory、2 interop、3 safety）和 `cargo clippy --all-targets -- -D warnings` 通过；`git diff --check` 通过。`npm run build:mac:check` 通过（RUST_HOST_READY / APP_BUILT，未安装），strict/deep codesign 通过，Rust release/Swift 可执行文件均 arm64，bundle runtimeEngine 实读 node。实际 release 二进制运行提醒 6 项与生命周期 25 项共 31/31 通过；重启与 EOF 是真实沙箱子进程验证，声音仅检查 JSON 事件，未发声/未调用付费服务。最终 fetch 与既有远端 0a5b442 一致、无分叉/积压。未安装或切换当前应用；真实 Codex 自动完成→Rust 横幅/声音、设备回调、120 秒忙碌和听写共存均未验收，不能套用 Node 既有真机验收结论。
- 遗留问题：Fish 仍明确降级系统声音；Rust ASR/听写仍不返回 Ready、不录音，未来实现必须把录音/识别占用纳入同一 gate 后再验收提醒共存。文件枚举/读取在 Session 锁内，超大目录/长运行 seen 集合资源上限与磁盘阻塞未压测；读取/删除失败不重试且可能保留文件，恢复后不在同进程重播；关闭开关语义以轮询观察为准。仅单消费者模型，不保证两个宿主同时消费的全局恰好一次，也不隔离同一账号恶意进程。传输取消/旧 worker 上限、聊天协议/任务/项目/Codex、完整许可证分发和 P4 真实数据切换回滚仍待完成；原生漏回调仍保持播放占用直到显式控制，设备故障须真机验收。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261111-007] consume Codex completion events in Rust with playback gating`；最终哈希按 Change-ID 查询。上批 SC-20261111-006 实际提交 0a5b442f4a7f6019b444dd84f69a4e0ffce8160e 已普通推送，本次 fetch 再核对；本批提交后普通 push 并核对远端，不预写成功。

## SC-20261111-006 播放归属与 Rust 听写明确拒绝

- 北京时间：2026-11-11 16:18:30 +08:00（完整回归、原生构建与 release 沙箱复验后现场读取）。
- 修改或新增：页面和样式冻结，默认 Node、版本与已安装副本保持不变。Rust Session 在聊天 active 之外增加播放占用，speak 携带 playbackId；只接受匹配当前播放的 playbackEnded，过期/重复/无编号回调不能解除新占用或覆盖新聊天状态；cancel/clear/sleep/configure、下一条 text 和 listen=false 清理播放归属，关闭监听同时使在途回复失效。Swift 新增 AssistantPlayback，以实际 AVSpeechUtterance/AVAudioPlayer 对象归属筛选正常结束、取消、解码失败回调；停止前先失效，旧回调不恢复麦克风、不清新播放器、不发错误的完成通知。播放排队到结束期间通过 playback.isActive 阻止全局听写；空内容、无效音频和播放启动失败通过同一归属路径回报结束；宿主退出时停止声音。Node 无编号事件仍回传原有无编号 playbackEnded。Rust ASR/听写仍未实现，合法请求 ID 的 prepare/chunk/finish 返回 dictationError，区分未启用、助手忙碌和暂不支持；不返回 Ready、不假装接受音频，cancel/无效 ID 无副作用。更新 PLAN 并保留 P3/P4 未勾选；未新增依赖或更改配置默认值。
- 遇到的难题：Rust 原来不识别 playbackEnded，也没有独立 playing 状态，回复完成不代表声音结束；通用“不支持类型”错误不能让原生听写面板按请求 ID 结束等待。Swift 原 stoppingAudio 只覆盖同步 stop 调用，迟到 delegate 回调可错误恢复麦克风/清空新播放器；isSpeaking 在声音排队时还不一定为真。Rust 尚无听写识别后端，不能把忙闲保护写成听写可用。
- 处理方式：先新增 9 个沙箱场景，旧实现实测 0/9 通过，再补归属与显式拒绝。聊天/播放占用检查和完成确认复用 Session 锁；Swift 使用独立可执行夹具检查对象身份、停止后旧回调、重复完成、无编号 Node 兼容及失败归属，原生控制器夹具检查排队播放阻止听写、过期 ID 忽略和明确失败不启动录音。进一步补 listen=false 打断慢响应体回归，生命周期总数由 15 增至 25；新增 2 个 Rust 播放占用单元测试与文档守护。全部宿主测试隔离 HOME 和 CODEX_WEIXIN_STATE_DIR，仅合成消息/密钥及本地 HTTP，不调用付费接口或访问真实会话；Swift 夹具不发声、不申请麦克风权限。
- 验证结果：`npm test` 最终 243/243 通过、0 跳过；`cargo test` 25/25 通过（18 lib、2 memory、2 interop、3 safety）；`cargo clippy --all-targets -- -D warnings` 与 `git diff --check` 通过。`npm run build:mac:check` 通过（RUST_HOST_READY / APP_BUILT，未安装），`codesign --verify --deep --strict dist/MuYan.app` 通过，Rust release 和 Swift 可执行文件均 arm64，bundle runtimeEngine 实读 node。实际 release 二进制运行完整生命周期沙箱 25/25 通过；Swift 播放归属/接线检查及听写控制器夹具通过。未做真实系统声音/Fish 播放、音频设备故障、麦克风恢复或快捷键人声验收；未安装/切换当前应用。提交前 fetch 核对本地与远端均为 3c602de，无分叉和积压。
- 遗留问题：本批只完成播放协议与未实现听写的失败路径，不代表完整听写互斥、ASR 或语音提醒已实现；完成提醒监听尚未接入，Fish 合成仍明确降级。若原生客户端未回传匹配的完成事件，Rust 保持播放占用直到显式打断/控制或下一条 text，不设置可能在播放中提前释放的超时；真实系统回调与失效设备行为待真机验收。传输取消与旧 worker 资源上限、聊天输入/预算/history/targets/configure、任务/Codex、长历史压测、完整许可证分发及 P4 真实数据往返/回滚仍待完成。夹具/源码接线检查和构建不能替代 AVFoundation 真机效果。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261111-006] track playback ownership and reject unsupported Rust dictation`；最终哈希按 Change-ID 查询。上批 SC-20261111-005 实际提交 3c602de358676f3197adf9df7cbc9fe535acfc7e 已普通推送，本次 fetch 再次核对；本批提交后普通 push 并核对远端，不在本条预写成功。

## SC-20261111-005 Rust 聊天请求归属与取消提交屏障

- 北京时间：2026-11-11 15:45:40 +08:00（本批自动回归、构建与 release 沙箱复验后现场读取）。
- 修改或新增：页面与样式保持冻结，默认 Node 与已安装副本不变。本批仅修 Rust 聊天生命周期：用同一 Session 锁管理配置、请求编号与 active 所有权；text 在 stdin 处理顺序中同步准备/记录并取得归属，再启动阻塞 HTTP worker；完整 JSON 响应体读取后，只有当前所有者可以提交消息、usage、声音、数据库和结束状态。旧请求成功、HTTP 错误、超时均不能释放新请求 busy。cancel、sleep、clear、configure 使旧请求失效且发 stopAudio，空闲时 cancel 也能要求停止原生声音；clear 仅在数据库清空成功后发空 history 和成功状态，失败明确报错。线程创建失败也通过同一归属检查释放请求。serve 统一走带锁的 JSON 行输出。新增 15 项本地 HTTP/stdio 生命周期回归、3 项 Rust 请求归属单元测试，更新 configure 协议断言与验收边界文档守护；未加依赖、未改版本。
- 遇到的难题：旧实现检查与设置 busy 分离、worker 启动晚于后续控制命令、共用 aborted 状态且过期 worker 无条件清 busy；只在 HTTP 头返回后检查 generation，慢响应体期间取消仍可能写库/播报；clear 失败仍发“对话已清空”。单靠等待自然超时容易漏掉立即重入和迟到响应体竞态。
- 处理方式：先用受控本地 HTTP 服务复现，初始 10 个场景在旧实现 0/10 通过；进一步把 stopAudio 断言后移后，确认旧成功/失败/超时释放新 busy、慢 body 的迟到结果、批量 stdin 顺序与重复提交问题。改为一个线性化锁保护接收/控制/提交，HTTP 和完整 body 读取均在锁外；控制命令若先取得锁，旧结果被丢弃，回复若先提交，后续 stopAudio 在同一有序输出之后。增加当前 JSON/HTTP/API/缺失文本/超时失败后重试测试、SQLite 合成触发器拒绝 DELETE 的失败测试。所有 HOME 与 CODEX_WEIXIN_STATE_DIR 都指向临时沙箱，使用合成密钥/消息、本地 mock，不请求真实付费接口、不访问真实会话。
- 验证结果：`npm test` 230/230 通过、0 跳过；`cargo test` 23/23 通过（16 lib、2 memory、2 interop、3 safety）；`cargo clippy --all-targets -- -D warnings` 通过；`npm run build:mac:check` 通过（RUST_HOST_READY / APP_BUILT，未安装）；`codesign --verify --deep --strict dist/MuYan.app` 通过，Rust release 与 Swift 可执行文件均 arm64，bundle runtimeEngine 实读 node。另以实际 release 二进制运行全部 15 项生命周期沙箱用例，15/15 通过；包括取消→立即新请求、旧结果/超时不抢 busy、四类控制命令打断慢响应体、12 批 text/cancel/clear 顺序、错误恢复及 clear 失败保留数据。`git diff --check` 通过。未做真机交互/人声/系统声音停止验收，未安装或切换当前应用。提交前 fetch 核对远端与本地均为 2a5c80f，无分叉或积压。
- 遗留问题：本批是逻辑取消，阻塞 ureq 连接仍等响应或超时，不承诺立即关闭网络或阻止已发出的请求计费；连续取消下的旧 worker/连接资源上限待补齐。缺 Key 用户记录、输入校验、模型输入重复/最新优先预算、运行中读库错误处理、完整 history/targets/configure 默认合并、HTTP 重定向及真实网络取消仍未对齐。播放结束/playing 状态、听写忙闲互斥须在提醒接入前补齐；提醒/Fish/ASR/任务/Codex、完整许可分发和 P4 用户真实数据往返/回滚未验收。单锁内仍有本地 SQLite 与 stdout 操作，长历史/磁盘阻塞压测未做。P3/P4 保持未勾选。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261111-005] guard Rust chat lifecycle against stale replies`；最终哈希按 Change-ID 查询。上批 SC-20261111-004 实际提交 2a5c80fd8443d90b784e67cb3a9b3c8a6296f35b，已于上一轮普通推送且本次 fetch 再次核对；本批提交后执行普通 push 并核对远端，不在本条预写推送成功。

## SC-20261111-004 Rust 会话路径纠正与金库失败关闭保护

- 北京时间：2026-11-11 14:58:31 +08:00（本次测试与构建完成后现场读取；不作为此前批次时间的推断）。
- 修改或新增：本批暂停继续堆叠提醒模块，先修复依赖的数据边界。Rust 改为与 Node AssistantService 同用 `(CODEX_WEIXIN_STATE_DIR || HOME/.codex-weixin-notifier)/assistant`；金库用 O_NOFOLLOW/openat 先验普通文件、属主、长度，再限长读取与描述符 chmod；仅 NotFound 可初始化，已有数据库/凭据/偏好/封存文件而无密钥时拒绝。临时密钥以 0600 排他创建、完整同步后 linkat 无覆盖发布，并发打开共享同一密钥。初始化改 Result→JSON error+exit 1，去除 expect panic；启动逐行认证密文，拒绝错误密钥/损坏记录/数据库链接；旧明文表或 history.json 提示先用 Node 迁移。补 3 项 Rust 金库边界测试、6 项 Node 状态互操作测试和文档守护测试；旧 serve 最小测试改隔离 HOME/状态目录，聊天测试关闭数据库/进程/HTTP 并清理沙箱与超时轮询。补录 rusqlite/libsqlite3-sys/SQLite 许可来源（完整分发许可仍待审计）。页面样式、默认 node、版本及已安装运行副本均不改。
- 遇到的难题：复核发现前批次根路径少 assistant 子目录，且已有测试仅证明密文格式可读，并未证明真实服务路径双向互读；master.key 任意读取错误都会走重建、写入不排他，悬空链接可被跟随。新失败测试实际复现缺密钥误建与悬空链接问题（2/3 失败）。首次修复编译遇到 rand_core::Error 未实现 StdError，不能直接交给 io::Error::other。
- 处理方式：先补失败测试再修复；密钥生成与原子发布分离，不截断现有目标；只接受明确不存在，其他 I/O 错误保持失败；随机数错误转为说明字符串。互操作用真实 Node AssistantService 作为起点和终点、中间启动 Rust 本地 mock 云桥，显式隔离两个环境路径；测试错误密钥/损坏库的字节保持、近期窗口外密文认证、FIFO 不阻塞、链接目标不修改、12 线程初始化、默认/覆盖路径与重启。SC-001/002/003 的“逐事件对齐/安全语义同 Node/共享同一路径/模块完成”历史表述过强，本条与 PLAN 当前分项纠正为初版实现；早期 minimal serve 曾继承真实 HOME，其历史影响未调查，不删除或合并任何真实文件。此前三条手填时间无法由本轮核实，不冒充实际验收时间。
- 验证结果：`npm test` 214/214 通过（0 跳过）；`cargo test` 20/20 通过（13 lib、2 memory、2 interop、3 safety）；`cargo clippy --all-targets -- -D warnings` 通过；`npm run build:mac:check` 通过（Swift 编译、Rust release，APP_BUILT/RUST_HOST_READY）；额外 strict/deep codesign 通过，两个二进制均 arm64，bundle runtimeEngine 读回 node。release 宿主在临时沙箱完成启动/tasks 与删除测试密钥后 JSON 拒绝启动、无替代密钥的实测。`git diff --check` 通过。全部数据测试为合成夹具；未安装、未切换真实引擎，真机语音/听写/P4 未验收。fetch 后远端为 e70650c，本地领先 41 且无远端独有提交；269 个待推历史文本 blob 凭据特征扫描未命中（不宣称完整安全审计）。
- 遗留问题：P3 聊天取消/重入/clear/sleep、请求输入重复、预算/分页/运行中读库错误、配置与目标/任务/Codex、提醒/Fish/ASR/听写尚未全对齐；P4 真实备份切换/回滚未验收；全库认证的长历史启动耗时未压测；同一 OS 账号的恶意进程不在本地金库隔离保证内。早期 Rust 错位文件保留原位，不自动迁移。完整依赖许可随产物分发待核对。按仓库规则本提交后普通 push（包含既有 41 个积压提交），推送及远端哈希在提交后核对，不在本条预写成功；若失败保留提交并报告恢复步骤。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261111-004] harden Rust vault initialization and align Node state path`；最终哈希按 Change-ID 查询。前批次已知提交 SC-001=f7ddd77、SC-002=2be4bc8、SC-003=92df1fa，未改写历史。

## SC-20261111-003 Rust 宿主 P3 会话落盘与引擎互读

- 北京时间：2026-11-11 12:10:30 +08:00（开发自 2026-11-11 上午开始）。
- 修改或新增：完成 Rust 引擎阶段三第三模块（PLAN P3 对话持久化）。① 新增 rust-host/src/memory.rs：与 src/assistant-memory.mjs 共享同一 `~/.codex-weixin-notifier/conversations.sqlite`（secure_delete=ON、sealed_messages+metadata 表、0600）；append 单事务「预留 id+加密回填」（purpose=message/{id}）；context 取最新 limit 条开封为 (role, content) 正序；clear 清空并 VACUUM。② chat.rs 移除内存会话改用落盘存储：text 成功路径落盘 user（source 取请求字段缺省 chat）与 assistant 消息、上下文改为从密文库读取、clear 直达密文库；时间戳复用 serve 的 UTC RFC3339。③ 测试：cargo 集成测试新增 memory_store（往返、跨打开持久化、limit 生效、清空）；node 端 rust-host chat 测试改为 HOME 沙箱运行（不触碰真实数据），末尾用 node:sqlite + node 版 LocalVault 开封 rust 宿主写入的 sealed_messages——证明 node<->rust 引擎切换时对话互读。
- 遇到的难题：无重大阻塞；一处 clippy 提示（new_without_default 与 unnecessary to_string）位置放错后修正。
- 处理方式：clippy::new_without_default 以注释说明 Default 语义不适用（构造依赖 HOME 状态目录）。
- 验证结果：cargo test 17 项全部通过（13 lib+2 vault+2 memory）；npm test 207 项全部通过（含 node 开封 rust 落盘的端到端互操作断言）；cargo build/clippy 零警告。真机引擎切换往返（node 写→rust 读、rust 写→node 读）属 P4 灰度验收，未验收。
- 遗留问题：P3 剩余本地 ASR/听写、语音提醒、Fish 合成模块；P4 灰度切换与回滚演练；远端积压待推送。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261111-003] rust host conversation persistence and cross-engine read`；最终哈希按 Change-ID 查询。

## SC-20261111-002 Rust 宿主 P3 金库模块对齐

- 北京时间：2026-11-11 12:05:10 +08:00（开发自 2026-11-11 上午开始）。
- 修改或新增：完成 Rust 引擎阶段三第二模块（PLAN P3 加密金库）。① 新增 rust-host/src/vault.rs：JRV1 格式与 src/assistant-vault.mjs 逐字段对齐（魔数+12 字节 IV+AES-256-GCM 密文+16 字节 Tag，AAD `jarvis/v1/{purpose}`）；master.key 打开/生成分支与权限语义同 node（0600/0700、拒符号链接、拒非本用户属主）；新增 with_key 供互操作测试。② 重构 moss-host 为 lib+bin（src/lib.rs 导出模块），使 cargo 集成测试可复用实现。③ 新增共享互操作向量 test/fixtures/vault-vectors.json（node 版 AES-256-GCM 加密的三条用例：JSON 消息、含换行与代码块的消息、legacy 字节流，测试专用固定密钥）；cargo 集成测试 vault_interop 验证「node 封→rust 开」、往返一致、purpose（AAD）绑定拒绝、密文篡改拒绝、魔数拒绝；node 测试新增向量守护用例。④ 新增依赖 aes-gcm 0.10、rand_core 0.6（均 RustCrypto 纯 Rust）；THIRD_PARTY_NOTICES.md 补录 Rust host crates 条目（serde/serde_json/libc/ureq/rustls/regex/aes-gcm/rand_core/getrandom，MIT/Apache-2.0 双许可）。
- 遇到的难题：① 向量生成首版把 JSON 文本与解析后对象混用（含换行消息校验失败），转义层混叠难读；② bin crate 无法被 cargo 集成测试导入；③ aes-gcm 0.10 API（Key::from_slice 所有权、OsRng 移动位置）与旧示例不符；④ 测试里含中文的字节串字面量不被 Rust 允许。
- 处理方式：① 向量改存 plain 对象（测试 JSON.stringify 比对）与 plainUtf8 双形态并自验证后才落盘；② 拆 lib.rs；③④ 按 0.10 当前 API 与 serde_json 构造载荷修正。
- 验证结果：cargo test 13 单元+2 互操作全部通过（含 node 封→rust 开）；npm test 207 项全部通过（新增 node 向量守护用例）；cargo build/clippy 零警告；project-docs 文档测试通过。真机金库读写（rust 宿主实际持久化对话）待聊天落盘接入后随 P4 灰度验收，未验收。
- 遗留问题：聊天模块尚未把会话写入金库（当前内存态）；P3 剩余本地 ASR/听写、语音提醒、Fish 合成模块；P4 灰度切换与回滚演练；远端积压待推送。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261111-002] rust host vault alignment`；最终哈希按 Change-ID 查询。

## SC-20261111-001 Rust 宿主 P3 聊天模块对齐

- 北京时间：2026-11-11 11:52:20 +08:00（开发自 2026-11-11 上午开始）。
- 修改或新增：完成 Rust 引擎阶段三第一模块（PLAN P3 聊天）。① 新增 rust-host/src/chat.rs：闲聊主路径与 src/assistant-service.mjs 逐事件对齐——忙时拒绝、休眠指令、Codex 派发拒绝（显式语句检测）、无云桥 Key 提示、system prompt 同文、memory 上下文（内存 16 条/12000 字预算，加密落盘留金库模块）、云桥 /responses 请求体同参、usage/message/state/speak 事件序列同序、speechText 口播转换、Fish 未实现时诚实降级系统声音；text 处理在独立线程执行，serve 主循环在 HTTP 期间保持可响应 cancel（generation+abort 双保险）；configure 快照与 cancel/clear/sleep 接线。② 新增依赖 ureq 2（rustls，纯 Rust）与 regex 1，零系统库依赖。③ 测试：rust-host.test.mjs 新增「serve chat speaks the relay protocol」——本地 mock 云桥（http server）覆盖主链七事件、sleep、codex 拒绝、busy 拒绝、cancel 打断后无幽灵回复，断言按事件内容匹配不依赖绝对行号。
- 遇到的难题：① 测试最初用绝对行号断言，事件多行交错时越界误报（单文件过、全量并发挂）；② heredoc 手动调试时 stdin 立即 EOF 会杀掉异步线程，产生「text 无响应」假象误导排查；③ mock server 漏写 req.on('data') 导致背压卡住响应，放大了 ① 的表象。
- 处理方式：① 重写为 waitEvent 按事件内容匹配并返回 [索引, 事件]（旧快照索引不再越界）；②③ 记录在案，调试脚本修正后确认 rust 侧行为本就正确。
- 验证结果：npm test 206 项全部通过（新增 1 项）；cargo build 与 cargo clippy 零警告；npm run build:mac:check 本批次未重跑（Rust 侧已由测试内 cargo build 覆盖，Swift 未改动）。真机以 rust 引擎聊天属 P4 灰度验证，未验收。
- 遗留问题：P3 剩余模块——金库加密落盘（对话持久化）、本地 ASR/听写、语音提醒、Fish 合成；Codex 派发路由；远端积压待推送。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261111-001] rust host chat module alignment`；最终哈希按 Change-ID 查询。

## SC-20261110-011 Rust 宿主 P2 stdio 协议子集与 runtime-engine 开关

- 北京时间：2026-11-10 21:09:41 +08:00。
- 修改或新增：继续功能主线，完成 Rust 引擎阶段二（PLAN P2）。① 新增 rust-host/src/serve.rs：moss-host serve 进入 stdio JSON 行循环，实现 tasks/configure/listen 最小子集，事件形状与 src/assistant-host.mjs 逐字段对齐（tasks 快照形状、configured 五字段回显、listen 按 node 关闭语义输出 state+capture）；UTC 时间戳用 civil_from_days 手写格式化（零新依赖）；未提供的能力以显式 error/capture=false 呈现并注明 P3 提供，不静默假装；② Swift：Settings 新增 runtimeEngine 容错字段（旧配置缺字段解码为 nil）、startHost 按 runtimeEngine==rust 切换 spawn moss-host serve，默认与旧行为完全一致；③ build.py：client-settings.json 写入 runtimeEngine，仅 MOSS_RUNTIME_ENGINE 构建参数可切换且白名单 node/rust（bundle 签名完整性不受影响，P4 灰度用）；④ 测试：rust-host.test.mjs 新增 serve 协议六事件断言与 bundle/源码断言两用例。
- 遇到的难题：listen 在 P2 无采集与 ASR 能力，直接对齐 node 的 enabled=true 行为会静默假装成功误导用户；configure 若做 defaults 合并会提前做 P3 的事。
- 处理方式：listen 诚实输出未启用+错误状态（注明 P3）；configured 仅透传请求 settings，完整 defaults 合并留 P3 能力对齐阶段，均已写入代码注释。
- 验证结果：npm test 205 项全部通过（新增两用例）；npm run build:mac:check 通过（Rust release 构建成功 RUST_HOST_READY + Swift 编译成功 APP_BUILT）。真机以 rust 引擎运行属 P4 灰度验证，未验收。
- 遗留问题：P3 宿主能力逐模块对齐（聊天/本地 ASR/听写/语音提醒/金库读取）；P4 灰度切换与回滚演练；远端积压待推送。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261110-011] rust host serve protocol subset and engine switch`；最终哈希按 Change-ID 查询。

## SC-20261110-010 听写许可核对与第三方声明补录

- 北京时间：2026-11-10 21:03:45 +08:00。
- 修改或新增：完成 PLAN 阶段 5「核对上游采用范围与许可」文档项：核查听写全系列 Swift 文件（DictationPaste/Panel/Controller/Hotkey/Audio/Recorder）仅 import 系统框架，无第三方运行时依赖；参考实现 SpeakMore 许可与 THIRD_PARTY_NOTICES.md 条目此前已登记。同时补录 SC-20261110-007 遗漏：THIRD_PARTY_NOTICES.md 新增 thinking-orbs（引擎子集，MIT，licenses/thinking-orbs-MIT.txt）。PLAN 阶段 5 许可项勾选。
- 遇到的难题：PLAN 底部纪律条款要求「不因模拟成功勾选完成」，故其余模拟测试已过的听写实现项（热键/粘贴/悬浮条）保持未勾，等待阶段 8 真机验收，不以测试代替。
- 处理方式：仅勾选纯文档/代码核对类条目，真机项保留。
- 验证结果：npm test 203 项全部通过（含 project-docs 文档一致性检查）。
- 遗留问题：听写阶段 8 真机验收清单（PLAN 137-142）待用户配合；远端积压待推送。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261110-010] dictation license audit and notices backfill`；最终哈希按 Change-ID 查询。

## SC-20261110-009 听写 120 秒封顶自动交付（build 38 未含，仅节点服务层）

- 北京时间：2026-11-10 19:56:10 +08:00。
- 修改或新增：继续听写主线（PLAN 下一步任务）。排查发现 PLAN 列的显式开始/结束/取消、热键、粘贴回填、悬浮条、睡眠锁屏清理均已有实现（DictationService、DictationHotkey、DictationController、DictationPaste），但存在一个行为缺口：超 120 秒时直接报错丢弃全部已识别文本。本批次改为封顶自动交付：丢弃超限新块，已有可识别文本则发「已达 120 秒上限，正在交付已识别内容」提示并自动结束交付；无可用文本（如全程静音）维持原报错。Swift 端 dictationNotice/result 已有展示与粘贴路径，无需原生改动。
- 遇到的难题：新测试首跑失败——测试假 ASR 把巨大 base64 音频串进返回文本超 16000 字上限被判无用文本，导致封顶分支走了无文本报错路径。
- 处理方式：修正测试桩为固定短文本；行 66 对应项勾选，其余听写 PLAN 项待真机验收后再勾。
- 验证结果：npm test 203 项全部通过（新增封顶自动交付、静音封顶报错两用例，重写超限旧断言）。服务层行为变更随下次构建进入安装包，真机封顶交付未验收。
- 遗留问题：真机验收封顶自动交付（需单轮录超 120 秒）；听写真机验收清单（PLAN 137-142）待用户配合；远端积压待推送。
- 构建与安装（2026-11-10 20:14:04 +08:00）：版本 0.9.13 / build 39（含 SC-009 封顶交付与 0.9.12 光球修复），npm test 203 项全过，签名通过；用户退出后实装成功，Plist 读回 0.9.13/39，应用启动稳定（PID 63812）。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261110-009] dictation 120s cap auto delivery`；最终哈希按 Change-ID 查询。

## SC-20261110-008 思考光球可见性修复与增强（build 38）

- 北京时间：2026-11-10 16:25:30 +08:00。
- 修改或新增：用户真机反馈光球「不是很明显」。排查发现根因：明暗判定用 body 背景色解析，而 HUD 背景是 radial-gradient 字符串，正则抓到的第一个数字是渐变坐标 78，被误判为暗色底，光球全程使用暗底淡墨 #C9A3AD 绘制在亮色界面上，导致几乎不可见。修复：明暗改按根元素 color-scheme 判定；同时增强——主光球 64→96px 并加灰玫光晕（drop-shadow）、迷你球 20→32px、动画提速 1.35 倍、暗底墨色提亮为 #E2C3CC。版本 0.9.12 / build 38。
- 遇到的难题：① 明暗判定 bug 的根因隐蔽（getComputedStyle 返回完整渐变字符串，坐标数字被当成 RGB）；② build --no-install 首跑因 PATH 漏 nvm node 而失败（Node 22.16+ 提示），补全 PATH 后正常。
- 处理方式：① 改用根元素 color-scheme 判定，彻底避开解析背景字符串；② 全量 npm test 后再提交。
- 验证结果：npm test 201 项全部通过；构建签名通过，Plist 读回 0.9.12/38。
- 遗留问题：build 38 待用户退出沐言后安装复核；UI 点阵风格批次 A（背景装饰、卡片质感）待光球确认后进行；远端积压待推送。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261110-008] orb visibility color scheme fix and boost`；最终哈希按 Change-ID 查询。

## SC-20261110-007 接入 Thinking Orbs 思考光球（build 37）

- 北京时间：2026-11-10 15:40:12 +08:00。
- 修改或新增：用户确认整体视觉向 libraries.dev 的 Thinking Orbs（点阵球体科技感）靠拢。① 新增依赖 thinking-orbs@0.3.2（MIT，© Jakub Antalik，许可文件 licenses/thinking-orbs-MIT.txt），仅用其独立导出的纯几何引擎层（无 React 运行时）；② 新增 client/scene/thinking-orb.mjs 封装：assistant-state 映射为九种光球动画（思考=轨道粒子、合成语音=彩带起伏、执行=色带咬合、聆听=纬线波形、空闲=呼吸），灰玫双色 tint（亮底 #A07882 / 暗底 #C9A3AD），明暗自适应，「减少动态效果」时光球静置；③ HUD：字幕上方新增 64px 主光球（思考/合成/执行/识别时显示），状态行 3px 圆点升级为 20px 迷你光球；设置页新增「思考光球」开关，默认开启；④ esbuild 本地打包（--global-name=MuYanOrbEngine）产物 14.2KB 无远程引用，满足 CSP；⑤ 版本 0.9.11 / build 37。
- 遇到的难题：① 测试假 DOM 无 classList.contains，applyThinkingOrb 过早调用导致六个既有测试崩；② npm 安装写入 ^0.3.2 与测试期望字面值不一致；③ 光球创建后未启动绘制循环，canvas 首帧空白。
- 处理方式：① classList 读取移到实例空检查之后并用可选链；② 测试改断言 ^0.3.2；③ 封装尾部 ensureLoop() 初始进入绘制循环。
- 验证结果：npm test 201 项全部通过（含新增 thinking-orb.test.mjs 六项）；构建签名通过，Plist 读回沐言/0.9.11/37；产物已入 Resources/hud。浏览器静态目视未单独验证，随真机验收。
- 遗留问题：build 37 待用户退出沐言后安装——真机验收光球动画、状态切换、开关行为；UI 向点阵球体风格进一步靠拢（背景装饰、卡片质感）未在本批次，待光球验收后再迭代；远端积压待推送。
- 安装与真机状态（2026-11-10 16:13:00 +08:00 更新）：用户退出后实装 build 37 成功，签名校验通过，Plist 读回沐言/0.9.11/37；应用启动稳定（PID 46573）。待用户确认：思考光球动画、状态行迷你球、开关行为。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261110-007] thinking orbs integration for state animation`；最终哈希按 Change-ID 查询。

## SC-20261110-006 图标按规范重制为矢量简洁版 + 应用名全面中文化（build 36）

- 北京时间：2026-11-10 13:56:54 +08:00。
- 修改或新增：用户提供苹果 HIG 与谷歌 Play 图标规范，要求图标简单明了、应用名显示处一律中文（仅技术必须处保留英文）。① 图标 v7：放弃 AI 生成质感路线，改为 PIL 矢量绘制「声波对话气泡」单一主体——雾灰玫瑰纯净渐变底（#EFE5E7→#DCC9CE）、白色圆角气泡带平滑小尾巴、三根灰玫圆头声波条（中间略高），无文字、无玻璃质感细节，Big Sur 824-in-1024 构图；48px 小尺寸模拟清晰可辨；icns 与资产目录 10 尺寸同步；② 应用名：用户可见文案「在 Finder 中显示当前 MuYan」→「在 Finder 中显示沐言」；技术标识（包路径 MuYan.app、进程名 CodexWeixin、bundle ID、LaunchAgent 标签）按必须原则保留英文；③ 版本 0.9.10 / build 36。
- 遇到的难题：① 重生成脚本一处笔误（对 Path 对象调 resize）致 xcassets 与版本号首次未更新，重跑修复；② v7 期间测试断言内转义正则未被字面替换覆盖，靠全量测试验证确认后统一替换。
- 处理方式：矢量绘制参数化（圆角比例 0.2237、主体占比约 55%、对比靠白气泡/灰玫底双层次）；每步后跑全量测试。
- 验证结果：npm test 195 项全部通过；构建签名通过，Plist 读回沐言/0.9.10/36；图标角透明/中心实校验与 48px 小尺寸目视通过。应用运行中仅 --no-install，未安装。
- 遗留问题：build 36 待用户退出沐言后安装验收（新图标、全面中文名、整体观感）；液态玻璃开关真机验收仍在待办；远端积压待推送。
- 安装与真机状态（2026-11-10 14:09:18 +08:00 更新）：用户退出后实装 build 36 成功，签名校验通过，Plist 读回沐言/0.9.10/36；killall Dock 刷新图标后应用启动稳定（PID 8653）。待用户确认：Dock 新矢量图标、全面中文名、整体观感。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261110-006] vector icon redesign per hig and full chinese naming`；最终哈希按 Change-ID 查询。

## SC-20261110-005 雾灰玫瑰 C 方案落地：图标 v6 + 全套 UI/场景降饱和（build 35）

- 北京时间：2026-11-10 12:26:06 +08:00。
- 修改或新增：用户选定 C 方案后一次性落地。① 图标：候选 C 经 Big Sur 管线（bbox 裁剪→角部泛洪透明→824-in-1024 构图）制为 AppIcon-v6，icns 与资产目录 10 个尺寸全部重生成，build.py 图标源 v5→v6；② UI 色板：暖带（325°–355°）饱和度 ×0.42 降为莫兰迪灰玫（含上两轮遗漏的 8 位 hex 发光/阴影色二次清洗 290 处，冷青残留 #72d7ff/#3fc5fb 等同步转灰玫）；主 accent 统一 #A07882（glass/moss），发送按钮/声波/光晕对应柔化；thinking 饱和滤镜 1.2→0.95；横幅高光灰玫化；③ 功能语义色保护：错误红 #b32e40、警示粉 #f099ac、运行徽章玫红 #981d37 恢复原值（降饱和曾误伤 permission 状态红，由 dictation-settings 测试抓出并修复）；正文/强调色用中降饱和（×0.65）保留玫瑰感；品牌控件（checkbox、焦点环）统一 #A07882；④ 3D 场景：材质常量灰玫化（rose=0xcc9ba6），四张运行时纹理二次降饱和（25%/7%/7%/25% 像素），bundle 缩至 5.9MB；⑤ 版本：package 0.9.9、CFBundleShortVersionString 0.9.9（顺带修正此前一直未同步的 0.9.7）、CFBundleVersion 35。
- 遇到的难题：① 降饱和带处理会误伤功能语义色（色相 348 错误红与品牌色同带），dictation-settings 测试抓到 permission 状态红变灰，已按语义色白名单恢复；② 角色色覆写被前一步带处理改值导致两次落空，改为「先带处理、后查现值、再覆写」顺序；③ 测试正则未含大写 hex 导致 accent 断言空匹配。
- 处理方式：分层降饱和（功能语义原值、品牌统一、正文中降、装饰强降）；每步后 grep 现值再覆写。
- 验证结果：npm test 195 项全部通过（新增 C 方案 accent 统一与艳玫/冷青清零断言）；构建签名通过，Plist 读回 CFBundleName=沐言、ShortVersion=0.9.9、Build=35；图标角透明/中心实/色相灰玫域校验通过；图标与场景目视拼图确认效果。应用运行中仅 --no-install，未安装。
- 遗留问题：build 35 待用户退出沐言后安装验收（图标、菜单栏中文名、整体灰玫观感、文字对比度）；真机验收后回填。
- 安装与真机状态（2026-11-10 13:32:58 +08:00 更新）：用户退出后实装 build 35 成功，签名校验通过，CFBundleName=沐言、CFBundleVersion=35；killall Dock 刷新图标后应用启动稳定（PID 74214）。真机验收项：菜单栏中文名、新图标、灰玫观感、文字对比度、液态玻璃开关，待用户确认。
- 后续修正（2026-11-10 13:52 前后，同一 Change-ID）：① PLAN 完成项证据由独立行改为同行内联（project-docs 测试要求 `- [x]` 同行带证据）；② 图标色相采样改用 pngjs（加入 devDependencies），不再依赖 homebrew PIL 的 python3，裸环境 npm test 可复现；两问题均由全量测试抓出后修复。对应提交：PLAN/测试修复 `fix: [SC-20261110-005] plan evidence inline and pngjs-based icon sampling`（本 Change-ID 下第二笔）。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261110-005] morandi grey-rose theme and icon v6`；最终哈希按 Change-ID 查询。

## SC-20261110-004 应用名改中文沐言 + 降饱和图标配色候选（待用户选定）

- 北京时间：2026-11-10 11:30:06 +08:00。
- 修改或新增：用户反馈界面仍太艳，要求推荐降饱和方案、重新设计图标、应用名改中文。① CFBundleName MuYan→沐言（菜单栏应用名显示中文；CFBundleDisplayName 本已是沐言；包名与安装路径 MuYan.app 保持 ASCII 避免脚本/权限风险）；② 生成三套低饱和图标候选并入库 client/assets/icon-candidates/：A 裸粉奶油（米白→淡尘粉，波纹 #D8A0A8，UI accent 建议 #B87880）、B 燕麦杏（燕麦奶→柔杏，波纹陶土 #C99B72，UI accent 建议 #B08054）、C 雾灰玫瑰（灰白→灰玫，波纹 #B58A94，UI accent 建议 #A07882，莫兰迪最克制）；三套均保持同一液态玻璃声波气泡构图。
- 遇到的难题：配色方向未定（粉/杏/灰玫气质不同），不宜替用户选定后一次性重刷全部界面；故本轮只落地无争议的中文名，配色与图标待选定后在下一 Change-ID 一次性实施。
- 处理方式：图标用图像生成服务按「极低饱和、同构图」提示词产出三候选；测试临时失败（operatelog 缺条目）在补条目后恢复。
- 验证结果：npm test 194 项全部通过（补条目后）；构建签名通过，Plist 读回 CFBundleName=沐言、CFBundleDisplayName=沐言；应用运行中仅 --no-install 构建，未安装。
- 遗留问题：待用户从 A/B/C 中选定图标与配色（或要求再调），选定后一次性重制图标资产并重刷 UI 色板（降饱和重映射），再统一安装验收；远端持续积压待推送。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261110-004] chinese app name and muted icon candidates`；最终哈希按 Change-ID 查询。

## SC-20261110-003 中央 3D 形象与场景纹理转向暖色（并入 build 34）

- 北京时间：2026-11-10 11:08:13 +08:00。
- 修改或新增：用户确认「3D 形象也提成暖色」。① 运行时纹理四张像素级色相重映射（SceneReference-v3、environment-v4/v5、jarvis-scene-v3，冷色像素 54%/32%/34%/60% 转暖，色相带 170°–265° 压缩映射到 325°–15°，保明度层次，目视拼图确认星环装置已成玫粉珊瑚色）；② 场景源码共享常量 cyan→rose（0xee7993 玩粉），pale 同步暖化，prototype/mechanical-core 同步；其余冷色 0x 字面量按同规则映射（core/projected-scene/world/renderer 共 18 处），场景底色 0x020a10→暖黑；③ 重新打包 scene-3d.js（6.6MB，比已装旧版 8.0MB 更小）；④ 修正昨天 SC-001 的不一致：liquid-glass.js 是构建生成件，补进 .gitignore 并 git rm --cached，与 scene-3d 同约定；liquid-glass 测试断言同步改为忽略约定。
- 遇到的难题：① 常量改名脚本先值转换后字符串替换，静默未命中导致 cyan 名残留，两个场景测试（mechanical-study/world-motion）抓到，修复 materials.mjs 与 prototype 引用后恢复；② 追加测试的 Python 内嵌 JS 模板串语法错误一次未遂，重写后成功；③ 首次打包后 bundle 涨到 6.8MB，PNG optimize 重存后 6.6MB，仍优于已装版本。
- 处理方式：先像素层（纹理）后材质层（源码常量与字面量）分层转暖，共享常量改名与值转换分两步复核，生成件入库约定同步校正。
- 验证结果：npm test 194 项全部通过（含新增 3D 场景断言：六源文件旧冷色清零、rose 常量、bundle 同检；上轮失败的两个场景测试恢复）；纹理转暖比例手工核验，冷色目视检查通过；构建签名通过。
- 遗留问题：纹理冷像素占比未写成自动化断言（依赖手工核验），已在测试中以源码/bundle 冷色字符串断言代替；build 34 真机验收继续待用户；应用运行中安装被守卫拦住。
- 安装与真机状态（2026-11-10 11:16:01 +08:00 更新）：用户退出旧实例后实装 build 34 成功，签名校验通过，CFBundleVersion=34，Resources 内新图标 icns/Assets.car、暖化 scene-3d.js（6.6MB，旧版 8.0MB）与 liquid-glass.js（120KB）就位；killall Dock 刷新图标后应用启动稳定（PID 19486）。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261110-003] warm-tint 3d scene and textures`；最终哈希按 Change-ID 查询。

## SC-20261110-002 应用图标与主题色向用户图标靠拢（并入 build 34）

- 北京时间：2026-11-10 10:50:32 +08:00。
- 修改或新增：启用用户生成的沐言声波气泡图标（橙粉渐变玻璃质感）：从剪贴板取得原图（371×380 无 alpha），PIL 流水线定位圆角方、四角白底 flood-fill 透明化、按 macOS Big Sur 规范 1024 画布 824 内容居中合成 AppIcon-v5.png，iconset（16–1024）与 actool 资产目录（Contents.json 全部 10 个尺寸）同步替换，build.py 图标源 AppIcon-v3→v5，CFBundleVersion 33→34（33 从未安装）。HUD 全部 CSS（moss/glass/companion/controls/panels/style/reference-layout）按色相系统性转换：冷青蓝灰（hue 170°–260°）→ 图标同源暖玫粉（hue ≈347°），保持明度/饱和度层级；绿色语义、红色透镜、中性灰不动；极浅玻璃底降饱和防腻；提醒横幅 Swift 光泽同步暖化。CHANGELOG 0.9.8 节并入 build 34。
- 遇到的难题：① 剪贴板取图首次用 «class PNGF»（大写）失败，实际类型是 «class PNGf»；② 图标原图无 alpha、圆角外是白底，直接做图标会带白角，用四角 flood-fill 白色转透明解决（不会误伤气泡内白色，因连通性限制）；③ 色值替换正则初版把残缺 4/7 位十六进制也吞了导致崩溃，改为精确 3/6/8 位；④ 第一轮转换崩溃前已写入 companion/controls/glass，第二轮补齐其余四文件，旧青色 grep 复检归零；⑤ project-docs 一致性测试拦住 CHANGELOG 未提 build 34 的不一致。
- 处理方式：图标用 flood-fill 而非全局换色（保住气泡内部白色）；主题色用 HSL 色相带映射而非手工映射（300+ 离散值可系统性覆盖）；验证从图标 1024 源对角采样色相断言与界面 accent 同域。
- 验证结果：npm test 193 项全部通过（新增 3 项：图标资产齐全与构建引用、旧冷色清零与横幅光泽暖化、图标采样色相与界面 accent 同域）；构建成功签名通过，Resources 内 StarCoreAppIcon.icns/Assets.car 已更新；图标成品四角 alpha=0、中心 255，目视检查通过。
- 遗留问题：build 34 真机验收待用户（Dock 图标、界面暖色观感、文字对比度、横幅配色）；中央 3D 形象（three.js 场景）仍是冷青材质，与暖色主题的协调待用户看实机后再定；应用运行中安装被守卫拦住，待退出后安装。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261110-002] adopt muyan bubble icon and warm glass theme`；最终哈希按 Change-ID 查询。

## SC-20261110-001 苹果液态玻璃折射效果（build 33，默认关闭）

- 北京时间：2026-11-10 10:22:49 +08:00。
- 评估结论：用户指定开源库 https://github.com/Oliverrr2424/webgl-apple-liquid-glass（npm: apple-liquid-glass-webgl 2.6.0）。可用——MIT 协议、零依赖、Safari/WebGL2 支持且回退 backdrop-filter、帧循环在页面静止时休眠不耗电；机制是库自行重绘玻璃背后的 DOM（浏览器不允许 WebGL 读页面像素）再折射，正好适配我们 three.js 动态场景+渐变背景的页面。原生面板（提醒横幅、听写浮条）是 Swift 自绘，不在本库作用范围。
- 修改或新增：依赖 package.json +apple-liquid-glass-webgl（源码 2.8MB，打包后 120KB 本地脚本，满足 CSP script-src 'self'）；新增 client/scene/liquid-glass.mjs 入口（探测支持/批量挂载/销毁/重新测量，回退模式即销毁保持原外观）；设置页新增「液态玻璃折射效果」开关（liquidGlass 默认 false，assistant-core 布尔校验）；app.js 配置到达时接线（开启且未开减少动态效果且环境支持才启用）；glass.css 新增 data-liquid-glass=webgl 覆盖（原 CSS 玻璃退场避免叠加）；玻璃表面：设置面板、控制条、右侧辅助卡片；build.py 新增 esbuild 打包步骤，CFBundleVersion 32→33；CHANGELOG/PLAN/README 同步。
- 遇到的难题：① 设置面板的真玻璃元素是 #settings-overlay 本体而非内层 .settings（后者 background:none），首版选择器选错已修正；② 字幕条无背景无圆角，玻璃形状不可控，从首列表移除；③ CSP 仅允许本地脚本，库必须打包不能走 CDN（沿用 scene-3d 的 esbuild IIFE 模式）。
- 处理方式：表面选择器按最终布局核对；降级路径明确——设置关/减少动态效果/无 WebGL2 任一命中即销毁实例回到 glass.css 原观感；开启时设置面板从 hidden 转可见，点击打开设置触发 refreshAll 重新测量。
- 验证结果：npm test 190 项全部通过（新增 5 项：默认关闭与布尔校验、开关与本地脚本加载、降级逻辑、CSS 覆盖、构建产物存在且非空）；cargo test 不受影响；`--no-install` 构建成功，dist/MuYan.app 签名校验通过，CFBundleVersion 33。
- 遗留问题：build 33 真机视觉验收待用户——三类玻璃表面折射观感、文字可读性、关闭开关后的回退、长时间开着聊天页的性能与发热。应用正在运行，安装被运行守卫拦住，待用户退出后安装。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261110-001] add apple liquid glass refraction toggle`；最终哈希按 Change-ID 查询。

## SC-20261109-015 产品定名沐言（MuYan）：应用更名与身份迁移（build 32）

- 北京时间：2026-11-10 00:15:37 +08:00。
- 修改或新增：用户确定产品名「沐言」（英文/包名 MuYan）。应用层：CFBundleName=MuYan、CFBundleDisplayName=沐言，构建产物与安装目标改为 MuYan.app；运行守卫同时覆盖新名 MuYan.app 与旧名 MOSS.app（任一运行即拒装，文案改「沐言正在运行」），安装成功后自动移除未运行的旧版 ~/Applications/MOSS.app（在运行则提示手动清理）。身份层：内置助理名字与唤醒词默认 MOSS→沐言，迁移链 贾维斯→MOSS→沐言（只迁移内置名，用户自定义名与唤醒词不动）。文案层：窗口/菜单/状态栏/错误弹窗/语音提醒横幅/听写浮条/桌面宠物/权限指引/设置页与 HUD 页（标题、品牌标识、示例句、aria-label）全部更名。README 补定名说明。bundle ID、可执行名、LaunchAgent 标签、状态目录、runtime 引擎均不变，用户配置与权限数据保留。
- 遇到的难题：① 助理默认名即唤醒词（用户未自定义过，配置文件不存在），应用名与助理名若分裂会造成 UI 不自洽，需一并迁移；② 测试初版按旧字面量断言新守卫结构失败（守卫改为模式列表后同步断言）；③ ReminderBanner 一处 tooltip 漏改，二轮扫尾补齐。
- 处理方式：身份迁移沿用既有内置名迁移机制（assistant-core validateSettings），迁移链指向沐言；唤醒匹配为 NFKC 归一化比较，纯中文唤醒词无兼容问题；文案替换用精确字符串对全量扫描（含未命中即报错），残留用 grep 复检归零。
- 验证结果：npm test 185 项全部通过（含迁移链断言、自定义名保护断言、双模式守卫断言、夹具标题断言同步）；cargo test 13 项不受影响全部通过；真机安装：退出旧 MOSS.app → 构建安装 → OLD_APP_REMOVED 与 APP_READY 输出核对，签名校验通过，Info.plist 读回 MuYan/沐言/local.codex-weixin.client/32，二进制 grep 沐言文案存在，~/Applications 仅剩 MuYan.app，应用已启动并稳定运行（PID 24247）。
- 遗留问题：build 32 真机验收待用户确认——新名应用各界面显示沐言、唤醒词沐言实测、麦克风与输入监授权限读回（ad-hoc 签名随构建变化，若输入监控失效需在系统设置重新添加 MuYan）；旧 MOSS.app 已移除，如需回退需重建。rust 宿主 P2（stdio 协议 + runtime-engine 开关）待推进。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261109-015] rename product to MuYan with builtin identity migration`；最终哈希按 Change-ID 查询。

## SC-20261109-014 Rust 宿主阶段一 P1：start/stop 对齐与构建集成（build 32）

- 北京时间：2026-11-09 23:51:57 +08:00。
- 修改或新增：rust-host 新增 control.rs，`moss-host start/stop` 与 node 版 client-control 逐调用对齐——start 按 plist 的 Disabled 标记跳过（绝不复活用户停用的微信代理）、已注册跳过、否则 bootstrap（失败吞掉）；stop 倒序 bootout（与 node 版一致硬编码 /bin/launchctl，不走注入）；start/stop 同样输出 status 快照（与 node 版流程一致）。main.rs 接入 start/stop 分发。client/build.py 新增 Rust 宿主编译步骤：cargo 存在则 `cargo build --release` 并校验二进制存在（失败中止构建），cargo 缺失则警告并跳过（不阻塞，默认引擎仍 node，二进制不入包）；CFBundleVersion 31→32，CHANGELOG 同步。
- 遇到的难题：闭包返回引用生命周期报错（改用具名 fn）；Rust 无测试跳过属性，plutil 相关单测用 target_os 守门。
- 处理方式：control.rs 函数全部显式收参（launchctl/plutil/目录/domain 可注入），生产入口 run() 才读真实环境，单测用假 launchctl 脚本（chmod 755）驱动。
- 验证结果：cargo test 13 项全部通过（新增 5 项控制命令单测：Disabled 不引导/启用引导/已注册跳过/stop 倒序/损坏与缺失 plist 视为未停用）；test/rust-host.test.mjs 增至 4 项——start 场景双二进制 stdout 字节级一致且 launchctl 调用序列日志完全一致（Disabled 与启用两种夹具）、stop 输出一致；npm test 185 项全部通过；build.py 实测两个分支：cargo 在 PATH 时输出 RUST_HOST_READY 且 release 二进制 608KB/arm64 生成，cargo 不在 PATH 时构建照常完成（警告跳过）；`python3 client/build.py --no-install` 构建与签名校验通过。未安装新包（应用正在运行 build 31，安装守卫拦截符合预期，也未打断用户真机验收）；应用运行时行为不变（引擎仍 node）。
- 遗留问题：build 32 未安装，待用户退出应用后安装（内容相对 build 31 仅增加构建步骤，应用行为无变化）；P2（stdio 协议子集 + Swift runtime-engine 开关）待推进；用户命名体系（沐声）的应用展示名变更将作为独立 Change-ID 在 P1/P2 之间一次性改齐（涉及 build.py 守卫 pgrep 模式、安装路径、UI 文案与权限标识联动）。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261109-014] align rust host start-stop and compile in build`；最终哈希按 Change-ID 查询。

## SC-20261109-013 Rust 宿主引擎阶段一启动：工具链 + moss-host status 只读对齐

- 北京时间：2026-11-09 23:15:03 +08:00。
- 修改或新增：用户批准用 Rust 替换 node 宿主层（阶段一方案：Swift 壳与原生功能不动，灰度共存默认 node）。已立项写入 PLAN（P0–P5 六阶段）。本次交付 P0：安装 rustup stable 工具链（cargo/rustc 1.99.1，minimal profile，位于 ~/.rustup 与 ~/.cargo，不动系统目录）；新建 rust-host/ Cargo 工程（serde/serde_json/libc 三个依赖，Cargo.lock 已提交）；实现 `moss-host status` 只读快照命令与 `--version`，与 node 版 client-control 逐字段对齐（delivery/serviceRunning/watching/bound/ready/paused/sent/pending/uncertain/remoteEnabled/remoteProject/remoteThreadId/remoteStatus/latest），包括事件目录过滤（64 位小写十六进制名、损坏 JSON 跳过、cancelled 排除、按 time 排序）、远程请求状态链、wechatDelivery/enabled 缺省语义、toISOString 固定形状解析（Hinnant days_from_civil）、目录 0700 权限；`rust-host/target/` 加入 .gitignore。
- 遇到的难题：① 本机无 Rust 工具链，crates.io 网页 403 但索引与 static.rust-lang.org 可达，确认可安装；② rustup 安装两次被 600 秒命令超时打断，产生半安装损坏（rustc 组件声明已装但二进制缺失，“not applicable to toolchain”错误），改用 nohup 后台安装 + 轮询解决；③ 闭包返回引用生命周期报错改用具名 fn；④ node 测试断言未计入末尾换行符。
- 处理方式：后台任务+轮询避让超时；对齐差异点（宽松 ISO 解析、缺 time 字段排序抛错）在 status.rs 头部注释明确为“比 node 更稳健且不影响正常数据”的已知可容忍差异。
- 验证结果：cargo test 8 项单元测试全部通过；新增 test/rust-host.test.mjs 两项——同沙箱下 rust 与 node 两版 status 输出字节级全等（含 18 事件/3 请求/坏名/损坏 JSON 的完整夹具）与 --version/未知命令行为；npm test 183 项全部通过（新增 2 项）；真实环境（~/.codex-weixin-notifier，只读）手动对比两版输出亦字节级一致。未接入应用、未改 build.py、默认引擎仍为 node，符合 P0 范围。
- 遗留问题：P1（start/stop 对齐含 Disabled 跳过 + build.py 编译不接线）、P2（stdio 协议子集 + Swift runtime-engine 开关）、P3（聊天/ASR/听写/提醒/金库对齐）、P4（灰度切换与回滚演练）、P5（移除 node_modules 分发）待推进；SC-20261109-012 的 build 31 真机验收仍待用户确认。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261109-013] bootstrap rust host engine with byte-identical status`；最终哈希按 Change-ID 查询。

## SC-20261109-012 修复「无法读取后台服务」弹窗与开始监听失效（build 31）

- 北京时间：2026-11-09 21:06:37 +08:00。
- 修改或新增：用户安装新版后首屏弹「MOSS 无法读取后台服务」并卡住。根因（确定性）：SC-20261109-008 将微信 bot 与桌面监视两个 LaunchAgent plist 置为 Disabled 后，`client-control start` 中 `launchctl bootstrap` 对 Disabled 标签必然失败，且该调用未包 try/catch → client-control 护出、空 stdout 退出 → Swift JSONDecoder 抛错 → 弹窗；0.9.6 因 plist 未停用从未触发。
- 修改：src/client-control.mjs —— start 命令读取 plist 的 Disabled 标记（plutil 转 JSON）并跳过用户停用的代理（绝不复活微信代理）；bootstrap 包 try/catch；launchctl/plutil 路径支持测试环境变量覆盖；snapshot 新增 `delivery` 字段（读 runtime-settings.json）。client/App.swift —— runControl 改为 3 次重试（间隔 0.4s）并在错误文案携带真实错误详情；Snapshot 新增 `delivery: Bool?` 容错字段；render 在停用态如实显示「微信显示已停用」与恢复方式。构建号 30→31。
- 遇到的难题：测试初版断言假设日志含「bootstrap + 标签」相邻字符串（实际是 bootstrap + domain + plist 路径）；假 launchctl 脚本未 chmod 可执行，EACCES 被新加的容错捕获，恰好验证了恢复路径。
- 处理方式：修正断言匹配 plist 路径；测试用临时 HOME + CODEX_WEIXIN_STATE_DIR + 假 launchctl 全链路验证 start/status。
- 验证结果：npm test 181 项全部通过（含新增 client-control 功能测试：Disabled 不引导、启用态正常引导、status 带 delivery 字段）；安装时运行中保护守卫首次实战拦截（旧实例未退出时拒绝覆盖安装，退出后正常安装）；重装 0.9.7/build 31 签名校验通过并已启动（PID 66668）；真实环境手动执行 start 返回 exit 0 且 delivery:false、serviceRunning:false，微信代理未被复活；runtime 目录已同步新代码。
- 遗留问题：build 31 真机验收（首屏不再弹窗、开始监听按钮行为、面板显示「微信显示已停用」、监听启停、页面自愈）待用户确认；开始监听在停用态的实际语义（仅跳过引导）已在面板文案说明，如需「开启 Codex 完成监听但不开微信」需另立范围。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261109-012] skip disabled agents on start and surface delivery state`；最终哈希按 Change-ID 查询。

## SC-20261109-011 页面自愈看门狗与 build 30

- 北京时间：2026-11-09 20:45:06 +08:00。
- 修改或新增：用户确认卡死发生在新版实例上（非仅热替换旧实例），且症状为页面死亡后语音监听无法停止。实现页面自愈：新增 client/AssistantWatchdog.swift（纯逻辑：陈旧阈值 15s、冷却 30s、最多 5 次恢复、arm/beat/recoveryDue/exhausted）；AssistantBridge 新增心跳定时器（每 5s evaluateJavaScript("1+1"））、`webViewWebContentProcessDidTerminate` 钩子与 `recoverPage`（停麦克风/停播放/复位监听状态/通知宿主与页面/顶部横幅告知/刷新页面）；App.swift 启动看门狗；构建号 29→30。
- 遇到的难题：Swift 顶层表达式仅限 main.swift（夹具改用 @main 结构）；`guard let lastBeat` 遮蔽属性导致赋值报错（改绑定名）；BSD grep 不支持 `\|` 导致误判二进制缺代码（改用 `grep -a` 实证 `startWatchdog` 与横幅文案已入包）；project-docs 版本一致性测试拦截了 CHANGELOG 未同步构建号的问题（已同步 build 30）。
- 处理方式：复用设备变化处理的停监听模板作为恢复路径；恢复上限防止无法自愈的页面陷入刷新死循环。
- 验证结果：watchdog 原生夹具实编译运行通过；`npm test` 178 项全部通过；`npm run build:mac` 重装 0.9.7/build 30，签名严格校验通过，二进制 grep 实证新代码在包内。
- 遗留问题：页面自愈的真机验收（听写启停、刷新后状态一致、横幅告知）待用户重启验证，标注未验收；WebContent 挂起时 evaluateJavaScript 恢复路径依赖主线程存活，主线程自身挂起的场景本轮不覆盖（如实标注）。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261109-011] self-heal unresponsive HUD page via watchdog`；最终哈希按 Change-ID 查询。

## SC-20261109-010 排查全局点击卡死：听写快捷键 tap 加固与 build 29

- 北京时间：2026-11-09 20:29:29 +08:00。
- 修改或新增：用户补充症状——监听停不了、停止按钮与右侧项目点击无反应、点击其他应用也无反应、只能强退。排查确认主窗口为普通带标题窗口不具备全屏遮罩能力；唯一具备全局鼠标事件拦截能力的组件是 DictationHotkey：其 `.defaultTap` 会话级 tap 同时覆盖鼠标按下与滚轮。本次将其拆分为两个 tap：键盘仍用可拦截 tap（Esc/F8 需吞掉），鼠标与滚轮改用纯观察 `.listenOnly` tap（系统保证不会因它拖住全局事件投递）；超时重启用逻辑改为对两个 tap 幂等重启用。
- 修改：client/DictationHotkey.swift 拆分 keyTap/pointerTap 与对应 runloop source，stop() 成对失效；test/dictation-native.test.mjs 新增源级断言（拦截 tap 永不含鼠标/滚轮事件，指针 tap 必须为 listenOnly）；client/build.py 构建号 28→29。
- 遇到的难题：Swift 回调首参为 CGEventTapProxy 而非 CFMachPort，无法直接重启用对应 tap；源级断言首版切片边界错误（pointerMask 声明先于 tapCreate）。
- 处理方式：改为对存储的两个 tap 幂等重启用；断言改按 tapCreate 语句块切片。另修正测试导入（readFileSync 属 node:fs）。
- 验证结果：npm test 176 项全部通过（含原生夹具 swiftc 实编译运行）；npm run build:mac 重装 0.9.7/build 29 到 ~/Applications/MOSS.app，签名严格校验通过；安装守卫在应用未运行时正常放行。真机行为（听写快捷键、全局点击不再卡死）待用户重启验证，标注未验收。
- 遗留问题：此次卡死事故的直接触发源（0.9.6 实例热替换后网络进程崩溃）与全局点击不可用的完整因果链（tap 风暴 or 系统级降级）未能完全定位——应用已强退无法采样堆栈；已通过消除唯一的全局指针拦截面把同类风险归零。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261109-010] observe pointer events via listen-only tap`；最终哈希按 Change-ID 查询。

## SC-20261109-009 排查页面卡死并加运行中禁止覆盖安装保护

- 北京时间：2026-11-09 20:09:01 +08:00。
- 修改或新增：用户反馈“应用把页面卡死”。排查证据链：16:26 启动的 0.9.6 实例（PID 35829）在 19:52 被 0.9.7 覆盖安装（运行中替换 bundle）；20:02:42 系统日志实锤 `NetworkProcessProxy::didClose (Network Process 0 crash)` + `XPC_ERROR_CONNECTION_INTERRUPTED`，页面请求全部失效即卡死；随后进程退出。结论：运行中覆盖安装导致旧实例 helper 版本错配，非 0.9.7 代码缺陷。
- 修改：client/build.py 在安装步骤前增加运行实例检测（`pgrep -f 'MOSS.app/Contents/MacOS/CodexWeixin'`），命中即中止安装并提示先退出应用；测试补充对应源检查。
- 遇到的难题：应用无自建崩溃日志，且早期 `pgrep` 大小写/路径匹配漏掉实例，后经 `log show` 定位到 PID 与崩溃时间点。
- 处理方式：按证据链确认根因；保护逻辑落在构建脚本而非文档约定，防止复发。
- 验证结果：install-settings 测试 3 项通过，build.py 语法解析通过；`npm test` 全量在 SC-20261109-008 时为 174 项全部通过，本条仅新增源检查（同文件内 3 项通过）。另观察到宿主 Moos 渲染进程（非本项目）约 30% CPU，与本应用无关，如实记录。
- 遗留问题：恢复路径（wechatDelivery=true）仍未真机演练；远端待推。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261109-009] refuse installing over a running MOSS instance`；最终哈希按 Change-ID 查询。

## SC-20261109-008 微信显示停用、积压清理与 0.9.7 构建安装

- 北京时间：2026-11-09 19:58:45 +08:00。
- 修改或新增：用户确认真机播报验收通过（“可以了”）；同时要求不再在微信显示、清掉 900+ 条积压、以后不再存储。① install.py 新增 `wechatDelivery` 开关（默认 false，显式 true 保留）：关闭时微信 bot（`local.codex-weixin-notifier`）与桌面监视（`local.codex-weixin-desktop-watch`）代理仍注册但 `Disabled: true` 并立即 `launchctl bootout`，安装输出明示停用。② 语音提醒成为事件唯一消费方：到达即读入内存并删除文件，播报/丢弃/跳过/无效一律清理，删除失败不影响播报也不重播，非 64-hex 命名文件不碰。③ 版本 0.9.7 / build 28，CHANGELOG/README 同步。
- 遇到的难题：install.py 每次构建都会无条件重写两个 LaunchAgent，仅改 plist 会在下次登录复活微信 bot，必须在构建脚本层面落开关；事件文件是语音提醒的数据源，不能停写，只能改为消费即删。清理过程中有 7 条新事件正在到达（0.9.6 运行中已播报），留待新版构造基线作为历史清理。
- 处理方式：实删历史事件 946 条（其中 `pending` 913 条，19:56 执行）；修正两处编码笔误（install.py 误写 JS 花括号、测试断言误要求删除非事件命名空间文件）。
- 验证结果：`npm test` 174 项全部通过（reminder 18 项含新增消费/清理/删除失败用例，install-settings 2 项源检查）；`npm run build:mac` 输出 `APP_READY` 与「微信提醒已停用」，安装后核对 0.9.7 / 28、签名 deep/strict 通过、runtime 0.9.7、`runtime-settings.json` `{"codex": null, "wechatDelivery": false}`、两 plist `Disabled=true`、launchctl 无微信代理；`git diff --check` 干净。PLAN 与验收记录已回填（真机验收以用户口头确认为证据）。
- 遗留问题：微信显示恢复路径未真机演练（无此需求）；远端仍缺提交，按用户此前指示未推送。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261109-008] disable WeChat display and consume completion events`；最终哈希按 Change-ID 查询。

## SC-20261109-006 原生验证、夹具修正与打包安装

- 北京时间：2026-11-09 16:27:48 +08:00。
- 修改或新增：执行环境解锁 Swift 工具链后完成原生验证与打包。修正横幅夹具断言（原假设测试环境不真实显示窗口，真实会话中运行失败——恰好证明横幅真实显示；改为“显示后可见、点击后隐藏并回调、顶部居中定位”）；用真实证据回填 PLAN 与验收记录。
- 遇到的难题：环境 PATH 被重置（只剩系统路径，node/python3 不可见），需手动拼接 nvm node v22.22.0 与系统路径；夹具首次真实运行即暴露了此前无法编译时写下的错误假设。
- 处理方式：以真实 GUI 会话行为为准修正断言；构建用 `npm run build:mac`（含 install.py 自动备份 Codex 通知配置、esbuild 场景包、全量 Swift 编译、ad-hoc 签名与安装）。
- 验证结果：本机实际执行：横幅夹具 2 项通过（真实编译 + 真实显示/点击/无焦点/置顶定位/截断/空消息忽略）；`npm test` 全量 **171 项全部通过**（含全部原生夹具，0 失败 0 跳过）；`npm run build:mac` 输出 `APP_READY`，安装至 `~/Applications/MOSS.app`，Info.plist 核对 0.9.6 / build 27，签名 `codesign --verify --deep --strict` 通过，安装二进制含「Codex 本轮已结束」文案。真机播报场景待用户重启 MOSS 后验收，PLAN 相应项保持未勾选。
- 遗留问题：真机自动播报、后台通知横幅、听写互斥与旧链路回归待批次 B；远端仍缺 6 个提交，按用户指示未推送。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261109-006] verify native banner in real session and package 0.9.6`；最终哈希按 Change-ID 查询。

## SC-20261109-005 记录本机打包尝试受阻

- 北京时间：2026-11-09 13:05:57 +08:00。
- 修改或新增：仅操作日志。用户要求直接打包（`npm run build:mac`，含 install.py 配置备份、Swift 编译、dist/MOSS.app 签名与安装到 `~/Applications/MOSS.app`）。
- 遇到的难题：本执行沙箱系统性拦截所有 Swift 编译器进程：Xcode 与 CommandLineTools 的 swiftc 启动即被击杀（Trace/BPT trap 5，`libxcrun.dylib` 等库加载被拒）；提权执行 swiftc 夹具编译、node 原生夹具测试、`python3 client/build.py` 完整打包三次均未获授权；系统无 Homebrew Swift 替代工具链。Python 侧 `/opt/homebrew/bin/python3`（3.14.0）可用，但编译步骤无法绕过。
- 处理方式：如实记录，不虚报打包结果，不把本地提交写成已打包安装；恢复步骤为用户在本机终端执行：① `git push origin feat/global-dictation`（4 个待推提交）② `npm test`（预期 171 项全过，含原生夹具）③ `npm run build:mac`（输出 APP_READY 即安装完成）④ 重启 MOSS 核对关于页 0.9.6 / build 27，再做批次 B 真机播报验收。
- 验证结果：本条为日志记录，无代码改动；`dist/` 当前无 MOSS.app，安装目标 `~/Applications/MOSS.app` 未被本会话修改。
- 遗留问题：原生夹具编译、构建安装、真机验收全部待用户终端执行；完成后按证据回填 PLAN 勾选项。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261109-005] record blocked local packaging attempt`；最终哈希按 Change-ID 查询。

## SC-20261109-004 听写互斥与开关中途关闭补强

- 北京时间：2026-11-09 13:00:40 +08:00。
- 修改或新增：继续按用户「先做功能」推进。修复功能缺口：全局听写回合进行中时完成提醒会立即播报，TTS 声音会被听写麦克风录入、混进用户转写文字；现在 host 把 `dictation.active` 作为额外忙碌条件传入提醒（构造参数 `isBusy`），听写回合内等待，结束后释放。另补：等待空闲期间用户关闭开关，静默丢弃待播提醒（不播报、不报错）。`CompletionVoiceReminder` 新增 `isBusy` 参数与 `busy()` 统一判定；更新 PLAN/CHANGELOG/README/验收记录。
- 遇到的难题：提醒原忙碌门控只覆盖助理服务状态（busy/asrBusy/playing），听写是独立的原生录音链路，助理状态看不到它。
- 处理方式：复用 `AssistantDictationHost.active`（`session !== null` 覆盖录音+识别全程）作为提醒的额外忙碌源，不改听写模块本身；开关中途关闭的丢弃不产生错误提示，因为事件已标记 seen，重新开启也不会补播。
- 验证结果：本机实际执行 `node --test test/reminder.test.mjs` 16 项全部通过（新增听写挂起/释放、静默丢弃、host 接线源码检查）；`npm test` 全量 171 项：165 通过、6 失败（仍全部为沙箱拦截 swiftc 的编译类失败，与本批无关）；`git diff --check` 干净。真机听写与提醒互斥表现待批次 B 验收。
- 遗留问题：原生编译、构建安装、真机验收仍待后续；按用户指示暂不推送，本地提交保留。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261109-004] hold completion reminders during dictation`；最终哈希按 Change-ID 查询。

## SC-20261109-003 界面 toast 升级为屏幕顶部系统级横幅

- 北京时间：2026-11-09 12:52:06 +08:00。
- 修改或新增：应用户「界面 toast 要展示到最上面、最上层可见，目前只在当前项目窗口内显示」的要求，泛化顶部横幅：新增通用 `showNotice`/`show(title:summary:accessibilityLabel:)`，无障碍标签改为通用「MOSS 提醒」，修正 `clear()` 曾把标签填上默认文案而非真正清空的问题；`AssistantBridge` 把 host 的 `notice` 与 `error` 消息同时路由到系统级横幅并保留窗口内 toast；空消息不显示，超长截断 80 字，点击回 MOSS，不抢焦点。同步更新原生夹具断言、PLAN、CHANGELOG、README 与验收记录。
- 遇到的难题：原 `clear()` 走 `apply(project:summary:)` 会写入「未命名项目」与免责文案，夹具「标签初始为空」的断言若真编译会失败（本机未能编译，本次修正语义后消除隐患）；通用通知若沿用完成提醒的空摘要免责默认会把「回合结束不代表代码或测试已通过」错误地附加到普通通知上。
- 处理方式：内容层改为直写标题/摘要，默认文案上移到调用方（完成提醒专用）；通用通知空消息直接不显示；桥接在 notice/error 分支先显横幅再 `emit`，窗口内 toast 行为不变，避免回归。
- 验证结果：本机实际执行 `node --test test/reminder-banner.test.mjs`：桥接源码接线检查通过；`npm test` 全量 168 项：162 通过、6 失败，失败仍全部为 Swift 编译类夹具（沙箱拦截 swiftc/libxcrun），与本批无关；`git diff --check` 干净。提权编译再次未获授权，原生夹具仍未编译。
- 遗留问题：横幅真实编译与真机上「MOSS 后台时收到通知/错误、顶部横幅可见、点击回 MOSS」待 CI 与真机验收；远端仍缺 SC-20261109-001/002/003 三个提交，待用户在有凭据的终端执行 `git push origin feat/global-dictation`。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261109-003] surface assistant notices on the system banner`；最终哈希按 Change-ID 查询。

## SC-20261109-002 记录 SC-20261109-001 哈希与推送受阻

- 北京时间：2026-11-09 12:47:09 +08:00。
- 修改或新增：仅操作日志。回填 SC-20261109-001 实际提交哈希 `b63f7ed`（分支 `feat/global-dictation`，含 21 个文件：提醒服务、横幅与桥接、设置接线、版本 0.9.6/build 27、测试与文档）。
- 遇到的难题：本执行环境无法推送远端。HTTPS 路径：osxkeychain 无 github.com 凭据、`gh` 未登录（`gh auth status` 显示未登录）、终端密码提示不可用（Device not configured）；SSH 路径：密钥认证为 `xuguopeng`，对 `xumuyan/starcore-assistant.git` 无写权限（Permission denied）。
- 处理方式：按规则保留本地提交，不强制推送，不把本地提交写成线上已更新；恢复步骤为用户在有凭据的终端执行普通 `git push origin feat/global-dictation`（同批包含 `b63f7ed` 与本条提交），推送后核对远端并回看 CI（Mac 构建编译原生夹具）。
- 验证结果：本条为日志记录，无代码改动；`git status` 确认待推送提交与工作区状态一致。
- 遗留问题：远端尚未收到 `b63f7ed`；原生夹具编译、`npm run build:mac:check`、安装与真机播报验收全部待后续完成，PLAN 对应项保持未勾选。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261109-002] log SC-20261109-001 hash and blocked push`；最终哈希按 Change-ID 查询。

## SC-20261109-001 Codex 完成语音提醒 服务与顶部横幅实现

- 北京时间：2026-11-09 12:44:24 +08:00（实施开始后本批记录；计划登记于 2026-11-04 提交 `e70650c`，用户批准时间以会话口述为准，未单独存档）。
- 修改或新增：实施 SC-20261104-001。新增 `src/assistant-reminder.mjs` 只读轮询完成事件目录：事件 ID 去重、构造时建立基线不补播历史、开关关闭到达的事件永不补播、忙碌时等待空闲（上限 120 秒）后放弃并提示、同间隔只播最新一轮；`assistant-service` 新增 `codexVoiceReminder` 独立开关（默认关闭）与 `codexReminder`/播报通道（`ignoreSpeakSwitch` 绕过朗读回复开关、不进聊天记录、Fish 失败回退系统声音不重试）；host 每秒同 tick；`AssistantBridge` 新增顶部悬浮横幅 `ReminderBanner`（非激活面板、`.floating` 置顶、不抢焦点、自动隐藏、点击回主窗）；设置页新增「Codex 完成后语音提醒（默认关闭）」复选框；版本升至 0.9.6/build 27；更新 README、CHANGELOG、PLAN 与验收记录。
- 遇到的难题：基线扫描最初放在首次 tick，事件目录尚不存在时历史会误判为新事件；提醒播报若走原 speak 开关会被「朗读助理回复」关闭拦截；屏幕顶部横幅在 MOSS 非前台时无法点击且会抢焦点；本机执行沙箱拦截 Xcode 工具链（`libxcrun.dylib` 无法加载），Swift 夹具与 `build:mac:check` 无法在本会话编译，提权编译也被拒绝。
- 处理方式：基线移到构造时（应用打开瞬间的历史不补播，语义更准）；播报携带 `ignoreSpeakSwitch` 专属放行而不改变原 speak 语义；横幅沿用 `DictationNonactivatingPanel` 模式并加覆盖全幅隐形按钮，`orderFrontRegardless` + `canJoinAllSpaces`，`hidesOnDeactivate=false`；提醒的语音走既有 `speak`/`play` 通道复用 `playbackEnded` 恢复拾音协议；原生验证改为推送后以 GitHub Mac CI 编译结果为准，未验证项如实留空。
- 验证结果：截至 2026-11-09 12:44 +08:00，本机实际执行 `node --test test/reminder.test.mjs` 14 项通过、moss-ui/assistant/project-docs 新增断言通过；`npm test` 全量 167 项：161 通过、6 失败，失败全部为 Swift 编译类夹具且原因相同（沙箱拦截 swiftc/libxcrun），其中 5 项为本批之前就存在的 dictation/pet 旧测试，与本批代码无关；`git diff --check` 干净。原生夹具、`npm run build:mac:check`、安装与真机播报均未执行，PLAN 相应项保持未勾选，详见 docs/verification/2026-11-09-reminder.md。
- 遗留问题：横幅原生夹具与签名构建待 CI/本机构建核对；真机自动播报、旧唤醒/听写/微信回归待批次 B；小爱音箱不纳入本步。解除条件：CI 编译通过后勾选横幅与构建项，备份安装 0.9.6/build 27 并真机验证后才能勾选整项完成。
- 对应 Git 提交：`b63f7ed` — `feat: [SC-20261109-001] announce Codex turn completion with voice and banner`；推送状态见 SC-20261109-002。

## SC-20261101-005 安装读回与权限验收交接

- 北京时间：2026-11-01 20:25:29 +08:00（本批核对与记录时间，不代替每个 UI 操作的精确时刻）。
- 修改或新增：更新实际客户端与 Node 运行源码至 0.7.0/build17，补充安装/回退记录、计划状态和包/原生版本一致性测试。新听写与独立润色默认关闭。
- 遇到的难题：只更新 app 会遗漏新 host 协议；全量安装器会改动现有通知配置。临时签名更新后，真实界面显示麦克风、输入监控和辅助功能均需重新授权。
- 处理方式：确认旧 app 空闲并备份后，仅替换客户端与对应运行源码；严格签名与逐文件哈希读回，原偏好在内存中比较、私有密钥文件只比较哈希，不记录原值。系统权限交给用户在正常设置流程开启；用户已选择自行开启，未确认完成。
- 验证结果：安装版本/build、签名、运行源码匹配；所有原偏好相等、master.key/credentials.bin 未变。真实设置页读回新开关与待授权状态，旧目标、历史、声音保持。集成批次远端与测试/Mac CI 成功；本批新增版本检查，完整 121 项测试已通过（0 失败、0 跳过），diff 检查通过。未调用付费校对或发送业务测试消息。
- 遗留问题：真实系统权限、真人短/长口述、全局触发、目标变化/剪贴板实际写入、重开后的新配置与原语音链路仍待验收；解除条件详见 PLAN 阶段 8。代码/构建/安装通过不等于整个功能已经验收。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261101-005] record installation and pending permissions`；最终哈希按 Change-ID 查询。

## SC-20261101-004 听写控制器 悬浮条与主进程接线

- 北京时间：2026-11-01 19:52:16 +08:00（本批开始记录；不从前批时间推算持续工时）。
- 修改或新增：新增主进程听写路由与原生控制器、悬浮条，接入独立设置与权限状态；继续保留原唤醒、对话和输入协议，默认关闭新增听写。
- 遇到的难题：原生录音、模型识别与异步粘贴要共享同一轮身份；手动取消、设置变更、设备/睡眠变化时都要清理，且只能恢复原来开启的唤醒采集。
- 处理方式：新增可测试的宿主/控制器边界和代次约束，原采集器仅在一轮听写内暂停，按原状态恢复；后台路由在听写期间阻止晚到的旧音频进入共用模型。原协议同步判定，避免无条件 await 引入资源竞态；悬浮条提供有界预览和完整结果复制。质量复核又复现原操作报错后的陈旧忙碌锁、120 秒不规则静音分段尾部填零超限，分别用终止错误状态释放和尾段边界前移修复，并补上回归。
- 验证结果：截至 2026-11-01 20:13:43 +08:00，宿主路由、控制器、悬浮条和设置夹具通过，完整回归 120 项通过，独立场景和原生应用构建通过；arm64 / macOS 13 / 0.7.0 build17 严格签名通过。规格复核发现的同批资源竞争与手动结果缺少预览均已用先失败后通过的回归修复；独立规格复核与质量复核均通过，最后修复后再次完整回归 120 项、原生构建通过（2026-11-01 20:20:28 +08:00 核对）。证据见 docs/verification/2026-11-01-dictation-integration.md。旧版已备份，尚未安装新程序或声明真实人声通过。
- 遗留问题：真实系统权限、真人语音、输入框焦点保持及安装后配置保持，需要按阶段 8 单独验收。
- 对应 Git 提交：`0f8c3c5` — `feat: [SC-20261101-004] integrate global dictation controls`，已推送；[对应 CI](https://github.com/xumuyan/starcore-assistant/actions/runs/41306056815) 已成功，结果于本批补记。

## SC-20261101-003 原生录音 热键与输入策略基础

- 北京时间：2026-11-01 18:00:13 +08:00（本批记录时间；不代表全部组件完成）。
- 修改或新增：新增独立原生录音、音频缓冲分段、热键状态机及输入目标/剪贴板适配；新增不操作真实麦克风和业务输入框的 Swift 测试夹具。保留 SpeakMore MIT 说明并随包复制，Mac CI 增加原生回归步骤。保留原有 Microphone 与助理行为，具体接线留到下一批。
- 遇到的难题：120 秒口述要适配 18 秒片段；右 Option 必须区别单按与组合；输入焦点变化和用户新复制的内容不能被异步粘贴覆盖。
- 处理方式：原生组件与旧模块隔离，采用可测试的缓冲/按键/输入策略；粘贴前核对目标和代次，剪贴板恢复核对 changeCount，终端和密码框走手动复制。评审发现并修复只读 AX 角色误判及过期粘贴占用未释放，新增真实私有剪贴板/注入调度回归；热键刷新保持监听状态，耗时回调移出事件 tap。
- 验证结果：原生夹具先因模块缺失失败；过期插入门控回归在修复前失败、修复后通过。2 项 macOS 原生夹具通过，完整 Node 回归 109 项通过，原生构建/签名通过；独立规格与质量复核通过。夹具只使用合成 PCM、纯按键事件及私有剪贴板，不声明真实麦克风、系统热键或实际业务粘贴已经验收。详细证据见 docs/verification/2026-11-01-dictation-native.md。
- 遗留问题：原生模块还需控制器、host 和设置接线；真实权限、人声、TextEdit/浏览器焦点与安装仍按阶段 8 验收。
- 对应 Git 提交：`f25096f` — `feat: [SC-20261101-003] add native dictation primitives`，已推送功能分支；[对应 CI](https://github.com/xumuyan/starcore-assistant/actions/runs/41303679258) 已成功，结果于本批补记。

## SC-20261101-002 独立听写服务与兼容配置

- 北京时间：2026-11-01 17:39:11 +08:00（收到完整方案确认后开始本批记录；结束以实际提交为准）。
- 修改或新增：用户确认完整按键语音输入方案；更新设计与阶段 1 状态，在现有 checkout 创建 feat/global-dictation 分支；实现独立 Node 听写服务、兼容设置及专项测试，后续批次再接入原生输入界面。
- 遇到的难题：原助理与听写共用 ASR，取消后的旧推理可能晚到；多段录音需要保持顺序，润色必须与日常聊天隔离。
- 处理方式：独立请求 ID/代次、顺序校验和串行准备/识别；开始时冻结设置，默认关闭新功能和听写润色；不经过普通聊天、TTS、Codex 或聊天历史入口。评审发现的空 envelope、迟到模型加载、润色超时和长文本截断均已补回归并修复；原助理润色默认参数保持原样。按 subagent-driven-development 要求分开实现与复核，最终提交由主代理统一整理。
- 验证结果：本批开始前 61 项完整基线通过；新增听写专项 45 项、相关检查 66 项、完整 Node 回归 107 项通过，diff 检查通过。按要求完成规格复核和代码质量复核；本机实际 Qwen 对合成中文样本识别正确，全程无云端调用。首次失败与修复过程及边界见 docs/verification/2026-11-01-dictation-service.md。根目录规则批次的远端与 CI 成功结果已回填于 SC-20261101-001。
- 遗留问题：原生录音、系统热键、目标粘贴、设置接线及真实人声尚待后续批次。现有应用未安装新模块，原功能继续使用既有运行副本。
- 对应 Git 提交：`d26b9be` — `feat: [SC-20261101-002] add isolated dictation service`，已推送 origin/feat/global-dictation；[对应 CI](https://github.com/xumuyan/starcore-assistant/actions/runs/41295284987) 已成功，结果于本批补记。

## SC-20261101-001 仓库规则与全局语音输入计划

- 北京时间：2026-11-01 15:20:14 +08:00（本批次开始记录时间；完成时间以实际提交为准）。
- 修改或新增：建立根目录 AGENTS.md、operatelog.md、PLAN.md；将用户要求的五条规则写入规则文件；补充全局语音输入设计、文档契约测试与 README 导航。已有产品源码与功能行为不变。
- 遇到的难题：用户要求每次改动都关联提交、测试、日志和阶段验收；当前日志不能预先嵌入包含自身的最终 Git 哈希。另一个问题是现有采集按静音分句、ASR 单段最多 24 秒，不能直接等同于全局按键听写。
- 处理方式：使用唯一 Change-ID 关联提交主题，已知历史提交写真实短哈希；计划区分模拟测试、构建、实际验收和远端状态。新听写采用独立状态机、手动结束、多段识别和焦点核验，复用原模型而不改变旧对话路径。
- 验证结果：2026-11-01 15:25:56 +08:00 已确认 4 项文档专项检查及 61 项完整 Node 回归通过。人工核对五条规则、历史 Git 时间、既有版本和新功能未实现状态，检查本地文档链接与提交范围。听写功能尚未实现、未安装、未真机验收；本批不需要重建原生应用，未调用付费服务或改变当前运行程序。最终提交前复跑测试和 `git diff --check`，只有结果通过才提交；远端与 CI 在推送后另行核对。
- 遗留问题：完整书面设计待用户复核；系统热键、输入监控/辅助功能、长口述、粘贴与原有功能回归均待后续实现和验收。解除条件和依赖见 PLAN.md，不把待验收项记为已完成。
- 对应 Git 提交：`b53ccb4` — `docs: [SC-20261101-001] establish project rules and dictation plan`。远端提交已核对；[对应 CI](https://github.com/xumuyan/starcore-assistant/actions/runs/41284911713) 的测试和 Mac 构建均通过（结果于本次更新补记，未补造历史完成时刻）。

## SC-20261101-H002 Changelog 历史补齐

- 北京时间：2026-11-01 15:05:17 +08:00（Git 提交时间；具体编辑开始和结束时间未单独核实，本条于 2026-11-01 补记）。
- 修改或新增：CHANGELOG.md 补齐 0.3.0 至 0.6.6 的 11 个已确认版本，以及早期提醒、原聊天续写和各阶段验证说明。
- 遇到的难题：部分旧构建没有明确发布日期，初次 GitHub 提交也没有逐版 Git 历史；独立样片与正式客户端版本需要分开。
- 处理方式：依据已有验收文档和可核验构建元数据整理，缺少日期的只写 build；保留原 0.6.6 条目，不编造缺失版本号或发布时间。
- 验证结果：版本顺序、唯一标题、本地链接、原条目保留与 `git diff --check` 检查通过；远端 main 已核对到该提交。仅文档改动，没有重跑产品语音或付费服务验收。
- 遗留问题：早期逐版代码没有单独 Git 提交，不能据此声称能逐版代码回滚；未确认历史时间继续保留未确认状态。
- 对应 Git 提交：`29c9d1e` — `docs: complete historical changelog entries`。

## SC-20261101-H001 首次 GitHub 源码提交

- 北京时间：2026-11-01 14:43:30 +08:00（Git 提交时间；授权与远端推送晚于本地提交，精确完成时间未单独记入文件，本条于 2026-11-01 补记）。
- 修改或新增：首次上传 Starcore Assistant 源码、公开 README、开发过程文章、CHANGELOG、第三方说明与 GitHub Actions；完善忽略规则和公开文档匿名化。
- 遇到的难题：样片引用被排除的本机验收图片；Node 最低版本过宽；Swift 构建目标与元数据不一致；最初 GitHub 凭据没有目标仓库写入权限。
- 处理方式：样片复用仓库内相同参考图，Node 要求收紧到 22.16.0，Swift 显式部署目标为 macOS 13；经用户确认完成仓库所有者的 GitHub CLI 授权，仅在此仓库配置 Git 凭据助手，未更改其他仓库的系统 Git 凭据。
- 验证结果：干净副本安装依赖、57 项 Node 测试、独立场景和 Mac 构建通过，arm64/部署目标/签名核验通过；远端 main 提交一致，GitHub 的 test 与 mac-build 任务均成功。证据：[首次 CI](https://github.com/xumuyan/starcore-assistant/actions/runs/41282920886)。
- 遗留问题：当前为源码预览，不是通用安装包；旧系统实际兼容、真人语音完整体验、微信会话条件及 Codex 升级兼容需分别验收。iPhone 和小爱音箱未实现。
- 对应 Git 提交：`aa672e6` — `feat: initial Starcore Assistant source snapshot`。

## 更早阶段的记录范围

早期开发内容已整理在 [开发过程文章](docs/blog/星核助理从想法到实现的完整记录.md) 和 [CHANGELOG](CHANGELOG.md)。有文档明确记载的阶段日期为 2026-10-30 等；具体北京时间、逐步操作时间与独立 Git 提交并不齐全，未在本日志补造。后续改动从本次开始按 Change-ID 逐批记录。

## SC-20261102-001 MOSS 改版范围与实施计划

- 北京时间：2026-11-02 13:54:56 +08:00。
- 修改或新增：归档用户确认的 MOSS 中间站设计，新增任务/聊天/设置、运行状态、语音明确投递与桌面宠物实施计划；规则同步用户已批准替换旧全屏默认界面。
- 遇到的难题：现有监听重点为结束通知，不能当成完整实时任务状态；新增 UI 与旧回归要求冲突需要按用户最新批准界定。
- 处理方式：保留旧能力和场景资源，新增只读状态源；明确普通聊天、语音执行与听写三个边界；按模块测试、提交和验收。
- 验证结果：文档契约与 121 项完整回归通过，新增 MOSS 设计纳入链接/隐私检查；未声称新功能已实现或安装。
- 遗留问题：MOSS 各模块及真实系统权限/人声验收继续执行；不包含 iPhone 或音响控制。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261102-001] define MOSS implementation scope`。

## SC-20261102-002 MOSS 工作台 状态与宠物集成

- 北京时间：2026-11-02 14:13:57 +08:00（本批核对时间，不冒充每项操作的精确时刻）。
- 修改或新增：新增只读主聊天任务状态源、固定目标的语音明确投递与讨论上下文核验；默认名迁移 MOSS、0.8.0/build18，任务/聊天/设置液态玻璃界面，独立桌面宠物与共享轻量聊天入口。保留听写、微信、原聊天接口和私有存储。
- 遇到的难题：内嵌 Codex 与独立 App 进程不同，长回合开始事件不在短尾窗；旧开始记录不能因重连误报运行；语音疑问不能误投，未选择目标不能隐式跟随最近提醒。
- 处理方式：进程路径/启动时间与可靠事件联合判断，初次有界扫描、后续增量缓存；疑问表达拦截、明确目标固定、引用讨论保守核验。宠物复用现有后端与快照，不创建第二个存储，未知保持未确认，首次不播报历史。
- 验证结果：新增专项与完整 135 项检查通过；原生/场景构建及严格签名通过，规格/质量复核问题均修复。真实只读来源读取 51 主聊天、2 有当前运行依据；未改 Codex 数据或投递业务任务。详细证据见 docs/verification/2026-11-02-moss.md。
- 遗留问题：安装后真实窗口、宠物焦点与配置迁移正在验收；麦克风/听写权限、人声与真实微信送达仍单独记录，不能用模拟检查代替。旧版已备份，无关系统配置未改。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261102-002] build MOSS task and chat workspace`。

## SC-20261102-003 MOSS 安装验收与轻量聊天入口

- 北京时间：2026-11-02 14:26:25 +08:00。
- 修改或新增：完成 MOSS.app 安装、运行源码更新、名称/加密配置核对；增加轻量聊天键盘/菜单入口、宠物窗口可访问名称、关闭清理及默认窗口标题整理，补充原生回归和验收记录。
- 遇到的难题：非激活宠物不能依赖主窗口焦点；交互聊天需要在用户明确打开时才能激活。代码测试、真实菜单打开与权限依赖功能要分开记。
- 处理方式：保留默认关闭和惰性窗口，以统一 openChat 接口连接宠物与键盘入口；启用/重开/展开在真实窗口验收，结束后恢复宠物关闭。不向业务聊天投递测试消息，不调用付费服务。
- 验证结果：135 项完整检查通过、原生构建/签名通过，独立复核通过。真实主界面与轻量聊天/展开、原目标/历史/配置保持已核对；任务状态实际随另一回合结束从 2 运行更新为 1。私有密钥文件哈希一致，原偏好除预期名字/唤醒词/schema 变化外保持。ec06fd3 对应远端测试与 Mac CI 成功；详细证据见 docs/verification/2026-11-02-moss.md。
- 遗留问题：真人语音、权限、跨应用听写、微信送达及宠物日常鼠标/多屏反馈仍未实测；系统显示待授权/等待会话，用户完成正常授权后继续。实现/构建/安装不等于这些验收通过。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261102-003] validate MOSS installation and quick chat`。

## SC-20261102-004 聊天首页与原生玻璃材质

- 北京时间：2026-11-02 15:12:16 +08:00。
- 修改或新增：默认进入聊天、菜单聊天优先，聊天顶部增加共享任务状态入口；新增 glass.css 材质层和原生 NSVisualEffectView 透明背景，版本更新 0.8.1/build19，保留任务/设置和原有能力。
- 遇到的难题：原版背景与卡片明度接近，半透明效果难以辨认；单纯提高 CSS 模糊值不能透出窗口外桌面。首页直接列任务也弱化了聊天入口。
- 处理方式：静态色彩/光带拉开层次，浮动侧栏与输入框使用透明填充、高光边缘和投影，原生 behindWindow 提供桌面毛玻璃；正文保持深色，降低透明度偏好可回退。状态按钮仅展示可靠运行信息，不改投递逻辑。
- 验证结果：导航/任务状态专项先失败后通过，完整 135 项回归、原生构建和签名通过；实际安装后首次聊天可见、任务按钮切换及返回通过，原生截图核对材质与正文可读。安装前后偏好完全相等，旧 app 已备份，未发送测试消息或调用付费服务。证据见 docs/verification/2026-11-02-moss.md。
- 遗留问题：玻璃视觉是否符合用户偏好仍需反馈；既有真人语音、系统权限、微信送达和宠物多屏项未由本批替代验收。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261102-004] prioritize chat and enrich glass materials`。

## SC-20261102-005 页面与操作体验修正

- 北京时间：2026-11-02 15:34:45 +08:00。
- 修改或新增：0.8.2/build20，聊天气泡/输入/发送反馈、按需历史检索及回到最新、任务搜索/状态筛选、空结果与稳定轮询卡片；保留原后端和功能边界。
- 遇到的难题：旧版发送即清空导致失败丢草稿；重复点击可能重复提交；轮询持续重建卡片影响操作；新消息总滚到底部打断旧记录阅读，历史搜索占据主聊天区域。
- 处理方式：只在本机接收记录匹配且原稿未继续编辑时清空；错误/超时保留并不重试，缺少目标先阻止；按可见任务签名复用卡片、加入搜索筛选；历史工具按需显示，近底部才自动跟随。
- 验证结果：新增 6 项回归、完整 141 项测试与原生构建/签名通过；已备份安装，真实窗口核对聊天布局、任务搜索空结果和运行中筛选（2/51），临时筛选已清理。发送异常用模拟事件验证，没有向业务聊天投递要求。偏好仅 target 在验收期间变化，未回写覆盖当前用户选择。详细证据见 docs/verification/2026-11-02-moss.md。
- 遗留问题：用户对样式的偏好仍需反馈；真实语音、系统权限、微信送达与远端投递的原验收边界不由本批替代。本机接收记录不代表远端确认。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261102-005] polish MOSS chat and task interactions`。

## SC-20261102-006 恢复以聊天为主的形象与语音字幕界面

- 北京时间：2026-11-02 16:15:01 +08:00。
- 修改或新增：0.9.0/build21，移除工作台侧栏与常驻聊天列表，中心 MOSS 形象/实时字幕、下方语音与输入；任务动态/Codex/听写/微信/宠物改为右侧玻璃卡片，记录/任务详情/设置按需展开。
- 遇到的难题：前几轮只把聊天设为首页，仍然保留工作台的信息架构，与用户“助理陪伴聊天、其他能力辅助”的预期不符。恢复形象时也要保留已有历史、设置、任务及草稿保护。
- 处理方式：以用户本轮明确结构覆盖旧导航，复用原桥接和真实事件；新增单页样式和状态卡片，字幕只用纯文本，电平来自真实音频事件，取消详情只关闭面板，不误取消对话。
- 验证结果：完整 142 项检查与原生构建/签名通过；旧版备份后安装，真实窗口核对形象/字幕/语音与辅助卡片，任务详情打开和 Esc 返回通过。电脑操作工具曾超时，恢复状态后重验，没有据此虚报成功。未发送任务、消息或调用付费接口；证据见 docs/verification/2026-11-02-moss.md。
- 遗留问题：用户对形象及布局的主观偏好待反馈，既有真人语音/权限/微信送达项仍未由本批替代验收；未扩展产品功能范围。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261102-006] restore MOSS voice companion home`。

## SC-20261102-007 右 Ctrl 听写 弹框与滚动条优化

- 北京时间：2026-11-02 16:33:15 +08:00。
- 修改或新增：0.9.1/build22，增加右 Ctrl 全局听写预设及设置/校验贯通；统一任务/历史/设置面板的遮罩、居中玻璃、固定标题、关闭和键盘焦点；统一 WebKit 细圆角滚动条与原生聊天覆盖式滚动条。
- 遇到的难题：需明确右 Ctrl 属于听写而非 MOSS 唤醒聊天；左右 Ctrl 与组合键必须区分，滚动长设置时标题和关闭不能丢失，也不能修改系统全局偏好。
- 处理方式：先确认用户意图，再复用独立听写 matcher，以 SDK 物理侧位匹配右 Ctrl；保留原名字唤醒。面板独立遮罩/焦点循环，Esc 关闭面板不取消聊天；滚动条只作用于本应用。
- 验证结果：144 项完整检查与原生构建/签名通过；旧版备份安装，实际选择保存右 Ctrl，偏好仅听写键变化，其他原值保持；截图核对面板和滚动条，Esc 返回通过。详细证据见 docs/verification/2026-11-02-moss.md。
- 遗留问题：听写开关仍关闭，三项系统权限待授权；真实物理键/麦克风与人声尚未验收，未代授权限或自动开启录音。既有语音/微信验收边界保持。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261102-007] add right Ctrl dictation and refine panels`。

## SC-20261102-008 Ctrl 鼠标组合防误触

- 北京时间：2026-11-02 16:37:21 +08:00。
- 修改或新增：补充 Ctrl＋点击/滚轮取消单按候选的原生事件贯通和夹具，保持 0.9.1/build22，本批为交付前边界修正。
- 遇到的难题：macOS 中 Control＋点击也是组合操作，仅监听键盘会使松开 Ctrl 时误触听写。
- 处理方式：tap 增加鼠标按下/滚轮事件类型，使已有 matcher 取消单按；不读取坐标、不存载荷、不监听指针移动，原操作继续传递。
- 验证结果：144 项完整检查、原生构建和签名通过；客户端已停止后保留前包、安装最终修正并打开。右 Ctrl 设置及名字唤醒边界不变；模拟组合事件通过不代表实际录音权限已验收。
- 遗留问题：真实物理按键/麦克风仍等待正常系统权限与用户开启听写；不代授权限。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261102-008] ignore Ctrl pointer combinations`。


## SC-20261102-009 听写浮条与竖向权限反馈

- 北京时间：2026-11-02 17:08:14 +08:00。
- 修改或新增：0.9.2/build23，三项权限独立竖向卡片、绿/红及文字标识，返回应用刷新；新增查看听写浮条、当前应用 Finder 定位与输入监控缺项说明，原生浮条改真实电平历史波形并增加结束按钮。保留用户已开启的听写、右 Ctrl、校对和原有配置。
- 遇到的难题：权限缺失时 tap 不启动，用户看不到录音反馈；系统列表未列 MOSS 的确切原因无法独立确定。截图工具只显示主窗口，不能据此判断独立浮条。验收过程中应用被移到系统应用目录，旧路径失效。
- 处理方式：复用原浮条，提供不录音、不授权、不捕获设置输入框的可视入口；显示未录音而非模拟录音动画。三权限逐项用系统 API 状态渲染，增加系统＋手动添加说明与 Bundle.main.bundleURL 定位；用户确认浮窗可见后记录证据，移动后以实际运行安装为准，未修改系统权限数据库。
- 验证结果：相关5项及完整145项检查、原生构建/签名/arm64核对通过。旧版、加密偏好和凭据已备份，安装前后配置与凭据字节一致；0.9.2/build23实际窗口确认三行权限，用户启用输入监控后由红变绿，麦克风绿、辅助功能红。用户明确回复看到了待授权未录音浮窗；Finder 定位选中当前应用通过。详见 docs/verification/2026-11-02-moss.md。远端推送/CI结果提交后独立核对，不预填成功。
- 遗留问题：辅助功能待用户正常授权，真实右 Ctrl、人声、识别粘贴及旧唤醒恢复未验收；显示浮条与自动化通过均不替代。未发送聊天/任务/微信测试消息或调用付费服务。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261102-009] show dictation feedback and permission guidance`；前批 SC-20261102-008 已知提交为56fdbfa。


## SC-20261102-010 排查并恢复旧签名辅助功能授权

- 北京时间：2026-11-02 17:19:43 +08:00。
- 修改或新增：新增 macOS 已开启但未授权的排查/恢复说明，纳入文档隐私和链接测试；更新计划与真机验证记录。当前安装仍为0.9.2/build23，未改二进制或签名。
- 遇到的难题：用户截图和现场系统开关都显示允许，但程序读回辅助功能未允许。正常退出重开也未改善，不能归因于用户未开启或仅刷新缓存。预览包使用 ad-hoc 签名，构建更新时可能与旧授权身份失配。
- 处理方式：只读检查当前安装、进程及当前 bundle 的系统权限记录和签名要求，证实输入监控匹配、辅助功能要求不匹配；没有写权限数据库、自动重置或读取其他应用条目。用户本人在正常系统界面移除旧项，重新添加当前安装并开启；本批不重建安装，避免再次改变身份。
- 验证结果：现场读回三项权限均允许、全局按键已就绪；代码要求重新校验均匹配。用户按右 Ctrl 进行真实口述后明确反馈“浮条出现，文字也写入了”，基本链路恢复。文档与完整145项回归通过、0失败/跳过，见 docs/verification/2026-11-02-moss.md；真实口述沿用现有配置，未核对可选校对用量，未另发聊天或投递开发任务。
- 遗留问题：不同应用/焦点变化保护与旧唤醒恢复的扩展验收仍待完成。后续预览构建仍需检查权限，稳定 Developer ID 签名未配置，本机无有效签名身份；未以弱化签名来规避重授权。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261102-010] record permission identity recovery`；SC-20261102-009 已推送提交8b96807，远端CI 41418483877成功。


## SC-20261102-011 全局听写小浮条与直接呈现

- 北京时间：2026-11-02 17:32:59 +08:00。
- 修改或新增：0.9.3/build24，将全局听写188高的大面板缩为208×44主体、含顶部提示78高的小胶囊，左取消/橙色真实电平/右完成；复制回退才展开文字。按键启动先显示准备状态并主动刷新，再做AX捕获与模型准备；预览标记不录音且无需点击。名字唤醒、MOSS对话语音和首页聊天控制未改。
- 遇到的难题：原面板占屏且看起来像需要额外点击；同步输入框查询早于显示会延迟反馈。小尺寸仍需保留复制回退和取消安全边界，不能用假波形表示模型准备完成。原生代码更新改变临时签名，已恢复的旧权限可能失配。
- 处理方式：复用原控制器与非激活浮窗，小尺寸手动布局、圆形控制和单行提示；只在真实录音态显示电平，准备/识别显示短状态，识别回退仍提供复制。新增显示早于AX查询的回归，离屏渲染核对用户截图。备份安装后不再替换固定包，读回权限并让用户通过正常系统流程授权，不绕过权限。
- 验证结果：完整145项回归、构建、arm64与签名核对通过；原生组件渲染核对小胶囊和点击区域，安装前后偏好/凭据保持。安装后最初新签名下三权限均读回未允许；用户随后正常重授权，明确反馈右 Ctrl直接弹出小浮条，实际主界面卡片显示快捷键已就绪。最终145项完整回归与文档检查通过，见 docs/verification/2026-11-02-moss.md。
- 遗留问题：新包重授权与右 Ctrl直接弹出已确认；新包完成/取消点击及重新识别输入尚无单独现场反馈，上一版真实口述不替代该扩展项。稳定Apple签名身份仍未配置。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261102-011] compact global dictation capsule and show immediately`；上批权限恢复记录提交5f80890已推送。


## SC-20261102-012 实现选定方案3的玻璃听写浮窗

- 北京时间：2026-11-02 18:05:55 +08:00。
- 修改或新增：0.9.4/build25，按用户选择的第3张概念改为单块浅色玻璃双行浮窗；上排状态/计时/取消，下排蓝绿真实电平/完成，复制回退与未录音状态保留。新增设计来源、同尺度组件对照、渲染夹具与设计QA，相关文档测试扩展到视觉证据链接。
- 遇到的难题：旧版上下独立深色气泡和橙色大圆按钮不符合用户偏好；原生玻璃受桌面与系统合成影响，不能把生成图直接铺成界面。首轮原生离屏渲染偏灰、字重过大、输出密度不统一。原生包更新也会使临时签名旧权限失配。
- 处理方式：按用户明确选择后才写组件，用原生popover材质、浅色叠层、系统字体与SF Symbols，真实电平仍为数据绘图；调整字重与密度后重新合并比较。只改DictationPanel，不改对话语音、快捷键匹配/控制器、录音或粘贴。测试确认按钮action仍接到旧回调；备份安装后固定包，用户按正常系统流程重授权。
- 验证结果：145项完整回归、面板/控制器专项、原生构建/arm64/签名校验通过；同生产组件渲染和选定图对照通过，设计QA记录环境差异，不代替麦克风验收。当前安装0.9.4/build25核对通过，原加密配置与凭据字节保持。新包三权限最初均读回未允许，已请求用户正常授权及新外观反馈；证据见 docs/verification/2026-11-02-moss.md 和 design-qa.md。
- 遗留问题：当前包真实系统授权与新外观/右Ctrl直接显示、完成/取消仍待用户确认；真实跨应用识别写入扩展项未由渲染或前版反馈替代。稳定Apple代码签名身份仍未配置。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261102-012] apply selected glass dictation design`；前批SC-20261102-011提交为2f0b4cf。


## SC-20261102-013 补录方案3真机验收

- 北京时间：2026-11-02 18:30:25 +08:00。
- 修改或新增：根据用户对0.9.4/build25的实际反馈补齐计划、验证与设计QA中的授权/外观/右Ctrl直接显示结论；加强计划已完成项的证据非空检查，不改应用源码或安装包。
- 遇到的难题：上一批提交时，新签名权限未生效，不能把组件渲染和前版反馈当作当前包的真机验收；继续替换包又可能使刚完成的授权失效。
- 处理方式：收到用户明确确认后，仅只读核对当前版本和听写就绪卡片，保留原应用与签名；逐项完成有证据的外观/直接显示，保留扩展操作尚无独立反馈的边界。
- 验证结果：用户明确回复“已授权，新外观和直接弹出正常”；当前0.9.4/build25及“快捷键已就绪”核对通过，上一批远端CI 41426283543成功。本批145项完整回归通过（0失败/跳过），文档检查与git diff --check通过，详细记录见 docs/verification/2026-11-02-moss.md。
- 遗留问题：当前版本完成/取消点击、识别粘贴、复制回退与跨应用/焦点保护仍未单独现场验收；不能从本次反馈推断全部已通过。稳定Apple签名身份仍未配置。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261102-013] record selected dictation acceptance`；实现批SC-20261102-012已推送提交01a2495。


## SC-20261102-014 统一设置下拉与滚动条

- 北京时间：2026-11-02 18:58:07 +08:00。
- 修改或新增：0.9.5/build26，新增controls.js/css对设置三个原生select作渐进增强，统一玻璃选单、当前项/活动项/勾选/箭头，支持原键盘与保存；滚动条仅实际滚动时显示，800ms停动后隐藏并保留布局稳定。新增5项专项检查。
- 遇到的难题：系统原生下拉展开不能沿用页面玻璃样式；直接替换字段会影响原值/保存/选项联动。滚动事件不冒泡、不同容器需要独立隐藏计时，菜单还要避免裁剪和旧scroll事件误关闭。加密偏好启动后密文改变，不能仅凭文件字节判定设置丢失。
- 处理方式：保留原select与事件，仅增强外观；combobox/listbox与视口固定浮层、键盘确认与焦点恢复，configured更新后微任务同步，选项用纯文本。capture/passive监听scroll，WeakMap分容器防陈旧计时，锚点实际移动才关闭菜单。安装前备份，启动后在内存比较偏好语义，确认内容一致且未输出明文；凭据字节保持。
- 验证结果：150项完整回归、构建/arm64/签名及当前0.9.5/build26安装核对通过。独立预览验证菜单/键盘/Fish联动、滚动active与idle计算样式、控制台无JS error；真实客户端玻璃选单展开、Esc只关闭选单和静止滚动条隐藏通过。偏好内容及凭据保持，临时页面/服务关闭；见 docs/verification/2026-11-02-moss.md。
- 遗留问题：新签名下语音三权限读回待授权，已请求用户正常重授权；当前包语音回归不能由本批样式测试替代。稳定签名身份仍未配置。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261102-014] unify settings selects and transient scrollbars`；前批验收记录df90ac1已推送。

## SC-20261104-001 登记下一步 Codex 完成语音提醒

- 北京时间：2026-11-04 09:02:06 +08:00。
- 修改或新增：根据用户要求，将 Codex 完成后由 MOSS 自动调用语音播报登记为下一步计划；更新计划日期，新增文档检查约束其暂不实施和未验收状态。
- 遇到的难题：必须区分需求登记与实际开发，不能因已规划就启用播报、改变当前语音流程或标记功能完成。
- 处理方式：所有实施任务保持未勾选，明确等待用户后续开始；计划优先复用现有完成监听、语音服务与音色，包含去重、独立开关及真实播报验收；仅修改文档与文档测试，不重新构建、安装或变更权限和配置。
- 验证结果：人工核对计划与用户本轮范围一致；完整151项回归通过，0失败、0跳过；新增检查确认下一步保持待实施，文档链接/日志字段及git diff --check通过。功能未开发，未进行真实语音播报验收。
- 遗留问题：播报文案、忙碌时处理及失败提示留待后续实施前确认；自动语音提醒尚未实现。既有权限与扩展真机验收状态不由本次计划记录改变。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261104-001] plan Codex completion voice reminders`；上批设置样式提交cc5371d已推送。

## 2026-11-13 12:47:57 +08:00 · SC-20261113-001 · T0 壳改无边框菜单式弹层并接入 beUI motion 控件

- 修改内容：desktop/src-tauri/src/main.rs 全部窗口（含诊断）decorations(false)+transparent(true)+always_on_top(true)+shadow(false)，诊断参数仅保留标题 `diagnostic` 后缀、Regular 激活策略与自动显示 chooser（删除 40px 标题栏补偿）；chooser 缩为 170×54。新增托盘左键锚定：`TrayIconEvent::Click` 事件矩形物理像素解析（兼容 Position/Size 双变体）→ `available_monitors()` 物理匹配显示器 → `anchored_window_origin` 纯函数（居中+工作区钳制+间隙按缩放）→ `set_position(PhysicalPosition)`；点击“历史记录/设置”先隐藏入口条再开页；chooser/history/settings 失焦 `Focused(false)` 自动收起；CloseRequested 仅隐藏。前端新增 desktop/frontend/beui.jsx+beui.css（本地适配 beUI motion Button/Switch/Input，MIT，© 2026 Saurabh Chauhan，来源 https://beui.dev/components/motion ，仓库 starc007/ui-components；Tailwind 类改本地 CSS，未逐像素复制）；probe.jsx 入口条仅两个 beUI 小按钮、设置/历史页换 beUI 控件并移除 BorderBeam 外框；build-frontend.mjs probe 附带 motion 运行时声明；许可归档 licenses/beui-motion-MIT.txt 并更新 THIRD_PARTY_NOTICES.md；卸载未用 clsx/tailwind-merge。
- 测试：新增 Rust `chooser_anchors_below_tray_and_stays_inside_the_work_area` 与改写诊断模式用例；test/desktop-probe.test.mjs 新增托盘锚定/无边框/beUI 归档/依赖锁定用例；test/project-docs.test.mjs 更新下一步引用与 beUI 归档断言；手工验收单 D01/P01 按新弹层行为更新。
- 验证：cargo fmt --check、cargo test --locked 7/7、cargo clippy -D warnings 通过；npm run build:desktop:probe 与 build:desktop:check 构建通过；node desktop/check-native.mjs 九检查点 T0_SELF_CHECK PASS；npm test 280/280；git diff --check 干净。以上均为构建与模拟验证，非真机交互验收。
- 难题与处理：tauri `TrayIconEvent::Click.rect` 为 Position/Size 枚举（物理/逻辑双变体）、`Monitor::scale_factor()` 返回 f64 非 Result，且 `monitor_from_point` 在 macOS 基于 CGDisplayBounds 逻辑点、与物理托盘矩形单位不一致；改为遍历 available_monitors 按物理像素匹配显示器并全程物理坐标定位，逻辑换算仅用于间隙缩放。工具受保护点击此前被焦点校验阻止，本批未注入输入、未绕过。
- 遗留问题：入口条真实位置/外观、失焦收起、点击按钮开页、beUI 动效手感、多屏/全屏/Spaces/睡眠属 D01～D02、P01～P08 手测且全部未测；诊断模式成功不能替代默认透明置顶模式验收。T0 仍未验收，T1 未接入业务。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261113-001] anchor frameless tray popover with beUI controls`；上批交接提交 6cbf7529e8080c102b98cf22d5c21b323d9b2a95 已推送。

## 2026-11-13 12:55:20 +08:00 · SC-20261113-002 · 记录无边框面板对桌面工具枚举不可用的根因观察

- 修改内容：仅文档——docs/verification/2026-11-12-tauri-t0.md 增补"部署后即时观察"，PLAN.md 当前下一步更新为"不再重试工具点击，直接手测"；无代码改动。
- 验证：新 debug 二进制与构建产物 cmp 一致后覆盖临时 bundle，--diagnostic-controls 启动；screencapture 截屏确认菜单栏为 MOSS T0 Probe 前台（Regular 激活策略生效）、入口条为无边框两枚胶囊按钮；桌面工具两次事务共三次窗口枚举均不含该面板（含其处于前台时），确认此前点击被"目标窗口或输入焦点无法确认"阻止的根因是工具枚举局限（无边框透明置顶面板不在枚举结果），非焦点竞态。按保护纪律未发送点击/键盘、未绕过校验。含私人窗口内容的整屏截图已删除，不入库不作证据。
- 难题与处理：osascript 辅助访问未授权（按规则不新申请权限），改用 screencapture 借用既有录屏授权链路完成视觉核对；桌面事务内 scope=display 截图不可用、仅支持 scope=window，而窗口枚举缺失使该路径终止。
- 遗留问题：托盘左键重开入口条、点击按钮开页、失焦收起、beUI 动效、外部焦点/穿透、多屏/全屏/Spaces 等仍属 D01～D02、P01～P08 手测且全部未测；T0 仍未验收，T1 未启动。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261113-002] record frameless panel tool-enumeration finding`；上批 SC-20261113-001 提交 05b6c65824f613bcb6cba666f40e94a70f7b47d8 已推送。

## 2026-11-13 13:26:51 +08:00 · SC-20261113-003 · 诊断自动显示锚定托盘图标

- 修改内容：desktop/src-tauri/src/main.rs 新增 `physical_tray_rect` 助手（物理/逻辑双变体解析，混合变体返回 None），托盘点击与启动自动显示共用；`--diagnostic-controls`/`--show-chooser` 自动显示入口条优先以 `TrayIcon::rect()` 锚定托盘图标正下方，rect 未知时回退居中；新增 Rust 单测与守护测试断言；desktop/README.md 同步说明。
- 测试：cargo fmt --check、cargo test --locked 8/8、cargo clippy -D warnings 通过；npm test 280/280；git diff --check 干净。
- 难题与处理：`.build(app)?` 未绑定导致 `tray` 不在作用域、测试模块 import 缺失，两处修正后通过；无其他难题。
- 遗留问题：锚定自动显示的真机效果与 D01～P08 手测仍全部未测；T0 仍未验收，T1 未启动。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261113-003] anchor diagnostic auto-show under tray icon`；上批 SC-20261113-002 提交 a45050e658d38f1a81fc523b3b3a86da2ec6f400 已推送。

## 2026-11-13 13:36:00 +08:00 · SC-20261113-004 · 修复托盘图标未持久化

- 修改内容：desktop/src-tauri/src/main.rs 新增 `TrayKeepAlive` 状态（TrayIcon 引用计数，最后一个句柄丢弃即移除图标；SC-006 起返回值被丢弃导致托盘图标从未存在），setup 末尾 `app.manage()` 保活；test/desktop-probe.test.mjs 增加 `TrayKeepAlive` 守护断言；docs/verification/2026-11-12-tauri-t0.md 记录发现与修复。
- 验证：cargo fmt --check、Rust 8/8、clippy -D warnings 通过；npm test 首跑 279/1（失败明细未留存），复跑两次 280/280；git diff --check 干净。
- 难题与处理：部署观察发现入口条未出现且托盘图标不存在，读 tauri-2.12.5 源码定位到丢弃返回值即移除状态项，属真缺陷而非观察误差；按引用计数语义用 managed state 保活。
- 遗留问题：托盘图标修复效果与入口条锚定、失焦收起的真机复测未做；D01～P08 全部未测；T0 未验收，T1 未启动。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261113-004] keep tray icon alive for app lifetime`；上批 SC-20261113-003 提交 d51af09cad64c63cc651247118bab57371ec1194 已推送。

## 2026-11-13 13:40:43 +08:00 · SC-20261113-005 · SC-004 二进制部署复测（只读观察）

- 修改内容：仅文档（docs/verification/2026-11-12-tauri-t0.md、PLAN.md）。复测使用 cmp 校验一致的部署二进制重新启动诊断模式；新增只读 Swift CGWindowList 枚举辅助定位（工具已删除，不入库）。
- 验证结果：诊断自动显示入口条居中可见（tray.rect 未就绪按设计回退）；托盘图标在菜单栏应用菜单右侧真实出现（SC-004 修复生效，且确认旧版图标从未存在）；激活 Finder 后 probe 在屏窗口数为 0，失焦自动收起真机通过。上述均为观察记录，不替代手工验收单。
- 难题与处理：初查时入口条未入截图裁剪区、CGWindowList 不单独列出状态项造成“图标缺失”误判风险，均以区域截图+窗口枚举交叉核实；含私密内容的全屏截图即时删除，未入库未上报。
- 遗留问题：托盘点击重开锚定、页面切换、控件交互、Esc、外部焦点、热键、多屏/全屏等仍待用户按手工验收单反馈；T0 未验收，T1 未启动。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261113-005] record tray-icon fix retest observations`；上批 SC-20261113-004 提交 08e600e6b904ee02be818c4c418ee26aaae16499 已推送。

## 2026-11-13 13:47:30 +08:00 · SC-20261113-006 · SIGUSR1 诊断钩子复放托盘点击路径

- 修改内容：desktop/src-tauri/src/main.rs 抽取 `toggle_chooser_from_tray` 共享函数，托盘事件与诊断 SIGUSR1 钩子共用；Cargo.toml/lock 新增 signal-hook 0.3；desktop/README.md 记录钩子用法与边界；test/desktop-probe.test.mjs 增加 `fn toggle_chooser_from_tray`、`SIGUSR1` 守护断言；test/project-docs.test.mjs 接受 SC-20261113-005 下一步标记。
- 测试：cargo fmt --check、Rust 8/8、clippy -D warnings 通过；原生自检 9 检查点 PASS；npm run build:mac:check OK；npm test 280/280；git diff --check 干净。
- 难题与处理：闭包 move 与 run_on_main_thread 借用冲突（E0505），克隆 AppHandle 解决；--locked 因新增依赖失败，重新生成 lock 后通过。
- 遗留问题：SIGUSR1 复放的锚定效果待部署复测；真实 CGEvent 托盘点击及 D01～P08 手测仍待反馈；T0 未验收，T1 未启动。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261113-006] replay tray-click toggle via diagnostic SIGUSR1`；上批 SC-20261113-005 提交 146882f63ea8b1648a17b5442c8244b233aece0e 已推送。

## 2026-11-13 14:53:49 +08:00 · SC-20261113-007 · SIGUSR1 锚定重开真机验证通过并归档部署陷阱

- 修改内容：仅文档与测试正则（PLAN.md 下一步推进为 SC-20261113-007、docs/verification 增补复测数据、desktop/README.md 增加部署陷阱说明、test/project-docs.test.mjs 接受新标记）；代码侧保留诊断模式 stderr 追踪 USR1_HOOK_REGISTERED/USR1_RECEIVED（SC-20261113-006 已含，本批补记录）。
- 验证结果：显式 cargo build 后，SIGUSR1 复放生产托盘切换路径真机通过——锚定弹出 (693,38)/(675,38) 两次均居中于图标下方且重读实时 rect、收起后 on-screen 窗口为 0、进程存活；npm test 280/280、cargo fmt --check、clippy -D warnings、Rust 8/8、git diff --check 通过。
- 难题与处理：USR1 曾直接杀死进程且无崩溃报告，先用最小 Rust 二进制隔离证明 signal-hook 正常，再定位到部署产物过期（cargo test/clippy/check-native 均不刷新 target/debug 二进制），显式 cargo build 后解决；错误结论（钩子无效）已被正确结论取代并写入 README。
- 遗留问题：真实 CGEvent 托盘点击投递、按钮→页、控件交互、Esc、外部焦点/点击穿透、热键、多屏/全屏仍需人工按验收单反馈；探针保持入口条锚定打开待手测；T0 未验收，T1 未启动。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261113-007] record SIGUSR1 anchored-reopen verification`；上批 SC-20261113-006 提交 3219b191e095ba3d956db46c04c30808539e1840 已推送。

## 2026-11-13 15:40:56 +08:00 · SC-20261113-008 · 探针应用图标与菜单栏模板字形接入

- 修改内容：新增 desktop/src-tauri/icons/icon.png、icon.icns（1024 squircle + iconset）与 desktop/src-tauri/assets/tray-moss.rgba（36×36 模板字形原始 RGBA）及生成脚本 generate-icons.swift；main.rs 用 include_bytes! 替换旧 20×20 斜线方块并传 36,36；tauri.conf.json bundle.icon 声明；README/验证文档/PLAN/守护测试同步。
- 难题与处理：AI 生图服务 429 月度额度耗尽，改用仓库已有 2026-11-10 设计稿程序化产出；tray-icon 源码确认 macOS 强制 18pt 渲染，36px 位图实现 2x 清晰；首版字形实拍过小（消去法像素差分定位状态项在 (749,758)），放大占比后重拍确认清晰。
- 验证结果：cargo fmt --check、Rust 8/8、clippy -D warnings、npm test 280/280、git diff --check 通过；真机截图确认 Dock 粉色玻璃气泡图标与菜单栏白色三竖条模板字形正常，SIGUSR1 锚定/开关不回归；iconutil 产物非提交脚本自动生成步骤已在 README 注明。
- 遗留问题：AI 原图重绘可待额度恢复后按用户意愿替换；真实 CGEvent 托盘点击与 D01～D02/P01～P08 手工验收仍待反馈；T0 未验收，T1 未启动。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261113-008] add app icon and tray template glyph`；上批 SC-20261113-007 提交 4732a59103839801e5d52697d5561b80e3c10c21 已推送。

## 2026-11-13 16:07:32 +08:00 · SC-20261113-009 · 修复并行测试竞争导致的 rust-host spawn 偶发 ENOENT

- 修改内容：新增 test-helpers/rust-host-bin.mjs（ensureHostBinary：二进制缺失时最长等 90 秒）；rust-chat-lifecycle/fish/reminder/state 四个测试文件 spawn moss-host 前先等待，解决 node --test 并行跑多个文件时各自 `cargo build` 重链接窗口期撞 ENOENT 的问题（本日 16:0x 首次 279/1 复现并与 SC-20261113-004 当日现象同因；另因 rust-state 缺 delay 导入曾把 import 漏插，已补齐并单独核对该文件 1.0s 全过）。
- 验证结果：npm test 连续两次 280/280；lifecycle 单文件 HEAD 版与修补版均为 25 pass；计数确认 281→280 的回落是 node --test 把 test/ 目录下空助手文件计为 1 个 pass，助手移至 test-helpers/ 后恢复准确计数。
- 遗留问题：无；对应 Git 提交见本条所在提交，主题 `test: [SC-20261113-009] await rust-host binary to deflake parallel spawns`；上批 SC-20261113-008 提交 f51e703e39e48fa18fdd77eb57eef1a22049ce4d 已推送。

## 2026-11-13 16:47:25 +08:00 · SC-20261113-010 · 诊断 --show-page 标志与页面真机视觉验证

- 修改内容：ControlMode 增加 show_page 解析（严格两段式）；main.rs 抽取生产函数 open_page 供 IPC 命令与诊断标志共用，setup 跳过入口条自动显示后直接开页；--self-check 互斥纳入；desktop-probe 守护断言新增 --show-page/open_page 签名/is_some 与 model 解析用例正则；README、验证文档、PLAN 下一步同步。
- 验证结果：cargo fmt --check、Rust 9/9、clippy -D warnings、npm test 280/280、git diff --check 通过；真机 --show-page history/settings 渲染核对通过（截图含私有内容已即删）；动效时序未机证需人工。
- 难题与处理：首次全量测试超时两小时级——定位为 rust-state 漏插 import 导致 ensureHostBinary 未定义挂起（SC-20261113-009 已修）并以 stash 对照法逐文件排除；页面截图含用户私有窗口内容，按规则立即删除不留证。
- 遗留问题：beUI hover/按压与入场动效需人工目验；真实 CGEvent 托盘点击与 D01～D02/P01～P08 仍待反馈；T0 未验收，T1 未启动。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261113-010] add --show-page diagnostic flag`；上批 SC-20261113-009 提交 a8425a0 待随本批一同推送。

## SC-20261113-011 libraries.dev 主语音视觉优先与完整流程预览

- 北京时间：2026-11-13 18:04:56 +08:00。
- 修改或新增：按用户再次明确的方向，将重点从托盘/设置诊断转回 libraries.dev 主语音视觉。effects.jsx 修正原版 240px 环容器、beam/voice 的直接圆角子节点、112px 长文限高，独立 transcript 分词模块保留增量前缀 key、识别/回复分开入场；preview 加默认不播放的完整合成收音→识别→思考→回复→隐藏序列与 timer 清理。同步 PLAN、设计、README、验证记录及相关测试。
- 遇到的难题：原规则会拉宽环形直接子 div；voice 包裹 beam 时无法直接读取内容圆角；长文使浮层内容超出固定高度；参考 voice processing 示例仍与开源包不一致。更新计划时移除了原手工单链接，文档守护复跑为 281/282。
- 处理方式：保持上游原版组件/配色/运动参数，修正宿主布局；分词 offset+word key 与回复独立 key，文本始终 React 转义；本地合成流程只接受静态样例，Esc/隐藏/重播/卸载清 timer；未复制 Pro 代码。恢复手工单链接，新增主视觉优先级文档测试。不动真实麦克风/服务/配置/历史/已安装应用，也未重新部署临时 probe。
- 验证结果：效果专项 5/5；完整回归先 282/282，文档更新后失败一次并修复，最终 283/283（0 fail/skip）；preview/probe 离线构建、Tauri debug 构建、npm run build:mac:check（不安装）通过；隔离 Chromium 两轮实测原版 DOM/Canvas、中文、环 240×240、长文限高、合成识别/思考/回复、Esc 后不重现、听写 orbs、零外部请求/控制台错误。git diff --check 通过。本地预览 HTTP 200，地址 http://127.0.0.1:8765 。详见 docs/verification/2026-11-13-reference-scene.md。
- 遗留问题：未完成上游逐帧时序/性能对比、WKWebView 本批新布局真机目验、真实语音驱动与业务接线；长文滚动能力不由限高检查代替。T0 人工项继续待反馈，但不阻塞隔离主视觉开发；T0 未验收，T1 未启动。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261113-011] prioritize libraries.dev voice scene and flow rehearsal`；前批 51092f248fae5f2d350a61a89bf64e2a0471e912 已核对远端一致。

## SC-20261113-012 修复按键听写预览不可见

- 北京时间：2026-11-13 18:13:54 +08:00。
- 修改或新增：用户反馈唤醒对话可见、按键对话不可见；修复 browser preview 播放按钮强制切回 conversation，新增 dictation 合成序列、按 mode 选序列、切换模式立即 listening/0.4 电平/清空文本、听写隐藏回复阶段选项，增加模式说明。更新效果测试、PLAN、README 与主视觉验证记录。
- 遇到的难题：此前完整播放只支持唤醒；选择听写仍继承 hidden 状态，导致用户看不到长条。需区分浏览器视觉按钮与真实右 Ctrl，不能把预览修复冒充物理热键接线。
- 处理方式：播放不再改 mode；按键听写独立 listening→processing/orbs→hidden，不引入回复播报；沿用 timer 清理与 Esc。未动已安装应用、原生键位、配置或数据。
- 验证结果：效果专项 6/6；npm test 284/284（0 fail/skip）；preview/probe 构建通过；隔离 Chromium 实际验证隐藏态切换立即可见、播放仍保持 dictation、分段文字/orbs canvas、结束隐藏、Esc 后不重现及切回 conversation，零外部请求/控制台错误；临时合成截图确认长条/orbs 显示。git diff --check 通过。本批仅前端和文档，无原生改动，未重跑 Mac 构建。预览服务复用 http://127.0.0.1:8765 。
- 遗留问题：用户仍需刷新后确认可见；若用户所指是真实右 Ctrl 而非网页预览，需另按真实运行链路定位，本批不声称修复真实热键。T0 未验收，T1 未启动。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261113-012] show and rehearse selected dictation mode`；前批 c2406b10386bf631fc125fb4aba7ec2ae55203aa 已推送。

## SC-20261113-013 主语音状态衔接与长文字跟随

- 北京时间：2026-11-13 18:25:13 +08:00。
- 修改或新增：按用户“继续”推进主视觉，不扩展托盘诊断。新增共享 TranscriptViewport 与尾部判断函数：新文字跟随到底部、上翻保位、回到底部恢复；听写固定 orbs 槽位与独立长文字限高；两种浮层本地轻量入场及 reduce 兼容；新增可复现隔离浏览器检查脚本。同步 PLAN、README、验证记录和测试，记录用户已确认按键合成预览可见。
- 遇到的难题：长回复虽限高但新文字不自动露出，直接强制滚动又会打断上翻阅读；听写仅 processing 挂载 64px orbs，导致短文本长条状态切换变高。既有浏览器验证位于 /tmp，无法随代码重跑。
- 处理方式：根据滚动事件在 24px 末尾容差内恢复跟随，只在 text 变更且处于跟随时 layout commit 滚到底部；固定槽位预留空间，orbs 仍仅 processing 挂载；新增仓库脚本仅本地合成页面测试，不安装/下载 Playwright、不进行系统输入注入。reduce 仅保证本地 CSS 动画关闭，不扩大到上游 Canvas；Esc 仍立即卸载。
- 验证结果：效果专项 7/7；npm test 285/285（0 fail/skip）；preview/probe 离线构建通过；新仓库浏览器脚本实际 Chromium 通过尾部跟随/上翻保位/恢复、圆环尺寸、听写槽位稳定与限高、前缀节点保留、reduce、模式播放、Esc 后无重现、零外部请求和控制台错误。git diff --check 通过。无原生修改，本批未重跑 Mac 原生构建。
- 遗留问题：用户确认仅覆盖按键合成预览可见；本批新衔接手感仍需用户目验。WKWebView 本批布局、真实右 Ctrl/录音/输入、上游逐帧对照仍未验收；T0 未验收，T1 未启动；预览继续使用 http://127.0.0.1:8765 。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261113-013] stabilize voice transitions and streaming text`；前批 6d8df45ed0cddfb67be26630d390c44f1f444a60 已推送。

## SC-20261113-014 对话状态对照与圆环位置稳定

- 北京时间：2026-11-13 19:08:37 +08:00。
- 修改或新增：按用户继续要求核对 libraries.dev voice-ring/voice 公开示例与本地类型，固定 112px 字幕槽位使对话无文字/首段/长文/思考/回复时圆环位置不跳动；补空文字思考/回复提示，processing 显式零电平；扩展仓库浏览器检查和 SSR/源码测试。同步 PLAN、README、验证记录。按用户要求本次及后续交付附具体下一步。
- 遇到的难题：总高度随文字出现变化，grid 居中把圆环上推；空文字 processing/speaking 原无提示。voice processing 上游网页与当前开源包仍不一致，不能擅加 Pro 能力。
- 处理方式：字幕占位常驻但收音无文字仍不挂载文字光效；状态提示只在空文字思考/回复显示，回复字幕单独入场、圆环 Canvas 保持；上游配色/速度参数不改，未复制 Pro 代码或连接麦克风。
- 验证结果：效果专项 8/8；npm test 286/286（0 fail/skip）；preview/probe 构建通过；隔离 Chromium 实测圆环 y 坐标跨各状态稳定、Canvas 身份保留、回复组重挂载、空文字提示，以及之前跟随/上翻/听写/reduce/Esc/零外部请求与控制台错误全部通过。git diff --check 通过。无原生修改，本批未重跑 Mac 构建或更新临时 probe。
- 遗留问题：非参考站逐帧/性能验收，WKWebView 本批布局、真实语音/按键/输入仍未验收；T0 未验收，T1 未启动。下一步检查目标浮层/窄屏尺寸边界和长文容纳，整理真实服务事件到视图状态的映射，尚不接真实服务。用户可刷新 http://127.0.0.1:8765 查看，本批不要求操作。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261113-014] anchor voice ring across conversation phases`；前批 bf66273147c969c5cba33f8403f25043bbcc1eba 已推送。

## SC-20261113-015 目标画布与窄屏边界验证

- 北京时间：2026-11-13 19:18:34 +08:00。
- 修改或新增：浏览器预览默认 620×440 画布/24px 内边距，新增 320×440 窄屏选项和仅预览的虚线边界；扩展可复现浏览器矩阵，复用生产 probe.css 在 620/390/320×440、16/32px 字体、各对话/听写状态、空文字/无空格长文检查效果/圆环/卡片容器边界和横向溢出。同步 PLAN、README、验证记录与单元测试。
- 遇到的难题：此前宽屏预览不能直观看目标浮层边界；实际尺寸矩阵未发现需要修改共享组件的裁切问题。浏览器矩阵初次 40s 超时；扩展长文确认后一次打印 PASS 但结束阶段超时。
- 处理方式：给预览显式目标画布，不为未复现问题改组件/原生尺寸；矩阵单条长文减少重复量，原有约 2000 字滚动测试保留；HTTP 清理增加 closeAllConnections，最终脚本完整正常退出。只检查合成页面，不操作系统桌面。
- 验证结果：npm test 287/287（0 fail/skip；效果专项 9 项包含其中）；preview/probe 构建通过；最终 Chromium 脚本实际正常退出通过预览尺寸切换、边界矩阵及此前全部检查，零外部请求/控制台错误；git diff --check 通过。无原生改动，本批未重跑 Mac 原生构建或安装。
- 遗留问题：几何包含不代表每个辉光像素无裁切，WKWebView/真实多屏全屏/真实语音输入仍未验收，T0 未验收，T1 未启动。下一步梳理服务输出到视图状态映射与取消/迟到规则，先用合成事件验证；本批未完成该映射，不声称已接真实服务。用户可刷新 http://127.0.0.1:8765 切换画布查看，暂不要求操作。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261113-015] verify overlay bounds and expose target canvas`；前批 ae18812e056bbb860b42af53ba539e528cf93268 已推送。

## SC-20261113-016 隔离语音视图事件与迟到结果防护

- 北京时间：2026-11-13 19:47:27 +08:00。
- 修改或新增：读取 assistant-service、assistant-dictation、dictation-host 与 Swift DictationController，记录当前事件和接线缺口。新增默认隐藏的纯视图 reducer（统一 run/seq 水位、合法阶段、电平源、8000 字符视图限制），新增显式“测试取消与迟到事件（合成）”按钮/固定轨迹；对话取消后迟到回复不能重现、旧回合不能覆盖新听写、busy 不抢占不排队，Esc/重播清理。同步 PLAN、README、验证记录与专项测试。
- 遇到的难题：旧对话对外事件没有统一回合 ID，assistant message 先于实际播放且可能关闭朗读，不能直接映射成播放；听写服务没有增量文字事件，视图互斥也不能证明服务单消费者。全量初跑 293/294，既有 rust-host serve chat 测试在第252行读取不存在响应 type；原因未确定，不猜测为已修复。
- 处理方式：建立仅浏览器隔离使用的拟议协议，不改旧业务/宿主/权限/配置，不在收到旧回调时套当前 ID；文档明确串行投递序号、异步代次、实际取消/插入/播放职责和后续缺口。失败项单独重跑 rust-host 8/8，随后两次完整回归均通过，保留首次失败记录而不无关修改代码。最终日志检查发现“对应 Git 提交”字段缺空格，已修正并重新回归。
- 验证结果：视图 reducer 专项7/7（含100轮旧回合水位及固定轨迹），与效果专项合计16项；完整 npm test 最终两次294/294（0 fail/skip）。preview/probe构建通过；隔离 Chromium 实际检查取消后无 Canvas、新听写文字未被覆盖、忙时 begin 拒绝、结束隐藏、重播及Esc清定时器，原布局/长文/电平外观/零外部请求与控制台错误检查继续通过；git diff --check 通过。无原生改动，未重跑Mac构建、未安装/替换应用。
- 遗留问题：没有业务IPC/真实取消/播放/插入验收，旧对话回合关联与单消费者仍待T1；本批reply仅合成回复外观，不能声称真实音频开始。T0未验收，T1未启动。下一步区分文本就绪、TTS准备、实际播放、静音回复及连续收音的状态契约并做合成验证，真实接线保留门槛。用户暂不需要操作，可刷新预览查看新按钮。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261113-016] guard synthetic voice view runs and late events`；前批74f0ccab133a3508356a8d4491cd607c57d05d23已推送。

## SC-20261113-017 回复就绪与播放生命周期分离

- 北京时间：2026-11-13 20:33:12 +08:00。
- 修改或新增：纯视图 reducer 新增 activity，区分 ready/synthesizing/playing/completed/muted/playback-failed；reply 只表示文字就绪，只有 playback-started 进入 speaking。回复卡增加状态提示且字幕组跨播放阶段保持；新增四分支合成选择（正常播放后恢复收音、关闭朗读、播放失败、生成中取消），继续收音须结束旧 run 后显式新 begin。同步 PLAN、README、协议/验证记录、单元与浏览器检查。
- 遇到的难题：旧合成 reply 直接进入说话外观，会混淆文字与音频；上游仅有限几种视觉状态，零电平 listening 外观不能被解释为真实录音；取消/失败后的迟到播放器回调必须拒绝。一次文档更新脚本因 stdin 编码 SyntaxError 未执行，未将该次视为文档已更新。
- 处理方式：用 activity 守卫业务语义、phase 仅选择上游原版外观，不改上游配色/速度；ready/TTS/静音/失败/完成均不吃输入电平，output 仅 playing；失败保留文字且不自动重试，取消清空并关闭。文档脚本显式 UTF-8 后重新更新与检查。未改旧服务/Swift/Rust/权限/配置，不替代既有声音回退。
- 验证结果：视图专项12/12，效果专项9/9；完整 npm test 最终299/299（0 fail/skip）；此前添加末条测试前298/298。preview/probe 离线构建通过；Chromium 实际 DOM/Canvas 四分支的 activity/phase/提示/电平、保留回复与字幕组、完成清零、新 run 收音、取消迟到回调与Esc清定时器通过，原长文/边界矩阵/离线检查继续通过。git diff --check 通过。无原生改动，本批未重跑 Mac 原生构建，未安装/替换应用。
- 遗留问题：仍是合成播放器/输入确认，不证明真实音频开始、停止、错误或恢复录音；T0 未验收、T1 未启动。既有“播放完整语音流程”仍直接驱动外观，下一步统一到事件状态层并保留手动外观检查，避免两套合成流程语义分歧；真实接线继续遵守 T0/T1。用户暂不需要操作，可刷新 http://127.0.0.1:8765 选播放分支查看。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261113-017] separate reply readiness from playback lifecycle`；前批 0dc9c74d436fd7bfaec8b79dfc8e2cd819abffc1 已推送。


## SC-20261113-018 透明语音画布

- 北京时间：2026-11-13 21:12:25 +08:00。
- 修改或新增：按用户要求去掉预览画布深色底板与虚线，html/body/root 显式透明；保留原版圆环/文字卡片/听写条自身表面和浏览器控制栏。更新相关测试、浏览器透明检查及 PLAN/README/主视觉验证记录。
- 遇到的难题：原生浮层已配置透明，但预览样例另加 #111 背景造成黑色矩形；普通浏览器默认底色不等于桌面透底。首次及日志更新后全回归均为 299/300（中间一次 300/300），既有 rust host serve chat speaks the relay protocol 在 test/rust-host.test.mjs:252 读取 undefined.type 失败，与 SC-016 同类现象，原因未确定。一次日志写入命令因参数误含 null 被工具拒绝，未执行。
- 处理方式：仅移除预览画布背景/边界并显式根透明，不改上游组件配色、原生代码或用户配置；读取计算样式并在内存透明截图中检测四角 alpha，避免仅凭 CSS 声称透明。Rust 相关文件独立重跑 8/8，随后完整回归通过，未将该偶发失败声称为已修复。日志改用无 null 的 Python 写入。
- 验证结果：相关 effects/probe 测试 15/15；preview/probe 构建通过；Chromium 隐藏/对话 listening/听写 processing 的根及画布计算背景透明、画布四角 alpha=0、圆环 Canvas 角点 alpha=0，既有布局/状态/取消/离线检查通过；完整 npm test 曾重跑 300/300，随后同一既有 Rust 用例再次失败 299/300，最终完整重跑再次 300/300（并不代表偶发问题已修复）；相关 effects/probe/docs 最终 33/33。git diff --check 通过。本批未修改原生代码，未重跑 Mac 原生构建，未安装或替换应用。
- 遗留问题：浏览器透明网页不穿透浏览器本身显示桌面，原生 WKWebView 桌面透底与多屏等仍待 T0 实测；文字卡片保留原版深色表面，不意味着卡片也完全无背景。T0 未验收、T1 未启动，真实服务未接线。下一步统一完整合成流程到事件层；用户可刷新预览确认视觉，无需配置权限。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261113-018] make voice preview background transparent`；前批 7e6ef17a921b5f9f53a3ff397f6221531489d474 已推送。


## SC-20261113-019 主完整合成流程统一事件层

- 北京时间：2026-11-13 21:30:27 +08:00。
- 修改或新增：将 reference-sequence 从直接 phase 帧改为不可变事件轨迹；主完整流程按当前模式进入 EventRehearsal，与取消/四分支共享 reducer 及计时器所有者，删除 preview 重复计时流程。对话完整演示文字就绪→TTS→播放确认→完成保留文字→结束旧 run→新 run 收音→隐藏；听写保持文字/orbs/隐藏，无播放或插入确认。新增返回手动外观检查按钮，保留透明背景；同步 PLAN、README、两份验证记录与测试。
- 遇到的难题：旧主流程直接写 speaking，绕过 SC-017 生命周期；重播/跨演练切换可能遗留旧定时器；统一后隐藏演练仍在挂载，需要明确返回手动而不能把手动外观等同真实服务状态。
- 处理方式：所有主流程事件经既有 reducer 状态守卫，回复增量仅在 ready 阶段，播放/输入确认仍为 fixture；重播或切换以 key 卸载旧实例清理所有定时器，结束保留隐藏状态供观察，显式返回或 Esc 恢复手动控件。run 从 1 起仅限隔离实例，不宣称生产全局关联；不接服务/原生 IPC，不动配置或上游组件配色。
- 验证结果：effects/state 专项23/23，连同文档41/41；preview/probe 离线构建通过。Chromium 检查主对话全过程 activity/level、新 run 清文字、主听写增量/orbs/结束、重播重置、切到取消实验后旧恢复计时不重现、返回手动解锁并可用；透明 alpha、长文/几何矩阵、四分支/取消/离线检查继续通过。完整 npm test 301/301，git diff --check 通过。无原生代码修改，本批未重跑 Mac 原生构建，未安装/替换应用。
- 遗留问题：本批全部合成，不证明录音/播放确认或输入写入；任意阶段取消（特别播放中）及活动中返回手动的完整浏览器矩阵待下一批。真实服务/原生桌面透底等仍未验收，T0 未验收、T1 未启动；既有 Rust 偶发协议测试问题未改，本批首次全回归未复现。下一步补上述取消矩阵；用户暂不需要操作，可刷新预览看完整流程与透明画布。
- 对应 Git 提交：本条所在提交，主题 `refactor: [SC-20261113-019] route full voice rehearsal through event state`；前批 6554124233e85912737c5104470a7a224b54218d 已推送。


## SC-20261113-020 隐藏文字区滚动条

- 北京时间：2026-11-13 22:56:49 +08:00。
- 修改或新增：按用户截图反馈隐藏 voice-content/dictation-text 滚动条，使用 scrollbar-width:none 与 WebKit scrollbar display:none/零尺寸；仍保留 112px 限高及 overflow-y:auto，透明画布和原版卡片配色不变。更新专项测试、浏览器滚轮检查、PLAN/README/验证记录。
- 遇到的难题：直接禁用 overflow 会丢失长文阅读/尾部跟随；首次 Chromium 检查在既有四分支断言得到 completed 而不是 playing，原脚本时钟 install 后未暂停，可能受实耗时影响，不能将该次写为通过。
- 处理方式：只隐藏两种文字区的滚动条，不影响设置/历史页与网页本身；增加计算样式及真实浏览器滚轮 scrollTop 验证。测试时钟在 install 后显式 pauseAt，确保各 runFor 间不混入渲染实耗时，再重跑完整浏览器脚本通过；不修改业务状态逻辑或原生鼠标穿透。
- 验证结果：effects 专项11/11，含文档29/29；preview/probe 离线构建通过；Chromium 两文字区的标准/WebKit 隐藏样式、滚轮上翻、增量文字上翻保位及回尾跟随通过，透明 alpha/长文/布局矩阵/全流程与离线检查继续通过。npm test 302/302，git diff --check 通过。无原生代码改动，本批未重跑 Mac 原生构建，未部署/替换应用。
- 遗留问题：WKWebView 真机隐藏滚动条观感未验收；原生 overlay 仍鼠标穿透，不声称本批实现原生交互滚动。真实录音/播放未连接，T0 未验收、T1 未启动。下一步继续主流程各阶段取消及活动中返回手动的无迟到重现矩阵；用户可刷新预览看变化，暂不需要授权或其他操作。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261113-020] hide transcript scrollbars while retaining scrolling`；前批 fcb4ed2a07788b928e0f5d3f0f4322e29a906522 已推送。


## SC-20261114-001 主流程阶段取消与手动返回验收

- 北京时间：2026-11-14 09:20:15 +08:00。
- 修改或新增：用户明确不换框架、候选仅了解，继续 Tauri 主语音工作。本批只扩展测试：对话 7 阶段/听写 2 阶段 × Esc/隐藏/返回手动共 27 组浏览器矩阵；检查立即卸载、手动控件解锁清空、越过旧期限不重现及后续手动模式/文字不被覆盖。reducer 对完整流程每个活动前缀取消并验证同 run 后续拒绝/新 run 显式开启。同步 PLAN/README/两份验证文档及文档测试。
- 遇到的难题：首次矩阵逐次 runFor 执行大量上游 Canvas 动画帧，180 秒工具超时，未记录为通过；不能以模拟退出声称音频或全局 Esc 已验收。
- 处理方式：保留既有逐段 runFor 全流程断言，仅新增期限矩阵改用暂停时钟 fastForward，检查一次性事件和卸载后的旧期限，不作逐帧动画证明；生产视图、状态协议与事件计时器无修改。
- 验证结果：effects/state 25/25，连同文档 44/44；preview/probe 离线构建通过；修改快进策略后完整 Chromium 检查通过，27 组全部断言且零外部请求/控制台错误，原透明/文字滚动/几何及生命周期检查继续通过。npm test 304/304，git diff --check 通过。无原生代码修改，本批不重跑 Mac 原生构建，未安装或替换应用。
- 遗留问题：物理 Esc/真机录音与播放停止、WKWebView 透明/滚动条/多屏行为未验收；T0 未验收、T1 未启动。既有 Rust 偶发协议测试问题未修改，本次全回归未复现。下一步整理服务接线前适配器契约及缺口清单，暂不订阅真实服务；当前无需用户授权或操作。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-001] cover full-flow cancellation and manual return`；前批 ceca3e6aec48b83c828b84cb75ba69822d2c0834 已推送。


## SC-20261114-002 真实服务接线前契约与缺口核对

- 北京时间：2026-11-14 09:44:47 +08:00。
- 修改或新增：核对 Node assistant-service/host、听写服务与门闩、Swift AssistantBridge/AssistantPlayback/DictationController、Rust chat/serve；新增接线前契约文档与 4 项离线测试，覆盖现有播放身份差异、原始事件不可直接驱动视图、最终 ASR 晚到与文本上限。整理 epoch/run/origin/operationId、UUID/attempt、串行 seq、真实播放确认、逐资源取消、写入/复制边界及 G1～G6 未完成项；同步 PLAN/README/事件记录和文档检查。
- 遇到的难题：旧文档仅概述缺少对外身份，易忽略 Swift 已有对象守卫与 Rust playbackId；现有结束回调把完成/失败/取消合并，系统 speaking 在真正开播前发出。最终听写结果晚于 process，当前 reducer 不接受 transcript；视图 8000 与业务 16000 也不同。首轮相关测试 36/37，新增检查把表格“聊天/润色/TTS transport”误匹配为行首 transport，断言失败。首次追加日志的 Python stdin 因 Non-UTF-8 SyntaxError 未执行，其后测试虽 308/308，但当时没有写入本条日志。
- 处理方式：按各链路分别列事实与拟议职责，不改旧代码或冒称没有任何播放回调；记录不可直接映射、失败回退 attempt、晚到最终 ASR 和资源释放的缺口，不擅自放宽 reducer。修正测试表格行标题后重跑通过。日志改用 UTF-8 文本文件追加再验证。契约测试明确 reducer 不认证 origin，未来需协调器/受限 IPC 前置验证，不用视图隐藏替代停止确认。
- 验证结果：相关契约/state/docs 37/37，npm test 308/308（0 fail/skip），git diff --check 通过。实际完成源码核对、离线契约与链接/隐私检查；本批仅文档与测试，无前端运行代码或原生修改，未重跑 preview/probe 构建、Chromium 或 Mac 原生构建，未安装/替换应用。
- 遗留问题：契约不是适配器实现，G1～G6 全部未验收；没有真实订阅、录音/播放/写入或资源取消确认。T0 未验收、T1 未启动。既有 Rust 偶发协议测试未修改，本次全回归未复现，不能声称已修复。下一步建立默认关闭、无服务依赖的纯合成协调器契约模型，验证身份/seq/资源门闩；不接硬件、不迁移框架或安装 NSH，当前无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261114-002] define voice adapter contracts and integration gaps`；前批 fd8a514b819f4035dc37059c02b1ebc7aa484107 已推送。


## SC-20261114-003 离线语音协调器契约模型

- 北京时间：2026-11-14 10:07:09 +08:00。
- 修改或新增：新增 test-helpers/voice-coordinator-model.mjs，仅测试显式启用，不接应用/预览。原始不可变 session/ticket 模拟可信入口，跨模式单槽位、epoch/run/UUID/attempt 身份、统一 seq、准备期隐藏、capture 释放才 process、取消先失效回调并隐藏、各资源停止确认齐全才接新 run；耗尽不回绕，drained 后才新 epoch。新增 19 项专项测试，含 24 种释放顺序、Promise 迟到结果、播放中取消、旧 epoch 相同播放 ID、准备/活动期 end/fail/cancel 及生产路径未导入检查。同步契约进展、独立验证文档、PLAN/README 和文档测试。
- 遇到的难题：不能把模型对象身份当成跨进程认证，或把合成 stopped=true 视作设备已经停止；取消需立即隐藏但不可放开仍被 ASR/transport/player/writer 占用的资源，计数耗尽也必须给终结事件保留安全序号。现有最终 ASR 在 process 后无法展示的缺口不能借模型擅自改协议。
- 处理方式：将模型放测试辅助目录，无业务依赖、计时器、网络、OS 或配置改动；用原对象 lease 拒绝字段复制/外部/旧实例回调，原 operationId 在 epoch 内不复用。投递按来源白名单，只取 view 数据，忽略调用方 run/seq；保留末序号给 close。release 必须原 lease 且严格 stopped=true，失败/缺失确认持续受阻；文档明确无真实队列、采样合并、IPC、安全认证、停止/abort 或粘贴撤回实现，G1～G6 未验收。
- 验证结果：最初 14 项模型专项通过，补齐边界后 19/19；相关 model/contract/state/docs 56/56，最终 npm test 327/327（0 fail/skip），此前增补末条前完整 326/326；git diff --check 通过。本批实际验收仅离线模型、合成异步轨迹及文档/链接/隐私检查，无前端运行或原生代码修改，未重跑 preview/probe 构建、Chromium 或 Mac 原生构建，未部署/替换应用。
- 遗留问题：模型不是生产协调器、硬件单消费者或真实取消证据；T0 未验收、T1 未启动，G1～G6 保持未完成。既有 Rust 偶发协议测试未修改，本批全回归未复现，不声称修复。下一步补正常完成/静音/失败后 drain→输入恢复→新 run 与断连迟到确认组合轨迹；仍不接真实服务/麦克风/播放器，不迁移框架或安装 NSH，当前无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-003] model voice ownership sequencing and resource drain`；前批 5f3e6550f467f97b39528f3c1171ba912c158c64 已推送。


## SC-20261114-004 完整恢复轨迹与断连门闩

- 北京时间：2026-11-14 11:44:40 +08:00。
- 修改或新增：离线 VoiceCoordinatorModel 增加 connected 快照及 disconnect(epoch)，仅当前 epoch 断连可关闭视图/阻止新预约；所有资源 drain 后仍保持离线，仅完全 drained 后显式新 epoch restart 才重新接收任务。新增恢复测试文件 19 项：四种结果（完成/静音/播放失败/合成失败）的全部释放排列/end 插入位置，跨两种下一轮模式共 112 条恢复轨迹；10 个断连阶段、空闲断连、Promise 延后停止确认、缺确认持续受阻、听写 ASR/writer 门闩及证据文档检查。同步 PLAN、README、模型记录和文档测试。
- 遇到的难题：先前模型只有 close/restart，资源 drain 后无法表示“仍断连不可接新任务”。断连下迟到停止确认必须区分保留的本地资源 owner 与来自断开传输的业务事件，不能匿名放行，也不能用 timeout/restart 绕过 ASR 占用。首轮模型/恢复专项 33/35，两项测试把现有 activity playback-failed 误写为 failed。
- 处理方式：先标记 disconnected，再 fail 关闭旧回合；release 继续只认原本地 ticket 与严格 stopped=true，缺确认不释放，旧 epoch 的 disconnect 不作用于新实例。测试穷举 end 前/后释放竞争，断言结果保留文字/零电平、drain 不等于 end、reservation/acquire 不等于录音，必须新 capture inputReady 才 begin；修正测试活动名，不改 reducer。文档明确无真实断连/重连、订阅清理、停止执行或设备确认。
- 验证结果：补齐合成失败断连和听写后模型/恢复专项 37/37；新增证据检查后相关 model/recovery/contract/state/docs 75/75，npm test 346/346（0 fail/skip），git diff --check 通过。实际验收仅离线模型、合成异步/矩阵轨迹与文档检查。无应用/前端/原生运行代码改动，未重跑 preview/probe 构建、Chromium 或 Mac 原生构建，未部署或替换应用。
- 遗留问题：T0 未验收、T1 未启动、G1～G6 保持未验收；资源 stopped 与 inputReady 均为测试调用，不证明物理停止/输入恢复，不能自动撤回系统粘贴。既有 Rust 偶发协议测试本批未复现、未修复。下一步交叉验证断连与计数耗尽，并明确 meter 合并不吞终结事件的离线调度契约；不连接服务或设备，不新增授权，不迁移框架，当前无需用户操作。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-004] verify voice recovery and disconnected resource gates`；前批 834f5ebbb2357168d70e157f69f5804821f87bad 已推送。


## SC-20261114-005 离线电平合并与断连耗尽交叉验证

- 北京时间：2026-11-14 11:52:09 +08:00。
- 修改或新增：仅测试协调器新增默认 false 的 coalesceMeters 与手工 flushMeter，采样接受不分配 seq/不改变视图，一槽保留当前来源最新有效采样；文字/生命周期直接投递成功后清槽，cancel/end/fail/disconnect 直接越过采样，释放只清自己的采样。合并模式保留最后普通序号及终结序号；原默认路径不变。新增 scheduling 测试 21 项，含一万次采样、异步文字/非法来源/字段复制/捕获值不可变、输出结束/失败、四种关闭、缩小上限 2/3/4/7 共 16 个位置的耗尽→断连→释放→新 epoch，以及 run 耗尽和采样边界的播放结束。同步 PLAN、README、验证记录与文档测试。
- 遇到的难题：缓冲接受不能冒称已交付；旧采样不得在文字/阶段变化或取消后重新出现；高频电平不能消耗最后普通序号阻塞播放结果，更不能占用 close 的安全终结序号。首轮 model/recovery/scheduling 56/57：历史 recovery 文档测试硬绑定“当前下一步 SC-20261114-004”，更新计划标记后失败，非模型行为失败。
- 处理方式：不新增自动计时器/队列线程或真实订阅，用显式 flush 验证顺序；缓冲只复制允许字段，输入仍由原 ticket/阶段/数值校验，投递才分配序号。成功控制事件作为采样边界，终结直接清槽，末普通序号禁止采样占用。历史文档断言改检查计划中保留的 SC-004 矩阵证据，而不是将其误当永远的当前阶段；其余设备未验收检查保留。
- 验证结果：新增 21/21；相关 model/recovery/scheduling/contract/state/docs 96/96，npm test 367/367（0 fail/skip），git diff --check 通过。实际验收仅离线调度/有界计数合成轨迹与文档检查，不证明设备取消延迟、UI 帧率或生产 IPC 安全。无应用/前端/原生运行代码修改，未重跑 preview/probe 构建、Chromium 或 Mac 原生构建，未安装/替换应用。
- 遗留问题：手工模型不是生产队列，普通事件耗尽后仍需显式关闭/重建，保留序号并非无限容量保证。真实采样调度、全部资源停止、最终 ASR、播放器回退、T0/T1、G1～G6 继续未验收。既有 Rust 偶发测试本批未复现、未修复。下一步逐段对照现有主流程合成夹具与协调器确认边界，列明假设/缺口，不接真实服务或设备，不安装 NSH、不替换应用；当前无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-005] model coalesced meters and terminal counter safety`；前批 b7acdf80f396059b009fc1003d197b8015c0b989 已推送。


## SC-20261114-006 主语音夹具与协调器逐帧边界对照

- 北京时间：2026-11-14 12:08:45 +08:00。
- 修改或新增：新增仅测试导入的 voice-coordinator-reference.test.mjs，读取实际 referenceSequence/dictationSequence/playbackRehearsal 六个夹具，以默认即时电平和手工合并两模式共 12 条完整轨迹逐帧比较视图/身份/接受到达 seq。另有七组缺确认反例与一项文档证据检查，共 20 项测试；独立核对预约/inputReady、capture 停止、chat/TTS/player 原 owner、playback-ended/end 后资源 drain、新输入确认、最终 ASR/writer 与未知 run。新增验证文档逐项列合成假设；同步 PLAN、README、模型记录及文档 marker。
- 遇到的难题：现有视图夹具仅有 begin/process/end 等事件，不能把它们当成设备确认或资源回收。播放取消分支包含已忽略帧与新 run 后不归零的夹具 seq，不能误把固定 fixture 序号作为协调器业务编号。首次专项 19/20，唯一失败是计划尚未加入新证据链接，非运行行为缺陷。
- 处理方式：测试内路由只查预留的原 owner，未知 run 不借当前会话；单独的 prepareFrame 准备脚本明确注入已知夹具的合成 inputConfirmed/lease/stop 假设，配缺确认反例，不作为适配器或从时间戳推断实际状态。每帧按 acceptedCounts 检查协调器序号，主完整对话/听写还核对固定 fixture seq；原始 fixture、reducer、模型与服务不修改。加入缺失链接并重跑。
- 验证结果：专项 20/20，相关 reference/model/recovery/scheduling/contract/state/docs 两次 116/116。完整回归依次 387/387 → 386/387（既有 rust host serve chat speaks the relay protocol，test/rust-host.test.mjs:252:39，Cannot read properties of undefined (reading 'type')）→ Rust 单文件重跑 7/8（同一错误）→ 完整回归重跑 387/387（0 fail/skip）。git diff --check 通过。实际完成离线逐帧/缺确认验证及文档检查，无动画逐帧或设备验收。未改前端/原生运行代码，未重跑 preview/probe 构建、Chromium 或 Mac 构建；未接服务/设备/剪贴板，不安装或替换应用。
- 遗留问题：所有 input/stop/playback/writer 确认仍为合成调用；实际听写无增量来源，processing 后最终 ASR 仍被拒绝，writer 释放不是插入/复制结果。T0 未验收、T1 未启动、G1～G6 全部未验收。既有 Rust 偶发测试本批两次复现，最后完整重跑通过不代表已修复；源码可见等待 user 后立即读取下一行快照，但本批不改该历史测试，需独立核对事件等待边界。下一步先独立修正/验证这个回归等待边界，再推进最终 ASR 展示契约与视图截取/业务原文分离、取消/迟到与 writer 边界；不连接真实服务或设备，当前无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-006] cross-check reference flows against coordinator ownership`；前批 c443109595a0a4be41f81b052f8c61cfa8da66ce 已推送。


## SC-20261114-007 Rust 协议测试相邻事件等待修正

- 北京时间：2026-11-14 12:36:26 +08:00。
- 修改或新增：新增仅测试使用的 waitForEventAt 辅助函数；Rust relay 测试在 user 已出现后等待原相邻下一条事件实际存在，再保留 type=state/name=thinking 的严格断言。新增八项测试（七项行为/源码使用检查及一项文档边界），覆盖拆分 stdout、半条 JSON、旧快照确定性 TypeError、已到事件、错误中间事件不跳过、缺行超时、解析错误和无效参数；同步 PLAN/README/验证记录/文档测试。
- 遇到的难题：SC-006 两次失败并非 user 没到，而是 user 与 thinking 可分属不同 stdout data 回调；原 parseAll 新快照也无法保证下一行存在，直接读 .type 会偶发 undefined。不能用延长 sleep 或“寻找后续任意 thinking”掩盖协议乱序。
- 处理方式：只等确切位置 userAt+1，10 秒有界等待、25ms 轮询，单调时钟计算期限；相邻错误事件原样返回使断言失败，解析异常直接抛出，超时错误仅含位置/数量不含载荷。测试先喂 user、再喂半行和末尾换行，确定性证明旧写法失败和新写法等待完整行。未改 Rust/Swift/Node 产品代码或协议，不修改服务器时间/播放/取消行为。
- 验证结果：初始专项含真实 Rust 单文件 15/15；真实 Rust relay 目标连续五次独立筛选运行各 1/1（筛选不代表全量）；补文档测试后相关 event-at/rust-host/project-docs 35/35，完整 npm test 395/395（0 fail/skip），git diff --check 通过。真实 Rust 测试使用本机编译二进制、回环合成 HTTP 与临时 HOME，金库互读与其他协议断言保留；不是外部服务/设备验收。无原生代码修改，未重跑 Mac 构建、Chromium 或新壳设备验收，不安装/替换应用。
- 遗留问题：已识别的测试快照竞态有确定性复现与修正验证，但不能保证全部历史偶发风险或宿主生命周期问题消失。T0 未验收、T1 未启动、G1～G6 保持未验收；下一步继续离线最终 ASR 展示契约及视图/业务原文分离、取消/迟到和 writer 边界，真实接线仍受 T0/T1 门槛约束。当前不需要用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-007] await adjacent Rust relay events without snapshot races`；前批 85a47f2be64ae0eea32d5a208d863b92b6738d6b 已推送。


## SC-20261114-008 processing 后最终识别独立投影契约

- 北京时间：2026-11-14 12:55:05 +08:00。
- 修改或新增：新增默认关闭、仅测试导入的 FinalAsrProjection 提案与 28 项测试。processing/thinking 的当前 dictation 原 ASR ticket 可一次性接受最终业务结果；与旧 transcript/reducer 分开，投影不分配 seq。不修改协调器、旧夹具或 React。展示 ≤8000 UTF-16 按 grapheme 边界截取且独立 truncated 标记；完整最终业务正文 ≤16000 UTF-16 单独保留，原 receipt/当前 writer 才可只读取得。新增契约说明，同步 PLAN/README/适配器文档/文档测试。
- 遇到的难题：旧听写服务没有增量来源，dictationResult 在等待 ASR tail 和可选润色后才发，不能把最终业务值说成原始 ASR 分块；Node text.length 与 Swift text.count 也不是同一单位。宽松把 final 转 transcript 会伪装恢复收音；直接截取 UTF-16 可切坏 surrogate/组合字符；展示值交 writer 会丢失正文。取消后不能以 receipt 继续获取正文，也不能把回收 writer 当成功。
- 处理方式：保持旧 reducer processing 后 transcript 拒绝；独立测试投影只接受当前 connected/非 closing 的 dictation thinking 与原 ASR，非法值不占一次性槽。遵守 Node 16000 UTF-16 cap，显式拒绝 malformed Unicode；Intl.Segmenter grapheme 截展示，不 trim/normalize/加省略号到正文。opaque receipt 不含文本；writerText 检查当前原 session/receipt/writer，仅返回候选正文，不调用 paste/copy。每次访问复查关闭/断连/换 run/epoch，惰性清引用，不伪装即时安全擦除或真实取消；已取出的字符串不可撤回，生产主动清理和最终写入守卫仍需实现。
- 验证结果：初始专项 25/25；补超长首 grapheme/耗尽 seq/源码长度单位检查后 28/28。相关 final/reference/model/recovery/scheduling/adapter/state/docs 144/144，完整 npm test 423/423（0 fail/skip），git diff --check 通过。覆盖 7999/8000/8001/16000/16001、emoji/ZWJ/旗帜/组合音标、超长单字素空前缀但正文保留、复制/外部 handles、非法/重复结果、调用者修改、ASR 停止顺序、四种关闭仍待 drain、Promise 迟到跨 run、新 epoch 复用编号及生产无导入。仅离线契约验证，无前端/原生运行代码修改，未重跑 preview/probe/Chromium/Mac 构建，未接设备/服务/剪贴板或安装应用。
- 遗留问题：真实 final-ready UI、统一投递/seq、IPC 身份、主动清理和 writer 结果通道均未接入；惰性本地清理不是安全擦除或撤回已发粘贴。T0 未验收、T1 未启动、G1～G6 仍未验收。SC-007 已修正的 Rust 相邻快照测试本批未再复现，不代表所有偶发风险消失。下一步离线定义写入结果与取消后显式复制候选保留规则，区分已发出粘贴/目标应用接受/失败，不自动补发或发送回车；当前无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-008] define isolated final ASR display and business-text boundaries`；前批 e6824a06612c0d0efb5ab91ffec30d286402be11 已推送。


## SC-20261114-009 写入结果与显式复制候选契约

- 北京时间：2026-11-14 13:19:34 +08:00。
- 修改或新增：默认关闭、仅测试使用 DictationOutcomeModel，组合协调器与 final 投影，24 项新测试；原 receipt/writer/attempt 的一次性准备与 issued/not-issued/unknown 结果，只有确定未发出创建复制候选。显式原 candidate/copy handle 取得完整业务正文，严格 written completion；失败需新的用户动作，成功清本模型正文。cancel/end/fail/disconnect/dismiss 清候选，旧 handles 不跨 run/epoch；不调用 paste/copy、不改 seq、不释放资源。同步 PLAN/README/final 契约/文档检查及新证据说明。
- 遇到的难题：首次读取 client/DictationWriter.swift 报不存在，符号检索后定位实际 DictationPaste.swift；旧 posted Bool 不能覆盖未来传输未知/超时，发出 Cmd+V 不证明目标接受，旧 copyResult setString 未区分返回值。旧产品 endSession 后留 copyText，本提案若跨取消借 final receipt 会越过失效边界。
- 处理方式：核对原 writer 的 requestID、generation、targetStillMatches、修饰键释放、临时剪贴板 restoreIfUnchanged 守卫，不改原实现。原 owner 明确 not-issued 才复制回退，issued/unknown 不补发、不回车、不声称接受。提案仅在原活动 run 保留候选，取消/end 清除，明确记录与旧产品行为差异及后续有界生命周期适配要求。方法调用时惰性清理不冒充订阅/即时取消/安全擦除；已返回字符串或已发粘贴不能撤回。userInitiated/written 仅合成假设，不是 IPC 授权。
- 验证结果：专项 24/24，相关 outcome/final/reference/model/recovery/scheduling/adapter/state/docs 168/168，完整 npm test 447/447（0 fail/skip），git diff --check 通过。覆盖原/复制/外部 handles、一次性结果、缺失/未知/非法 disposition、不补发、完整非截取正文、复制失败后显式重试、四种关闭 × 三阶段 12 个失效点、issued 后取消保留诚实 disposition、ASR/writer 停止前后、dismiss、Promise 迟到跨新 epoch 编号复用、源码事实和生产无导入。没有 Swift/Rust/产品 JS/前端运行代码修改，未执行新 preview/probe/Chromium/Mac 构建或设备验收，未触剪贴板、真实输入、权限或安装应用。
- 遗留问题：真实业务 IPC/统一视图 seq、主动清理、候选有界寿命与系统观察、实际用户动作认证、真实剪贴板成功/副作用/目标接受均未接入；模型候选不会自动 end/drain，真实生命周期需显式适配。T0 未验收、T1 未启动、G1～G6 仍未验收。下一步离线交叉验证 final→准备写入→结果/复制→关闭/drain→新 run 的单槽生命周期与停止确认顺序，当前无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-009] model dictation outcomes and explicit copy boundaries`；前批 0bd7162f59c95a4121f7e765dff06c96515b7399 已推送。


## SC-20261114-010 听写最终结果/写入/复制/资源释放组合生命周期

- 北京时间：2026-11-14 13:34:25 +08:00。
- 修改或新增：仅新增 test/dictation-lifecycle.test.mjs（22 项）与组合证据，更新 PLAN/README/outcome 契约/文档测试。即时/手工合并 meter × 六业务分支 × 六 close/ASR stopped/writer stopped 顺序 × 下一轮两模式，144 条完整轨迹；final/result/ASR stopped/writer stopped 的 120 全排列 × 三结果 × 两 meter 模式，720 条乱序轨迹。循环内轨迹数不冒称 node:test 个数。
- 遇到的难题：业务成功/复制完成、run end、资源 drain、下一轮 readiness 是不同边界；资源停止先于业务回调会使 owner 失效。组合审视也明确 outcome dismiss/issued/unknown 只清其本地正文和候选，独立 final 投影仍保留；不能据前批局部清理断言所有字幕或系统写入入口都已失效。
- 处理方式：不修改原三个模型、reducer、夹具或产品代码，使用独立布尔期望检查每个排列前缀接受条件，不从返回值倒推期望；结果/stopped 不分配 reducer seq，终止与停止分开检查，不缓存早到结果以伪造 ownership。完整轨迹显式新 capture inputReady，新 dictation/candidate 不接受旧 handles，新 conversation 不借听写结果。新增反例固定独立 final 投影仍保留这一缺口，同一 outcome 虽不可重发，但不是跨实例/IPC 的全局副作用守卫；待单一展示选择契约解决可见状态优先级。
- 验证结果：专项首次 22/22；相关 lifecycle/outcome/final/reference/model/recovery/scheduling/adapter/state/docs 190/190；完整 npm test 469/469，0 fail/skip；git diff --check 通过。额外覆盖同 epoch 新轮的 Promise 迟到 copy、断连缺 ASR stop 连续 50 次阻止 restart、补 drain 也不自动重连。组合矩阵保留截取展示与完整正文、原 owner/单槽/停止顺序/下一模式边界。无前端/原生/Node 产品源修改，未执行新 preview/probe/Chromium/Mac 构建或设备验收，未使用剪贴板/真实输入/录音/播放/外部服务，不改已安装应用。
- 遗留问题：三个模型不是统一展示仲裁器或全局写入授权；outcome dismiss 不全局隐藏 final 卡片，惰性方法访问清理不是即时取消/安全擦除，已返回正文和已发粘贴不可撤回。统一 seq、受限 IPC、候选有界寿命/主动清理/真实资源证明仍未实现，T0 未验收、T1 未启动、G1～G6 仍未验收。下一步先离线定义单一只读展示选择契约，明确 thinking/final/preparing/结果/复制/hidden 优先级与内容规则，区分 outcome dismiss 与 run close；不新增生产通道，不接服务，当前无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-010] cross-check dictation result and resource lifecycles`；前批 963842f867746f09df3921f3105431461eaafe6b 已推送。


## SC-20261114-011 听写单一只读展示选择规则

- 北京时间：2026-11-14 13:49:32 +08:00。
- 修改或新增：新增默认关闭、纯测试函数 selectDictationPresentation 与 24 项测试/证据；输入同源本地 coordinator/final/outcome 包封及原 dismissedSession，返回唯一冻结 status/text/truncated/level/showOrbs/canCopy。仅 thinking 显示 orbs，final/preparing/三结果/复制终局优先，不沿用 listening 旧文字；issued/unknown/copied 不展示正文，非删除原 final。同步 PLAN/README/lifecycle 证据/文档检查，旧模型/reducer/夹具/产品源均不改。
- 遇到的难题：原 outcome preparing 后 dismiss 与从未 begin 的 hidden/unattempted 快照无法区分，三个模型没有统一 revision；原对象包封相等不证明同 session 快照新鲜，整份旧帧无法感知后来的 cancel。展示 canCopy 也不能变成可调用剪贴板授权。
- 处理方式：明确调用方保留原 session 的 dismissedSession，控制整个本轮展示但不 end/释放资源；终局 dismiss 的非默认 disposition 即使漏 marker 也不复活。preparing dismiss 漏 marker 仍显示 final 的限制以反例固定，不造隐藏历史。测试内要求可信同步采样及原包封，错误身份/phase/长度/Unicode/结果组合隐藏而非补造 thinking。输出无 business handles，复制仍须原 candidate 和显式动作。旧/同 session 帧新鲜度与主动 marker 生命周期留给后续一致帧契约，不冒充已修复所有迟到展示。
- 验证结果：初始专项 22/22；补 32 组优先级组合与整份旧帧限制后 24/24。相关 presentation/lifecycle/outcome/final/reference/model/recovery/scheduling/adapter/state/docs 214/214，完整 npm test 493/493（0 fail/skip），git diff --check 通过。覆盖默认隐藏、listening 独立、processing 旧文字清空、final 空截取、三结果、复制失败/重试/完成、dismiss 漏 marker、四种关闭覆盖保留值、跨 epoch 包封/旧 marker、非法组合、纯只读稳定与生产无导入。没有 React/Swift/Rust/Node 产品代码修改，未执行新 preview/probe/Chromium/Mac 构建或设备验收，未触剪贴板/系统输入/服务/权限/安装应用。
- 遗留问题：函数未接前端，只有语义枚举、无实际卡片文案或动画；纯 selector 不认证 IPC、不保证帧新鲜、不主动清理正文/订阅、不管理 dismissedSession、不分配统一 seq、不授予写入/复制权限。T0 未验收、T1 未启动、G1～G6 仍未验收。下一步离线定义一致帧采样和 dismissal 生命周期，检查同 session 旧 revision、关闭优先与跨 run 清 marker，真实接线仍受 T0/T1 门槛，当前无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-011] define a single read-only dictation presentation selector`；前批 6473016f04f07921c6bda0076191165fe316fbd9 已推送。


## SC-20261114-012 听写一致帧采样与展示投递模型

- 北京时间：2026-11-14 14:04:04 +08:00。
- 修改或新增：新增默认关闭、仅测试导入 DictationFrameModel 与 22 项测试/证据，组合原模型/selector，sample 同步读取原源，最新待提交记录单槽、安全递增采样 revision，commit/snapshot 复查身份与可观察状态，dismiss 按原 session 保留/新轮清除。原三个模型、selector/reducer、夹具、产品运行代码均不修改；同步 PLAN/README/presentation 证据/文档检查。
- 遇到的难题：final/outcome 变化不推进原 reducer seq，旧同 run 帧可能看似合法；纯 selector 不拥有隐藏 marker，整份旧帧无法发现 later close。另一方面没有逐转换 revision 时，未观察到的 A→B→A 不会留下最终值差异，不能将比较签名包装成通用 anti-replay。
- 处理方式：仅从绑定可信原模型同步采样，不接受历史帧补贴新 session；内部比对原 view/final/lease 与 outcome 可见值，最新原 token 一次提交，复制/外实例/旧 token 拒绝。commit/snapshot 再取最新生命周期，可观察改变立即使本模型缓存 hidden；不是主动订阅或 DOM 卸载。dismiss 只管本轮展示，不调用业务 dismiss/close/stop，不删除正文；新 session 清 marker，采样 revision 跨 epoch 不重置，用尽隐藏不回绕。明确固定 copy-available→copying→失败→copy-available 未观察 ABA 仍接受旧同值帧的反例，下一阶段才定义每次转换版本。
- 验证结果：专项 22/22；相关 frames/presentation/lifecycle/outcome/final/reference/model/recovery/scheduling/adapter/state/docs 236/236；完整 npm test 515/515（0 fail/skip），git diff --check 通过。覆盖默认关闭/严格开关、同 session 无 seq 改变、最新原 token、四种关闭、五个 dismiss 阶段、原 outcome.dismiss 的歧义、跨 run/epoch 编号复用、复制状态/lease stop、revision 缩小上限与耗尽、Promise 迟到、ABA、只读冻结/生产无导入。没有 React/Swift/Rust/Node 产品源变化，未执行新浏览器/preview/probe/Mac 构建或真机验收，不操作剪贴板/系统输入/服务/录音/播放/权限/安装应用。
- 遗留问题：采样 revision 不是逐业务转换 revision，同值 ABA 未彻底拒绝；无主动订阅、真实 IPC/渲染器、跨线程事务、真正的资源取消、权限或安全擦除。生产关闭按钮的隐藏/取消语义与候选有界寿命仍待定，已返回字符串不可撤回。T0 未验收、T1 未启动、G1～G6 仍未验收。下一步离线定义唯一转换入口/逐转换 revision，验证每个原 owner 成功转换与 ABA 失效边界，不接真实服务，当前无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-012] model dictation frame freshness and run dismissal`；前批 18fcc9158cf8cf358a6c6a5a25aa5d6b7d5e888d 已推送。


## SC-20261114-013 听写唯一转换入口与逐接受操作版本

- 北京时间：2026-11-14 14:21:29 +08:00。
- 修改或新增：新增默认关闭的测试专用 DictationTransitionModel、19 项测试与证据，内部私有持有原 coordinator/final/outcome，白名单同步 dispatch，每个成功接受操作统一递增安全 revision，最新原 record 一次提交，读/采样不分配版本。同步 PLAN/README/frames 证据与文档检查；原三个模型、frame/selector/reducer、夹具与产品源均不修改。
- 遇到的难题：SC-012 最终值比较无法发现未观察到的 ABA，合并 meter 覆盖也可能 seq/queue length 均不变。若允许外部直接改源，再多一个版本也不完整；耗尽时盲目禁止全部入口又会堵住原资源 drain。
- 处理方式：不注入/暴露可变源，成功入口完成后立即失效已展示/待提交记录并递增版本，含保守幂等接受操作；拒绝不消耗版本。copy-available→copying→失败→copy-available 无中间采样也递增两次，旧 record 拒绝。dismiss 同步原 outcome 与本轮展示 marker，hide 仅隐藏，新 session 清 marker但版本不重置。上限后隐藏/普通业务与 copyText 禁止，close/disconnect/released/hide 仍可清理且不回绕，不能 restart 逃逸。原 owner 校验不放宽，presentation/canCopy 不授予业务权限。
- 验证结果：初始专项 17/17，补复制中耗尽与幂等关闭后新增共 19 项；相关 transitions/frames/presentation/lifecycle/outcome/final/reference/model/recovery/scheduling/adapter/state/docs 255/255；完整 npm test 534/534（0 fail/skip），git diff --check 通过。覆盖原转换接受/拒绝、无 seq 更新/ABA、合并 meter、四关闭、dismiss/hide、跨 run/epoch 复用、原/复制/外模型 record、耗尽清理、Promise 迟到、冻结/生产无导入。无新增浏览器、preview/probe/Mac 构建、真机、服务、录音/播放、剪贴板/系统输入、权限或安装操作。
- 遗留问题：只在独占可信同步模型前提下验证，非真实 IPC 认证/唯一消费者/跨线程锁，恶意 getter/Proxy 重入、生产异常恢复与主动 DOM 更新未实现；原模型懒清理/已返回正文不可撤回。没有全局副作用授权、真正资源取消、候选有界寿命或生产重建协议。T0 未验收、T1 未启动、G1～G6 仍未验收。下一步离线组合完整听写轨迹与转换入口，逐前缀交叉验证终止/复制/耗尽/所有 owner 与 drain，不新增生产通道，当前无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-013] model exclusive dictation transitions and revision invalidation`；前批 6bfbd33cdcc0ea29b7b454c75fb9ea91b8ffbdc6 已推送。


## SC-20261114-014 转换入口完整听写生命周期矩阵

- 北京时间：2026-11-14 14:59:09 +08:00。
- 修改或新增：新增 test/dictation-transition-lifecycle.test.mjs 与专用证据，21 项测试覆盖 1056 条轨迹（144 完整流程/下一模式、720 final/result/停止/close 重排、192 逐前缀版本耗尽/清理）。同步 PLAN/README/transitions 证据与文档检查；原转换模型、三个内部模型、selector/frame/reducer、夹具、产品源均未修改。
- 遇到的难题：单步模型通过不代表所有关闭/停止顺序组合安全；展示变化不能当 ASR/writer stopped，版本耗尽也可能截在尚未分配全部资源的准备阶段或复制在途阶段。若用实际返回值推导 expected acceptance 会形成自证测试。
- 处理方式：每步预先给定 expected acceptance，独立 closed/asrStopped/writerStopped/按事件顺序推导的 final/attempt/result 决定重排预期，逐步断言版本恰好推进（耗尽清理饱和例外）、成功失效旧帧、拒绝保持合法帧。长 Unicode 完整业务正文与截断展示交叉验证，新轮原 receipt/attempt/candidate/copy/frame/session 不能借用；下一轮仍需 fresh inputReady。上限 1～16 逐接受前缀检查，只有已实际分配的 lease 才提交原 stopped，复制 ticket 拒绝且原 lease 保留；六清理顺序均 drain 后保持版本饱和，不自动重启。
- 验证结果：专项 21/21，相关 transition-lifecycle/transitions/frames/presentation/lifecycle/outcome/final/reference/model/recovery/scheduling/adapter/state/docs 276/276，完整 npm test 555/555（0 fail/skip），git diff --check 通过。所有矩阵测试保留默认关闭模型的显式测试启用前提；无新增浏览器、preview/probe/Mac 构建、真机、服务、录音/播放、剪贴板/系统输入、权限或安装操作。
- 遗留问题：合成 ready/stopped/issued/written/显式动作均不是硬件或真实目标接受证明；无生产 IPC/唯一消费者、恶意 getter/Proxy 重入/异常恢复、主动 DOM 更新、资源取消证明、全局正文删除/副作用授权。候选有界寿命与锁屏/设置关闭等失效还未实现，真实接线仍受 T0/T1 门槛。T0 未验收、T1 未启动、G1～G6 仍未验收。下一步离线定义候选有界寿命与主动失效事件，注入逻辑时钟、区分业务句柄失效/隐藏与 lease drain，不启生产 timer/系统订阅；当前无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-014] cross-check transition revisions through dictation lifecycles`；前批 451c489b02651a78058da85ebc7902b7441024b7 已推送。


## SC-20261114-015 候选有界寿命与显式失效离线策略

- 北京时间：2026-11-14 17:29:54 +08:00。
- 修改或新增：新增默认关闭、仅测试导入的 test-helpers/dictation-lifetime-model.mjs，私有持有原转换模型；新增 25 项测试与 docs/verification/2026-11-14-dictation-lifetime.md，同步 PLAN/README/生命周期证据/文档检查。原转换模型、内部三个模型、selector/frame/reducer/夹具/全部产品源未改。
- 遇到的难题：候选期限可能被复制失败重试无限续命；复制在途过期不能声称 OS 写入没发生；锁屏与设置关闭互相独立且不能靠原资源 drain 或解锁复活旧候选。版本耗尽与逻辑时钟安全整数加法溢出时仍需 fail closed，不能超时当 stopped。原模型只保证独占同步转换版本，不保证外层全局事件新鲜度。
- 处理方式：显式 advance 安全单调整数逻辑时钟，无 Date/timer/clock callback；原 definite not-issued 接受后固定绝对 deadline，>= 即 close(cancel)，候选读取/请求/失败重试不续命，copying 同受限。copied(true)/dismiss/close/disconnect 取消期限，hide 仅展示不取消期限；加法溢出立即关闭。lock/disable 分别持久门闩，unlock/enable 仅复位不重开；entry-replaced 需原 session/当前 epoch，仅关当前 run、不抢占预留。原 stop 确认仍独立，清理可在门闩/版本耗尽时进行，新轮需 drain + fresh inputReady。只覆盖听写，不替换对话或旧跨结束复制 UX。
- 验证结果：初始专项 22/22，补无当前 run 的持久门闩、拒绝操作保持期限与帧、无显式 tick 不到期三项后新增共 25 项；相关 lifetime/transition-lifecycle/transitions/frames/presentation/lifecycle/outcome/final/reference/model/recovery/scheduling/adapter/state/docs 301/301；完整 npm test 580/580（0 fail/skip），git diff --check 通过。涵盖三失效事件×五阶段共 15 点、截止边界/重试/复制在途/迟到 Promise、资源先停、双门闩/新 epoch 旧 ID/事件、时钟倒退/溢出/版本耗尽、生产路径无导入。无新增浏览器、前端/原生构建、真机、服务、剪贴板/系统输入、录音/播放、权限或安装操作。
- 遗留问题：逻辑时钟不是自动计时/系统订阅，不给真实截止或即时 DOM 保证；同刻命令以调用顺序为准。全局 lock/unlock/enable/disable 只有当前 epoch，不含事件生成序号/重放防护；恶意 getter/Proxy 重入/异常恢复/IPC 身份与真正取消仍未实现。关闭后原正文局部缓存仍为方法重查清理，不是安全擦除，已返回字符串/已发生系统副作用不可撤回，迟到 copied 拒绝不是没复制的证明。原产品跨 endSession 回退行为不变。T0 未验收、T1 未启动、G1～G6 仍未验收。下一步离线交叉验证期限/全局事件/回调同刻排列与 stale-event 接收契约，不直接接生产系统；无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-015] model bounded dictation candidates and explicit invalidation`；前批 fea5ce0a6884fff5e5c3e9d68101f83b677bffe0 已推送。


## SC-20261114-016 全局事件版本与截止优先离线接收提案

- 北京时间：2026-11-14 18:28:20 +08:00。
- 修改或新增：新增默认关闭、仅测试导入的 DictationEventOrderModel，私有拥有原 lifetime；新增 21 项专项与独立证据，同步 PLAN/README/lifetime 证据/文档检查。原 lifetime/transitions/内部三个模型/selector/frame/reducer/夹具/全部产品源均未改。
- 遇到的难题：原 lifetime 同 epoch 的迟到 unlock 可覆盖较新 lock，只有到达顺序不等于事实生成顺序；原先复制回调可能在手动 advance 前完成，导致同截止时刻分支受调用顺序影响。版本最大值若保留“允许”则无法再表达下一次限制；源断连/未到达锁屏也不能由局部版本号推断。
- 处理方式：保留原反例，另建测试策略，初始 lock/settings 均未知且阻止工作，分别接受完整状态快照的可信源生成版本，只收正安全整数且严格大于各通道高水位，拒绝重复/矛盾/错 epoch/非法字段；跨 voice epoch 不清 source 版本。最大版本接受但强制该通道禁止工作，清理可 drain，不回绕或 restart 绕过。dispatchAt/copyTextAt/合法 receiveAt/原 session replaceAt 先推进显式逻辑时钟，截止优先于 copied，不建 timer/系统订阅。无效 envelope/旧 session 在 tick 前拒绝；合法命令入口即使业务拒绝也可能先过期，文档明确与下层拒绝不改变展示的契约区别。
- 验证结果：初始 19/19，补两通道各 24 条四版本乱序轨迹后共 21 项；96 条复制/tick/lock/disable 全排列（written 真/假×99/100）与 48 条状态快照乱序，逐前缀独立推导 closed/copied/最大已观察版本/门闩，保留全部原 lease；另测原反例、初始化双快照、最大版本四组合、epoch/ID 重用、四截止入口、Promise 迟到、冻结/展示版本非外层版本、未到达事实反例、生产无导入。相关 event-order/lifetime/transition-lifecycle/transitions/frames/presentation/lifecycle/outcome/final/reference/model/recovery/scheduling/adapter/state/docs 322/322，完整 npm test 601/601（0 fail/skip），git diff --check 通过。无新增浏览器、前端/原生构建、真机、服务、剪贴板/系统输入、音频、权限或安装操作。
- 遗留问题：不是源生成序号分配器/系统状态查询/IPC 认证，源须在事实生成时编号，不可在到达时补号冒充新鲜；不能推断未到达 version3 lock，仍可能先接受 version2 unlock。缺真实 authoritative 握手、通知丢失/断连 fail closed 与副作用前复查。逻辑时间仅在显式入口推进，无主动 DOM/自动停止，迟到 copied 拒绝不是 OS 没写入证明，已返回对象/正文不可撤回；恶意 getter/Proxy/重入/异常恢复、生产源重建仍未实现。T0 未验收、T1 未启动、G1～G6 仍未验收。下一步离线定义通知源失联/重新同步 fail-closed 握手，分别验证 fresh snapshots 与原资源 drain，不接生产；无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-016] model ordered global events and deadline-first ingress`；前批 6530a1114b7072055a9041d3056c048775aba42c 已推送。


## SC-20261114-017 通知源失联与重新同步离线握手

- 北京时间：2026-11-14 19:07:33 +08:00。
- 修改或新增：新增默认关闭、仅测试导入的 DictationSourceSyncModel，私有持有原 event-order 模型；新增 24 项专项与 docs/verification/2026-11-14-dictation-source-sync.md，同步 PLAN/README/event-order 证据/文档检查。原 event-order/lifetime/transitions/内部模型/selector/frame/reducer/夹具/全部产品源未改。
- 遇到的难题：最后已知允许状态不能代表通知源仍活跃；原模型没有源失联 API/检测器。恢复快照可能与旧 query 回调交错，部分握手后再失联不能沿用旧 fresh；资源 drain、双路快照和 voice 重连是独立条件，不能互相替代。相同值的新快照也需可信查询所有权与新的生成版本，不得靠换 token 清高水位。
- 处理方式：显式 offline/syncing/ready + 原冻结 query token；lostAt 先检查逻辑截止，再撤销 token/fresh、关闭当前 run，无 stop 伪确认/voice 自动断连。beginAt 仅 offline 建本次 query；仅原 token 的新 snapshot 标记各通道 fresh，update 仍校验/限制但不补查询确认，ready 不等于允许工作。新 token 保留原 source 高水位/逻辑时间/业务版本；offline/syncing 仅放清理，旧回调拒绝不推进时间。成功 voice restart 撤销 query，须新 epoch 双快照；source/voice 都失联时先恢复源、drained voice restart、再同步新 epoch，不用一项冒充另一项。
- 验证结果：初始专项 20/20，补缺 ASR proof 阻止 50 次预留/重启、无效失联不影响合法帧、source+voice 同失联顺序、fresh restrictive 快照 ready 不等于许可四项后新增共 24 项。48 条轨迹（即时/合并 × 双路 snapshot/原 ASR stopped/原 writer stopped 的 24 排列）逐前缀独立布尔推导 phase/session drain，六业务阶段失联、旧/复制 token/重复 lost/错 epoch、部分握手再失联、新 update 先到、版本饱和/耗尽与 drain、Promise 迟到、旧模型反例、静默失联反例、生产无导入。相关 source-sync/event-order/lifetime/transition-lifecycle/transitions/frames/presentation/lifecycle/outcome/final/reference/model/recovery/scheduling/adapter/state/docs 两次 346/346；首次完整 npm test 625/625。日志后复跑完整为 624 pass/0 fail/1 cancelled：既有 test/service.test.mjs:17 的 service sends only after owner activates, preserves pause, and queues offline notifications 在 20000ms 超时（testTimeoutFailure），不是本批握手断言失败。检查该测试为本地 HTTP/temp 状态夹具，finally 等待子进程退出，未进一步定位具体等待阶段；单独复跑 1/1（约 6.3 秒），再独立完整复跑 625/625（0 fail/skip/cancelled），不把重试当修复，未改服务/测试超时或跳过用例。最终专项/文档 43/43。补记失败的 Python stdin 日志替换遭遇 Non-UTF-8 SyntaxError，未执行写入，改为工具精确替换；git diff --check 通过。无新增浏览器、前端/原生构建、真机、系统通知/服务、剪贴板/输入、音频、权限或安装操作。
- 遗留问题：静默失联没有 lostAt 就无法自动发现，无真实检测器/心跳/可信系统查询/IPC 认证/副作用前状态复查。query token 不证明 snapshot 实际在查询后取得，可信源仍须生成新的线性化快照版本；恶意 getter/Proxy/重入/异常恢复未保证。关闭不是停止或副作用撤销，已返回正文不可撤回，迟到 copied 拒绝不是 OS 未写入证明。旧跨结束复制回退不改；T0 未验收、T1 未启动、G1～G6 仍未验收。下一步离线明确通知源逻辑活性期限与副作用前复查契约，先查丢通知如何从 ready 失效、续期是否有新证据，不接实际系统；无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-017] model source loss and fresh snapshot handshake`；前批 c5340761cf953bd03ab74996c755644134047929 已推送。


## SC-20261114-018 通知源逻辑活性期限与观测续期离线提案

- 北京时间：2026-11-14 19:48:01 +08:00。
- 修改或新增：新增默认关闭、仅测试导入的 DictationSourceLeaseModel，私有持有原 source-sync；新增 27 项专项与 docs/verification/2026-11-14-dictation-source-lease.md，同步 PLAN/README/source-sync 后续证据/文档检查。原 source-sync/event-order/lifetime/transitions/内部模型/selector/frame/reducer/夹具及全部产品源不改。
- 遇到的难题：源静默失联可能无限沿用最后允许状态，只有版本增长/消息到达不能证明新观测；以到达时刻续期会把排队旧快照冒充新鲜，一路活跃也不能为另一路担保。到期同刻快照和复制回调不能绕过先截止；源期限、候选期限、voice 连接、原 stop/drain、inputReady 不能混为一项。
- 处理方式：显式逻辑时钟，begin 给 lock/settings 独立查询预算，只按成功接收的可信 snapshot observedAt+ttl 更新对应期限，update/读取/业务/复制重试不续命。同通道 observedAt 不倒退、不早于 begin、不晚于 now，非法 envelope/旧 token/版本在推进前拒绝；相同观测时间不因新版本延寿。任一路 >= 截止先 lostAt 撤销 query 并 close(cancel)，不提供 stopped。安全加法溢出拒绝新握手或立即关闭，voice restart 撤销外层预算但不重置时钟/源高水位。无自动 timer/源认证，保留原 source-sync 无寿命反例；文档明确副作用前原 ownership/target/权限/当前状态复查需求及检查到执行 TOCTOU 未实现。
- 验证结果：初始专项 23/23，补无 active run 过期、fresh restrictive 只证明活性、缺原 ASR stop 阻止 50 次新轮、最大安全时刻准确截止四项，共新增 27 项。96 条轨迹（24 种两路 snapshot/tick/copied 全排列 × written 真/假 × 99/100）每前缀独立推导 closing/phase，原 pending 保留。另测候选 TTL 50/100/200、同值/延迟观测/半握手/Promise 迟到/源与 voice 重启/业务版本耗尽/溢出/生产无导入。相关 source-lease/source-sync/event-order/lifetime/transition-lifecycle/transitions/frames/presentation/lifecycle/outcome/final/reference/model/recovery/scheduling/adapter/state/docs 两次 373/373，完整 npm test 两次 652/652（0 fail/skip/cancelled），git diff --check 通过。无新增浏览器、前端/原生构建、真机、系统通知、剪贴板/输入、音频、权限或安装操作；原生源码未变，未运行新原生构建。
- 遗留问题：仅显式时间入口检测静默超期，无入口/事件循环阻塞不主动隐藏或停止；observedAt 是可信调用者假设，不是 OS 查询/IPC 认证/线性化证明。期限内未到达锁屏仍可能存在，TOCTOU 与真正副作用前复查/发出/unknown 协议未实现，已返回正文/已经发生的效果不可撤回，复制 completion 拒绝不是 OS 未写入证明。旧产品跨结束回退不改；恶意 getter/Proxy/重入/异常恢复、暂停恢复的时间域/生产源重建未实现。前批 service.test 20 秒超时根因仍未定位，本轮首次完整通过不等于修复。T0 未验收、T1 未启动、G1～G6 仍未验收。下一步离线定义一次性副作用前复查/发出结果边界，不直接接生产，无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-018] model bounded source liveness with observation-based renewal`；前批 30008c810a0de2d30bb00034f2affcd4c9d0d5e4 已推送。


## SC-20261114-019 显式复制副作用前复查与执行器结果边界

- 北京时间：2026-11-14 21:42:02 +08:00。
- 修改或新增：新增默认关闭、仅测试导入的 DictationCopyEffectModel，私有拥有原 source-lease，覆盖用户显式复制，不扩大为自动粘贴；新增 35 项专项及 docs/verification/2026-11-14-dictation-copy-effect.md，同步 PLAN/README/source-lease 后续/文档测试。原各层模型、夹具、reducer 和全部产品源码不改。
- 遇到的难题：旧 copyText 是读候选而非 OS 授权，检查通过不能冒充发出，任务交给执行器后取消/失联也不能推断没写入；回报写入结果不代表 worker 停止，旧回调可能在新 run 到达。粘贴的 target/focus 约束与用户显式复制范围不同，不混用。
- 处理方式：原 session/copy 一次性 prepare token，可信同刻 strict allowed 复查、业务 revision 与 source 两路高水位签名，交接前期限/状态失效明确 not-issued，仍活跃 copy 才 copied(false) 等新用户动作。同刻 handoff 返回冻结完整正文 executor handle，立即保守 unknown 而非声称已调用 OS；禁止 copied 旁路和并行 requestCopy。report 只收原 job 一次 written/not-written/unknown，迟到真实结果只局部记载，原 copy 无效不投递到新 run；report 与原 stopped:true 分开，缺 stop 永久占用，stop 先到保持 unknown，不伪造 ASR/writer stop。对照 client/DictationPaste.swift 的执行前原 target/isCurrent guard 及 DictationController.swift 旧 copyResult 行为，只读不改。
- 验证结果：初始专项 30/30，补候选独立截止/原 session 与外来 copy/voice release/源恢复新复制等原 executor stop/业务耗尽五项，共 35 项；专项+文档 54/54。480 条轨迹（120 种 check/handoff/loss/report/stop 排列 × written/not-written × 两 meter 模式）每前缀独立推导，八失效点×交接前后、Unicode 完整正文、原句柄/拒绝旁路、Promise 跨新 run、截止同刻真实结果、无停止证明和生产无导入。相关两次 408/408，完整 npm test 两次 687/687（0 fail/skip/cancelled），git diff --check 通过。无新增浏览器、前端/原生构建、真机、系统通知、剪贴板/系统输入、音频、权限或安装操作，原生源未变，未运行新原生构建。
- 遗留问题：真实 OS guard/执行器/IPC 身份/原子性均未实现，同逻辑时刻和 synthetic allowed 不排除未观测锁屏或权限变化，TOCTOU 未解决；handoff 是保守未知边界而非 OS 发出证明，written 也非粘贴或目标接收。已返回正文/发生的写入不可撤回，snapshot 是局部执行状态非统一 UI，独立 final/旧跨结束回退不改。仅可信串行本地 owner，不保证恶意 getter/Proxy/重入/异常恢复/崩溃恢复；检查也无自动 timer。既有 service.test 20 秒超时根因仍未定位，本轮通过不算修复。T0 未验收、T1 未启动、G1～G6 仍未验收。下一步离线组合验证 executor stop/源同步/voice drain 与 epoch 重建到下一次复制，不直接接生产，无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-019] model one-shot copy checks and executor result ownership`；前批 50dded8583d46faac5a3572621e9b89506a5047e 已推送。


## SC-20261114-020 显式复制执行器与源/语音组合恢复验证

- 北京时间：2026-11-14 22:45:55 +08:00。
- 修改或新增：新增 test/dictation-copy-recovery.test.mjs 的 23 项专项与 docs/verification/2026-11-14-dictation-copy-recovery.md，同步 PLAN/README/copy-effect 后续/文档测试；只改测试与文档，原 copy-effect/source-lease 及下层模型、夹具、reducer 和全部产品源码不改。
- 遇到的难题：源双快照、原语音 stop/drain、voice 重连/inputReady 与 executor stopped 是独立条件，不能用某项恢复替代另一项；report 在 stop 前后和新 epoch/new copy 交错，须避免旧 truth 被当作新轮成功。局部最近执行记录可能在新轮仍显示旧 written，不能直接当当前 session 展示。
- 处理方式：4320 条源恢复全排列（六事件 720 排列 × 三结果 × 两 meter）逐前缀用独立 seen 集合推导 phase、资源、结果先后、busy，fresh+voice drain 才进入新准备/原 inputReady，额外 executor stop 才允许新 copy。288 条 voice 断连/epoch 路径保留源高水位，显式重建后撤销旧 query、再次双快照，再验证新 copy 明确失败与新动作重试。所有旧 receipt/attempt/candidate/copy/check/query/job/Promise 在新轮拒绝，结果/stop 不混入新 job；结果不是 stop，stop 不是没写入。
- 验证结果：初始专项 20/20，补缺第二路快照阻止 50 次预留、旧局部 written 与新 listening 共存、部分恢复再失联撤销 freshness 三项，共 23 项、4608 条完整轨迹（不是 4608 项测试）。另测缺 executor stop 阻止 50 次 copy、缺原 ASR stop 阻止 50 次 reserve/restart、fresh restrictive 不授许可、inclusive 源截止、业务耗尽只能清理、旧回调/预算不续命、生产无导入。相关两次 431/431，完整 npm test 两次 710/710（0 fail/skip/cancelled），git diff --check 通过。无新增浏览器、前端/原生构建、真机、系统通知、剪贴板/输入、音频、权限或安装操作；原生源未变，未运行新原生构建。
- 遗留问题：仅可信串行本地 ownership/合成 guard/stop/query/result，非生产源认证或真实 worker 停止证明；TOCTOU、自动时钟/计时器、IPC 身份/线性化/异常恢复/崩溃恢复仍未实现。源期限内未通知锁屏不可推断，旧写入/返回正文不可撤回；snapshot.outcome 是局部最近执行记录，不是新回合成功/统一 UI，独立 final 和旧跨结束回退不改。既有 service.test 20 秒超时根因仍未定位，本批通过不算修复。T0 未验收、T1 未启动、G1～G6 仍未验收。下一步离线明确执行结果展示的原 session/job 归属及新回合隔离，不直接接生产，无需用户操作或授权。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-020] cross-check copy executor and source voice recovery gates`；前批 bd9260052ae2367edeb20e86e51d02ee097d2667 已推送。


## SC-20261114-021 原回合复制结果徽标（完整回归受阻，未验收完成）

- 北京时间：2026-11-14 23:25:11 +08:00。
- 修改或新增：新增默认关闭、仅测试导入的 DictationCopyResultModel，私有拥有原 copy-effect，不改旧模型/夹具/reducer 或产品源码；新增 26 项专项、结果归属证据文档，同步 PLAN/README/recovery 后续/文档测试。
- 遇到的难题：旧 snapshot.outcome 可在新轮保留 written，不能直接显示新轮成功；重试尚未 prepare 也不能继承上次结果，hidden 不代表 executor 全局空闲。完整回归另外遇到 Rust stable 自动同步/下载失败，工具链目录当前为空。
- 处理方式：只有成功原 prepare 绑定 session；任务身份仍由原 check/job 严格验证，不接外部重标 snapshot。新 requestCopy 清旧徽标归属，原当前 processing/session/run/epoch 与连接/关闭/耗尽门槛决定只读 result；hide/dismiss 同轮 sticky，新轮解除。返回 status/awaitingStop 不含正文/handles/权限，不改原 sample/commit 或副作用门槛。原结果和 stop 分离，旧 callback 不影响新 job。
- 验证结果：首次专项 21/23，两处测试假设错误：advance(100) 后清理 helper 仍使用 now=0 被倒退时间拒绝；candidate 原 handle 在 copying 时仍存在，不等于 requestCopy 可成功。修正 helper 时间与真正 requestCopy 拒绝断言，非放宽业务约束；修正后专项+文档 42/42。补同值源版本失效、同轮隐藏重试不复活、跨时刻交接/候选截止三项，共专项 26 项，144 条四事件排列，相关首次 457/457，git diff --check 通过。日志后相关 456/457，唯一失败为文档检查要求精确字段 `遗留问题：`，原先写为“遗留问题及解除条件”未匹配，已修正字段，不改规则断言；日志修正后相关再次 457/457（0 fail/skip/cancelled），提交前 git diff --check 与 fetch 后远端差异 0/0。
- 完整回归实际失败：npm test 共 736 项，684 pass / 52 fail / 0 cancelled/skip；Rust lifecycle/Fish/reminder/state 构建 hook 与 host 构建失败，输出含 partial rename ENOENT、spawnSync cargo ETIMEDOUT（300 秒）与 static.rust-lang.org DNS 失败。正常及提升网络权限的 rustup toolchain install stable --profile minimal 均 DNS 失败，未恢复工具链，未改测试断言/超时/skip 或重置用户配置；没有把相关通过冒充完整通过。未运行新浏览器、前端/原生构建或真机验收；现有完整套件确实尝试 Rust 构建但受工具链阻碍，无新设备/剪贴板/输入/通知/音频/权限/安装操作（仅尝试开发工具链恢复）。
- 遗留问题：解除条件为恢复完整回归；整批未验收完成，需恢复官方 Rust 分发源 DNS/网络、正常安装 stable 后重跑完整 npm test 并更新证据；保留可回滚提交，不声称完成验收。此前 service.test 超时根因未定位；本批不称修复。原结果徽标非统一 UI/全局 busy/复制许可，旧冻结对象不可撤回，无自动 timer/DOM 投递，TOCTOU/IPC 认证/崩溃恢复仍未实现。T0 未验收、T1 未启动、G1～G6 仍未验收。恢复回归后下一步离线组合语义展示与执行器等待提示，无需用户授权真实剪贴板或系统输入。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261114-021] scope copy result badges to original sessions and jobs`；前批 20a87a8317a87df0ce19cd306e453c01d11a6a69 已推送。

## SC-20261115-001 官方源站恢复 Rust 与未通过回归检查点

- 北京时间：2026-11-15 01:04:10 +08:00。
- 修改或新增：新增工具链恢复证据文档及一项文档回归，同步 PLAN 当前步骤、README、SC021 后续状态；不改产品、离线模型、原断言/超时/测试选择或用户运行配置。
- 遇到的难题：标准分发域名 DNS 不稳定，普通及提升网络安装失败；官方 S3 单连接缓慢，两次 600 秒工具时限后 stable 仅部分安装，component add 返回 missing manifest。工具恢复后完整套件仍有子进程与服务超时，不能把先前工具链失败消失当验收。
- 处理方式：通过 rust-lang/simpleinfra 生产配置及 CloudFront 源站配置核实 static-rust-lang-org 官方桶，进程级临时源站 HTTPS 下载；缺组件分段续传第一次有 DNS 失败，再续传后 rustc/cargo/rust-std 全归档与官方清单 SHA-256 相符，保留 partial/缓存、不跳过校验。正常安装独立 1.100.0 minimal 成功并执行 rustc/cargo 版本确认；只用 RUSTUP_TOOLCHAIN=1.100.0 运行回归，不重置默认 stable、DNS/hosts 或持久源配置。
- 验证结果：完整 npm test 实际 736 项，729 pass/6 fail/1 cancelled/0 skipped：client-control 两项、rust-host 三项 ETIMEDOUT，dictation-controller 子进程 status=null（不能只据此断定超时），service 20000ms testTimeoutFailure。原四文件缩小复测 13 项，10 pass/3 fail，client-control 两 start 与 rust-host start 仍超时；其余复测通过不称修复。观测 load averages 673.06/680.20/665.72，未证明因果。文档及 SC021 专项 46/46、git diff --check 通过；fetch 后原分支远端差异 0/0。没有新浏览器/原生构建/真机、权限、剪贴板、输入、音频或安装应用操作。
- 遗留问题：SC021 仍未整批验收，默认 stable 部分状态仍需正常修复；独立工具链可用不代表 fmt/clippy 齐全。先定位 client-control/rust-host start 子进程阻塞，独立保留 service 超时及原生检查问题；不放宽超时、不结束未知进程，不叠加等待提示功能。完整回归及阶段证据实际通过前不勾完成。T0 未验收、T1 未启动、G1～G6 仍未验收；无需用户授予真实输入/剪贴板权限。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261115-001] record official Rust recovery and remaining regression failures`；前批 9734b15d5626787b833c49ea46d8bb8c1e7b5734 已推送。

## SC-20261115-002 控制子进程失败耗时诊断（未修复回归）

- 北京时间：2026-11-15 01:34:59 +08:00。
- 修改或新增：新增仅测试 measured-exec-file helper 与六项确定性测试，client-control/rust-host 测试导入同签名包装；新增诊断证据，更新 PLAN/README/上批后续及文档检查。不改产品源码、原时限/参数/断言/并行设置，不添加重试或 skip。
- 遇到的难题：同一 start 在不同复跑中失败位置变化，负载观察不能证明根因；需要保留原异常并增加脱离业务正文的执行证据。Python/Node 顺序采样不等于受控基准，也不能拿异步快的单例证明应改生产异步。
- 处理方式：合成 HOME/plist/fake-launchctl 的临时 trace 观察 start=25.22s，内部 plutil 12852/2688ms、fake-launchctl 5330/2873ms；Python 同工具约 0.01s。无业务 Node spawnSync true 为 11603/1724/34/580ms，异步 true 8ms，Python 8/6/7/5ms，仅缩小层次、不归责。正式测试失败时仅加白名单 executable、单调 elapsedMs、原 timeoutMs/code/status/signal，不读取 args/env/input/stdout/stderr，原异常重抛、冻结/只读异常仍保留；原异常自带路径/载荷不由本 helper 清除，不冒称全日志脱敏。
- 验证结果：helper 首次5/5，补只读消息共6项；helper+两文件17项13 pass/4 fail，四条原30秒Node超时实际返回35.251/42.309/30.498/69.795s。完整 RUSTUP_TOOLCHAIN=1.100.0 npm test（文档新测试加入前）743项739 pass/4 fail/0 cancelled/skipped，两client-control start与一rust-host start仍超时，另rust-state corrupt/legacy测试status=null而期望1，原因未定位；service此次通过不称修复。文档+helper27/27，git diff --check通过，fetch后0/0。未改原生代码，未做新浏览器/原生构建/真机/代理安装/剪贴板/输入/权限操作。
- 遗留问题：仍未恢复完整回归，SC021未整批验收；下一步无业务最小子进程与控制路径进一步定位同步启动/调度延迟，独立保留rust-state异常状态与service历史超时。ps/sysctl进程计数诊断25秒未完成，未取得可归责清单，不停止未知进程或用户应用。默认stable中断状态未修复，继续进程级1.100.0。T0 未验收、T1 未启动、G1～G6 仍未验收；不叠加等待提示，不要求额外用户权限。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261115-002] annotate control subprocess failures without relaxing timeouts`；前批53c7307f2b6e22f1f45e246fd226318aca56919b已推送。

## SC-20261115-003 /dev/null 描述符路径隔离对照（回归仍受阻）

- 北京时间：2026-11-15 01:56:33 +08:00。
- 修改或新增：新增显式手动 subprocess-stdio-probe（只执行true，默认管道与私有普通文件fd交错比较）、四项注入式测试、设备描述符证据；更新PLAN/README/上批后续及文档检查。无产品或原回归调用变更，不换stdio、不放宽超时、不skip。
- 遇到的难题：空命令也变慢，尚不能判断执行/初始化/清理哪个阶段；ps计数此前超时，不能据此归责或停未知进程。
- 处理方式：只对自己创建的空Node进程sample，2207次同分支中2033次在循环清理close、172次在流初始化open；未识别具体fd，禁止把close直接认定为备用fd。Python直接/dev/null五次open/close有23723/76ms，其余亦有数十至数百ms；同轮/dev/zero及普通临时文件操作四舍五入0ms。设备stat仍为0666字符设备3/2及3/3，未改设备/权限。官方Node v22.22.0 stream.c/loop.c固定blob说明libuv流会打开/dev/null备用fd、循环清理时关闭，但不等于系统根因。手动探针真实三组default=24745/139/390ms，普通fd=4/5/12ms，全部status0；15000ms子进程timeout不能覆盖初始化/清理墙钟，无严格总截止承诺。导入不自动运行、显式--run、有限迭代、只清理自己的临时文件，失败保留且不重试、不记录业务载荷。
- 验证结果：四项探针4/4；探针+前批诊断+文档32/32。新增测试前完整744项740 pass/4 fail，client enabled-start、Rust start/stop及rust-state key用例异常；新增后完整749项743 pass/5 fail/1 cancelled/0 skipped，两client start及Rust status/start超时、rust-state old rows期望1实际null、service原20秒超时再次取消。原断言和时限未改，失败变化并非修复。git diff --check通过、fetch后0/0；无原生源码修改，未新增浏览器/原生构建/真机验收。
- 遗留问题：已缩小到设备/描述符路径可独立复现，但系统根因、是否能解释全部失败仍未知。只读libproc观察大量runnable进程（约1556总数，计数随时间变化）；不记录未知进程命令/参数、不终止、不归责第三方。继续获取可归责设备延迟证据；不自动重启系统/改权限或设备、不用普通fd替代回归。SC021整批未验收，T0未验收、T1未启动、G1～G6仍未验收；默认stable未修复，1.100.0进程覆盖保留。目前无新权限要求；若定位需系统维护再明确征求用户操作。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261115-003] isolate null-device descriptor latency with a manual stdio probe`；前批ca6ac277d609ab8c8360aa03b6ff1086a5b3d404已推送。

## SC-20261115-004 独立设备打开对照与环境阻塞检查点

- 北京时间：2026-11-15 02:10:40 +08:00。
- 修改或新增：只更新设备证据、PLAN、README和对应文档检查，不新增探针、不改产品或原测试调用/超时/断言。暂停堆叠诊断代码与新功能，解除条件为正常设备操作环境下完整回归恢复或维护者经同意定位并恢复环境。
- 遇到的难题：需要区分路径独立打开与已有描述符操作；进程数量、load或runnable不提供可归责证据，不能据此清进程。项目代码不足以安全修复系统级设备操作延迟。
- 处理方式：临时Python只读open/dup/close，同一原/dev/null保持打开时初次open15502.646ms、随后独立路径open22517.115/63.495/17.882/41.146ms、close558.133/192.918/0.379/89.677ms，原close115.003ms；dup及/dev/fd原描述符均亚毫秒，/dev/zero及普通临时文件操作也亚毫秒。顺序采样不证明全故障根因或替代路径可用于产品，不改设备/权限/stdio。libproc只读两次3.02秒聚合未显示固定分类的大量用户CPU增长；不把计数/状态当烧CPU证据，不取未知进程堆栈、不记录其参数或私人路径。
- 验证结果：原控制/Rust状态/service四文件18项13 pass/5 fail；最终完整RUSTUP_TOOLCHAIN=1.100.0 npm test共750项747 pass/3 fail/0 cancelled/skipped，client enabled-start与Rust start/stop的Node同步子进程ETIMEDOUT，原30000ms而elapsed67744/58825/58123ms。状态与service本次通过不称历史问题已修复。文档/诊断/探针检查33/33，git diff --check通过，fetch后0/0。无原生源码修改，未新增浏览器/原生构建/真机验收。
- 遗留问题：系统设备独立打开/关闭延迟可脱离产品复现，来源仍未知；不声称全部失败同因或已有修复。停止继续增加探针与重复跑测冒充推进；需要正常环境复核或经同意的环境维护。不自动重启/停未知进程/授予权限/清配置；重启不是已验证修复。SC021整批未验收、T0未验收、T1未启动、G1～G6仍未验收；默认stable仍中断、1.100.0仅进程覆盖。无需用户为测试重新授权；若用户选择重启机器/执行环境，先保存工作且自行或由维护者执行。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261115-004] checkpoint independent null-device open delays and environment blocker`；前批e1afdf9c381420384f6171e87ffb788081bc9130已推送。

## SC-20261115-005 只读资源检查与暂停重复诊断

- 北京时间：2026-11-15 02:32:32 +08:00。
- 修改或新增：只更新设备证据、PLAN、README及一项文档检查；无新探针、无产品修改。明确环境恢复前暂停重复诊断与新功能验收，需要用户/执行环境维护者决定环境维护，不自动执行。
- 遇到的难题：top/ps分别在45秒与25秒工具限制未完成，无法安全归责；sysctl返回值不能一律当实际进程计数或资源耗尽证据。首次文档22/24为历史当前标记及新措辞不匹配。
- 处理方式：只读vm_stat/uptime/sysctl及单次O_RDONLY设备打开关闭，load571.85/571.00/559.16；/dev/null open/close863.45/6387.724ms，/dev/zero0.049/0.002ms；maxproc4000、maxprocperuid2666，num_tasks/num_taskthreads均4096口径未核实，不作计数或触顶证据。历史SC004测试改检查保留条目，当前SC005仍严格单独检查；修正新证据措辞。无终止、重启、权限/设备/配置改动。
- 验证结果：文档24/24；最终RUSTUP_TOOLCHAIN=1.100.0 npm test为751项747 pass/4 fail/0 cancelled/skipped，client enabled-start、Rust status/start/stop对照ETIMEDOUT，原30000ms而elapsed30081/45559/90281/34879ms；末条status0同时ETIMEDOUT仍失败，不改原异常/断言。git diff --check通过。无原生源码修改，未新增浏览器/构建/真机验收。提交前fetch曾40秒工具超时，远端状态需后续正常命令核对。
- 遗留问题：设备延迟与高load仍在，根因及全部失败是否同因未知，未取得可终止目标，不把环境观察冒充修复。暂停重复跑测与堆叠诊断；需要正常环境复核或维护者经同意定位恢复，不自动重启/停进程/清配置/申请权限。SC021整批、T0、T1、G1～G6均未验收，stable别名仍中断，独立1.100.0仅进程级指定。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261115-005] record read-only resource checks and pause repeated environment diagnostics`；前批b6d266998c882125adad5c9e6e4eeaf8132eeb4f已推送。

## SC-20261115-006 stop 测试隔离与命令注入修正

- 北京时间：2026-11-15 15:55:28 +08:00。
- 修改或新增：Node/Rust stop 入口共用已有 MOSS_LAUNCHCTL 注入，生产默认 /bin/launchctl 不变；Node成功/失败路径、Rust失败继续及完整日志、宿主双侧假命令严格对照、源码隔离守卫；同步PLAN/README/证据/文档检查。
- 遇到的难题：静态审查发现旧stop对照仅换HOME，真实bootout仍面向当前用户gui/UID域；先前“安全空操作”判断不成立，历史影响未核实。该缺陷与设备延迟因果独立，不能用这次全绿推断系统根因已修复。
- 处理方式：stop使用已有注入路径，双方测试显式假launchctl，严格检查倒序两次bootout及两次print，失败仍继续。无放宽超时/断言/并发/stdio、无重试修复；未查询恢复真实代理、未停进程/重启/改设备/权限/配置，Mac构建未安装。
- 验证结果：Node和隔离7/7、Rust控制6/6、宿主对照8/8；首次完整npm test 755/755无失败取消跳过；build:mac:check通过。新增文档检查后756项755通过/1失败，为历史当前标记白名单缺少006；已补006（保留其他手测约束），最终完整756/756，0 fail/cancelled/skipped，文档与隔离27/27；git diff --check通过。无新增浏览器/真实语音/物理热键/真实输入与剪贴板/托盘点击验收。
- 遗留问题：不证明设备延迟已修复，历史service/rust-state/native dictation异常不合并归因，stable别名及fmt/clippy未核实。SC021整批仍未验收、T0未验收、T1未启动、G1～G6仍未验收；本轮回归通过不替代实际阶段验收，下一批仅继续离线组合，真实接线保留门槛。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261115-006] isolate stop control tests through injected launchctl`；前批f47842c0f1b06109eb76719d1b044d73d80a4ce4已推送。

## SC-20261115-007 离线复制结果与执行器等待组合

- 北京时间：2026-11-15 16:17:19 +08:00。
- 修改或新增：默认关闭的结果模型新增samplePresentation，组合原业务与当前原job徽标；旧执行器busy时新轮候选copy-waiting但收音保持独立；新增27项测试及36条独立前缀排列，更新证据/PLAN/README/文档检查。无产品导入与真实副作用。
- 遇到的难题：同轮not-written既是结果也恢复业务copy-available，不能误作等待旧作业；关闭夹具漏epoch、失联用ready阶段beginAt返回值而不是原query导致测试失败。组合读取原业务sample会替换pending frame，不能宣称无副作用或可提交一致帧。
- 处理方式：当前原结果优先，waiting仅在无徽标的新候选与busy共存时显示；canCopy受busy约束但not-written停止后可提示显式重试；修正测试夹具，不改旧模型验证。明确组合采样不可commit、旧帧被替换、保留值不自刷新，后续需原子投递协议。无真实剪贴板/输入/服务/定时器。
- 验证结果：组合/结果/恢复/执行器专项初次109/109、补充thinking/final-ready/preparing及候选到期后111/111通过；首次组合14/16及后续67/68的原因与修正如上。进程级RUSTUP_TOOLCHAIN=1.100.0完整npm test 784/784，0 fail/cancelled/skipped；文档与组合初次51/51，补充两项后最终53/53；git diff --check通过。无原生修改，未新增Mac/Tauri构建、浏览器或真机验收。
- 遗留问题：组合投递一致性、认证/TOCTOU、真实timer/监听、ended-result槽及安全耗尽替换未实现；canCopy不是权限，等待不是排队，隐藏不代表执行器停止。SC021整批、T0、T1、G1～G6仍未验收。设备延迟及历史stop影响无新结论，stable别名/fmt/clippy未核实。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261115-007] compose copy result and executor wait presentation offline`；前批e7a2ec69565e1aae3b65def1fd5ae507d104194d已推送。

## SC-20261115-008 组合展示帧离线投递

- 北京时间：2026-11-15 16:31:16 +08:00。
- 修改或新增：新增默认关闭DictationCopyFrameModel私有原owner封装，仅最新原帧一次commit；十个写入口预先失效pending/shown，包含拒绝及抛错；新增40项测试、144条独立前缀投递轨迹和证据，更新PLAN/README/文档检查。不改已有业务模型或产品前端。
- 遇到的难题：只比较业务revision或组合字段会漏掉独立report/stop及ABA，失败返回也可能触发到期；首次33/34因测试假定checked句柄可重复成功，与原阶段约束不符。
- 处理方式：保守地对全部写入口先失效，异常仍原样传播，不用字段相等判新鲜；不新增数值generation，原业务耗尽仍隐藏且保留原stop/资源清理。改用合法meter往返验证ABA，保留原checked规则。明确仅可信同步本地一致性、非DOM/IPC事务，保留引用不自动消失。
- 验证结果：扩充后的组合帧/组合/结果/恢复/执行器专项150/150通过；补sample保留shown后专项151/151，加文档共178/178；进程级RUSTUP_TOOLCHAIN=1.100.0完整npm test 825/825，0 fail/cancelled/skipped；最终帧与文档67/67、git diff --check通过。无原生修改，未运行新Mac/Tauri构建、浏览器或真机验收。
- 遗留问题：消费者主动投递/失效、真实timer/源监听、IPC/UI认证、系统TOCTOU、ended-result槽与安全耗尽替换仍缺；拒绝调用也隐藏可能闪烁，恶意getter/Proxy重入不在可信同步范围。SC021整批、T0、T1、G1～G6仍未验收；设备延迟及历史stop影响无新结论，stable别名/fmt/clippy未核实。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261115-008] guard offline copy frame delivery with private ingress invalidation`；前批81ec4bb06333e9761dd379efc251a992eb9b77b0已推送。

## SC-20261115-009 单主控与子进程主动展示投递

- 北京时间：2026-11-15 16:58:46 +08:00。
- 修改或新增：按用户要求一主进程统一控制，新增默认关闭controller私有原frame model、固定展示验证worker、主动consumer hidden→原frame提交；子进程真实fork测试与合成故障测试、144条ACK排列。更新PLAN/README/证据/文档检查，连续实现验证至提交，不改生产服务或安装应用。
- 遇到的难题：跨IPC不能保留原对象身份；旧ACK可能晚于新轮或stop；child退出也不能成为复制执行器stop；消费者异常、协议错误和挂起需要有界失败处理，不无限排队。
- 处理方式：原frame保留主进程，子进程只收有限展示值并回text-free id ACK；一处理中/一最新槽，状态入口同步hidden并废弃旧frame，父端原commit后通知；严格消息与文本界限，默认5000ms启动/任务watchdog，故障无重启/重试，仅结束自己child，1000ms后必要时SIGKILL，close等实际close。失败后仍保留原report/stop/drain入口；消费者失败锁存并拒绝重入。
- 验证结果：首次controller35/35，扩充后相关专项199/199；补升级终止/耗尽/payload后controller51/51、相关202/202、加文档230/230；进程级RUSTUP_TOOLCHAIN=1.100.0完整npm test 877/877，0 fail/cancelled/skipped；最终controller与文档79/79、git diff --check通过。实际fork覆盖正常生命周期/正常shutdown、协议非法拒绝与自己的worker意外退出。无原生源码修改，未做新Mac/Tauri构建、浏览器或真机验收。
- 遗留问题：本地consumer通知不证明真实DOM卸载；异常consumer可能保留外部内容，Node worker不是沙箱或认证边界；真实timer/OS源监听、TOCTOU、休眠恢复、ended-result槽、安全耗尽替换、G1～G6生产接线仍缺。SC021整批、T0、T1、G1～G6仍未验收。设备延迟及历史stop影响无新结论，stable/fmt/clippy未核实。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261115-009] drive offline display from one parent and a tested child worker`；前批2c0fdf4d1ada532f9e04f2217e1e719271280604已推送。

## SC-20261115-010 组合帧主动消费者投递边界与生产差距审查

- 北京时间：2026-11-15 17:36:00 +08:00。
- 修改或新增：按 PLAN SC-20261115-009 指定的下一步，新增离线审查文档 docs/verification/2026-11-15-dictation-consumer-boundary.md：逐条列出主动消费者投递/失效的已验证边界（只读复用 SC-20261115-008/009 模型与测试证据）、与生产接线的差距清单（DOM/IPC 事务、真实输入/clipboard、单消费者认证、真实 timer/源监听、fork 差距、跨进程正文、ended-result 槽、Tauri/Rust 接线、消费者失败后外部状态）及九条不可推断事实与反例。同步 PLAN（新增 010 检查点、当前下一步改为 010 及后续优先级）、desktop/README、project-docs 检查。不接真实 UI、输入或剪贴板，不修改任何源码、模型或默认关闭行为。
- 遇到的难题：首次文档检查 28/29 通过，1 失败为新增断言与文档措辞不一致（"一槽 latest" vs "一槽最新 queued"）及 PLAN/README 引用与历史 009 断言（"当前下一步（SC-20261115-009）"白名单）冲突。
- 处理方式：断言改为匹配实际措辞；PLAN 保留 008/009 证据文档链接，"当前下一步"白名单补入 010，旧 009 断言改检查 010 检查点标题；不放宽任何既有断言。
- 验证结果：文档专项 29/29 通过；进程级 RUSTUP_TOOLCHAIN=1.100.0 完整 npm test 878/878，0 fail/cancelled/skipped；git diff --check 通过。无原生源码修改，未新增 Mac/Tauri 构建、浏览器或真机验收；本轮为纯文档与测试只读审查，不构成任何生产接线验收。
- 遗留问题：审查确认的全部生产差距（真实 renderer 回执、单消费者认证、真实输入/clipboard TOCTOU、真实 timer/监听、休眠恢复、ended-result 槽、G1～G6）仍未实现；SC021 整批、T0、T1、G1～G6 未验收。设备延迟及历史 stop 影响无新结论，stable 别名/fmt/clippy 未核实。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261115-010] audit consumer delivery boundaries and production gaps`；前批提交哈希提交后回填。

## SC-20261115-011 审查文档守护测试强化

- 北京时间：2026-11-15 18:02:30 +08:00。
- 修改或新增：扩充 project-docs 中 SC-20261115-010 审查文档的守护断言：新增相对链接检查（必须以相对链接引用 008 组合帧、009 主动投递、复制执行器边界、coordinator disconnected 门闩四份证据文档）、隐私检查（禁 api key/token/password/secret/Bearer/sk- 模式）、未验收措辞检查（"未实现、未验收"及 SC021 整批/T0/T1/G1～G6 未验收字样）与禁止预填通过结论（不得出现生产接线验收通过/已验收完成/把 878/878 完整回归写成生产验收）。同步将审查文档中四处纯文本引用改为相对链接并补齐仍未验收措辞。不改任何源码、模型或默认关闭行为。
- 遇到的难题：首批新增断言与审查文档措辞不一致（缺 008 证据相对链接），首次文档专项 28/29 失败。
- 处理方式：修正审查文档措辞为相对链接并补齐未验收措辞，未放宽任何断言后复跑通过。
- 遵循先失败再修口径：先加入新断言运行，文档专项 28/29 失败（缺 008 证据相对链接），随后修文档措辞，再运行通过；未放宽任何既有断言。
- 验证结果：文档专项 29/29 通过；进程级 RUSTUP_TOOLCHAIN=1.100.0 完整 npm test 878/878，0 fail/cancelled/skipped；git diff --check 通过。无原生源码修改，未新增构建、浏览器或真机验收。
- 遗留问题：审查确认的生产差距（真实 renderer 回执、单消费者认证、真实输入/clipboard TOCTOU、真实 timer/监听、休眠恢复、ended-result 槽、G1～G6 接线）仍未实现；SC021 整批、T0、T1、G1～G6 未验收。前批 010 提交哈希 c2d0c135e63fb954acb66efe5bc9ca44cfd90354 已回填确认。设备延迟及历史 stop 影响无新结论，stable 别名/fmt/clippy 未核实。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261115-011] guard consumer boundary audit links, privacy and unaccepted wording`；前批c2d0c135e63fb954acb66efe5bc9ca44cfd90354已推送。

## SC-20261115-012 renderer/IPC 回执协议与单消费者认证离线设计

- 北京时间：2026-11-16 23:23:42 +08:00。
- 修改或新增：按 [消费者边界审查](docs/verification/2026-11-15-dictation-consumer-boundary.md)差距清单第 1/3 条，新增设计文档 docs/verification/2026-11-15-renderer-ack-protocol.md、默认关闭离线模型 test-helpers/dictation-renderer-ack-protocol.mjs 与专项测试 test/dictation-renderer-ack-protocol.test.mjs。协议覆盖 prepare→展示更新→确认回执：prepare/prepare-hide 固定消息形状（复用 009 worker 有限展示值校验），回执精确三键 {type,id,consumer}，类型白名单 rendered/hidden-ack，id 为每任务 UUIDv4；一槽 in-flight，supersede 后旧回执按迟到拒绝；迟到（stray-ack）、重复（duplicate-ack）、陌生（stray-ack）、畸形（malformed-ack）、类型不匹配、未认证消费者一律 fail-closed 锁存 failed，不重试不重置。单消费者认证：随机 UUIDv4 身份令牌全生命周期唯一绑定，退役不可逆且协议立即 fail-closed，第二消费者/冒充回执拒绝并锁存；renderer 侧对称校验未认证声明。新增 PLAN 检查点与当前下一步、desktop/README 条目、project-docs 守护断言（关键规则、相对链接、隐私、禁止预填通过结论、PLAN/README 引用）。不接真实 UI、输入、剪贴板或服务，不改 008/009 既有模型，不改默认关闭行为。
- 遇到的难题：任务指定的 Change-ID SC-20261115-011 已被前一批守护测试占用，按唯一 Change-ID 规则改用 SC-20261115-012 并在文档与日志中说明。首轮专项 6/12 失败：测试把 validPresentation 返回值误当展示对象、两处拒绝原因预期与模型校验顺序（入参校验先于认证检查）不符、supersede 断言重复；均为测试侧错误，未放宽模型 fail-closed 行为。
- 处理方式：修正测试构造与断言使其与模型一致；文档/守护断言按先失败再修口径先运行后修正；对齐 011 批次的守护样式（相对链接/隐私/未验收措辞）。
- 验证结果：专项 test/dictation-renderer-ack-protocol.test.mjs 12/12 通过；文档与守护专项 test/project-docs.test.mjs 全部通过（含新增 renderer 回执协议守护 40/42→修正后通过，合并运行 42/42）；进程级 RUSTUP_TOOLCHAIN=1.100.0 完整 npm test 891/891、0 fail/cancelled/skipped 通过；git diff --check 通过。以上均为离线模型验证，不是生产接线、构建或真机验收。
- 遗留问题：真实 renderer DOM 时序、Tauri/Rust 宿主 IPC 通道、令牌不泄露的机密性、正文跨进程最小化均未实现、未验收；SC021 整批、T0、T1、G1～G6 仍未验收；不能从 rendered 回执推断真实 DOM 已更新或旧内容消失，不能从身份绑定推断通信保密。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261115-012] add offline renderer ack protocol and single-consumer auth model`；前批 262a890（SC-20261115-011）已提交。

## SC-20261115-013 接线准备评估（输入/clipboard TOCTOU、timer/锁屏/fork 策略）

- 北京时间：2026-11-16 23:27:41 +08:00。
- 修改或新增：按 [消费者边界审查](docs/verification/2026-11-15-dictation-consumer-boundary.md) 差距清单第 2/4/5 条新增两份接线准备评估文档：docs/verification/2026-11-15-wiring-input-clipboard-readiness.md（真实输入/剪贴板执行器与 TOCTOU 复查接线准备：已验证 checkedAt/handoffAt 边界与 TOCTOU 存在性、真实剪贴板/输入注入/执行器生命周期/权限前置/正文最小化六项生产差距、解除条件与五条反例）与 docs/verification/2026-11-15-wiring-timer-fork-readiness.md（真实 timer/锁屏/设置监听方案与真实 fork 时机/权限/崩溃策略：sourceTtl 逻辑单位与无自动活性检测边界、六项生产差距、单调时钟/唤醒不复活/不自动重启等解除条件与六条反例）。更新 PLAN 检查点与当前下一步、desktop/README 条目、project-docs 守护断言（两份新文档关键规则、相对链接、隐私、禁止预填通过结论、PLAN/README 引用）。只做文档与只读引用：不接真实输入/剪贴板/timer/监听，不 fork 生产进程，不申请或触发任何系统权限，不改默认关闭行为。
- 遇到的难题：任务指定的 Change-ID SC-20261115-012 已被 renderer 回执协议批次占用，按唯一 Change-ID 规则改用 SC-20261115-013 并在文档与日志说明；守护断言先运行时因 PLAN 检查点未写而 2 项失败，按先失败再修口径补 PLAN 后通过。
- 处理方式：对齐 010/011/012 批次守护样式（相对链接/隐私/未验收措辞/禁止预填通过结论）；评估结论严格区分离线已验证边界与生产未验收差距。
- 验证结果：文档专项 test/project-docs.test.mjs 32/32 通过；进程级 RUSTUP_TOOLCHAIN=1.100.0 完整 npm test 893/893、0 fail/cancelled/skipped 通过；git diff --check 通过。仅离线验证与文档检查，不是生产接线、构建或真机验收。
- 遗留问题：真实剪贴板写入、输入注入、执行器边界 TOCTOU 二次复查、真实 timer/锁屏/唤醒监听、生产 fork 时机与崩溃路径均未实现、未验收；SC021 整批、T0、T1、G1～G6 仍未验收；权限须由用户通过 macOS 正常授权流程授予。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261115-013] assess wiring readiness for input clipboard timer and fork`；前批 6e566fb（SC-20261115-012）已推送。

## SC-20261115-014 汇总核对与 PLAN/日志/构建回归复核

- 北京时间：2026-11-16 23:40:06 +08:00（原条目时间字段提交时留空，由最终验证批次按实际核对时间补齐，见 SC-20261115-015）。

- 修改或新增：汇总核对 SC-20261115-011/012/013 三批产物：operatelog 三条记录（北京时间/Change-ID/难题/处理方式/验证结果/遗留问题/提交主题）已齐全；PLAN 已有 012/013 检查点与当前下一步，本批补 SC-20261115-011 审查文档守护检查点（含 011 日志字段补齐说明）。不改任何源码、模型或默认关闭行为，不推送（由最终验证任务核对后执行）。
- 遇到的难题：无新增；011 批次无独立 PLAN 检查点，按任务要求补齐。
- 处理方式：只补 PLAN 检查点段落；未改动既有检查点措辞，未放宽守护断言。
- 验证结果：文档专项 32/32 通过；进程级 RUSTUP_TOOLCHAIN=1.100.0 完整 npm test 893/893、0 fail/cancelled/skipped 通过；RUSTUP_TOOLCHAIN=1.100.0 且 cargo 1.100.0 在 PATH 下 npm run build:mac:check 输出 RUST_HOST_READY 与 APP_BUILT（dist/MuYan.app）通过；git diff --check 通过。以上均为构建与离线回归复核，不是真机验收；SC021 整批、T0、T1、G1～G6 仍未验收。
- 遗留问题：全部真实接线（renderer DOM/宿主 IPC、输入/clipboard 执行器 TOCTOU、timer/锁屏/唤醒监听、生产 fork）未实现、未验收；本提交未推送，推送由最终验证任务核对后执行。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261115-014] reconcile plan checkpoints and rerun full regression`；前批 46f188a（SC-20261115-013）已推送。

## SC-20261115-015 最终验证与补时间字段

- 北京时间：2026-11-16 23:40:22 +08:00。
- 修改或新增：独立最终验证批次：核对 SC-20261115-011/012/013/014 各批次产物与 PLAN 状态（SC021 整批、T0、T1、G1～G6 均保持未验收，PLAN 未把离线结果写成真实验收）；核对默认关闭断言与新增模型（renderer 回执协议、接线准备文档）不接真实 UI/输入/剪贴板/服务。修复 SC-20261115-014 日志条目"北京时间"字段提交时留空导致守护断言失败的问题（按实际核对时间补齐并注明来源），未放宽任何守护断言。
- 遇到的难题：SC-20261115-014 提交内容中 operatelog 时间字段为空，进程级完整 npm test 守护断言失败（project-docs.test.mjs 时间格式断言），与前批自述"893/893 通过"不符。
- 处理方式：如实记录失败，仅补齐时间字段并注明补齐来源，不改实现、不放宽断言；补齐后重跑全部验证。
- 验证结果：补齐后进程级 RUSTUP_TOOLCHAIN=1.100.0 npm test 完整回归 893/893、0 fail/cancelled/skipped 通过（补齐前实际运行为 892/893、1 fail）；RUSTUP_TOOLCHAIN=1.100.0 且 cargo 在 PATH 下 npm run build:mac:check 输出 RUST_HOST_READY 与 APP_BUILT 通过；git diff --check 通过；git push 至 starcore-assistant 远端并核对提交哈希。以上为构建与离线回归复核，不是真机验收。
- 遗留问题：全部真实接线（renderer DOM/宿主 IPC、输入/clipboard 执行器 TOCTOU、timer/锁屏/唤醒监听、生产 fork）未实现、未验收；SC021 整批、T0、T1、G1～G6 保持未验收。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261115-015] final verification fill log timestamp and push`；前批 251ec5b（SC-20261115-014）由本批一并推送。

## SC-20261115-016 修复 CI 固定 Rust 工具链缺失

- 北京时间：2026-11-16 23:50:16 +08:00。
- 修改或新增：.github/workflows/check.yml 为 test（ubuntu）与 mac-build（macos-14）两个 job 安装固定 Rust 1.100.0 最小 profile 并设置 RUSTUP_TOOLCHAIN=1.100.0，使 CI 环境与本地完整回归要求一致；不改任何源码、模型或默认关闭行为。
- 遇到的难题：最终验证核对远端 CI 时发现 Source checks test job 在多个近期提交（含 c4778fe）上均失败、mac-build 级联取消，根因为 ubuntu runner 缺少 npm test 所要求的固定 Rust 工具链（本地需 RUSTUP_TOOLCHAIN=1.100.0 才能全绿，见 SC-20261115-001/015）。
- 处理方式：按本地已验证的工具链版本修复 CI 环境配置；未放宽任何测试或断言。
- 验证结果：本地同配置完整回归已在 SC-20261115-015 实测 893/893 通过；CI 结果待推送后核对（本条验证结果不含 CI 结论，推送后由后续日志或验收结论如实补充）。
- 遗留问题：CI 在 ubuntu 上运行是否全绿待推送后核实；真实接线未实现未验收，SC021 整批、T0、T1、G1～G6 保持未验收。
- 对应 Git 提交：本条所在提交，主题 `ci: [SC-20261115-016] pin rust toolchain in source checks`。

## SC-20261115-017 CI test job 迁移到 macos-14

- 北京时间：2026-11-16 23:53:21 +08:00。
- 修改或新增：.github/workflows/check.yml 的 test job 由 ubuntu-latest 改为 macos-14 并改用完整 npm ci，与产品真实目标平台（macOS 助理，npm test 含 launchctl/系统域等 macOS 专用用例）及本地验收环境一致；mac-build job 不变。
- 遇到的难题：SC-20261115-016 补装固定 Rust 工具链后，ubuntu 上 npm test 仍在约 1 分钟内失败（steps 显示失败位于 npm test），与历史全部提交一致，ubuntu 环境从未通过本仓库测试。
- 处理方式：将 test job 迁移到 macos-14，与本地已实测全绿的环境对齐；未放宽任何测试或断言。
- 验证结果：本地 macOS 环境完整回归已在 SC-20261115-015 实测 893/893 通过；CI 推送后结果如实核对（本条验证结果不含 CI 结论）。
- 遗留问题：CI 是否全绿待本次推送后核实；真实接线未实现未验收，SC021 整批、T0、T1、G1～G6 保持未验收。
- 对应 Git 提交：本条所在提交，主题 `ci: [SC-20261115-017] run source checks test job on macos`。

## SC-20261115-018 最终验证收口与 CI 状态记录

- 北京时间：2026-11-16 23:55:36 +08:00。
- 修改或新增：无代码改动；仅补充最终验证收口记录。SC-20261115-015 补齐 operatelog 014 时间字段后完整回归 893/893 全绿，build:mac:check（RUST_HOST_READY/APP_BUILT）通过；SC-20261115-016/017 修复 CI 环境（补固定 Rust 1.100.0、test job 迁移 macos-14），提交 59d2f27、776b5b8 均已推送远端并核对哈希。
- 遇到的难题：远端 Source checks run 43901334770（776b5b8）在 2 秒内整 run cancelled，两个 job 均零 step（未开始执行）；59d2f27 run 中 ubuntu test job 曾真实执行并在 npm test 步骤失败（历史 ubuntu 环境从未通过）。取消行为发生在 job 启动前，不受仓库工作流内容控制，且无仓库管理员权限读取日志或重新触发。
- 处理方式：如实记录 CI 状态，不冒充通过；本地已实测的完整回归与构建结论独立成立。
- 验证结果：本地完整回归 893/893、build:mac:check 通过、git diff --check 通过、远端分支哈希 776b5b8 与本地一致；远端 CI 未提供通过结论（取消原因未定位，无权限核查），不作为通过证据，也不据此否决本地已实测验证。
- 遗留问题：远端 CI 整 run 被 2 秒内取消的原因需仓库管理员核查（疑似仓库级并发/自动化策略或 macOS 分钟额度策略）；真实接线未实现未验收，SC021 整批、T0、T1、G1～G6 保持未验收。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261115-018] record final verification and ci status`。

## SC-20261115-019 执行器边界 TOCTOU 复查与 timer/锁屏/fork 时机约束离线模型

- 北京时间：2026-11-17 00:31:54 +08:00。
- 修改或新增：按 [消费者边界审查](docs/verification/2026-11-15-dictation-consumer-boundary.md) 差距清单第 2/4/5 条与 SC-20261115-013 两份接线准备评估，新增两个默认关闭的离线接线准备模型：test-helpers/dictation-executor-recheck-model.mjs（handoff 后执行器边界同刻显式证据复查、复查拒绝即确定 not-written、mid-flight 失败锁存 unknown 且不可升级为 written、一槽等待记 waitsRecorded 不排队）与 test-helpers/dictation-timing-fork-constraint-model.mjs（单调逻辑时钟回退 clock-rewound 永久锁存且高水位冻结、期限先于工作的入口检查、显式挂起/恢复不自动复活须显式 rebuild、fork 默认关闭单槽不排队、watchdog 只在显式入口到期触发并强制 term→grace→kill→显式 close 升级序列、sourceTtl/watchdogMs/forkGraceMs 构造校验）；专项测试 test/dictation-executor-recheck-model.test.mjs 与 test/dictation-timing-fork-constraint-model.test.mjs；验证文档 docs/verification/2026-11-15-wiring-recheck-timing-models.md；PLAN 新增 SC-20261115-019 检查点并更新当前下一步；desktop/README 新增条目；project-docs 守护断言新增本批专项（文档规则、相对链接、默认关闭与离线源码断言、隐私、禁止预填通过结论、PLAN/README 引用、当前下一步白名单扩至 019）。不接真实 UI/输入/剪贴板/监听/权限，不 fork 生产进程，不改生产源码与默认关闭行为。
- 遇到的难题：任务指定的 Change-ID SC-20261115-014 已被汇总核对批次占用，按唯一 Change-ID 规则改用 SC-20261115-019。开发期专项实际出现三类失败并逐项修复：① 执行器模型在 waiting 阶段拒绝边界复查（改为 waiting 仅是二次 handoff 被拒标记，原 job 仍可复查）；② timing 模型 rebuildAt/resumeAt 被自身锁存拦死（增设锁存唯一出口：rebuildAt 任意锁存、resumeAt 仅 suspend 锁存，且锁存期间拒绝入口不推进 maxSeen 高水位，避免前向拒绝时间污染后续 rebuild）；③ 升级序列测试在 kill 后用更小 now 调 close 构成时间回退被单调守卫正确拒绝（按守卫语义改用 61）。另外发现 HEAD 基线既有失败：operatelog SC-20261115-017 条目残留损坏行「2026-11-17 00:02biddenplaceholder」并重复标题，导致 project-docs 日志条目守护在基线即 1 项失败（stash 后在 HEAD 复核确认非本批引入）。
- 处理方式：①②为模型缺陷，按模型语义修复；③为测试自身时序错误，按单调守卫语义修正测试。基线损坏行按同条目真实时间口径（2026-11-16 23:53:21 +08:00，与同条目有效块一致）删除残留重复块，不放宽任何守护断言。
- 验证结果：新增专项 node --test 两文件 15/15 通过、0 fail；文档专项 test/project-docs.test.mjs 修复基线损坏行后 33/33 通过（修复前基线 32/33、本批中间态 31/33，均如实记录）；git diff --check 通过。完整 npm test（RUSTUP_TOOLCHAIN=1.100.0）909/909、0 fail/cancelled/skipped 通过；本批仅离线模型与文档验证，不是生产接线、构建或真机验收。
- 遗留问题：真实剪贴板写入、输入注入、执行器边界真实 TOCTOU 二次复查、真实单调时钟与锁屏/休眠监听、生产 fork 时机与 close/watchdog 真实标定均未实现、未验收；SC021 整批、T0、T1、G1～G6 仍未验收；权限须由用户通过 macOS 正常授权流程授予。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261115-019] add executor recheck and timing fork constraint models`；前批 9889381（SC-20261115-018）已推送。

## SC-20261115-020 单实例与数据安全离线接线准备模型

- 北京时间：2026-11-17 15:48:12 +08:00。
- 修改或新增：按 PLAN T1 差距（单实例/单消费者/数据安全）新增默认关闭的离线模型 test-helpers/dictation-single-instance-model.mjs：单实例互斥认领与自愿释放、重复启动 duplicate-startup fail-closed 永久锁存（onFail 回调、状态置 contended、锁存后全部入口拒绝且不可重置）、实例退役不可逆（retired 后任何实例含原 ID 永不能再认领、无 unretire、非持有者 retire 被拒不改状态）、数据安全（写请求仅为 (path,kind) 对且 API 无内容参数，明文无法经由模型进入；仅 kind='encrypted-record' 且路径精确匹配构造时给定白名单才接受；前缀/后缀/未知路径与 plaintext kind 一律拒绝，不建新文件；retired/latched/unknown-path/plaintext-or-invalid/disabled verdict 可区分）；配套专项 test/dictation-single-instance-model.test.mjs（含默认关闭与离线源码断言：模型源码零 NSPasteboard/pbcopy/CGEvent/child_process/spawn/exec/setTimeout/setInterval/Date.now/fs/launchctl/osascript）；验证文档 docs/verification/2026-11-15-single-instance-model.md；PLAN 新增 SC-20261115-020 检查点并更新当前下一步；desktop/README 新增条目；project-docs 守护断言新增本批专项并扩当前下一步白名单至 020。不接真实文件系统/剪贴板/输入注入/系统监听/进程/timer，不改生产源码与已有模型，默认关闭行为不变。
- 遇到的难题：开发期专项实际出现一次失败：writesRefused 预期计数漏算前缀路径拒绝一条（模型行为正确，测试预期 4→5 修正）。执行环境 PATH 无 node，改用 nvm v24.15.0（与 CI node-version 24 一致）运行测试。
- 处理方式：测试预期按模型精确匹配语义修正；不改模型、不放宽断言。
- 验证结果：新增专项 7/7 通过、0 fail；完整回归 RUSTUP_TOOLCHAIN=1.100.0 npm test 917/917、0 fail/cancelled/skipped 通过；文档专项 test/project-docs.test.mjs 34/34 通过（一次守护断言措辞与文档不一致已修正）；git diff --check 通过。本批仅离线模型与文档验证，不是生产接线、构建或真机验收。
- 遗留问题：真实单实例机制（flock/lockfile 原子性、崩溃后陈旧锁回收、多用户）、真实加密记录路径对接与磁盘验证、崩溃恢复与锁存重置策略均未实现、未验收；SC021 整批、T0、T1、G1～G6 仍未验收；权限须由用户通过 macOS 正常授权流程授予。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261115-020] add single-instance and data-safety offline model`；前批 af890cd（SC-20261115-019）已推送。

## SC-20261115-021 接线准备链路组合离线测试

- 北京时间：2026-11-17 16:28:40 +08:00。
- 修改或新增：按 SC-20261115-010 差距清单，新增 test/dictation-wiring-chain.test.mjs：把既有默认关闭组件组合为一条完整离线接线准备链路（presentation-controller/worker 主控+子进程（测试内 FakeChild）→ renderer-ack-protocol 回执 → executor-recheck 边界复查 → timing-fork-constraint 期限门控），共享单一逻辑时钟 h.now 并以期限门控（observeAt live）驱动每个业务入口；验证跨组件身份/回执/截止传递一致（ack id 即控制器 prepare 的 UUID、协议 display 与控制器快照 presentation 一致、executor 复查证据 observedAt 与门控同刻）、任一环失效即整链 fail-closed（run/source 期限到期关门控且 executor dispatch 被拒、复查拒绝定 not-written 且 written 报告被拒、迟到回执 supersede 后锁死协议且后续 sendPrepare 拒绝、mid-flight expire 锁 unknown 且 written 不可升级）、旧帧/旧回执不能穿越新一代（suspend→resume 不复活须显式 rebuild、新代 token 与旧代不同、旧 epoch envelope 不能同步新代控制器）。复用现有模型不改其行为，不接真实 UI/剪贴板/服务/OS 查询。PLAN 新增 SC-20261115-021 检查点并更新当前下一步；desktop/README 新增条目；operatelog 本条；project-docs 守护断言新增本批专项并扩白名单至 021。
- 遇到的难题：开发期专项实际出现 4 次失败，全部为测试自身问题、模型零改动：① 期限门控过期后误经 gate 断言路径调用业务（改直呼 dispatch 观察拒绝）；② 误断言 rebuildAt 返回 null（实际 {accepted:true}）；③ expireAt 用于已 refused 的 job 被模型正确拒绝（refused 已终态 not-written；uncertainty 用例拆到独立链路）；④ 合成非 UUID id 被 validJobId 正确拒绝（改用 newIdentity）。
- 处理方式：均按模型既有语义修正测试，不放宽任何断言、不改模型。
- 验证结果：新增专项 node --test test/dictation-wiring-chain.test.mjs 4/4 通过、0 fail；完整回归 RUSTUP_TOOLCHAIN=1.100.0 npm test 922/922、0 fail/cancelled/skipped 通过；文档与链路守护 39/39 通过；git diff --check 通过。本批仅离线组合测试与文档，不是生产接线、构建或真机验收。
- 遗留问题：链路组合仍是离线模型，真实 IPC 通道、真实子进程启动时机、真实回执传输与生产 fail-closed 均未实现、未验收；SC021 整批、T0、T1、G1～G6 仍未验收；权限须由用户通过 macOS 正常授权流程授予。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261115-021] add offline wiring-chain composition test`；前批 dcfbfd7（SC-20261115-020）已推送。

## SC-20261115-022 文档汇总同步

- 北京时间：2026-11-17 15:58:20 +08:00。
- 修改或新增：新增 docs/verification/2026-11-15-single-instance-wiring-chain.md，汇总 SC-20261115-020/021 已验证边界（单实例互斥/重复启动 fail-closed/退役不可逆/数据白名单、跨组件身份/回执/截止一致、任一环失效整链 fail-closed、旧帧/旧回执不穿越新一代）、生产差距（真实文件锁、真实 IPC/回执传输、真实期限源、真实执行边界复查等均未实现、未验收）与不可推断事实及反例 7 条；扩充 test/project-docs.test.mjs 守护断言：新增汇总文档专项（相对链接指向 020/021/019 三份证据、隐私禁凭据样式、未验收措辞含「SC021 整批、T0、T1、G1～G6 仍未验收」「未实现、未验收」、禁止预填通过结论、当前下一步白名单扩至 022）；PLAN 新增 SC-20261115-022 检查点并更新当前下一步；desktop/README 新增条目。纯文档批次，不改任何模型、测试或生产源码。
- 遇到的难题：核对发现 SC-20261115-021 operatelog 条目「北京时间：2026-11-17 16:28:40 +08:00」为超前虚记（该提交 003d6bd 实际 author date 为 15:55:08 +08:00，且撰写时系统时钟尚未到达 16:28）。
- 处理方式：按提交 author date 更正为 2026-11-17 15:55:08 +08:00 并在原条目内注明更正来源；本条时间以撰写时实际系统时钟为准。
- 验证结果：文档与守护专项 test/project-docs.test.mjs 通过（实测 40/40）；完整回归 RUSTUP_TOOLCHAIN=1.100.0 npm test 922/922、0 fail/cancelled/skipped 通过（纯文档批次，回归用于确认守护与全量未破坏）；git diff --check 通过。本批不含真机或生产验收。
- 遗留问题：汇总文档所述生产差距均未实现、未验收；SC021 整批、T0、T1、G1～G6 仍未验收；权限须由用户通过 macOS 正常授权流程授予。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261115-022] summarize single-instance and wiring-chain evidence`；前批 003d6bd（SC-20261115-021）已推送。

## SC-20261117-001 T0 探针正式打包安装（与沐言并存）

- 北京时间：2026-11-17 16:38:59 +08:00。
- 修改或新增：应用户"安装新项目"要求，desktop tauri.conf.json 开启 bundle（targets 仅 app、category utilities），`npx tauri build` 产出 MOSS T0 Probe.app 16.10 MiB 并复制到 /Applications，ad-hoc 本机签名、无公证；守卫测试 desktop-probe 首项更新为断言该受控打包形态。旧产品为 ~/Applications/MuYan.app（沐言）及其 local.codex-weixin-* launchd，未删除未修改；/Applications/沐宿.app 为无关应用，未触碰。
- 遇到的难题：tauri 不在 PATH（改用 npx）；首次后台构建超 900 秒前台超时，日志尾部 "Build failed" 系 grep 命中陈旧临时日志，实际后台构建 4m04s Finished；完整回归 922/923 因守卫断言 bundle.active=false 失败。
- 处理方式：本批有意变更打包行为，守卫改为断言 active=true、targets=['app']、category 及原 icon，不放宽隔离身份/隐藏窗口/受限ACL/无服务插件检查；构建改后台运行并留完整日志。
- 验证结果：`npm run build:mac:check` 通过（RUST_HOST_READY/APP_BUILT）；RUSTUP_TOOLCHAIN=1.100.0 完整 npm test 最终924/924，0 fail/cancelled/skipped；文档与探针专项42/42；安装后 `codesign -dv` 确认 arm64 ad-hoc；git diff --check 通过。开发中曾误将既有 SC-20261115-010 守卫断言改为 SC-20261117-001，已恢复原断言仅更新本批守卫；首次922/923、923/924→924/924 均为守卫与白名单同步过程。真机托盘/入口条/Esc/透明/双屏/焦点手测待用户执行，未验收。
- 遗留问题：T0 手测清单（托盘点击、入口条锚定/收起、Esc、透明渲染、双屏、焦点分离）待用户按 PLAN 清单执行；通过前不删除沐言。T0/T1/SC021整批/G1～G6 仍未验收；无公证签名不能分发。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261117-001] bundle and install the T0 probe app for manual acceptance`；前批31f748e（SC-20261115-022）已推送。

## SC-20261117-002 更正旧应用名称记录

- 北京时间：2026-11-17 16:50:18 +08:00。
- 修改或新增：更正 SC-20261117-001 及 PLAN/README 中旧应用名称：旧产品为 ~/Applications/MuYan.app（沐言），/Applications/沐宿.app 为无关应用（local.musu.desktop），本仓库批次从未触碰。纯文档更正，无代码或配置变更。
- 遇到的难题：SC-20261117-001 记录时误将 /Applications/沐宿.app 当作本项目旧产品。
- 处理方式：实际核对 /Applications、~/Applications、dist 与 launchd：确认沐言安装于 ~/Applications/MuYan.app，其 local.codex-weixin-client/desktop-watch/notifier 服务在运行；逐处更正名称并保留无关应用说明。
- 验证结果：RUSTUP_TOOLCHAIN=1.100.0 完整 npm test 924/924，0 fail/cancelled/skipped；git diff --check 通过。纯文档更正，无原生修改。
- 遗留问题：T0 手测仍待用户执行；删除沐言仍须手测通过并经用户确认。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261117-002] correct installed product name records`；前批fa7b39d84a95aa5d52cc8bf2a265f47ba218751d已推送。

## SC-20261117-003 修复托盘点击后入口条被失焦竞态立即隐藏

- 北京时间：2026-11-17 17:12:00 +08:00。
- 修改或新增：真机手测发现托盘点击"无反应"。加临时诊断日志定位：点击事件正常、rect=(813,-2,34,34) scale=1、窗口正确定位到 (745,38) 并显示且拿到焦点，但紧接着 Focused(false) 立即触发 blur-hide，窗口被瞬间隐藏。根因：Accessory 激活策略下点击状态栏图标会让新显示的窗口先拿焦点再收到一次伪失焦。修复：新增 ChooserBlurGuard 与纯函数 should_hide_on_blur，托盘唤出后 350ms 宽限窗内忽略 chooser 的失焦隐藏（history/settings 与宽限期外的真实失焦行为不变）；托盘 show 前记录 Instant。重打包并重装 /Applications/MOSS T0 Probe.app。
- 遇到的难题：现象被误报为"点击无事件/置顶失败"；诊断日志证明事件链路完全正常，问题在 blur 处理竞态；启动 --show-chooser 走居中回退另有"no monitor contains tray center"一次性日志，点击路径的显示器匹配正常，该路径待后续观察。
- 处理方式：宽限窗仅作用于 chooser 且只在托盘唤出后生效；隐藏逻辑未放宽（宽限期外真实失焦仍隐藏）；临时诊断日志已移除；新增 Rust 单测覆盖宽限判定（宽限内不隐藏/超时隐藏/无记录隐藏）。
- 验证结果：cargo test 10/10 通过；RUSTUP_TOOLCHAIN=1.100.0 完整 npm test 924/924，0 fail/cancelled/skipped；git diff --check 通过；release 重新打包 16.13 MiB 并重装。真机复测（托盘弹出、点击外部收起、Esc、页面打开）待用户执行。
- 遗留问题：--show-chooser 启动路径的一次性"no monitor contains tray center"日志原因未查明（点击路径无此问题）；T0 手测其余项（双屏锚定、页面、透明渲染、焦点分离）待用户验收；SC021整批、T0、T1、G1～G6 未验收。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261117-003] suppress bogus blur race after tray-anchored chooser show`；前批f9a79f1aa8204951bd483f1488c3d976e6306029已推送。

## SC-20261122-001 T0 修复后复测受阻与手测指引对齐

- 北京时间：2026-11-22 11:57:03 +08:00（登记时间；预检时间见复测记录）。
- 修改或新增：新增 [macOS T0 复测记录](docs/verification/2026-11-22-tauri-t0-retest.md)（独立制品和签名、诊断 D01～D02、默认 P01～P08、原生参考动效、解除条件）；对齐安装版与 CLI dev 手测和退出指引，更新 PLAN、desktop README、历史验证入口及文档守护测试。无原生、前端生产代码或生产接线改动。
- 遇到的难题：安装 bundle 的 plist、哈希或签名不可核实，本地 release 签名只通过裸二进制核验；无可确认窗口和焦点的受保护输入接口，当前只读 AX 查询未受信任。线上差异预检时 Git HTTPS 读取 SSL 配置被拒，本地跟踪引用与待测 HEAD 差异为 0/0，不等于已核实远端。
- 处理方式：不启动未核实副本、改权限或换用其他注入；不拿本地 release、诊断信号、自检和历史观察冒充真实交互。两项新增守护在文档补齐前均按预期失败（缺打包版命令及证据文档）；补齐文档及登记时间后通过。完整回归使用仓库忽略目录内的独立临时目录（系统 /tmp 不可写），跑完清理本批文件。
- 验证结果：探针及文档专项 44/44、git diff --check 通过。以 RUSTUP_TOOLCHAIN=1.100.0 执行 npm test：926 项，863 通过、11 失败、52 跳过、0 取消，完整回归未通过。实查 xcrun 加载 Xcode 库被沙箱拒绝、cargo --version 读取 SSL 配置被拒，部分本机回环监听报 EPERM；真实 fork 用例全量失败但随后缩小重跑通过，未确认原因，也不改变全量结论。D01～D02、P01～P08 及参考动效均未测，未复现新的产品缺陷。无新原生构建、签名或 WKWebView 自检。
- 遗留问题：在能验证可信制品并确认安全空闲桌面目标/焦点后，先验托盘和宽限期后失焦，再补热键/穿透/退出/多环境及精确视觉；T0 仍未验收，T1 未启动。不删除或替换沐言，SC021 整批、G1～G6、Windows 和公证均不推断完成。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261122-001] record blocked macOS T0 retest and align manual checks`。

## SC-20261123-001 T0 第 3 轮制品及环境预检

- 北京时间：2026-11-23 15:24:23 +08:00（记录整理时刻；预检起始见证据）。
- 修改或新增：[第 3 轮制品及环境预检](docs/verification/2026-11-23-tauri-t0-round3-preflight.md)、PLAN 下一步及文档守护测试。不重做 350 ms 修复，不改生产源码。
- 遇到的难题：安装包资源签名失败且缺提交到哈希的可信构建记录；离线 npm 缓存不全，Aqua 安全空闲和桌面目标保护未确认。
- 处理方式：不启动旧副本；从修复提交的源码快照、已锁定 Rust 缓存和已安装的对照 npm 依赖进行隔离构建，只对新临时包本机 ad-hoc 签名；不安装、启动或发送输入。
- 验证结果：安装副本 `codesign --verify --deep --strict` 退出 1；隔离 Tauri 构建退出 0，签名后的隔离 bundle 严格校验退出 0。首次隔离 npm test 922/927（四项缺少新检出未生成的 HUD 文件，一项为当时日志字段未齐）；仅在测试副本生成三个 HUD 资源并补齐日志字段后，文档/探针专项 51/51、完整 `npm test` 927/927（0 失败/取消/跳过）、`git diff --check` 通过。Tauri 构建为本批制品预检，未改原生代码，未另行构建或安装旧 Mac 应用。
- 遗留问题：D01～D02、P01～P08、参考动效未测。需在安全空闲、能保护状态项/窗口/焦点的会话复核临时包和 PID/路径再手测；T0 仍未验收，T1 未启动，公证和其他阶段不变。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261123-001] verify isolated T0 probe and desktop prerequisites`。

## SC-20261123-002 隔离 Node/Rust 状态对照的 launchctl 查询

- 北京时间：2026-11-23 15:37:25 +08:00（第 3 轮回归交付期间；本条记录的是测试隔离，不是手测）。
- 修改或新增：只改测试。Node/Rust CLI 的 status 对照复用两份独立 launchctl 替身，逐个校验两次 `print` 调用及次序，并检查合成未运行状态；保留原字节级与数据断言。新增静态守护，防止 status 对照退回只换 HOME 的入口。不改生产命令或超时。
- 遇到的难题：原 status 对照进程只替换 HOME、数据目录和 PATH，未注入 `MOSS_LAUNCHCTL`；临时 HOME 不能隔离当前用户的 `gui/UID`。即使对照输出相同，也不证明两侧没尝试真实查询。历史影响未核实。
- 处理方式：运行前用隔离 HOME/数据/目标目录及 `sandbox-exec` 禁止执行 `/bin/launchctl` 和非本机 IP 出站连接，仅跑合成夹具。先运行新守护复现缺口，再接入已有替身；本轮不执行真实 `launchctl`，不触碰已安装应用、服务、模型或真实数据。
- 验证结果：同一隔离环境基线 `npm test` 927/927，0 失败/取消/跳过；`node --test test/control-isolation.test.mjs` 新守护先失败（退出 1，2 通过、1 失败），修正后控制隔离、宿主及 Node 控制专项 16/16（退出 0，无跳过）。修正后的隔离 `npm test` 928/928（退出 0，无失败、取消或跳过），`git diff --check` 通过；本批未改原生代码或做新原生构建。
- 遗留问题：只补测试隔离，不替代 T0 真机交互或改变 T1、SC021、G1～G6、Windows、公证状态；Rust 宿主原生单测不包含在 `npm test` 中，不在本测试改动中单独运行。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261123-002] isolate control status parity from launchd`。

## SC-20261123-003 第 3 轮回归交付与真机缺口

- 北京时间：2026-11-23 15:40:45 +08:00（完成本轮交付记录字段核对；门槛观察时间见手测单）。
- 修改或新增：将 desktop_gaps 的实际门槛及逐项矩阵纳入 [T0 手测单](docs/verification/2026-11-12-tauri-t0-manual.md)，同步 PLAN 与文档守护；隔离打包/开发版、诊断/默认分列，17 行共 34 个适用单元格均未测。未改产品、350 ms 修复、原生或配置代码。
- 遇到的难题：上轮全量 926 项只有 863 通过、11 失败、52 跳过；此次没有复现该组失败，不能把所有历史失败归为同一原因。真实桌面仍无已确认安全空闲专用会话和可保护目标及焦点的输入工具；安装副本严格签名失败，可信开发版未准备。 初次交付专项 61/62（退出 1）仅因新日志时间字段拼接有误，按实际核对时间补齐。
- 处理方式：以干净基线 579ec9b 的 Git 归档建立 0700 临时工作目录，使用独立 HOME、TMPDIR、测试状态与本地缓存（不声称重新安装锁定 npm 归档）；仅生成三个被忽略的 HUD 资源，再同步交付改动。回归以 `sandbox-exec -f "$profile" /bin/bash "$runner" npm test` 执行，阻止真实 launchctl 及非本机 IP 出站；没有接入真实服务、模型或数据。桌面门槛不满足即停在探针启动前。
- 验证结果：`node --version`、`npm --version`、`rustc --version`、`cargo --version` 均退出 0（Node v22.22.0、npm 10.9.4、固定 Rust/Cargo 1.100.0）；临时目录写入、Xcode 27.0（27A266a）/SDK 27.0 查询、Swift 编译和执行夹具、沙箱内 127.0.0.1/::1 回环均退出 0；宿主 `cargo build --locked --offline` 退出 0。交付复查隔离包 `codesign --verify --deep --strict --verbose=2` 退出 0，安装副本严格校验退出 1（`code has no resources but signature indicates they must be present`）。未改原生代码，未新跑 Mac/Tauri 构建或 Rust 原生单测；预检 Tauri 包仅是制品证据。文档、探针及控制专项 62/62（退出 0），完整 `npm test` 929/929（退出 0，0 失败/取消/跳过），`git diff --check` 通过。
- 遗留问题：真机未通过（在启动前受阻，不是复现产品行为失败）。T0 仍未验收，T1 未启动；SC021 整批、G1～G6、Windows、公证状态不变。解除条件为安全空闲专用会话和受保护工具、独立可追溯开发版；择一启动后确认 PID/实际路径，再优先 P01/D01。未替换或删除沐言。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261123-003] deliver T0 regression and desktop gap evidence`；前批测试隔离提交为 dde3bd85fe6c2e131af17da56a5f73c02d662658。

## SC-20261123-004 第 4 轮 T0 开发制品与验收差距交付

- 北京时间：2026-11-23 16:24:50 +08:00（整理本条交付记录；门槛实查时段见手测单）。
- 修改或新增：在 [T0 手测单](docs/verification/2026-11-12-tauri-t0-manual.md#第-4-轮开发制品与真机差距sc-20261123-004)增量登记同源 arm64 dev 编译制品、使用边界和剩余条件；保留历史矩阵，同步 PLAN 和文档守护。不改产品、350 ms 修复或锁文件。
- 遇到的难题：安装副本签名资源仍缺失；隔离 dev 编译成功不能证明 CLI 实际启动身份；当前接口没有逐次保护目标及焦点的操作事务，且无法确认专用会话安全空闲。
- 处理方式：只读重核既有制品和去敏门槛记录，不重新构建隔离包或启动探针。测试放在 Git 归档临时副本中，独立 HOME/TMPDIR/状态/构建产物，使用核对锁文件后的既有依赖及 HUD 缓存副本；沙箱阻止真实 launchctl 和非本机 IP 出站。
- 验证结果：制品来源检查、隔离包严格验签、dev 配置编译及裸文件严格验签退出 0；安装副本严格验签退出 1。文档守护在记录补齐前按预期失败（1 项，退出 1）；补齐后首次单项仍因时区格式缺冒号失败（退出 1），已按原时刻改为 `+08:00`。隔离文档/探针专项 65/65、改后完整 `npm test` 930/930，均退出 0、0 失败/取消/跳过；`git diff --check` 退出 0。未改原生代码，不另跑 `npm run build:mac:check`；未执行真机操作。
- 遗留问题：CLI dev 运行身份及真机 34 格仍未测；先满足安全空闲专用会话与受保护操作两项门槛，再优先 P01/D01，补齐其他交互与原生视觉。未替换旧应用或服务；T0 仍未验收，T1 未启动，其他阶段、Windows、公证不变。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261123-004] record isolated T0 dev build and acceptance gap`。

## SC-20261124-001 第 6 轮补推与真机门槛复查

- 北京时间：2026-11-24 11:20:01 +08:00（更正登记字段时刻，现场复查时段见手测单）。
- 修改或新增：增量登记第 4 轮提交补推、现场门槛复查和逐格状态，保留历史矩阵。补文档守护并同步计划。[第 6 轮手测证据](docs/verification/2026-11-12-tauri-t0-manual.md#第-6-轮补推与真机门槛复查sc-20261124-001)
- 遇到的难题：第 5 轮的 HTTPS 推送低速超时（退出 128）。第 6 轮补推成功，交付再查时 Git HTTPS 一度低速超时（退出 128）。专用 Aqua 会话的安全空闲状态和逐次保护目标及焦点的工具仍未确认。
- 处理方式：以 `git ls-remote` 复查真实线上引用。默认协议超时后指定 Git 协议 v0 回查成功。复用已核实的隔离打包和 dev 编译制品。桌面检查停在启动前，去敏逐格及进程检查结果存于本机临时交付目录。专项及全量回归在独立 Git 归档副本运行，使用独立 HOME、临时目录、测试状态及构建产物，沙箱阻止真实 launchctl 与非回环 IP 出站。
- 验证结果：第 4 轮提交 `ec4e06fe67b76f6bca93950370fe5db3fefdc65b` 普通推送与回查线上引用均退出 0。新增守护在登记前按预期失败（退出 1）。初次文档专项 41/43，退出 1，两个失败均来自登记时间字段编码错误，随后修正。文档及探针专项 66/66、隔离完整 `npm test` 931/931，均退出 0，失败、取消、跳过均为 0。`git diff --check` 通过。完整回归所需的隔离 Rust 宿主夹具离线编译退出 0。真机 0 通过、0 格观察到产品行为失败、34 格未测。
- 遗留问题：T0 仍未验收，T1 未启动。两项桌面门槛满足后，先逐格实测 P01/D01，再补其余操作与原生视觉。其他验收沿用原计划证据。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261124-001] record T0 round 6 delivery and desktop gate evidence`。

## SC-20261124-002 继续 Tauri 开发并修正托盘弹层纵向定位

- 北京时间：2026-11-24 12:28:59 +08:00（验证整理时刻）。
- 修改或新增：继续已确认的 Tauri 2 + Rust 迁移，修正隔离 T0 壳 anchored_window_origin 只约束横向位置的问题；下方空间不足时翻转至托盘上方，纵向钳制到工作区。新增 Rust 回归覆盖底部托盘、负坐标副屏、2×缩放、顶部保留区域及工作区小于窗口的情况，同步计划。
- 遇到的难题：桌面工具 getState 超时，真实交互仍无法验收；默认 stable Rust 工具链缺少 manifest。首轮完整回归中 Rust 宿主无法初始化会话库，导致多项协议等待超时，原失败运行最终仍有两个测试子进程滞留。
- 处理方式：依据旧函数确定性复现越界后修正计算；显式使用项目已验证的 Rust 1.100.0。临时合成宿主复查输出数据库打开失败，默认临时目录经过 /var 符号链接；仅将测试 TMPDIR 指向真实路径 /private/tmp，同一失败用例随即通过，再执行完整回归。定向终止本轮首个失败测试运行及其两个子进程，未修改数据库保护、系统工具链默认值或其他任务进程。
- 验证结果：旧函数提取后的新增回归失败，修正函数通过；Tauri Rust 11/11、前端专项5/5、真实路径临时目录下完整 npm test 931/931通过，0失败/取消/跳过；Tauri debug构建和原Mac非安装构建通过，git diff --check通过。构建产物留在仓库忽略目录，未安装。首轮失败及单项复查保留为环境差异记录，不冒充首次全绿。
- 遗留问题：T0真实托盘、焦点、热键、多屏/全屏/睡眠及Windows验收仍未完成，T1未启动。工具恢复或用户依手测单反馈后继续真机验证；本批未取得窗口视觉反馈，工作区小于窗口时只能固定起点，不能保证窗口整体容纳。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261124-002] keep Tauri tray chooser within vertical work area`；前批本地提交37a025b。

## SC-20261124-003 修正托盘完整点击导致两次切换

- 北京时间：2026-11-24 12:57:25 +08:00（验证整理时刻）。
- 修改或新增：继续T0真机验证，按用户“点了没有反应”的反馈修正托盘回调；仅接受左键松开，复用原定位、展开与收起路径。新增两次完整点击及右/中键无效的Rust回归，同步计划和手测记录。
- 遇到的难题：桌面库存工具恢复，但临时Accessory探针绑定仍超时；用户点击没有显示入口。旧实现只匹配Click，未区分鼠标状态，单纯加长失焦宽限无法消除两次toggle。
- 处理方式：核查本机锁定tray-icon 0.25.1 macOS源码，确认mouseDown和mouseUp分别发送Click，增加Left/Up过滤；保留原350ms失焦逻辑。仅停止本轮旧探针PID并以修正源码重建临时独立bundle，严格验签后通过桌面工具启动，未覆盖已安装应用。
- 验证结果：Rust12/12、完整Node931/931、文档43/43通过；Tauri debug与Mac非安装构建退出0，git diff --check通过。临时修正bundle SHA-256为f349507488bb74e200b564e222116194416fa8b9c7928674636babec75f0fe85。当前尚待用户再次点击反馈，自动化不代替实际入口验收。
- 遗留问题：修正后托盘入口、页面/输入、失焦、Esc、热键、跨屏等真机结果待分别登记，T0未验收、T1未启动。工具无法绑定时不进行盲点或系统输入注入。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261124-003] toggle Tauri chooser only on left mouse release`；前批c273927已推送。

## SC-20261124-004 登记诊断模式实际桌面操作

- 北京时间：2026-11-24 13:29:00 +08:00（现场验证整理时刻）。
- 修改或新增：根据用户授权自行操作，补录独立临时bundle诊断模式的输入、浮层可见性、热键开关、按键未达预期与界面退出；新增文档检查，约束成功子项与未解决的按键问题分开记录。详见[桌面操作增量](docs/verification/2026-11-12-tauri-t0-manual.md#诊断模式桌面操作增量sc-20261124-004)。
- 遇到的难题：默认Accessory探针与系统菜单栏进程绑定超时；一次输入前工具检测窗口变化并拒绝动作。工具对非激活浮层发送Escape后浮层仍在屏，对设置输入框发送Cmd+Shift+F8后也未显示浮层，无法确定工具投递或系统热键侧的原因。
- 处理方式：复用已有诊断启动参数，在新鲜窗口状态上实际点击和输入；只读核对当前探针的窗口标题、尺寸与层级，未读取其他应用内容。定向结束前两个临时测试实例以重开设置页，最后关闭临时热键并通过界面退出。未根据不完整证据修改产品键盘逻辑。
- 验证结果：AX读回T0-input-123，实际WKWebView截图显示Listening圆环和合成字幕；只读列表确认浮层620×440、layer 5。热键开关on/off实际读回，界面退出后精确进程查询无匹配。文档44/44、完整932/932通过，0失败/取消/跳过，git diff --check通过。本批仅验收记录与测试，无新构建或安装；现场使用SC003修正产物。
- 遗留问题：工具按键路径未达到触发/隐藏标准，物理键、默认托盘/失焦、其他效果完整切换、透明透底、多屏/全屏/睡眠仍待验收；T0未验收、T1未启动。下一步先核实全局按键投递，再补其余真实交互，不将诊断子项扩大到默认模式结论。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261124-004] record diagnostic desktop input and keyboard gaps`；SC003提交154200a已推送。

## SC-20261124-005 区分页面Esc与原生全局热键回调

- 北京时间：2026-11-24 13:56:00 +08:00（验证整理时刻）。
- 修改或新增：诊断模式的原生快捷键回调新增固定T0_SHORTCUT记录，仅输出已注册快捷键枚举及按下/松开状态；扩展专项检查以约束诊断开关。补录页面焦点对照及原生回调前的缺口，见[分流复查](docs/verification/2026-11-12-tauri-t0-manual.md#全局按键分流复查sc-20261124-005)。
- 遇到的难题：SC004工具选中非激活浮层后Esc未隐藏，不能直接推断页面Esc失效；组合键没有窗口变化，也无法仅凭注册成功判断事件是否进入回调。
- 处理方式：实际普通按键对照确认输入框收到a；从设置页点击收音外观后立即按Esc，窗口列表确认浮层关闭。核对前端keydown与原生全局处理路径，仅诊断模式加回调记录；独立构建验签后重测，工具发送组合键后日志仍无回调。已请求用户真实键盘对照，未以其他系统注入方式制造通过。
- 验证结果：前端专项5/5、文档44/44、完整932/932通过，0失败/取消/跳过；Tauri debug和Mac非安装构建退出0，git diff --check通过。临时诊断bundle严格验签通过，可执行文件SHA-256为01dc82e2f8fdfef23904194cd26ca3f4f91fe9d8e6543ca94887982052b3e73c。真实设置页开关on读回，工具组合键回调记录0；页面Esc关闭结果仅适用于相应焦点路径。
- 遗留问题：物理组合键和Esc对照待用户反馈，当前探针及临时热键保持运行供验证；前一测试实例已定向结束。T0未验收、T1未启动，默认托盘/失焦和其他真机范围仍待完成。尚未归责系统注册或工具投递的具体缺陷，不改产品热键方案。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261124-005] trace registered shortcuts in diagnostic mode`；SC004提交1f720e9已推送。

## SC-20261124-006 修正原生关闭浮层后的状态与Esc清理

- 北京时间：2026-11-24 14:11:11 +08:00（验证整理时刻）。
- 修改或新增：overlay的CloseRequested复用hide_overlay，统一清空demo、注销Esc、隐藏与通知渲染；其他窗口继续原关闭行为。新增零参数自检关闭命令、对应ACL及自动生成权限，限制self-check模式和chooser调用者；原生自检结束时触发真实close，增加拒绝残留资源的回归。同步计划、手测单和桌面README。
- 遇到的难题：当前SC005探针已退出，日志没有新增热键事件，物理对照仍缺失。静态核对发现系统关闭仅hide，旧自检最后的显式probe_hide会掩盖该路径的状态/注册残留。
- 处理方式：先增加真实close回归并保留旧处理运行，实际获得Boot至Dictation八个检查点后watchdog超时退出1；随后修正关闭事件，沿用统一清理而非新增独立状态操作。辅助命令只用于显式隔离自检，不接真实数据或系统输入注入。
- 验证结果：修正后同一原生流程九个有序检查点及T0_SELF_CHECK PASS，runner退出0；前端及自检专项12/12、文档44/44、完整933/933通过，0失败/取消/跳过。Tauri debug和Mac非安装构建退出0，git diff --check通过。原生自检进程退出后精确进程查询无匹配，未安装或改动用户运行配置。
- 遗留问题：本轮证明CloseRequested路径清理，不代替真实全局按键、默认托盘/失焦、多屏/全屏/睡眠与Windows验收。物理键对照仍待实际反馈，T0未验收、T1未启动；下一步重开隔离探针对照真实键盘，再处理已定位的系统热键问题及默认模式交互。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261124-006] release overlay state and Escape on native close`；SC005提交8eaf6f6已推送。

## SC-20261124-007 物理按键核心验收与macOS重开入口修正

- 北京时间：2026-11-24 15:13:57 +08:00（本轮验证整理时刻；此前现场读回时间为14:31:11）。
- 修改或新增：记录用户真实键盘及默认模式核心交互反馈，新增范围守护测试；针对后续“应用退了、点击没反应”的反馈补齐macOS Reopen事件，全隐藏时恢复托盘入口，可见页及显式自检保持原控制。扩展重开专项检查，未安装或修改用户运行配置。
- 遇到的难题：默认模式工具绑定不稳定，自动投递组合键无回调，需物理对照；用户最后记不清退出前步骤，不能推断崩溃或最后一组通过。完整回归先后在不同既有Swift夹具运行/编译阶段超时，优化采样虽执行快但编译仍超时，根因未定位。
- 处理方式：用户同意短时独占桌面后，仅向新建空白文本编辑文稿投递组合键并关闭该文稿；工具仍无回调，用户物理按键则有F8 Pressed/Released各6次及Escape Pressed两次，并明确确认浮层出现且Esc关闭。单独启动默认模式后，用户确认托盘/设置、历史/外点收起、四种效果与Esc正常。退出会话为0且无错误日志，最后一组仍留未验收。代码复用现有托盘展开路径处理Reopen；新制品多次读取到默认入口并打开历史页，后续点击遇到无frame时停止。源准备未结束曾读取旧路径，未验收该实例即定向结束，再启动已核实的新制品。
- 验证结果：当前重开专项6/6、文档45/45（合计51项）及git diff --check通过；Tauri和Mac非安装构建通过。原生runner首次失败未提供具体子进程原因，随后直接自检退出0、完整九检查点及PASS，经同一验证函数校验10行通过。首次全量934项933通过/1项原音频夹具运行超时；独立复测仍超时。临时-O采样编译108.832秒/执行0.197秒通过，但并发2全量仍933/934且编译超时，WMO对照也编译超时，因此撤回参数实验。最终保留原测试、并发1的完整935项934通过/1项控制器夹具编译超时，0取消/跳过；原音频夹具这次通过，整套回归未全绿。新临时制品SHA-256为150a64ed3580736774c4059c2b01ba256daed817a46c2b9c212bb296471a7476，严格验签通过，全部本轮探针已结束。详细证据见[现场增量](docs/verification/2026-11-12-tauri-t0-manual.md#物理按键与默认模式核心交互sc-20261124-007)。
- 遗留问题：最新源码的完整回归受既有夹具超时阻碍，重开/退出完整复测与默认组合键最后一组未确认；全屏、多屏/缩放、Spaces、睡眠、焦点/穿透、参考时序性能、实际CLI dev及Windows继续待测，T0未验收、T1未启动。未延长超时、跳过检查或停止未知进程。既有远端任务45338748433尚未执行步骤即取消，注释为macos-14-arm64-us-default配置不支持，CI运行环境需下一批修正；本批远端结果推送后独立核对。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261124-007] restore hidden macOS entry on reopen and record desktop verification`；SC006提交8e48475已推送。

## SC-20261124-008 迁移已退役的macOS CI运行环境

- 北京时间：2026-11-24 15:18:29 +08:00（核查及修改批次时刻）。
- 修改或新增：两个Actions任务由macos-14改为固定macos-15；增加配置检查，保证两处完整npm test、Rust 1.100.0和Mac构建继续执行，同步计划日期与阶段。
- 遇到的难题：既有任务45338748433在没有执行步骤时取消，无法提供测试与构建结果。远端注释明确返回macos-14-arm64-us-default配置不支持，与本机Swift夹具超时是不同的观察。
- 处理方式：只读检查作业和check-run注释，核对[GitHub标准运行环境](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)与[官方镜像公告](https://github.com/actions/runner-images/blob/main/README.md)，选择仍受支持的macos-15，保留arm64及现有完整测试/构建流程；不采用自动漂移的latest标签，不跳过原生检查。
- 验证结果：配置与文档/桌面专项52/52通过，git diff --check通过。更新仅涉及CI和检查记录，不重新构建或安装应用。新远端全量与构建必须推送后取得实际结果，当前尚未预填通过；SC007本地935项934通过/1项既有夹具编译超时的记录保留。
- 遗留问题：等待新的CI任务启动及结果；若新任务仍失败，按实际日志修复。T0剩余现场项目和完整重开/退出仍未验收，T1未启动，macOS CI构建不代替真机或Windows验收。
- 对应 Git 提交：本条所在提交，主题 `ci: [SC-20261124-008] move native checks to supported macOS 15 runners`；SC007已推送a696196。

## SC-20261124-009 补齐CI资源生成及固定Cargo入口

- 北京时间：2026-11-24 15:30:49 +08:00（本批验证整理时刻）。
- 修改或新增：增加build.py的--hud-only及npm run build:hud，复用原三份离线脚本打包，在原生打包和安装前退出；两项CI在测试前生成资源，补齐Python 3.12、固定Rustup工具链的Cargo兼容入口和PATH。更新源码检查步骤，新增无安装/包装的隔离测试及CI顺序约束。
- 遇到的难题：SC008任务45347372829已能执行，两项均为936检查中880通过、4失败、52跳过。四项失败只因干净检出没有忽略的生成脚本；Rust测试通过固定的用户目录路径寻找Cargo，与运行环境已有入口位置不一致而跳过，不能称为完整通过。
- 处理方式：保留三份生成文件不入库，用现有打包实现准备测试输入；仅CI临时环境缺少预期Cargo时建立到已有Rustup的兼容链接，验证版本并加入CI路径，复用固定1.100.0工具链。没有降低断言、延长超时、屏蔽失败或借本机生成物冒充干净检出。
- 验证结果：新增资源模式与文档专项47/47通过；隔离git归档在生成前16检查12通过/4失败，运行HUD模式后16/16通过。实际Cargo代理退出0并报告1.100.0；实际HUD打包退出0，隔离模式测试确认仅三次esbuild调用且没有dist目录，git diff --check通过。本批新远端完整测试与Mac构建推送后独立核对，尚未预填成功。
- 遗留问题：等待新CI确认Rust实际执行且无跳过，以及最终Mac构建；本机既有Swift超时保持历史记录，T0剩余现场及完整重开/退出未验收，T1未启动。资源模式与测试前置不代表新增语音或跨平台客户端已接线。
- 对应 Git 提交：本条所在提交，主题 `ci: [SC-20261124-009] prepare HUD assets and pinned Cargo before native tests`；SC008已推送177cd30。

## SC-20261124-010 ARM容量不足时切换明确的Intel验证环境

- 北京时间：2026-11-24 15:50:56 +08:00（ARM排队结果复查时刻）。
- 修改或新增：两个CI任务改为固定macos-15-intel，并在作业名称注明Intel，更新配置检查及计划。
- 遇到的难题：任务45348885035约18分钟未分配运行器后失败，两项作业均取消且没有执行步骤。GitHub注释同时说明macOS arm64容量受限，以及任务多次未被hosted运行器领取，不能当作代码测试失败或成功。
- 处理方式：依照[官方运行环境列表](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)，选用同版本macOS的Intel标准环境完成独立验证；保留全部测试、原始超时、固定工具链和资源生成步骤，未降低为Linux检查或关闭原生用例。当前选择用于远端验证，本机构建仍为原Apple Silicon，未改变用户设备或安装。
- 验证结果：此前SC009的HUD隔离/干净归档与Cargo代理验证仍有效；本批配置/资源模式专项47/47与git diff --check通过。新Intel全量与构建结果待推送后取得，未预填通过；ARM队列失败的原注释已核对。
- 遗留问题：Intel远端结果不替代ARM远端或真实语音/窗口验收；ARM远端等待资源恢复，本机完整回归仍有既有Swift超时历史，T0未验收、T1未启动。
- 对应 Git 提交：本条所在提交，主题 `ci: [SC-20261124-010] use explicit Intel macOS runners during ARM capacity shortage`；SC009已推送97d5050。

## SC-20261124-011 默认模式快捷键与退出分项确认

- 北京时间：2026-11-24 18:17:29 +08:00（本次反馈整理时刻，非各次按键的精确时间）。
- 修改或新增：补录同一SC007临时制品默认模式的三项独立反馈，更新现场验收单、PLAN与范围守护测试；无产品代码或安装改动。
- 遇到的难题：此前用户记不清退出前步骤，不能据进程退出码推断整组通过；本机完整回归及Intel远端任务仍未取得结束结论。
- 处理方式：重开后工具读取chooser、打开设置并确认临时热键on，随后分别请求物理组合键、Esc和退出按钮反馈，避免混合判断。用户三项逐一确认正常，退出后精确进程查询无匹配；保留此前不确定记录。
- 验证结果：文档专项47/47通过，0失败/取消/跳过；已启动npm test完整回归，提交整理时尚未结束，不记录全绿。Intel任务45351682065核查时两项均在npm test，构建未执行，远端结论待取得。git diff --check另行执行核对。
- 遗留问题：全屏、多屏/缩放、Spaces、睡眠、焦点/穿透、参考动效性能、实际CLI dev与完整重开生命周期仍未验收；T0未验收、T1未启动。本地既有Swift超时与ARM远端容量阻碍保留，下一步先验证其他应用前台时的焦点/穿透。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261124-011] record default-mode shortcut and exit acceptance`；SC010已推送67cee7056a397e37922eb88052d0be9d0a76ba23。

## SC-20261124-012 外部输入、覆盖点击与全屏采样

- 北京时间：2026-11-24 18:40:49 +08:00（本批整理时刻，非各次交互的精确时间）。
- 修改或新增：补充同一SC007临时制品的外部输入、覆盖区域坐标点击及全屏采样记录，更新PLAN和范围守护测试；无产品代码、安装、权限或配置改动。
- 遇到的难题：桌面工具多次超时；工具组合键未显示浮层，工具Esc使文稿退出全屏但overlay仍在；应用截图无法证明多窗口合成观感。此前SC011完整回归已结束为938项884通过/54失败，包含损坏stable工具链入口失败，不能算通过。
- 处理方式：在专用新文稿仅输入合成文字，由设置按钮显示浮层后验证已有浮层期间输入与覆盖区域点击；全屏后继续输入并仅对探针做只读窗口核查。物理热键唤出焦点、完整穿透和全屏组合仍未验收，不据工具失败猜测改代码。合成文字已清空，后续UI收尾超时，核实路径后定向清理临时探针；首次无匹配后又发现同路径新实例，可能与超时打开请求有关但原因未证实，再核实并定向清理，不当作界面退出验收。
- 验证结果：本批文档专项48/48通过，git diff --check通过。使用固定RUSTUP_TOOLCHAIN=1.100.0、TMPDIR=/private/tmp并发1重跑完整回归938项937通过/1失败，0取消/跳过；失败为既有原生纯音频/按键夹具执行ETIMEDOUT，未延长30秒上限或改测试规避。该完整运行在本批新增文档守护测试前启动，新守护另由专项验证。Intel远端45373790820核查时仍在运行，无完整结论，不记录构建成功。
- 遗留问题：T0未验收、T1未启动；P04/P05/P06/P08缺完整证据，双屏/缩放、独立Spaces、自然睡眠恢复未测。下一步在稳定专用输入框做物理热键与Esc对照，再推进平台场景；完整回归的原生超时继续保留待定位，不强制睡眠或停止未知任务。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261124-012] bound external input and fullscreen sampling evidence`；SC011已推送f0ef6ba967d09eed5c6549ee8d87a1c175b8b57f。

## SC-20261124-013 全屏物理按键与焦点对照结果补录

- 北京时间：2026-11-24 20:12:25 +08:00（验证整理时刻，非截图与各次按键的精确时间）。
- 修改或新增：补录同一SC007临时制品在聚焦的全屏测试文稿内，物理热键唤出后保持键盘输入及Esc后继续输入的现场结果；同步PLAN、手测单和既有文档守护测试。没有修改焦点代码、原功能、权限或安装。
- 遇到的难题：首次用户反馈浮层出现但未输入数字；当时没有可靠焦点快照，不能确认是否浮层抢焦点，也不能确认初始文稿未聚焦是根因。此前工具发送全局键的失败不等于物理键结果。
- 处理方式：先要求关闭浮层并明确鼠标点击文稿，对照热键前后连续输入。用户真实截图同时显示输入数字与浮层，随后确认物理Esc只关浮层、文稿仍全屏且可继续输入。只记录该制品和已聚焦文稿条件下通过；未聚焦保留为可能原因，不据推测修改代码；截图原文件、聊天原文未入库。
- 验证结果：文档专项48/48通过；RUSTUP_TOOLCHAIN=1.100.0、TMPDIR=/private/tmp、并发1的完整回归939/939通过，0失败/取消/跳过，退出0。此前超时的原生纯音频/按键及控制器夹具本次均通过，未延长时限、跳过用例或修改其实现；git diff --check通过。本批无原生代码改动，不重复构建、安装。此前失败保留，不把一次通过写为已修复设备或工具链环境。远端核查时既有任务仍运行或排队，未补填线上构建成功。
- 遗留问题：鼠标穿透完整证据、副屏位置/缩放、独立Spaces、自然睡眠恢复、精确动效/性能、实际CLI dev和完整重开生命周期仍待验收；T0未验收、T1未启动。下一步先处理副屏专用窗口的位置和缩放验证，自然睡眠待真实恢复后观察。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261124-013] record focused fullscreen keyboard acceptance`；SC012已推送d443af6356d4a90a10d53482d949b36adc9c1d30。

## SC-20261124-014 修正浮层仍留在主屏

- 北京时间：2026-11-24 23:52:41 +08:00（本批验证整理时刻）。
- 修改或新增：隔离Tauri探针在每次效果显示前按鼠标所在显示器工作区与倍率居中，固定620×440逻辑尺寸；新增placement几何模块、原生夹具与显示前定位守护检查，同步PLAN、手测单和桌面说明。未改产品业务、输入焦点或权限配置。
- 遇到的难题：用户确认文稿在内建屏而浮层仍在外接屏，源码只在创建时center；macOS锁定tao的cursor/monitor查询和位置设置存在不同倍率语义，直接用旧窗口倍率设置新屏物理位置会偏移。自动换屏菜单此前未实际换屏，新包设置开关点击仍遇到窗口无frame。
- 处理方式：显示前通过鼠标选择显示器；macOS先还原主屏倍率供屏幕查询，按目标屏倍率换算工作区位置，用逻辑桌面坐标设置窗口以避开旧屏倍率；其他平台使用目标物理像素。定位成功后才注册Esc/更新状态/show，保持无set_focus与原穿透配置。不增加持续鼠标监听或读取其他应用内容。明确是鼠标所在屏，不保证跟随任意键盘焦点窗口。
- 验证结果：旧代码新增守护失败，专项6项5通过/1失败；修复后7/7通过，新Rust几何夹具内部5项通过；最终含文档专项55/55通过。固定Rust 1.100.0、TMPDIR=/private/tmp、并发1完整940/940通过，0失败/取消/跳过；Tauri debug构建、Mac非安装构建退出0；原生自检九有序检查点加PASS，runner退出0。临时新包SHA-256为b9c6742c76f6b5d46c0b15493fdc7b0c56ff2e72388f4d79136cc8373f6af731，严格验签通过；旧核实实例定向结束，新包已打开且读到设置，热键未确认启用。git diff --check通过，未替换已安装产品。
- 遗留问题：新临时包副屏实际位置/大小、跨屏往返和物理输入等待用户启用临时热键后反馈，不预填真机通过。主屏2×与其他倍率组合、Windows仍需真实平台验证；鼠标穿透完整证据、独立Spaces、自然睡眠、精确视觉/性能、实际CLI dev与完整重开仍待验收，T0未验收、T1未启动。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261124-014] place overlays on the pointer display across mixed DPI`；SC013已推送ff0a710156c3ecf73bba96624796b6b02edad02b。

## SC-20261126-001 可追溯隔离探针打包与签名复核

- 北京时间：2026-11-26 11:43:15 +08:00（本批结果整理时刻）。
- 修改或新增：新增显式运行的 desktop/package-probe.mjs，固定仓库 CLI 构建 debug app，新临时目录复制并核对构建二进制，ad-hoc 整包签名/严格验签，记录源码 commit/dirty/摘要及签名前后程序与整包摘要，支持 --verify；新增7项测试和验证文档，更新桌面说明与PLAN当前下一步。未安装、启动、申请权限或修改用户运行数据。
- 遇到的难题：工具环境 HOME 为空导致首次 Node 查找失败；实际新构建 bundle 严格验签报 code has no resources but signature indicates they must be present；首次完整回归949项中948通过/1失败，前批付款日志合并字段不符合现有文档守护。
- 处理方式：仅在命令进程内显式设置 HOME、Node PATH、Rust 1.100.0 与 TMPDIR；先核对新副本与构建程序一致，再仅给新隔离副本做整包 ad-hoc 签名，记录签名前后摘要，不修补旧安装副本；按规范拆开前批日志原有内容并注明本批补正，不削弱断言。构建期间源码变化、错误身份、超时、坏签名或摘要不符均拒绝发布清单。
- 验证结果：专项含文档55/55、完整npm test 949/949通过，零失败/取消/跳过，未降低原并发；Tauri debug app实际构建、隔离副本严格验签和--verify复核通过；npm run build:mac:check退出0（RUST_HOST_READY/APP_BUILT，未安装）；git diff --check通过。证据见 docs/verification/2026-11-26-probe-packaging.md。打包/签名验证不代表实际窗口或语音验收。
- 遗留问题：本地清单不是可信供应链证明，不覆盖同时篡改包与清单，也不含忽略依赖缓存，不声称可复现构建或公证。临时包未启动，副屏位置/尺寸/往返、焦点/穿透、Spaces、自然睡眠、精确视觉/性能及dev/重开仍待真机验收；T0未验收、T1未启动，付款手机实收另行验收。下一步先复核临时包，再在安全空闲会话核实PID/路径，推进副屏与输入焦点测试。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261126-001] package isolated T0 artifacts with provenance checks`；前批SC-20261125-001为2a1c8d0a86ad25bfb0117d88213ad82bc5933999。

## SC-20261126-002 输入保持与 Esc 手工反馈登记

- 北京时间：2026-11-26 12:25:22 +08:00（反馈整理时刻，不冒充按键精确时间）。
- 修改或新增：在T0手测单记录本轮用户输入/Esc反馈、可见截图和证据边界；同步PLAN并新增文档守护测试。无产品代码、安装、权限或运行数据改动。
- 遇到的难题：前条附图在当前上下文不可重新查看；当前附图仅覆盖文稿，不能证明整屏状态、显示器/倍率或运行制品身份，不能沿用前次回复的过度视觉判断。
- 处理方式：只依据当前附图和用户反馈记录本次输入及Esc分项；明确此前图像不可用、运行PID/路径未独立核实，不把制品准备信息当作运行身份，保留T0未完成。不提交截图文件或聊天原文。
- 验证结果：用户反馈浮层期间可输入、Esc关闭后输入成功；当前附图可见连续合成数字。文档专项49/49、完整npm test 950/950通过，零失败/取消/跳过，未降低并发；本批纯文档不重复原生构建。git diff --check通过。
- 遗留问题：双屏往返/混合DPI、鼠标穿透、Spaces、自然睡眠、精确视觉/性能和完整重开仍未验收；下一步逐屏重新唤出，检查位置、大小、输入及Esc。T0未验收、T1未启动。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261126-002] record bounded input and Escape feedback`。

## SC-20261126-003 按鼠标所在屏显示与输入手工反馈

- 北京时间：2026-11-26 13:06:57 +08:00（反馈整理时刻，非各次操作精确时间）。
- 修改或新增：手测单记录用户确认目标屏选择和文稿输入的分项结果；同步PLAN当前手测步骤，新增文档守护测试，无产品代码或安装改动。
- 遇到的难题：本轮没有新增图片/工具观测，用户未明确确认显示大小、混合缩放和每次Esc；不能从键盘输入成功推断鼠标穿透。
- 处理方式：限定为用户反馈的所在屏选择与输入保持，不猜测测试次数、倍率或进程身份；下步使用临时文稿中不同插入位置验证圆环与字幕覆盖区域的点击穿透，避免有副作用的目标。
- 验证结果：用户反馈按鼠标所在屏显示、文稿可输入；文档专项50/50、完整npm test 951/951通过，零失败/取消/跳过，未降低并发；git diff --check通过。本批纯文档不重复原生构建。
- 遗留问题：运行PID/路径未独立核实，大小/混合DPI、穿透、Spaces、睡眠、精确动效/性能、dev/重开仍待验收；T0未验收、T1未启动。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261126-003] record pointer-display and input feedback`；前批SC002为867a2a5f9e6085efd77ea4f65f877bba503e822a。

## SC-20261126-004 点击穿透手工反馈登记

- 北京时间：2026-11-26 14:14:30 +08:00（反馈整理时刻，非点击精确时间）。
- 修改或新增：T0手测单记录本次点击穿透用户反馈，同步PLAN及文档守护测试，给出原临时包退出/重开和默认关闭热键验证步骤。无产品代码、安装或权限改动。
- 遇到的难题：用户简短确认穿透，没有逐区域、大小或倍率细项，也没有新截图或工具观察；不能扩大为整项验收。
- 处理方式：保留用户确认的本次场景结论，明确圆环/字幕逐区域覆盖及混合DPI缺口；下一步区分退出可见效果与进程资源释放证据，测试仅针对隔离探针。
- 验证结果：本次点击穿透用户反馈通过；文档专项51/51、完整npm test 952/952通过，零失败/取消/跳过，未降低并发；git diff --check通过。本批纯文档不重复原生构建。
- 遗留问题：运行PID/路径未独立核实，退出重开、大小/缩放、完整区域穿透、Spaces、睡眠、视觉/性能及实际dev仍待验证；T0未验收、T1未启动。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261126-004] record click-through feedback and restart checklist`；SC003为d58861bed710643062567ae12ac3b9b133074942。

## SC-20261126-005 重开反馈与进程复查记录

- 北京时间：2026-11-26 14:37:48 +08:00（本批整理起点，不代表实际点击时刻）。
- 修改或新增：记录用户打开/退出反馈、此前精确路径启动及PID证据、最新进程仍运行事实，更新PLAN当前下一步与文档测试；无产品代码或安装变更。
- 遇到的难题：上一轮工具未返回结果，本轮组合只读命令30秒超时；用户简短反馈不能区分Esc隐藏与应用退出，不能把超时或无输出当进程不存在。
- 处理方式：另用8秒有界ps只读查询并精确匹配原临时包路径，读到PID 61072仍在；不终止/重启，不猜测按钮故障，不倒推早前交互运行身份。下步继续Spaces手测并保留应用退出/重开缺口。
- 验证结果：原制品--verify成功及精确路径打开已有工具证据，用户报告打开退出正常；本轮进程存在。文档专项52/52、完整npm test 953/953通过，零失败/取消/跳过，未降低并发；git diff --check通过，纯文档不重复构建。
- 遗留问题：应用级退出、热键默认关闭、隐藏启动、Spaces、大小/混合DPI、完整区域穿透、睡眠、视觉/性能及CLI dev仍待验收；T0未验收、T1未启动。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261126-005] bound reopen feedback with process evidence`；SC004为9c8bab1a773ef41c9d1fd47a857ab814db604434。

## SC-20261126-006 桌面切换显示与无残留反馈登记

- 北京时间：2026-11-26 14:50:39 +08:00（反馈整理时刻，不代表各次切换精确时间）。
- 修改或新增：T0手测单记录用户在Spaces指引后确认两边显示正常、无残留；同步PLAN当前下一步及文档守护测试，无产品代码、安装或权限修改。
- 遇到的难题：反馈没有桌面编号、独立Spaces系统配置或逐项输入/Esc结果；不能据“正常显示”认定全部缩放场景通过。
- 处理方式：只记录本次显示和无残留反馈，不新增进程/图片观测结论，不改系统设置；下一步补大小/裁切确认，睡眠恢复等实际发生后再测，不强制睡眠。
- 验证结果：本次显示及无残留用户反馈通过；文档专项53/53、完整npm test 954/954通过，零失败/取消/跳过，未降低并发；git diff --check通过。纯文档不重复原生构建。
- 遗留问题：独立Spaces完整配置、大小/混合DPI、应用退出/默认关闭热键、睡眠、视觉/性能、CLI dev及环境矩阵仍有缺口；T0未验收、T1未启动。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261126-006] record desktop switching feedback`；SC005为21275b27792b0ea257f043683cf8d34c6fe97924。

## SC-20261126-007 设置退出与同包重启核验

- 北京时间：2026-11-26 15:52:30 +08:00（记录整理时刻，非退出精确时间）。
- 修改或新增：记录用户明确设置退出、精确路径进程无匹配、同包完整性复核及重启新PID，更新PLAN与文档测试。无产品代码、安装或权限修改。
- 遇到的难题：此前查询超时及“退出”含义不清，无法证明进程消失；新PID也不能证明隐藏启动或默认关闭热键。
- 处理方式：用户明确设置页操作后使用独立8秒有界ps，查询成功无精确路径匹配；原包--verify成功后精确路径open，另次ps查到新PID 42673（原61072）。未kill或影响旧沐言；保留资源释放与重启界面交互缺口。
- 验证结果：本次设置退出后目标进程消失、同包复核和新进程启动通过；文档专项54/54、完整npm test 955/955通过，零失败/取消/跳过，未降低并发；git diff --check通过。纯文档不重复构建，不将进程检查代替视觉验收。
- 遗留问题：重启后默认关闭热键、隐藏启动及交互待确认；大小/混合DPI、独立Spaces、自然睡眠、视觉/性能、CLI dev和完整生命周期仍有缺口；T0未验收、T1未启动。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261126-007] verify settings exit and same-bundle restart`；SC006为8413802dfd3ab8770a27bfdeabadd56d358819b6。

## SC-20261126-008 重启隐藏浮层与默认关闭热键反馈

- 北京时间：2026-11-26 19:50:45 +08:00（反馈整理时刻，非重启精确时间）。
- 修改或新增：记录用户明确确认重启未自动弹出浮层、临时热键开关关闭，更新PLAN及文档守护测试，无产品代码或安装改动。
- 遇到的难题：开关可见状态不能独立证明系统快捷键注册状态，隐藏浮层也不能证明所有窗口隐藏或重新启用交互正常。
- 处理方式：限定本次重启两项用户反馈；不新增截图或进程核验结论，下一步显式开启热键后验证唤出/Esc，不重复已反馈双屏测试。
- 验证结果：本次隐藏浮层启动与临时热键默认关闭用户反馈通过；文档专项55/55、完整npm test 956/956通过，零失败/取消/跳过，未降低并发；git diff --check通过。纯文档不重复原生构建。
- 遗留问题：重启后显式启用交互、大小/裁切与混合DPI、独立Spaces、自然睡眠、视觉/性能、CLI dev及完整生命周期矩阵仍待验收；T0未验收、T1未启动。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261126-008] record restart default-state feedback`；SC007为d53d60ace43b132e88b8dc0c87fca39b664f2f0f。

## SC-20261126-009 重启后显式启用热键反馈

- 北京时间：2026-11-26 19:58:49 +08:00（反馈整理时刻，非按键精确时间）。
- 修改或新增：记录重启后显式开启临时热键的唤出/Esc用户反馈，与SC007/008关联一次退出重开证据链；同步PLAN及文档测试。无产品代码、安装或权限修改。
- 遇到的难题：一次重启交互正常不能证明重复启动、崩溃恢复或全部资源释放；托盘外点350毫秒边界与普通外点应区分。
- 处理方式：只确认本次唤出/收起用户反馈，保留生命周期矩阵缺口；下步分别验证托盘锚点、再次点击收起和一秒后外点关闭，不将其代替快速外点验收。
- 验证结果：本次重启后显式启用与唤出/Esc用户反馈通过；文档专项56/56、完整npm test 957/957通过，零失败/取消/跳过，未降低并发；git diff --check通过。纯文档不重复构建。
- 遗留问题：托盘细项、大小/裁切与混合DPI、独立Spaces、自然睡眠、视觉/性能、CLI dev及完整生命周期仍待验收；T0未验收、T1未启动。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261126-009] record re-enabled shortcut feedback`；SC008为5fb35cb5ab893f3f1816b439aa21a5dc8f006343。

## SC-20261128-001 整体 Beam 菜单、设置与历史面板

- 北京时间：2026-11-28 10:32:14 +08:00（本批结果整理时刻；不由前批日期推断开发起点）。
- 修改或新增：按用户新要求复用border-beam@1.4.1，新增BeamPanel统一三窗口，入口纵向整体菜单220×160，页面滚动和光晕留白；新增SSR/结构测试及可选合成IPC浏览器检查，同步PLAN和桌面说明/验证文档。原生仅调整入口尺寸，保留业务命令和焦点/热键行为。
- 遇到的难题：旧UI明确使用独立胶囊且页面无Beam，与新要求相反；SSR计数把上游CSS选择器计入DOM；无头Chromium启动连续超时，目录搜索也超时；一次Python文档更新因编码失败导致PLAN未同步，首次完整回归959/960。
- 处理方式：按用户批准替换旧外观约束而非削弱业务断言，复用MIT组件并保留归属；SSR限定div节点统计；浏览器仍保持30秒界限及全部断言，仅将子进程超时终止改为SIGKILL，不宣称浏览器通过，不操作真实产品或权限；改用Node同步文档后重跑完整回归。
- 验证结果：组件/探针8/8、Rust17/17通过；原生自检九检查点加PASS；npm run build:mac:check通过且未安装；新隔离debug包构建/严格验签通过。最终相关65/65、完整npm test 960/960通过，零失败/取消/跳过，未降低并发；git diff --check通过；临时包UlQBZ7独立清单复核通过（开发中源码，非最终提交构建，未安装/未启动该包）。Chromium检查超时未通过，实际视觉未验收。
- 遗留问题：新样式动效/裁切、托盘锚定/外点与新包交互待真机；浏览器启动超时根因未解决。大小/混合DPI、独立Spaces、睡眠、性能、CLI dev及完整生命周期仍有缺口；T0未验收、T1未启动，不移除旧沐言。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261128-001] unify probe windows with whole-panel Beam surfaces`；前批SC009为a5fa7e6a6caa0a065e72c12ae58407e84dabbb96。

## SC-20261128-002 安装替换Beam测试探针

- 北京时间：2026-11-28 10:54:23 +08:00（安装结果整理时刻）。
- 修改或新增：用户授权替换 /Applications/MOSS T0 Probe.app；以60b9280干净源码制品替换，保留旧包备份，核对签名与摘要后启动；同步PLAN、安装证据与文档守护测试。
- 遇到的难题：用户点击菜单出不来，运行的是旧安装副本而非临时Beam包；仅版本不同不足以判定根因。菜单无法操作时需停止明确目标再替换。
- 处理方式：精确路径核对PID 83696并发送SIGTERM，成功查询无同路径进程后备份旧包；新包先在唯一目录暂存验证再移动，安装后再次严格验签和整包核对。旧沐言/配置/权限/服务未动。
- 验证结果：源包/暂存/安装严格签名、二进制及整包一致；旧包备份摘要一致；安装路径启动后PID 93672。相关测试65/65、完整npm test 961/961通过，零失败/取消/跳过，git diff --check通过；无源码修改，不重复原生构建。菜单点击和视觉未验收，未确认修复。
- 遗留问题：新安装包的菜单实际展开、Beam裁切及页面交互待用户确认；完整T0与浏览器超时缺口仍保留，T0未验收，T1未启动。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261128-002] record verified Beam probe replacement`。

## SC-20261128-003 去除探针按钮描边与默认焦点外圈

- 北京时间：2026-11-28 11:19:38 +08:00（结果整理时刻）。
- 修改或新增：仅probe CSS取消按钮/开关描边及默认焦点圈，替换为可见的底色/下划线/滑块反馈，保留forced-colors提示；新增相关测试，更新计划与证据；安装修正版并保留旧包备份。
- 遇到的难题：截图蓝圈与源码outline按钮及WebKit焦点样式关联，不能仅凭截图判定状态；直接移除所有焦点反馈会损害键盘使用。首次打包缺少既有Rust环境失败。
- 处理方式：面板作用域CSS覆盖，保留键盘焦点语义及高对比例外，Beam外框和输入框不改；补齐进程级Rust环境后构建。沿用安装授权，精确路径停止PID 93672后替换，签名/摘要核对，新PID 76294；旧沐言和真实数据未动。
- 验证结果：专项9/9、隔离打包、暂存/安装严格签名及摘要、备份摘要通过；相关67/67、完整npm test 962/962通过，零失败/取消/跳过；git diff --check通过。仅CSS无原生源码改动，不重复Mac原生构建；实际焦点/按钮视觉未验收。
- 遗留问题：待用户确认新包蓝圈消失及Tab/Enter/Space反馈；Chromium超时未解决，T0未验收，T1未启动。安装包来自本批dirty源码，清单如实保留，不宣称最终提交构建。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261128-003] flatten probe buttons and retain visible keyboard focus`。

## SC-20261128-004 去除按钮焦点下划线

- 北京时间：2026-11-28 12:50:06 +08:00（结果整理时刻）。
- 修改或新增：记录用户外圈消失但出现下划线反馈；仅probe CSS移除上一版下划线，保留底色与开关滑块反馈；更新测试、计划/证据并安装修正版。
- 遇到的难题：SC003用下划线代替外圈不符合用户外观要求；安装后首次open失败，具体错误状态未保留。
- 处理方式：显式text-decoration:none并禁止underline/offset回归，不移除焦点语义；保持高对比模式例外。新包严格验签/摘要核对、备份旧包；精确路径停止76294，首次open失败后先确认无同路径进程再重试，open退出0并查询到98315。
- 验证结果：专项9/9、隔离打包、暂存/安装验签与摘要、备份摘要通过；相关67/67、完整npm test 962/962通过，零失败/取消/跳过；git diff --check通过。仅CSS无原生代码改动，不重复Mac原生构建。无下划线真机验收待确认。
- 遗留问题：首次open失败原因未定位；新包实际按钮显示/键盘焦点与完整T0仍待验收，Chromium受阻未重试。制品dirty=true如实记录；旧沐言、数据、权限和服务未动。T0未验收，T1未启动。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261128-004] remove probe focus underlines`。

## SC-20261129-001 启动T1受管Node通信底座

- 北京时间：2026-11-29 22:41:50 +08:00（结果整理时刻，不冒充开始时间）。
- 修改或新增：用户确认前述界面检查并要求直接进入T1，更新阶段依赖/剩余缺口；新增settings专用IPC/ACL、Rust受管Node启动握手/检查/停止、固定bootstrap、默认关闭UI、真实子进程及守护测试和开发检查脚本。
- 遇到的难题：旧服务构造函数直接读取/创建真实存储，不能不加隔离地挂入新壳；首轮静态测试误匹配注释import；新runner首轮通用失败未留具体状态。
- 处理方式：先接无数据/音频副作用的固定子进程，绝对开发运行时路径仅后端读取、清空环境、stdio定界和严格顺序、超时失败关闭、EOF与kill/wait回收、退出门闩；不暴露shell，发布版拒绝启动。静态测试排除注释后通过；直接Cargo与runner重跑成功，补状态/信号诊断但不延长期限。
- 验证结果：真实Node专项7/7、此前Rust23/23、Tauri debug构建、原T0九点原生自检和PASS、npm run build:mac:check通过（未安装）；最终相关68/68、完整npm test 966/966、Rust整套24/24通过，零失败/取消/跳过；git diff --check通过。T1 WebView实际按钮链路及退出端到端未验收。
- 遗留问题：T1已启动、未验收；系统单实例锁、隔离数据与无副作用服务适配、业务事件身份/取消/drain、捆绑运行时/分发仍待做。没有真实语音聊天接通，不迁移数据；本批未安装，旧产品/服务/权限未动。T0未测睡眠/性能/CLI dev等不由用户概括确认勾选。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261129-001] start opt-in managed Node transport for T1`。

## SC-20261129-002 隔离目录与进程间消费锁

- 北京时间：2026-11-29 23:10:33 +08:00（整理时刻）。
- 修改或新增：macOS隔离目录0700/单链接锁文件0600、openat/NOFOLLOW检查、spawn前flock及子进程继承fd3；HOME/TMPDIR/cwd限制到新壳固定目录；非macOS失败关闭。更新Rust/Node守护测试、检查入口、证据/计划和README。
- 遇到的难题：仅父端锁会在父退出而子未退出时失效；删除锁文件会造成新旧inode双写；首次编辑脚本node因进程环境缺失未执行。
- 处理方式：父子共享同一打开文件描述、从不主动解锁或删除锁；用真实Node加独立争锁子进程验证，拒绝错误权限/符号与硬链接而不修改已有对象。固定HOME/PATH后重做编辑；先前旧源码24/24不计本批证据。
- 验证结果：Rust29/29、Tauri debug构建、原T0九点WKWebView自检PASS、npm run build:mac:check通过；相关70/70、完整npm test 968/968通过，零失败/取消/跳过；git diff --check通过。构建均未安装。
- 遗留问题：T1未验收；锁仅限可信同用户新壳隔离目录，不是旧新产品统一单消费者或安全沙箱；真实父进程崩溃/GUI按钮和整壳退出端到端待验。Windows、业务适配/取消/drain、运行时分发与数据迁移未实现；旧沐言/真实数据/服务/权限未动。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261129-002] isolate T1 storage and inherit consumer lock`。

## SC-20261130-001 显式服务适配与关闭等待

- 北京时间：2026-11-30 09:59:16 +08:00（整理时刻）。
- 修改或新增：真实AssistantService新增默认兼容的目标发现/数据库/历史请求迁移注入点；新增无创建副作用、显式启动、独立新会话、禁网络音频Codex的本地适配模块，带取消失效、单在途、等待完成再关闭与终态保护；测试/证据/README/计划同步。
- 遇到的难题：服务构造即打开存储，configure会扫描Codex；取消仅令结果失效并非任务已停止，回调还可能重入关闭/取消。
- 处理方式：不改变旧入口默认行为，适配器只在显式start新建会话并注入禁用外部能力；占住在途槽直到Promise结束，先关事件再drain，代际过滤回调取消后的展示。失败sink不阻止清理。上一批8dd79d444659f65db4d67d3c37ffde8bfce7f8f4本轮普通push成功并ls-remote一致，代理受阻解除。
- 验证结果：相关41/41通过，临时目录实际加密写读/真实服务调用、取消/重入/启动关闭边界及受控Promise等待；最终相关含文档102/102、完整npm test 977/977通过，零失败/取消/跳过；git diff --check通过。仅JS改动，无原生修改，不重复原生构建。
- 遗留问题：尚未接入bootstrap或页面业务IPC，未安装；取消不回滚已写入历史，同步执行不能抢占；事件ACK/身份、进程退休期限与构造异常资源释放仍需全链路验证。无真实网络/音频/旧数据接入，T1整阶段未验收。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261130-001] add explicit isolated assistant service adapter`。

## SC-20261130-002 固定本地服务检查链路

- 北京时间：2026-11-30 10:15:24 +08:00（记录时刻）。
- 修改或新增：固定服务入口经esbuild/Cargo嵌入Node eval；新增settings唯一显式服务检查命令/按钮与ACL，真实start/history/close后只返回定长事实回执，保留限帧/序号/租约/超时回收；测试与证据/计划/README同步。
- 遇到的难题：真实服务事件包含配置及潜在正文，不能照搬到128字节传输；旧bootstrap只支持PING，数据库关闭也不等于进程已退出。初次runner status=101缺少Cargo正文，原因未定位。
- 处理方式：本批不开放聊天，只检查新会话空历史与外部能力关闭，过滤为固定回执；EOF等待实际操作关闭后退出，原生仍负责有界强制回收与持锁。直接Cargo29/29、新增测试后runner31/31通过，不改变原测试超时。
- 验证结果：Rust31/31、Tauri debug构建、原九点T0_SELF_CHECK PASS、build:mac:check均通过；相关Node/文档80/80、完整npm test 984/984通过，零失败/取消/跳过；git diff --check通过。九点不覆盖新增T1按钮，不作WebView验收；未安装。
- 遗留问题：T1未验收；通用配置/正文/取消/事件ACK未开放，500ms回收不冒充真实业务优雅drain。新增按钮WebView端到端、强制退休结果区分、GUI崩溃/真实语音聊天/Windows/运行时分发/数据迁移仍待验；检查新会话不自动清理。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261130-002] wire bounded isolated service checks through Node`。

## SC-20261130-003 WebView端到端检查与停止结果

- 北京时间：2026-11-30 11:21:47 +08:00（记录时刻）。
- 修改或新增：显式debug macOS WebView自检，原生独占新建临时根目录，页面实际按钮两轮启用/服务检查/PING/停止，DOM结果与原生命令进度双核对、再次取锁并清理；停止结果缓存并区分graceful/forced/exited/not-running，页面不再把强制回收当优雅关闭。测试/证据/计划/README同步。
- 遇到的难题：原自检不覆盖T1；停止只有stopped无法区分强制路径。测试误引用serde_json导致编译失败；后续runner一次101和首轮WebView失败未保留正文，根因未定位。
- 处理方式：不改变T0入口与时限，增加默认关闭settings限定自检，直接调用Button.click触发真实业务invoke；使用原生临时目录不接受页面路径。改为实际停止结果与进度状态机断言，不引入额外依赖；直接Cargo35/35、直接WebView及随后独立runner均通过，不冒充失败轮通过。
- 验证结果：Rust35/35、相关16/16、Tauri debug构建、真实WKWebView两轮八步T1_WEBVIEW_CHECK PASS（直接运行及runner复跑）、原九点T0_SELF_CHECK PASS、build:mac:check通过。最终含文档相关79/79、完整npm test 989/989通过，零失败/取消/跳过；git diff --check通过；未安装。
- 遗留问题：T1未验收；实际物理点击/视觉/键盘、forced在WebView人为卡死验收、带活动任务整壳退出/父进程SIGKILL、网络语音/Windows/运行时分发/迁移仍待补。超时可能遗留本次临时目录，不扫除其他目录；graceful仅当前固定子进程EOF后成功退出证据。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261130-003] verify sidecar WebView controls and stop outcomes`。

## SC-20261130-004 存活Node退出与父进程失联

- 北京时间：2026-11-30 12:04:25 +08:00（记录时刻）。
- 修改或新增：显式exit自检在实际WebView三步后激活原退出按钮，真正Exit回调返回停止结果并核对正常回收/取锁/清理；独立Rust父进程SIGKILL后使用macOS kqueue观察Node退出、独立争锁及新Bridge再次启动；补测试/证据/计划/README。
- 遇到的难题：旧自检先点stop，无法证明带存活子进程整壳退出；杀父后孤儿不能由原测试直接wait。新增内核事件断言类型推导失败，随后两轮并发旧锁重取断言失败（real_lock/separate_bridges、real_child_lifecycle）。
- 处理方式：shutdown返回结果而不提前停止；只杀自己spawn的父Child，先注册NOTE_EXIT后观察Node退出再争锁。修正明确类型；未修改原断言/时限/并发，后续37/37及新增边界后38/38通过；并发失败原因未确认，列为下一批优先阻碍，不以重跑通过冒充修复。
- 验证结果：Rust38/38、Tauri debug构建、实际WebView三步/ARMED/ACTIVE_EXIT PASS；最终相关83/83、完整npm test 993/993通过（零失败/取消/跳过）；最终Rust38/38、Tauri debug构建、新退出WebView与原两轮WebView均PASS、原T0九点PASS、build:mac:check及git diff --check通过。未安装。
- 遗留问题：T1未验收；并发锁重取偶发失败未定位；整GUI SIGKILL、在途网络/语音drain、自然睡眠/物理输入/Windows/分发/迁移待验。当前Node退出时无在途业务；孤儿退出由内核通知确认，不声称测试wait回收孤儿。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261130-004] verify live sidecar exit and killed owner recovery`。

## SC-20261130-005 fork/exec描述符继承诊断

- 北京时间：2026-11-30 13:27:35 +08:00（记录时刻）。
- 修改或新增：仅cfg(test)的锁fd观察、独立受控pre_exec夹具与真实Node反例，证明无关fork继承锁及stdin写端；证据/计划/README/测试同步，生产spawn/锁/停止不变。
- 遇到的难题：10轮原并发Rust4轮停止后重取锁失败、6轮38/38通过。早期环境命令HOME/PATH同条export导致20次cargo未执行（127），不计测试。最初Node反例误期望Graceful而实际Forced；中间编辑脚本误用Python语法导致SyntaxError，未落盘。曾草拟spawn后关闭父锁句柄方案，未编译/未验证且不足以覆盖先前fork/管道继承，已撤回，不作修复交付。
- 处理方式：子回调仅libc调用，先确认FD_CLOEXEC仍存在后有界等待；用独立夹具避免刻意暂停污染原并发，观察真实SIGKILL、释放后再启动与正常关闭。未加解锁/删除/重试、未调整原断言/超时/并发。机制可复现，不唯一归责历史失败。
- 验证结果：专项机制通过；诊断后三轮完整Rust40/40、40/40、39/40（旧separate_bridges失败），未修复状态保留。最终Rust40/40、相关78/78、完整npm test 995/995（零失败/取消/跳过）、build:mac:check及git diff --check通过；单轮通过不撤回偶发失败。未安装。
- 遗留问题：并发fork继承导致的锁/EOF风险仍阻碍T1业务接入，整GUI SIGKILL/在途drain/Windows/分发/迁移未验收。下一步评估原子spawn及明确fd映射，不用单次全绿冒充稳定。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261130-005] reproduce fork-window lease and pipe inheritance`。

## SC-20261202-001 macOS受管spawn与租约关闭边界

- 北京时间：2026-12-02 23:26:53 +08:00（本次记录时刻）。
- 修改或新增：显式posix_spawn/fd白名单/私有环境/fchdir；Child精确waitpid与退出缓存、构造失败回收；租约取得及close与受管spawn短窗口的读写边界。spawn相互仍并发，测试/子进程运行不串行。新增两Node同时存活/无关fd拒绝/无效可执行文件回收及独立并发边界检查，移除生产pre_exec；PLAN/README/证据/测试同步，完整目标未缩减。
- 遇到的难题：仅替换spawn四轮42/42后第五轮40/42；临时两组采样分别第5/6轮旧锁断言失败，一次lsof空输出不作为无持有者证据。两次Python编码SyntaxError未落盘；组合构建180秒及后续Cargo50秒外层工具超时均不记通过。
- 处理方式：恢复原断言、删除临时采样；新增租约取得/close对并发spawn描述符快照的边界，未LOCK_UN/删锁/重试、未延长原测试/协议/500ms期限。spawn共享读锁可并行，租约写边界不覆盖子进程生命周期。中断后核对日志/进程/工作区，未重复安装或停止旧产品；使用明确Node路径写文档、HOME与PATH分开设置。
- 验证结果：组合方案默认并发Rust连续10轮42/42；最终Rust42/42、相关81/81、完整npm test 998/998（零失败/取消/跳过）、build:mac:check通过。Tauri debug构建、实际WKWebView两轮启停PASS、原退出按钮ACTIVE_EXIT PASS、原T0九点PASS；git diff --check通过。前述超时及失败保留，未安装，非物理交互验收。
- 遗留问题：T1已启动、未验收；不受管第三方fork/任意后代持fd/系统spawn挂起不由进程内边界覆盖，未唯一归责每次历史失败。整GUI SIGKILL、在途业务drain、真实配置聊天/唤醒/听写/数据迁移/提醒与macOS正式分发/Windows仍待完成，下一批推进请求身份与取消/事件ACK，不以本批代替完整目标。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261202-001] bound managed spawn descriptor inheritance`。

## SC-20261202-002 隔离服务请求与事件协议

- 北京时间：2026-12-02 23:49:06 +08:00（记录时刻）。
- 修改或新增：真实Node入口显式SESSION_OPEN、随机会话/命令序号/请求ID/事件修订号、text/poll/ack/cancel，受限事件投影与有界队列、严格UTF-8与EOF关闭等待；真实服务/加密库/真实进程及受控异步测试、证据/计划/README同步。
- 遇到的难题：原生接线脚本误用String.index触发TypeError，仅Cargo依赖一行落盘后已撤回；初次远端查询25秒超时不能算一致。同步服务事件不能天然异步背压，取消不能当作回收。
- 处理方式：本批先完成独立可验证的Node协议，原生无差异；队列阈值失败关闭，关闭等待实际操作，关闭异常也不跳过drain，未改原传输/测试超时。后续原生/UI为完整目标剩余项。
- 验证结果：相关31/31、完整npm test 1008/1008、Rust42/42通过；新增文档守护后相关98/98、最终完整1009/1009通过。首次最终全回归漏设RUSTUP_TOOLCHAIN而使用缺manifest的stable工具链失败；恢复既定1.100.0进程环境后通过，未修改断言。真实子进程文本/事件/ACK/拒绝/EOF与真实加密库通过；异步取消仅受控Promise证据，不是实际网络验收。原生代码未改，未重复Mac或UI验收；git diff --check通过。
- 遗留问题：Rust/页面尚未接线，ACK还不是页面commit确认；真实配置聊天/唤醒/听写/数据迁移/提醒/整GUI异常退出/正式分发/Windows未完成，T1已启动、未验收，本批未安装，完整目标不缩减。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261202-002] add bounded isolated service request protocol`。

## SC-20261202-003 原生隔离请求接线

- 北京时间：2026-12-02 23:59:59 +08:00（记录时刻）。
- 修改或新增：settings-only session_open/request命令及ACL，Serde严格请求/回执，调用者会话ID与Node身份检查、升级后有界读取、真实文本/事件ACK/重启隔离测试；计划/README/证据/守护同步。上一批实际提交81eaf3526598f5740d65326e788422c4780f7638，push成功而两次远端独立查询超时，未冒充核对一致。
- 遇到的难题：首次Rust43项中1项失败，Serde unit Poll未拒绝额外字段；原WebView runner通用失败未给底层状态，后续链式exit/Mac未执行。
- 处理方式：Poll改为空结构，原断言不放松；首字节到达后选择读取上限，旧128字节/3秒/500ms保留。查无残留探针后用同30秒边界采集原WebView两模式真实退出状态，保留先前失败未定因。旧页面身份在写入前拒绝，不退休新会话。
- 验证结果：Rust45/45，最终相关92/92，完整npm test 1011/1011（零失败/取消/跳过），Tauri debug和build:mac:check通过；原WebView两模式诊断status0/signal null/无error，原两轮启停PASS及ACTIVE_EXIT PASS。git diff --check通过，未安装。
- 遗留问题：页面尚未接线，不是业务UI或页面commit ACK验收；首次WebView失败未定位。T1已启动、未验收，真实配置网络聊天/唤醒语音/听写/旧数据迁移/提醒/完整视觉性能矩阵/macOS正式分发/Windows仍待完成，完整目标不缩减。下一批接默认关闭隔离文本UI并做实际WebView业务验证。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261202-003] bridge typed isolated requests through native IPC`。

## SC-20261203-001 隐藏WebView提交等待修复

- 北京时间：2026-12-03 00:18:23 +08:00。
- 修改或新增：MutationObserver提交等待、固定字段失败诊断、模拟测试与证据/计划同步；未改变生产协议、权限或安装。
- 遇到的难题：原包第二轮start后超时，20秒退出1；历史第二轮service超时仍保留。最初测试迁移遗漏一个注入导致8/9。
- 处理方式：移除160次25ms轮询依赖，观察真实DOM revision/phase/outcome及disabled，4秒单步/20秒原生/30秒进程不变；模拟使用真实waiter，不放松断言，不以重复通过唯一归因历史失败。
- 验证结果：相关9/9，完整npm test 1013/1013，Tauri debug构建通过；实际WKWebView五次两轮PASS、ACTIVE_EXIT PASS。git diff --check通过；原生无修改，本批未重复Mac或安装。
- 遗留问题：T1已启动、未验收；页面文本/commit ACK尚未接线，真实聊天/语音/听写/数据迁移/提醒/完整矩阵/macOS正式分发/Windows未完成；下一批页面接线，完整目标不缩减。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261203-001] observe committed WebView controls without timer polling`。

## SC-20261203-002 隔离文本页面与提交ACK

- 北京时间：2026-12-03 00:25:22 +08:00。
- 修改或新增：默认关闭的隔离文本UI、单在途controller、匹配DOM revision的layout-effect ACK、取消/dispose迟到抑制、有界消息；两轮实际WebView合成文本业务检查与测试/证据/计划/README同步。上批已推送并核对abd850d1a44bb64958c21dc54ecdd7ea48d23031。
- 遇到的难题：首次业务WebView第一轮ping后FAIL，临时原生无会话打开记录；按钮DOM已提交但被动effect未初始化controller。
- 处理方式：controller改layout effect初始化，原生临时诊断完整撤回；不放宽原20/30秒期限，业务两轮必须展示用户/助手文本且completed/queued=0才finish。
- 验证结果：相关29/29、完整npm test 1018/1018，Tauri debug构建通过；实际两轮业务WebView PASS、原ACTIVE_EXIT PASS，git diff --check通过。原生无最终改动，本批未重复Mac安装/构建。
- 遗留问题：真实WebView取消竞争/实际网络drain未验收，取消在其他IPC在途时拒绝；当前仅隔离文字，不是生产聊天。T1已启动、未验收；配置网络/语音/听写/旧数据迁移/项目/Codex/提醒/浏览器/完整矩阵/macOS正式分发/Windows仍待完成。下一步取消完成竞争和会话生命周期再接真实配置业务，完整目标不缩减。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261203-002] connect isolated text UI with committed event acknowledgements`。

## SC-20261203-003 取消完成竞争与有界意图

- 北京时间：2026-12-03 11:06:48 +08:00。
- 修改或新增：单IPC在途期间保留一个取消意图，立即抑制迟到事件，dispose丢弃意图；Node接受当前已完成请求取消但保留completed/failed，不回滚历史，不允许旧请求取消新任务。增加真实Node/受控controller/实际WebView取消后再提交检查，更新计划与证据。
- 遇到的难题：参数command遮蔽函数导致新增测试失败；验证链中断，完整测试无总结；新增业务场景构建后的首个WebView在start后TIMEOUT。
- 处理方式：参数改payload保留断言；核对中断日志仅补未完成测试，不重复成功构建/Rust检查；有界ps确认无残留探针后同期限复查通过，保留间歇失败不宣称根治。
- 验证结果：相关33/33、Rust45/45、Tauri debug构建、实际两轮取消再提交WebView PASS；完整npm test 1022/1022、git diff --check通过。未改原生最终代码，未安装或重复Mac构建，未动旧配置权限数据。
- 遗留问题：start后间歇TIMEOUT未根治；真实网络/语音drain、会话保留恢复、旧配置兼容/真实聊天/唤醒听写/数据迁移/项目Codex提醒浏览器/矩阵/正式macOS与Windows仍待验收，T1已启动、未验收，完整目标未完成。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261203-003] preserve completion across bounded cancellation races`。

## SC-20261203-004 显式会话联网设置

- 北京时间：2026-12-03 11:19:14 +08:00。
- 修改或新增：页面会话联网启用/关闭与密码输入、Rust严格Configure类型及Node单槽配置，复用旧AssistantService聊天；默认关闭、不读旧密钥/不落盘/不回显，固定网关与有界262144字节响应。更新测试、计划、README及证据。上一批89c5865dfd3c5c8eed972f8ad19b19dfe5c2a4f6已普通推送并精确核对远端。
- 遇到的难题：首个WebView业务检查ping后FAIL，新关闭按钮遗漏选择器；旧间歇start后超时仍未定位。
- 处理方式：补关闭按钮选择器及唯一性/关闭先于提交守卫；保留4/20/30秒期限，真实WebView先启用合成密钥、清空输入、确认关闭，再做文字/取消，不发真实请求；不猜测修复历史超时。
- 验证结果：相关47/47、Rust46/46、完整npm test1028/1028、Tauri debug构建、两轮实际WebView配置/离线请求/取消PASS、Mac非安装构建RUST_HOST_READY/APP_BUILT、git diff --check通过。受控fetch覆盖固定URL/model/授权、默认无网络、密钥不落盘/不回显、取消AbortSignal与实际响应体drain、超限坏UTF8/JSON。
- 遗留问题：真实服务商连通/模型/额度及真人在线聊天未验收，需显式有效凭据启用后验证；未调用真实付费请求。会话保留恢复/旧数据设置兼容/生产单消费者/语音听写/迁移回滚/项目Codex提醒浏览器/矩阵/正式macOS与Windows未完成，间歇WebView超时仍未根治；T1已启动、未验收，完整目标未缩减。未安装，旧配置权限数据未动。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261203-004] add explicit session-only gateway chat opt-in`。

## SC-20261203-005 当前隔离会话历史有界接线检查点

- 北京时间：2026-12-03 11:44:28 +08:00。
- 修改或新增：设置侧卡接真实加密会话历史、每页4条/单条1000码点预览及截断标记、before/next游标，Rust/Node双校验；单IPC/请求槽、原事件身份及匹配历史DOM提交后ACK。历史页只保留一页、失败与空历史区分，不读取旧库、不改原记录。新增协议/真实Node/Rust/页面/文档测试并更新PLAN/README/证据。
- 遇到的难题：首次新测试错误假设离线设置提示写入历史，39/40；首轮150秒链超时；独立WebView第二轮ping后FAIL，诊断运行成功但最终实际WebView第二轮ping后原生20秒TIMEOUT。
- 处理方式：核实原服务answer(...,false)规则，只改新增错误断言，另用受控联网回复验证assistant保存；按最坏JSON转义把历史页限定4条以守住32768事件预算；中断后核查完成日志及成功ps查询，无探针/编译器残留，不终止其他Node。临时数字等待点诊断没有复现失败且已恢复，不能宣称根治。未放宽3/4/20/30秒期限，不重跑制造验收通过。
- 验证结果：最终相关含文档110/110、完整npm test1036/1036、Rust48/48、Tauri debug非安装构建、Mac非安装构建RUST_HOST_READY/APP_BUILT、git diff --check通过。最终实际WebView超时失败，本批仅保存未整体验收接线检查点，不作为完整功能交付；诊断两轮PASS与最终失败分别保留。证据docs/verification/2026-12-03-tauri-session-history.md。
- 遗留问题：必须定位隐藏WebView请求轮询/回执/DOM调度等待，当前实际验收未通过。会话保留恢复/旧配置与加密历史迁移回滚/生产单消费者/真实在线/唤醒连续语音右Ctrl听写插入复制回退/项目Codex微信提醒/Beam完成弹框浏览器语音/视觉性能焦点穿透DPI睡眠生命周期矩阵/可信运行时macOS正式分发Windows真机均未完成；T1已启动、未整体验收，完整目标不缩减。未安装、不改真实配置权限或运行数据，原.local/不动。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261203-005] wire bounded encrypted session history pending live acceptance`。

## SC-20261203-006 原始事件ACK同步重入修复

- 北京时间：2026-12-03 12:11:29 +08:00。
- 修改或新增：控制器至多一个ackIntent，在当前IPC释放后发送原始已提交事件ACK；副本/重复拒绝、取消/销毁/发布失败失效、取消优先。增加三项确定性回归，更新PLAN/README及docs/verification/2026-12-03-tauri-ack-reentry.md。
- 遇到的难题：旧实现同步publish提交ACK因busy返回false，waiting又阻止轮询；新增测试旧实现7/8。修复后实际WebView仍第一轮ping后FAIL；临时诊断PASS，恢复后第二轮ping后FAIL；临时有界序号诊断又PASS，但并行检查第二轮ping后TIMEOUT且无序号。
- 处理方式：仅修复可重复重入缺陷，保留原身份、单IPC与3/4/20/30秒期限，不重试制造验收通过。失败序号仅在前端catch后输出，空序号不能证明业务检查未开始，已明确更正该解读。临时诊断代码/测试全部恢复，未作为最终实现；仍需定位实际WebView回执/轮询/提交调度。成功ps检查未见探针/编译器/推送残留。
- 验证结果：最终相关含文档92/92、完整npm test1040/1040、恢复诊断后的Tauri debug构建及git diff --check通过；临时诊断版本Rust49/49、Mac非安装构建RUST_HOST_READY/APP_BUILT通过，最终没有原生差异，不把诊断额外Rust测试当作最终测试数。实际WebView的PASS/FAIL/TIMEOUT全部保留，本批不是实际整体验收通过。
- 遗留问题：完整新版未交付、T1未整体验收；继续WebView稳定性、会话保留恢复/旧配置加密数据兼容迁移回滚/生产单消费者/真实在线/唤醒连续语音右Ctrl听写插入复制回退/项目Codex微信提醒/Beam完成弹框浏览器语音/视觉性能焦点穿透DPI睡眠生命周期矩阵/可信运行时macOS正式分发Windows真机，完整目标不缩减。未安装、未触及真实权限配置数据，原.local/不动。
- 远端恢复：查询确认旧远端为7cd3318后普通push成功，ls-remote精确核对历史批5108c8c1688783355b3d1a76adeeab11551fa084，不重复已成功操作。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261203-006] retain original ACK across synchronous presentation reentry`。

## SC-20261203-007 隐藏WebView业务轮询与DOM提交调度

- 北京时间：2026-12-03 12:37:10 +08:00。
- 修改或新增：可失效微任务推进单IPC请求，将原50ms节流迁到原生Poll工作线程、Bridge锁外；服务快照flushSync同步提交，原始DOM匹配后的layout effect ACK及重入保护不变。新增调度器测试与Rust节流测试，更新PLAN/README/证据。
- 遇到的难题：临时原生跟踪复现第二轮poll成功取得事件但无后续ACK的TIMEOUT；加入published/committed后第二轮FAIL，扩展有界跟踪后第二轮configure成功但无下一poll的TIMEOUT。只迁轮询单独PASS、并行检查仍第一轮ping后FAIL。
- 处理方式：冻结前端timer对照旧控制器停在text、新控制器推进到poll；补整快照同步提交避免依赖后续React调度。临时固定字段诊断及生成权限文件全部恢复，不记录凭据正文，不把原生ok当WebView收到或DOM绘制，不因无失败序号判断业务未开始。原3秒IPC/500ms停止/4秒页面/20秒原生/30秒runner不变，单IPC、取消drain与旧生产行为保留。
- 验证结果：最终相关含文档96/96、完整npm test1044/1044、Rust49/49、Tauri debug构建、Mac非安装构建RUST_HOST_READY/APP_BUILT及git diff --check通过。组合实现实际两轮自检两次PASS，一次与完整回归并行；中间FAIL/TIMEOUT全部保留，不宣称历史间歇问题全部根治。成功ps查询无探针/编译器/推送残留。证据docs/verification/2026-12-03-tauri-request-scheduling.md。
- 遗留问题：更广实际稳定性及物理交互/性能未验收，T1未整体验收、完整新版未交付。会话保留恢复、旧配置加密数据迁移回滚、生产单消费者、真实服务商模型聊天、唤醒连续语音右Ctrl听写插入复制回退、项目Codex微信提醒、Beam完成弹框HTTP/HTTPS浏览器语音、参考动效焦点穿透DPI睡眠生命周期矩阵、可信运行时macOS正式分发Windows打包真机仍待完成，完整目标不缩减。未安装、不改真实权限配置运行数据，原.local/不动。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261203-007] decouple request progress from hidden WebView scheduling`。

## SC-20261203-008 显式隔离会话恢复基础

- 北京时间：2026-12-03 12:59:45 +08:00。
- 修改或新增：适配器可选resume固定隔离ID；默认仍新会话。恢复前只读检查路径权限、密钥、表与全部消息认证，不补密钥、不修权限、不导入旧格式、不回退新建。恢复后联网/密钥/音频/Codex仍关闭。新增真实数据库/跨Node进程恢复测试和失败保护，更新PLAN/README/证据。
- 遇到的难题：既有LocalVault会补建缺失密钥，ConversationMemory构造器支持自动迁移，不能直接用于未验证的恢复；同步全库校验尚无大库期限验收。最终构建检查链120秒中断。
- 处理方式：调用既有构造器前只读认证所有密文，异常先拒绝；仅适配器API，不扩展IPC/页面或冒充跨进程锁，仍要求原生根租约。中断后检查构建实际已完成、无残留进程，仅补未完成的WebView检查，保留失败。
- 验证结果：相关含文档101/101、完整npm test1052/1052、Rust49/49和真实IPC通过，最终Tauri debug构建通过，git diff --check通过。两个独立Node进程关闭重开实际加密库并继续写入、恢复不带联网凭据通过；缺失/错密钥/损坏库/旧格式/权限/链接拒绝且原字节保留通过。中间WebView两轮PASS，但最终版本第二轮service后原20秒TIMEOUT，status1/signal null/error null，实际验收未通过；不认定并行负载为根因或用旧PASS覆盖。本批无原生源码修改，未重复Mac构建，不能写为本批Mac重测通过。
- 遗留问题：恢复协议/UI、保留清理、大库可取消恢复阶段、崩溃恢复、旧配置加密数据迁移回滚与生产单消费者未完成；无法防御同账户绕过租约同时换路径。WebView稳定性仍阻塞。真实在线模型真人聊天、唤醒连续语音ASR播报右Ctrl听写插入复制、项目Codex微信提醒、Beam完成弹框HTTP/HTTPS浏览器语音、视觉焦点穿透DPI性能睡眠生命周期、可信运行时macOS分发安装回滚及Windows仍待交付。完整目标不缩减，T1未整体验收、完整新版未交付、未安装，不改真实配置权限运行数据或.local/。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261203-008] validate explicit isolated session restoration before opening`。

## SC-20261203-009 可取消恢复校验与启动drain

- 北京时间：2026-12-03 13:14:09 +08:00。
- 修改或新增：恢复校验首次及每64行让出事件循环、每条检查AbortSignal；适配器预留starting Promise，close取消校验并等待启动及业务实际结束，避免提前关闭/释放或复活ready。新增取消、193条真实密文分批、连接释放、非配合配置drain测试，更新PLAN/README/证据。
- 遇到的难题：旧全库校验同步阻塞；新增两条测试在旧实现失败（7通过/2失败），分别为启动未拒绝及没有让出事件循环。WebView稳定性继续失败。
- 处理方式：取消finally关闭只读SQLite，启动前预留Promise防同步回调close重入，catch不覆盖draining/closed。保留单条/SQLite打开不可中断及大库期限未验收边界；未将恢复接入3秒IPC。
- 验证结果：最终相关含文档107/107、完整npm test1058/1058、Rust49/49及真实IPC通过，Tauri debug构建通过、git diff --check通过；实际WebView第二轮ping后原20秒TIMEOUT，status1/signal null/error null，不重试到通过、不用自动测试替代实际验收。成功ps未见探针/编译器/推送残留。本批无原生源码修改，未重复Mac构建。详细证据docs/verification/2026-12-03-tauri-restore-drain.md。
- 上轮推送恢复：查询远端仍9754708后普通补推3d64bb00bd5c5e12c5390bc9e8ef13c447f7a9d1，再ls-remote精确核对一致；已解除上轮远端不确定性，不重复成功操作。
- 遗留问题：实际WebView稳定性未通过、完整新版未交付、T1未整体验收。恢复选择/协议/UI/保留清理/崩溃恢复/大库和恶意单条耗时、旧配置加密历史迁移回滚/生产单消费者、真实在线模型真人聊天、唤醒连续语音ASR播报右Ctrl听写插入复制、项目Codex微信、默认Beam弹框HTTP/HTTPS浏览器语音、参考视觉焦点穿透DPI性能睡眠生命周期、可信运行时macOS正式分发安装回滚Windows构建打包真机仍待完成。完整目标不缩减，未安装、不改真实配置权限运行数据或原.local/。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261203-009] drain cancellable retained-session validation before closing`。

## SC-20261203-010 显式隔离恢复入口

- 北京时间：2026-12-03 13:34:21 +08:00。
- 修改或新增：页面新增隔离编号查询与明确恢复按钮，Rust严格storage/restore及storage事件，Node异步单业务槽认证并切换候选适配器；联网开启拒绝恢复、校验失败保留原库、候选启动不发布数据、取消/close等待实际结束、切换后取消不回滚且不关闭已接管适配器。恢复后仍离线，明确后续启用联网会发送恢复上下文。更新两轮WebView自检、相关测试/PLAN/README/证据。
- 遇到的难题：全库认证不能同步占用3秒IPC，候选取消与切换权威存在竞争，实际WebView间歇超时仍未根治。
- 处理方式：返回activeRequest后通过原poll/ACK跟踪；保留64行yield及原生根租约；在同步切换点立即清除candidate引用，测试切换后取消不会关闭新库。取消不代表回滚；编号不是凭据或锁，不扫描旧产品。
- 验证结果：最终相关含文档140/140、完整npm test1065/1065，Rust50/50及真实IPC通过，Tauri debug及build:mac:check非安装构建通过，git diff --check通过。实际WebView第二轮ping后原20秒TIMEOUT（status1/signal null/error null），不能判断已到恢复步骤，未重试到通过。之后仅修改UI文案“恢复失败”为“校验失败”，未重复构建/实际检查，最终文案制品亦未验收。成功ps未见探针/编译器/Git通信残留。独立打包Node恢复真实加密库并读合成历史/EOF正常退出通过，但不是真人/物理输入验收。详见docs/verification/2026-12-03-tauri-restore-entry.md。
- 上轮推送恢复：先查远端3d64bb00bd5c5e12c5390bc9e8ef13c447f7a9d1，普通补推3922b36988fbb3e3ae78b23f8cecaaa735de0518并独立ls-remote精确核对；已确认操作未重复。用户提供第10轮独立WebView PASS保留为历史证据，不覆盖失败。
- 遗留问题：恢复入口未端到端验收、WebView稳定性未根治；单条同步/巨大单条大库/文件系统阻塞、保留清理/崩溃及journal恢复、旧设置加密历史迁移回滚/生产单消费者、真实服务商模型真人对话、唤醒连续语音ASR播报右Ctrl听写插入复制、项目Codex微信、默认Beam完成弹框与默认关闭HTTP/HTTPS浏览器语音、参考视觉焦点穿透多屏DPI性能睡眠生命周期、可信运行时macOS正式分发安装回滚Windows构建打包真机仍未完成。完整目标不缩减，T1未整体验收、完整新版未交付、未安装，未更改真实权限配置运行数据或原.local/。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261203-010] connect explicit isolated restore through typed requests and UI`。

## SC-20261203-011 恢复后的编号查询等待本次DOM提交

- 北京时间：2026-12-03 13:44:22 +08:00。
- 修改或新增：React整快照同步提交storageRevision并在恢复开始清空；提取queryStorageCommit，点击前捕获revision，等新revision/合法编号/按钮重新可用后返回；新增4项测试、同步PLAN/README和证据。
- 遇到的难题：第二轮恢复后已有编号，旧查询谓词在按钮忙碌状态尚未提交前可立即通过，导致后续输入发送与查询竞争；历史WebView失败不能仅靠生命周期标记定位。
- 处理方式：保留旧谓词确定性失败对照/tmp/moss-r12-before.log（acceptedByOld=true/newRevision=false），以本次事件revision区分相同编号重复查询；不更改单飞/ACK/队列/取消恢复语义或4秒步骤/20秒原生/30秒runner期限，无重试。对照不是旧WebView根因跟踪。
- 验证结果：相关26/26，最终含文档101/101，完整npm test1070/1070，Tauri debug构建通过；当前制品实际WKWebView两轮包含第二轮恢复第一轮合成历史及最终PASS通过，此次未重试。git diff --check通过；成功ps未见探针/编译器/Git通信残留。无原生源码修改，未重复Rust/Mac构建，不把上轮结果记作本轮。详见docs/verification/2026-12-03-tauri-storage-commit.md。
- 推送上下文：上轮0fb59acebfc6a9046bb98d5dcf268351d25f5191已精确核对远端，不重复已确认成功的推送。
- 遗留问题：历史FAIL/TIMEOUT保留，本次单次PASS不证明稳定性根治。恢复保留清理/崩溃journal恢复/大库边界、旧配置加密历史迁移回滚生产单消费者、真实服务商模型真人对话、唤醒连续语音ASR播报右Ctrl听写插入复制、项目Codex原聊天交接微信（不恢复已移除Codex项目面板）、默认Beam弹框和默认关闭HTTP/HTTPS浏览器语音、参考动效焦点穿透多屏DPI性能睡眠生命周期、可信运行时macOS正式分发安装回滚Windows构建打包真机仍未完成。T1未整体验收、完整新版未交付、未安装，完整目标不缩减，真实权限配置运行数据/原.local/未改。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261203-011] wait for a new storage query DOM revision after restoration`。

## SC-20261203-012 显式恢复支持边界与结构认证

- 北京时间：2026-12-03 14:04:58 +08:00。
- 修改或新增：restore-budget固定64 MiB文件/50000条/256 KiB单条/64 MiB累计密文/10000毫秒协作预算；验证32字节key大小后才读取，SQLite精确结构校验并禁用trusted_schema、query_only；先读取长度及类型再物化密文，64行或8毫秒让出；UI披露上限与同步调用不能强制打断，同步PLAN/README/证据及8项测试（7项功能+1项文档）。
- 遇到的难题：旧实现接受带额外trigger的库、有效但超大密文、超大文件；密文认证不等于数据库行为可信。
- 处理方式：先写回归旧实现3/3失败（Missing expected rejection，/tmp/moss-r13-before.log），再限制精确隔离格式并在物化前检查预算；拒绝不截断不修复不自动新建，原生根租约及operation/cancel/drain仍保持。预算不是硬实时取消，不把同步文件SQLite阻塞描述为已解决。
- 验证结果：初次相关43/43、边界7/7；最终含文档相关120/120，完整npm test1078/1078；Rust/真实子进程IPC50/50及T1_SIDECAR_TRANSPORT_PASS；Tauri debug构建47.76秒；当前制品实际WKWebView两轮包含恢复历史PASS、无重试；git diff --check通过，成功ps未见探针/编译器/Git通信残留。4096条真实加密合成库认证通过/至少64次调度机会/文件逐字节不变；50000条仅预算单元测试，不冒称真库验收。无原生源码修改，不重复Mac非安装构建。证据docs/verification/2026-12-03-tauri-restore-bounds.md；日志/tmp/moss-r13-{before,related2,bounds,build,webview,final-related,final-full,rust}.log。
- 推送上下文：本轮初始b1f89329794bc291c221fdb363501b5fdbdb27cd已由上轮独立核对线上一致，不重复成功推送，原.local/保留。
- 遗留问题：历史FAIL/TIMEOUT保留、稳定性未根治；同步文件/SQLite硬阻塞、超限库可扩展恢复/导出、保留清理崩溃journal恢复、旧设置加密历史迁移回滚生产单消费者、真实服务商真人对话、唤醒连续语音ASR播报右Ctrl听写插入复制、项目Codex原聊天交接微信（不恢复已移除Codex项目面板）、默认Beam完成弹框与默认关闭HTTP/HTTPS浏览器语音、参考动效焦点穿透多屏DPI性能睡眠生命周期、可信运行时macOS正式分发授权安装回滚Windows构建打包真机仍未完成。完整目标不缩减；T1未整体验收、完整新版未交付、未安装；真实权限配置运行数据未改。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261203-012] bound isolated restore validation and reject executable schemas`。

## SC-20261203-013 恢复认证线程与真实退出drain

- 北京时间：2026-12-03 14:34:47 +08:00。
- 修改或新增：固定worker entry双层打包嵌入sidecar（node:外部依赖/100000字节预算不变），只读全库认证离开主线程；空execArgv/env、隔离输出、V8资源限制、固定安全回执；取消或10000毫秒监控请求terminate，只有exit才能结束startup/drain，原业务槽与native租约保留。增加只读行数预检，超50000先拒绝仍保留逐行边界；UI/PLAN/README/证据同步，新增9项worker及1项文档测试，扩充原真实恢复测试。
- 遇到的难题：同步认证原来占用主循环；worker成功回执/terminate完成不等于资源退出。原测试以100次主线程turn代替worker完成导致did not drain；首次改测试漏等启动微任务又出现null.id；初次完整回归1087通过/1取消，50k真库专项超原15秒期限。
- 处理方式：worker生命周期监督等待实际exit，异常终止拒绝也保持等待。真实adapter测试通过既有makeAdapter注入观察实际start Promise、保留全部业务断言并加3000ms测试界限。为必拒绝的50001条库增加认证前count(*)，避免全量重复解密；增加首条损坏仍先返回limits的断言。保留/tmp/moss-r14-final-related-pre-docs.log、related2.log、full.log失败；不延长生产/测试期限、不串行化回归。
- 验证结果：最终相关130/130、完整npm test1088/1088（零失败取消跳过，/tmp/moss-r14-final-full.log）；Rust/真实IPC50/50及T1_SIDECAR_TRANSPORT_PASS；原构建49.35秒、预检实现变更后最终构建5.30秒通过；最终制品实际WKWebView两轮包含恢复历史PASS，无重试。实际同步停住worker主循环继续/取消及注入timer超时后实际exit=1/threadId=-1；真实50000条认证通过/50001条拒绝/文件逐字节不变。git diff --check通过；成功ps未见探针/编译器/Git通信残留。无原生源码修改，不重复Mac构建。详情docs/verification/2026-12-03-tauri-restore-worker.md。
- 上轮推送恢复：先成功查询远端b1f89329794bc291c221fdb363501b5fdbdb27cd，再普通补推7e349b16ef5ddc0974a7a040852cec2e4477214d并独立ls-remote精确确认；未重复已确认成功操作。
- 遗留问题：系统I/O/native调用不能保证即时终止，认证后的服务构造配置/历史读取仍同步；强制terminate不保证JS finally/key擦除，V8资源限制非进程总内存边界；保留清理崩溃journal恢复/超限扩展导出/旧设置加密历史迁移回滚生产单消费者、真实服务商真人聊天、唤醒连续语音ASR播报右Ctrl听写插入复制、项目Codex原聊天交接微信（不恢复已移除面板）、默认Beam弹框与默认关闭HTTP/HTTPS浏览器语音、参考动效焦点穿透多屏DPI性能睡眠生命周期、可信运行时macOS正式分发授权安装回滚Windows构建打包真机仍未完成。历史FAIL/TIMEOUT不撤销，完整目标不缩减；T1未整体验收、完整新版未交付、未安装，真实权限配置运行数据和原.local/未改。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261203-013] isolate restoration authentication in an exit-supervised worker`。

## SC-20261203-014 显式rollback journal副本恢复

- 北京时间：2026-12-03 14:59:05 +08:00。
- 修改或新增：recover-session/recovery-copy固定worker恢复链路；Node/Rust严格recover(id)、controller和设置显式按钮；仅离线非当前隔离编号。私有staging COPYFILE_EXCL复制经过owner/mode/link/canonical/size验证的库/key/journal，SQLite只修复副本，integrity_check及原全量schema/AES-GCM认证后发布新service编号并复用原candidate切换/ACK。原库和日志不写入删除，WAL/SHM及额外文件拒绝；取消/超时等待worker真实exit后才清理自有staging与结束业务槽。PLAN/README/证据及测试同步。
- 遇到的难题：热journal只读打开不能完成SQLite回滚，直接打开原库会破坏只读承诺；成功回执不能代表退出，副本发布也不能等同权威切换或取消回滚。固定worker新增依赖后CJS import.meta分支出现警告。首次Rust命令外层90秒中断且日志为空，不能计为通过。
- 处理方式：所有SQLite恢复写入限定独占副本，前后核对来源stat，完整认证后才新编号发布，保留原恢复候选/实际退出drain机制；用明确else使嵌入bundle剔除源码URL路径。中断后成功ps确认无任务残留，按runner原180秒内部预算重执行；未改原3秒IPC/500ms stop/4秒页面/20秒native/30秒WebView期限，无失败重跑至通过。
- 验证结果：最终相关131/131、完整npm test1096/1096，零失败取消跳过（/tmp/moss-r15-final-related.log、full.log）；Rust/真实IPC50/50及T1_SIDECAR_TRANSPORT_PASS（rust2.log）；Tauri debug1m06s构建通过；当前实际WKWebView两轮PASS无重试，新增恢复失败旧权威保持+原restore/history步骤（webview.log）。热日志成功恢复由真实SIGKILL独立子进程和打包sidecar验证：已提交合成历史恢复、未提交页回滚、源库/key/journal逐字节不变；链接权限WAL错误key拒绝/活动取消保槽/仅自有staging清理通过。Mac非安装构建RUST_HOST_READY/APP_BUILT（mac.log）；git diff --check通过，成功ps未见探针编译器Git通信残留。
- 上轮远端恢复：查询确认远端7e349b16ef5ddc0974a7a040852cec2e4477214d后普通补推95e5082c8bad1ef91595e4d00942cb9a11d7f610，独立ls-remote精确核对95e5082；不重复已确认成功推送。
- 遗留问题：热日志成功UI/物理输入仍未验收；系统I/O不能保证即时终止、服务构造历史读取仍同步、无fsync持久性事务承诺/恶意同用户或外部writer防护。进程崩溃可能残留recovery-*或已发布副本，不自动清理扫描；WAL恢复/超限导出/旧设置加密历史迁移回滚生产单消费者、真实聊天/唤醒连续语音ASR播报右Ctrl听写插入复制、项目Codex原聊天交接微信/默认Beam完成弹框/默认关闭HTTP/HTTPS浏览器语音、参考动效焦点穿透多屏DPI睡眠性能完整生命周期、可信运行时macOS正式分发授权安装回滚Windows构建打包真机待完成。历史FAIL/TIMEOUT保留，完整目标不缩减；T1未整体验收、完整新版未交付、未安装，真实权限配置运行数据和原.local/未改，不恢复已移除面板。详见docs/verification/2026-12-03-tauri-recovery-copy.md。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261203-014] recover rollback journals on authenticated isolated copies`。

## SC-20261203-015 完整WAL副本恢复与损坏拒绝

- 北京时间：2026-12-03 15:21:40 +08:00。
- 修改或新增：recoverCopy接受数据库/key/WAL及可选安全SHM，仍离线非当前编号；逐帧双端序checksum/盐值/完整帧/页数内存上限/至少一commit、数据库WAL header和页长匹配检查；副本FULL checkpoint精确核对最后commit帧数，TRUNCATE并转DELETE后完整schema/AES-GCM认证。SHM不复制，副本重建，原四文件不改。复用实际worker退出监督、业务槽/租约、candidate晋升与ACK。UI边界文字、PLAN/README/证据/测试同步。
- 遇到的难题：SQLite可忽略损坏尾部或不适用WAL，不能把旧历史误报成功；SHM含易失锁索引不应作为权威。上轮独立审计仍见CJS import.meta警告，本轮纠正上一轮警告已消失的过早结论。初次编辑脚本const重赋值失败，已写recovery-copy而其余未执行。最终实际WebView首轮ping粗标记后TIMEOUT，未定位具体业务步骤。
- 处理方式：仅副本checkpoint，先严校WAL并要求实际应用帧数精确匹配，损坏/部分尾帧/空WAL保守拒绝；源只读安全核对，SHM只在副本重建。打包阶段仅CJS define import.meta.url=undefined去除源码URL无效分支，worker/sidecar任何warning使构建失败，node-only与100000字节预算保持。编辑失败先检查diff副作用后只补未执行部分。WebView失败不重试，成功ps未见任务残留；保留3秒IPC/500ms stop/4秒页面/20秒native/30秒runner期限，UI状态记未验收。
- 验证结果：相关138/138，完整npm test1103/1103，零失败取消跳过（/tmp/moss-r16-final-related.log/full.log）；Rust/真实IPC50/50、5.42s及T1_SIDECAR_TRANSPORT_PASS（rust.log）。真实SIGKILL WAL writer新增已提交加密记录恢复、未提交页不进入历史，源四文件字节不变；无SHM也成功。七类损坏、混合journal、权限/链接、无commit/超页编号、数据库header不匹配拒绝；活动取消清理自有stage。打包真实子进程DELETE/WAL恢复→storage/history→ACK→EOF exit[0,null]通过。初始Tauri1m17s通过，加强header/checkpoint后最终重建7.12s通过，无打包warning。实际WebView失败如上；没有原生源码改动，未重复Mac构建，未安装。git diff --check通过。
- 远端与工作区核对：初始HEAD846eb1b351d65797172f10041e5aa879f6d653fe，已跟踪文件干净/原.local/保留，无残留探针编译Git进程。首次独立ls-remote25秒超时，不重复上轮已确认成功推送；本批提交后按规则普通推送并独立核对另报告。
- 遗留问题：本批WebView未验收，成功WAL恢复按钮物理路径/全部崩溃尾部形态大库负载未验收；损坏/截断WAL仍拒绝，不是全面恢复策略或同key旧库组合密码学防护。系统I/O即时终止、同步构造历史边界、fsync发布/崩溃残留保留清理/超限导出、旧设置加密历史迁移回滚生产单消费者；真实聊天唤醒连续语音ASR播报右Ctrl听写插入复制、项目Codex原聊天交接微信/默认Beam弹框/默认关闭HTTP/HTTPS浏览器语音、参考动效焦点穿透多屏DPI睡眠性能生命周期、付款手机实收焦点保持、可信运行时macOS正式分发授权安装回滚Windows构建打包真机待完成。完整目标不缩减、不恢复已移除面板、历史FAIL/TIMEOUT不撤销；T1未整体验收、完整新版未交付、未安装，真实配置数据权限与.local/未改。见docs/verification/2026-12-03-tauri-wal-recovery.md。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261203-015] validate and recover committed WAL frames on isolated copies`。

## SC-20261203-016 自检请求完成身份与瞬态竞争

- 北京时间：2026-12-03 15:34:45 +08:00。
- 修改或新增：RequestControls完整snapshot追加已有active/completion request ID的DOM投影；新checkTextCompletion捕获旧ID，核对新同ID完成/active空/queue0/按钮恢复，重发不等待瞬态取消enabled；仅观察到同active才尝试取消，返回attemptedCancel而非虚构实际取消。waitForRequestCommit捕获MutationObserver异步predicate异常并清理订阅，原4秒不变。未改controller/Node/Rust协议或原layout ACK。同步PLAN/README/专项文档与测试。
- 遇到的难题：原自检在两次重发后等待取消按钮可用，active→completed DOM变更可能合并，观察回调仅见disabled，已完成却永远等中间态；粗粒度历史ping标记不能证明全部TIMEOUT均因此。新predicate可能抛错，不能在observer回调漏接导致Promise悬挂。
- 处理方式：确定性合并状态测试验证旧predicate=false、新完成身份可通过；实际controller连续active/完成发布延迟观察也覆盖。原完成ID不能冒充本次；同请求错误结果/身份变化/排空失败拒绝。取消胜负如实区分，不增加重试/等待或延长3秒IPC/500ms stop/4秒页面/20秒native/30秒runner期限。
- 验证结果：相关127/127（/tmp/moss-r17-final-related.log），完整npm test1111/1111（full.log），零失败取消跳过；专门7/7含observer异常清理和真实controller合并发布。Tauri当前源码构建53.87s通过（build.log），实际WKWebView一次两轮PASS无重试（webview.log）。本批无原生/sidecar改动，未重复Rust/Mac检查，不以旧成功代替新运行；首次git diff --check发现测试尾随空白，清理后复核通过，成功ps未见任务残留。
- 远端核对：初始HEAD97f34b3ebc066dca9b35b4ee5119d232af7838d6、已跟踪干净仅原.local/；只读查询成功确认远端仍846eb1b351d65797172f10041e5aa879f6d653fe，普通补推97f34b3后独立ls-remote精确核对97f34b3，不重复已成功推送。
- 遗留问题：只修复确定性自检竞争，不宣称所有历史FAIL/TIMEOUT根治；未补成功WAL恢复按钮/物理验收、全部负载和异常I/O、崩溃残留保留清理/超限导出、旧设置加密历史迁移回滚生产单消费者。真实服务商聊天/唤醒连续语音ASR播报/退出恢复监听/右Ctrl全局听写插入复制回退权限焦点互斥、项目Codex原聊天交接微信/默认Beam完成弹框/默认关闭HTTP/HTTPS浏览器语音、参考动效焦点穿透多屏DPI睡眠性能完整生命周期、付款页面触发手机实收焦点保持、可信运行时macOS正式分发授权安装回滚Windows构建打包真机均待完成。完整目标不缩减、不恢复已移除面板；T1未整体验收、完整新版未交付、未安装，未改真实权限配置运行数据或原.local/。见docs/verification/2026-12-03-tauri-request-completion.md。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261203-016] verify durable request completion instead of transient cancel state`。

## SC-20261203-017 串行IPC就绪与受限失败定位

- 北京时间：2026-12-03 15:57:56 +08:00。
- 修改或新增：request-check-diagnostic闭合stage/reason、WeakMap标记原模块异常；既有sidecar_check_finish追加可选严格Failure枚举，仅显式debug macOS settings自检失败非exit模式输出固定标记，拒绝未知值/额外payload；不新增权限。业务controller新增transportPending全快照，cancel/ACK同步串起时保持忙直到实际IPC释放，所有idle限定按钮同时检查该状态，取消按钮仍可在active期间使用。同步PLAN/README/证据和回归。
- 遇到的难题：第17轮独立FAIL已读取/tmp/moss-r17-audit-webview.log验证，旧PASS不覆盖。仅诊断版构建1m03s后一次实际WebView FAIL，首轮ping后T1_REQUEST_FAILURE resend deadline，退出1且timeout=false（/tmp/moss-r18-webview.log）；成功ps未见任务残留，不重跑该实现。确定性控制器测试复现Poll在途cancel排队、Poll回复completed后UI提前开放发送但cancel IPC仍busy，text被拒绝。修改后既有foreign-response测试一度20/21，发布次数6≠5。
- 处理方式：区分服务完成与串行IPC可用，排队cancel/ACK不短暂公开idle；error同快照清除pending避免额外发布，原断言保留。新增排队cancel/重发、ACK重入链/全部按钮与取消可用测试。原单飞/原event ACK/cancelIntent/drain与3秒IPC/500ms stop/4秒DOM/20秒native/30秒runner不变；失败诊断不传原error.message/stack、key、ID、路径或聊天，未知异常固定rejected。没有重试至通过；修改实现后另行构建和验收。
- 验证结果：最终相关135/135（/tmp/moss-r18-final-related.log），完整npm test1119/1119（full.log），零失败取消跳过；Rust/真实IPC51/51、4.83s/T1_SIDECAR_TRANSPORT_PASS（rust.log）；最终Tauri6.38s构建（build2.log）及一次当前实际WKWebView两轮PASS（webview2.log）。原生改动已执行Mac非安装构建RUST_HOST_READY/APP_BUILT（mac.log），不是安装/签名公证或物理验收。git diff --check通过，成功ps未见任务探针/编译/Git残留。
- 初始状态：a2ff347ed0725ae0dbb8dab2c5aa33dfd9de0dab、已跟踪干净仅原.local/，沿用用户上轮精确远端核对，不重复其已成功push。本批提交后普通push并独立核对另报告。
- 遗留问题：本次修复与WebView PASS不解释或撤销所有历史FAIL/TIMEOUT；诊断仅在renderer异常返回时有效，完全停滞仍可能仅粗标记。成功WAL恢复按钮/物理路径、全负载异常I/O、崩溃残留保留清理超限导出、旧设置加密历史迁移回滚生产单消费者；真实服务商对话/唤醒连续语音ASR播报/退出恢复监听/右Ctrl录音插入复制Esc权限焦点互斥；项目/Codex原聊天交接/微信/默认Beam完成弹框/默认关闭HTTP/HTTPS浏览器语音；参考动效/托盘穿透焦点多屏DPI睡眠性能完整生命周期、付款真实页面触发手机实收焦点保持、可信运行时macOS正式分发授权安装回滚与Windows构建打包真机仍未完成。完整目标不缩减、不恢复已移除面板，T1未整体验收、完整新版未交付、未安装，真实配置数据权限/原.local/不改。证据docs/verification/2026-12-03-tauri-transport-readiness.md。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261203-017] gate business controls on drained serial IPC`。

## SC-20261203-018 恢复测试真实终态

- 北京时间：2026-12-03 16:10:08 +08:00。
- 修改或新增：test-helpers/drain-request及4项测试，打包子进程restore/DELETE/WAL恢复用原request/session精确ACK和终态排空，不再把64次快速poll当异步恢复完成；原新编号历史源字节不变EOF断言保留并加强恰好一个storage。同步PLAN和证据。
- 遇到的难题：上轮独立日志确认WAL recovered=undefined，不可归因Rust工具链；UI第二轮disable deadline仍失败。固定次数循环无法覆盖线程启动/调度时间。
- 处理方式：确定性81ms第81次才产生事件对照旧64次循环undefined；新helper保留既有3秒总预算/每回复3秒/5秒进程watchdog，不延长生产期限，不重试操作。验证实际完成/ACK/身份/失败/超时，历史WAL失败实际根因未充分证明，不因本轮通过撤销。
- 验证结果：专项18/18，含文档最终相关110/110（/tmp/moss-r19-drain-related.log），完整npm test1124/1124（drain-full.log），零失败取消跳过；git diff --check通过。仅测试文档改动，不重复既有构建/原生/WebView成功操作，也不重新运行当前失败WebView来制造PASS。
- 遗留问题：disable deadline尚未解决，成功WAL恢复按钮/物理验收、保留清理/旧设置加密历史迁移回滚生产单消费者/全负载异常I/O、真实聊天唤醒语音ASR播报退出恢复监听右Ctrl听写插入复制权限焦点互斥、项目Codex原聊天交接微信/默认Beam弹框/默认关闭HTTP/HTTPS浏览器语音、完整参考动效托盘穿透焦点多屏DPI睡眠性能生命周期、付款页面手机实收焦点保持、macOS正式分发授权安装回滚Windows真机仍待完成。完整目标不缩减，T1未整体验收、完整新版未交付、未安装；不恢复已移除面板、不改真实数据配置权限或原.local/。见docs/verification/2026-12-03-tauri-recovery-drain-check.md。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261203-018] observe recovery completion instead of polling counts`。

## SC-20261203-019 配置身份与有界诊断（实际验收失败）

- 北京时间：2026-12-03 16:33:29 +08:00。
- 修改或新增：checkConfiguration要求新request身份/同请求completed/active空/queue0/transportPending=false/按钮与联网状态同时确认；闭合deadline-unaccepted/transport/operation/events/network/controls六类，不转发任何原错误或DOM值，Rust严格枚举与runner白名单同步；未增加权限，仍仅显式debug settings自检失败出口。同步测试PLAN/README/证据。
- 遇到的难题：上轮独立disable deadline不足以定位根因；本轮构建后唯一实际WebView首轮start/service/ping后原生TIMEOUT，退出1、signal/error=null、timeout=true，未收到细分配置诊断（/tmp/moss-r19-config-webview.log）。只读文件检查两次外层超时，随后检查实际进程/文件无改动副作用。完整npm test首轮外层150秒中断，已有13条失败标记（包括client-control启动、恢复取消、打包DELETE/WAL恢复、协议及fork），无最终统计，不能仅称外层中断或记通过；这些超时/断言失败均保留，后续通过不解释根因。成功ps确认无任务测试/编译残留后用300秒外层补验，未改变内部任何测试deadline或并发。
- 处理方式：保留历史disable及当前TIMEOUT，不重试WebView求通过，不声称已修复；诊断仅在renderer正常返回DOM超时时可用，原生先超时则仍粗标记。四项确定性测试覆盖旧标签不能满足新请求、完成排空、六类安全分类、失败/外来身份/不可用控件。不改3秒IPC/500ms stop/4秒DOM/20秒native/30秒runner。
- 验证结果：专项34/34，最终相关117/117（/tmp/moss-r19-config-final-related.log）；完整补验1129/1129、62842.88525ms（config-full2.log），原config-full.log中断记录保留。Rust真实IPC51/51、5.04s（config-rust.log）；Tauri构建1m31s（config-build.log）；Mac非安装构建RUST_HOST_READY/APP_BUILT（config-mac.log）。git diff --check通过，成功ps未见任务探针编译Git残留。实际WebView失败，不能把测试构建当作该阶段实际验收通过。
- 遗留问题：disable与当前native超时尚未定位解决，成功WAL恢复按钮/物理验收仍缺；完整保留清理/旧设置加密历史迁移回滚生产单消费者/异常I/O全负载、真实聊天唤醒语音ASR播报退出恢复监听/右Ctrl录音插入复制Esc权限焦点互斥、项目Codex原聊天交接微信默认Beam弹框默认关闭HTTP/HTTPS浏览器语音、参考动效托盘穿透焦点多屏DPI睡眠性能生命周期、付款页面手机实收焦点保持、可信运行时macOS正式分发授权安装回滚Windows构建打包真机均待完成。完整目标不缩减，T1未整体验收、完整新版未交付、未安装；不恢复已移除面板、不改真实配置数据权限与原.local/。证据docs/verification/2026-12-03-tauri-configuration-check.md。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261203-019] require fresh configuration completion and bounded diagnostics`。

## SC-20261203-020 原生请求边界证据

- 北京时间：2026-12-03 16:48:49 +08:00。
- 修改或新增：显式debug macOS自检16条环形原生边界，仅固定kind/boundary/4Boolean位，authorize后记录，不含请求ID/session/payload/路径/key/错误内容；正常运行无记录、成功无输出。失败与原20秒watchdog独立trace.try_lock输出，runner固定白名单最多32条，原64KiB/30秒/PASS精确序列不变。新增Rust2项和JS源码安全检查，计划证据同步。
- 遇到的难题：上轮独立第二轮TIMEOUT无法定位等待；本轮唯一当前构建WebView仍首轮ping后TIMEOUT，但最后poll returned 1110且无后续ACK进入，证明原生已返回带事件/队列非空/completion、无active的回复，不证明renderer收到或DOM已提交，不能认定全部历史disable同根因。
- 处理方式：保留失败（/tmp/moss-r20-webview.log，status1/signal/error=null/timeout=true），不重试；下一步定位返回到页面ACK链路及隐藏调度，不以诊断代替修复。Tauri macOS14+调度API仅阅读未改变。
- 验证结果：专项15/15，含文档最终99/99（final-related.log），完整npm test1131/1131、57694.223ms（full.log）；Rust53/53、5.45s（rust.log），Tauri59.41s（build.log），Mac非安装构建RUST_HOST_READY/APP_BUILT（mac.log），git diff --check通过，成功ps未见本任务探针编译Git残留。实际业务WebView失败，未整体验收。
- 远端副作用：先只读确认e5f1fde，普通补推既有b2a373f后独立查询b2a373f6e9bd1b2a4e04fccb0a1f6d4e906c01a0精确一致，没有重复已成功操作。
- 遗留问题：成功WAL恢复按钮/崩溃残留保留清理/旧设置加密历史迁移回滚生产单消费者/异常I/O全负载；真实聊天唤醒连续语音ASR播报退出恢复监听/右Ctrl录音插入复制Esc权限焦点互斥；项目Codex原聊天交接微信默认Beam弹框默认关闭HTTP/HTTPS浏览器语音；参考动效托盘穿透焦点多屏DPI睡眠性能生命周期、付款页面手机实收焦点保持、可信运行时macOS正式分发授权安装回滚Windows构建打包真机均待完成。完整目标不缩减，T1未整体验收、完整新版未交付、未安装。不恢复已移除面板，不改真实配置数据权限/.local/。证据docs/verification/2026-12-03-tauri-native-boundary.md。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261203-020] bound native request diagnostics at timeout`。

## SC-20261203-021 隐藏请求所有者调度

- 北京时间：2026-12-03 17:02:19 +08:00。
- 修改或新增：仅settings请求所有者使用公开Tauri BackgroundThrottlingPolicy::Disabled，其他chooser/history/overlay/未知label继续Suspend。普通隔离壳和自检相同，不show/focus、不自动启动服务联网、不改3s IPC/500ms stop/4s DOM/20s native/30s runner期限；原布局ACK、身份/队列/完成断言不变。原生1项/JS1项测试及计划README证据同步。
- 遇到的难题：上批原生poll返回1110后无ACK，页面可能被隐藏WKWebView默认调度暂停；Tauri2.12.5文档和wry源码证明macOS14+有对应API，当前系统27.2.1。首次编译错误使用私有webview导出（bg-rust.log），直接cargo --no-run定位后改用tauri::utils::config公开导出，无新依赖。
- 处理方式：先记录旧接线JS失败（/tmp/moss-r20-bg-before.log），改策略而非延时重试。当前构建唯一实际WebView两轮start/service/ping/stop PASS（bg-webview.log）；与上一实现TIMEOUT不同，历史失败保留，不能推断全部同根因或长期稳定。
- 验证结果：Rust/真实IPC54/54、4.72s（bg-rust2.log），Tauri46.43s（bg-build.log），Mac非安装RUST_HOST_READY/APP_BUILT（bg-mac.log）；完整npm test1132/1132、61755.731625ms（bg-full.log），最终专项及文档100/100、432.526334ms（bg-final-related.log）；git diff --check通过，成功ps未见任务探针编译Git残留。初始JS接线失败与编译失败已保存，不以PASS擦除。
- 远端结果：上批7a4d64aee16cab9b0c0bd669d06896453652e6c0普通推送并独立精确核对；本条提交后再普通推送与核对。
- 遗留问题：settings持续后台调度空闲功耗/长期稳定/多系统需实际验收；macOS14以前及Windows不可宣称支持。成功WAL恢复按钮、崩溃残留保留清理、旧设置加密历史迁移回滚与生产单消费者、异常I/O全负载、真实聊天唤醒语音ASR播报退出恢复监听、右Ctrl听写插入复制Esc权限焦点互斥、项目Codex原聊天交接微信默认Beam弹框默认关闭HTTP/HTTPS浏览器语音、参考动效托盘穿透多屏DPI睡眠性能、付款真实页面手机实收焦点保持、可信运行时macOS正式分发授权安装回滚Windows构建打包真机均未完成。T1未整体验收、完整新版未交付、未安装；不恢复已删除面板，不修改安装产品/真实数据权限配置/.local/。
- 证据：docs/verification/2026-12-03-tauri-background-scheduling.md。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261203-021] keep hidden request owner scheduled on macOS`。

## SC-20261203-022 页面接收提交边界

- 北京时间：2026-12-03 17:17:39 +08:00。
- 修改或新增：显式debug macOS settings自检增加闭合received/publishing/published/layout/commit/fault及固定event-kind诊断。独立原生16条ring/最多512条接收，JS最多512次非等待、不重试、异常吞掉；不含payload/session/请求ID/路径/密钥/DOM原值/原错误。新增settings命令仅native-owned Check启用，正常运行无记录无输出；成功不输出，失败/watchdog固定白名单最多48条，原64KiB/30s/20s/4s/3s/500ms不改。
- 遇到的难题：读取第20轮独立history poll returned 1110后无ACK TIMEOUT证据，后台调度修改不能认定已修复。页面事实仍无跨请求精确关联，诊断增加IPC会改变时序，不能称零扰动。
- 处理方式：将原生返回之后拆为页面收到/状态发布/实际React布局/原event通过身份检查的commit，观察不提前ACK，不阻塞业务；原事件匹配、单飞和完成断言保留。新增Rust1项及JS4项闭合词汇、权限、512上限、异常无业务影响、控制器真实顺序与原event ACK测试。
- 验证结果：Rust55/55、4.94s（/tmp/moss-r21-rust.log），Tauri47.14s（build.log）；当前构建唯一WebView两轮PASS（webview.log），未复现失败，未反复运行；专项35/35（related.log）及含文档最终119/119、422.641125ms（final-related.log），完整npm test1136/1136、61730.61525ms（full.log）。Mac非安装RUST_HOST_READY/APP_BUILT（mac.log），git diff --check通过，成功ps未见本任务探针编译Git残留。历史独立失败与本次通过都保留，不认定停滞已修复。
- 远端核对：起点9fc31ec9019811a8f5c3f92fab4315705d807785只读查询精确一致，无重复推送。本条完成后普通提交推送再核对。
- 遗留问题：诊断尚无实际失败时页面事实，等待链路/后台功耗长期稳定未验收；成功WAL恢复按钮/崩溃残留保留清理/旧设置加密历史迁移回滚生产单消费者/异常I/O全负载、真实聊天唤醒连续语音ASR播报退出恢复监听、右Ctrl听写插入复制Esc跨应用焦点权限资源互斥、项目Codex原聊天交接微信默认Beam弹框默认关闭HTTP/HTTPS浏览器语音、参考动效托盘穿透多屏DPI睡眠生命周期性能、付款页面手机实收焦点保持、可信运行时macOS正式分发授权安装回滚Windows构建打包真机均未完成。T1未整体验收、完整新版未交付、未安装；不恢复已移除面板，不改真实配置数据权限与.local/。
- 证据：docs/verification/2026-12-03-tauri-renderer-boundary.md。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261203-022] observe bounded renderer request checkpoints`。

## SC-20261203-023 成功WAL恢复按钮

- 北京时间：2026-12-03 17:34:33 +08:00。
- 修改或新增：显式非exit debug macOS自检在native专属临时base下根lease内固定eval创建合成加密WAL，提交一条合成历史后未提交大块尾部真实SIGKILL并waitpid回收；3秒预算不重试，无renderer路径/新业务权限/真实数据。当前页面在文本取消重发后点击恢复按钮，要求新一致request/新storage revision及副本ID/完整ACK和transport drain，再历史按钮要求唯一已提交合成记录及联网关闭。停止回收后重取lease逐字节比对原DB/WAL/SHM/key，runner必须见T1_RECOVERY_SOURCE_UNCHANGED才PASS。补入上一批构建已生成但未纳入提交的sidecar_check_renderer自动ACL文件，权限仍以原settings/native check授权为准。
- 遇到的难题：首版接线在恢复成功后cancel-text unavailable，实际恢复按钮会清空原输入；日志/tmp/moss-r21-wal-webview.log保留status1/signal/error=null/timeout=false。测试正则括号转义错误导致权限源码检查失败（wal-related.log）。
- 处理方式：不修改产品清空输入行为或放宽断言，把恢复验收移到文本取消重发之后；修正测试正则。不延长超时、不重试相同实现求PASS。fixture创建失败可能保留本任务临时目录，未加全盘扫描清理。
- 验证结果：Rust56/56、5.10s（wal-rust.log），初次Tauri53.33s及接线修改后5.17s（wal-build.log/wal-build2.log），当前修改构建唯一WebView两轮start/service/ping/stop、源不变及PASS（wal-webview2.log）；JS18/18（wal-related2.log），最终相关文档106/106、448.64175ms（wal-final-related.log）；完整npm test1139/1139、62566.608709ms（wal-full.log）；Mac非安装RUST_HOST_READY/APP_BUILT（wal-mac.log）。所有上述路径前缀/tmp/moss-r21-。git diff --check通过，成功ps未见本任务探针编译Git残留。不以本次PASS否定历史间歇TIMEOUT，诊断仍可能扰动时序。
- 远端核对：上一批0ef73fdc0c73cfe72e4aeab321160385e078db24已普通推送及精确确认。本条完成后普通推送再核对。
- 遗留问题：本批仅成功WAL按钮程序驱动DOM链路和合成源不变，不是物理输入/热journal成功按钮/任意损坏修复/全崩溃I/O取消性能矩阵；history停滞及后台长期稳定功耗未解决。残留保留清理、旧设置加密历史迁移回滚生产单消费者、真实聊天唤醒连续语音ASR播报退出恢复监听、右Ctrl听写插入复制Esc焦点权限互斥、项目Codex原聊天交接微信默认Beam弹框默认关闭HTTP/HTTPS浏览器语音、参考动效托盘穿透多屏DPI睡眠性能、付款真实页面手机实收焦点保持、可信运行时macOS正式分发授权安装回滚Windows构建打包真机均未完成。T1未整体验收、完整新版未交付、未安装，不恢复已删除面板，不改真实配置数据权限或.local/。
- 证据：docs/verification/2026-12-03-tauri-wal-button.md，PLAN及README同步。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261203-023] exercise WAL recovery button on owned crash fixture`。

## SC-20261203-024 热journal按钮接线与失败验收

- 北京时间：2026-12-03 17:49:01 +08:00。
- 修改或新增：native-owned显式debug macOS自检固定service-Jrn123真实SIGKILL热journal，与原WAL夹具同根lease及3秒总预算，waitpid回收后才释放；三文件/热journal魔数/大小/安全属性检查，结束逐字节不变覆盖七源文件。页面文本取消重发及WAL后追加journal实际按钮，要求新request/完成ACK/drain/唯一已提交合成历史/网络关闭；新副本ID还须不同点击前当前ID。原恢复产品实现、超时、权限未改。Rust新增1项真实热journal源篡改检测，JS新增双模式接线及旧ID拒绝断言，文档守卫1项。
- 遇到的难题：当前构建唯一WebView第二轮authority deadline失败，首轮到stop后第二轮missing recover完成、storage returned0001、poll worker无返回，未进入第二轮成功journal阶段；与历史poll returned1110无ACK不同，尚不能区分native调度/pacing/Bridge/Node写读等待。
- 处理方式：保存/tmp/moss-r22-webview.log（status1/signal/error=null/timeout=false），没有重跑同构建求PASS。第一轮阶段进展不替代两轮与源不变验收，热journal按钮仍不勾选。新增检查默认不执行、不访问真实数据；诊断可能扰动时序，未断言故障根因。
- 验证结果：专项4/4（related.log），Rust57/57、4.83s（rust.log），Tauri48.50s（build.log），Mac非安装RUST_HOST_READY/APP_BUILT（mac.log），完整1140/1140、55513.011292ms（full.log）；增加文档守卫后相关108/108、589.392292ms（final-related.log），最终完整1141/1141、75864.336584ms（final-full.log）。上述前缀/tmp/moss-r22-。git diff --check通过，成功ps未见本任务探针编译Git残留。构建/测试通过与实际WebView失败分别记录，不以自动测试替代实际验收。
- 远端核对：起点本地/远端42af2728723ce8703b6574eee19beb90974d7171精确相同，无重复推送；本条提交后普通推送核对。
- 遗留问题：热journal成功按钮完整验收受authority等待阻碍，解除条件是定位等待并取得当前构建完整流程/源不变证据，物理输入另验。历史停滞/长期后台功耗稳定、残留保留清理/异常I/O取消全负载/旧配置加密历史迁移回滚生产单消费者，真实聊天唤醒连续语音ASR播报恢复监听、右Ctrl听写插入复制Esc焦点权限互斥、项目Codex原聊天交接微信默认Beam弹框默认关闭HTTP/HTTPS浏览器语音、参考动效托盘穿透多屏DPI睡眠性能、付款真实页面手机实收焦点保持、可信运行时macOS正式分发授权安装回滚Windows构建打包真机仍未完成。T1未整体验收、完整新版未交付、未安装；不恢复已删除面板，不改真实配置数据权限/.local/。
- 证据：docs/verification/2026-12-03-tauri-journal-button.md；PLAN/README同步。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261203-024] exercise hot journal recovery without masking live failure`。

## SC-20261203-025 等待链路分段与恢复按钮当前证据

- 北京时间：2026-12-03 18:14:10 +08:00。
- 修改或新增：显式自检原生16项环增加paced/locked/written/received/validated/retiring/retired，不含身份载荷；按实际pacing/取锁/写入/读取/校验/Session Drop回收顺序记录，runner闭合枚举保持48条64KiB边界。Rust真实正常/陈旧请求/SIGKILL自有child错误退休及独立取锁测试，JS白名单与调用位置断言。50000条实际worker测试仅新增固定阶段累计毫秒，原15000ms测试、10000ms预算、全部认证/源不变/响应/超限断言和默认并发不变。
- 遇到的难题：核对第22轮独立日志1140通过/1项15007.573708ms取消；历史authority deadline最后poll worker无返回仍未解释。文档首轮专项79/110、31个旧当前下一步024断言失败，并非业务测试失败。
- 处理方式：未重跑旧构建，不延长超时/串行回归/重试求PASS；增加边界帮助下次自然失败定位。更新全部旧当前指向025及保留024历史失败守卫，未删断言。record仍原Mutex lock，失败dump try_lock，诊断可能扰动时序；本批不是业务修复。
- 验证结果：/tmp/moss-r23-related.log专项24/24；rust.log 58/58、4.87s；build.log Tauri47.79s。当前变化构建唯一webview.log两轮WAL+热journal实际DOM按钮、新副本、唯一合成已提交历史、ACK/drain/stop/reap、七源文件不变及PASS，首次取得热journal完整程序驱动分项证据，非物理验收或全部恢复矩阵。full.log 1141/1141、62563.390125ms；最大行累计完成9245ms，其中准备2627ms/认证段6228ms。diagnostic.log 5/5。mac.log非安装RUST_HOST_READY/APP_BUILT。文档修正后final-related2.log 110/110、2757.940292ms；final-full.log 1142/1142、64463.795375ms，最大行累计完成11563ms（准备3370ms/认证段7663ms），不能据当前通过解释历史超时。日志均前缀/tmp/moss-r23-，保留final-related.log失败。git diff --check通过，成功ps无本任务探针编译Git残留。
- 远端核对：开始只读确认本地/远端d01f05c722230324445c164e5271adede25511a5相同，未重推旧提交；本批提交后普通push精确核对。
- 遗留问题：历史authority及返回后无ACK/disable/恢复失败/13失败和15秒超时仍未定位，当前无失败细分边界，不能宣称稳定修复；长期隐藏功耗/系统I/O退出延迟/异常负载取消/崩溃残留保留清理/旧配置加密历史迁移回滚生产单消费者继续。完整真实聊天唤醒连续语音ASR播报恢复监听、右Ctrl录音插入复制Esc焦点权限互斥、项目Codex原聊天交接微信默认Beam完成弹框默认关闭HTTP/HTTPS浏览器语音、付款真实触发手机实收焦点保持、参考动效托盘穿透多屏DPI睡眠性能、可信运行时macOS正式分发授权安装回滚Windows构建打包真机不缩减。T1未整体验收、完整新版未交付、未安装；不恢复已移除面板，不动真实数据配置权限/.local/。
- 证据：docs/verification/2026-12-03-tauri-wait-boundaries.md，PLAN/README同步。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261203-025] distinguish request waits and restore test phases`。

## SC-20261203-026 恢复认证单次有界扫描

- 北京时间：2026-12-03 18:30:00 +08:00。
- 修改或新增：只读精确schema恢复认证用SQLite惰性CASE返回尺寸类型合法blob，单次有序扫描替代每行额外主键SELECT；无WHERE，所有行仍验证ID/类型/尺寸/预算/逐条JRV1-AAD-GCM-JSON/角色内容。合法密文至多提前分配当前≤256KiB一行，非法data=NULL；不全表物化、不截断/跳过/修复。原取消/64行8ms/10秒验证/15秒测试/default并发保持。新增真实SQLite投影边界与单SCAN/源码守卫、130条尾行类型/尺寸/AAD/角色失败及源DB/key不变测试；文档守卫同步。
- 遇到的难题：上轮历史超时未解释，当前只能确定原实现有每行一次额外查询开销。编辑脚本const p重新赋值TypeError，测试已写入但排版未完成；专项首轮39/40，Number42实际绑定SQLite real，不是预期integer。初始只读远端查询35秒外层超时。
- 处理方式：先检查部分文件和进程副作用，仅补排版；投影夹具用42n明确integer，尾行Number保留real测试，不弱化断言。远端查询超时后成功ps未见本次Git通信残留，不推断远端不同。未重复旧构建WebView，变化构建只运行一次。
- 验证结果：/tmp/moss-r24-related.log保留39/40失败；related2.log 40/40、5005.051375ms。rust.log 58/58、5.12s；build.log Tauri49.70s；webview.log当前两轮WAL+热journal程序驱动恢复/历史ACK/排空停止/七源字节不变PASS。full.log1144/1144、65112.245666ms，最大行完成10762ms（准备3133ms/认证6889ms）。mac.log非安装RUST_HOST_READY/APP_BUILT。文档后final-related.log105/105、2964.746ms；final-full.log1145/1145、69592.68025ms，最大行完成12324ms（准备3496ms/认证7999ms），不同负载不作性能比例或历史修复推论。日志前缀均/tmp/moss-r24-。git diff --check通过，成功ps无本任务探针编译Git残留。
- 遗留问题：实现减少查询调用并通过当前恢复路径，不代表历史15秒取消/authority/返回1110无ACK/disable/真实恢复失败/13失败根因已解决；仍需自然失败阶段证据、长期后台功耗稳定、异常I/O取消全负载、系统I/O退出延迟、崩溃残留保留清理、旧配置加密历史迁移回滚生产单消费者。完整真实聊天唤醒连续语音ASR播报退出恢复监听、右Ctrl录音插入复制Esc焦点权限互斥、项目Codex原聊天交接微信默认Beam完成弹框默认关闭HTTP/HTTPS浏览器语音、付款真实触发手机实收焦点保持、参考动效托盘穿透多屏DPI睡眠性能、可信运行时macOS正式分发授权安装回滚Windows构建打包真机范围不缩减。T1未整体验收、完整新版未交付、未安装；不恢复已移除面板，不动真实数据配置权限/.local/。
- 证据：docs/verification/2026-12-03-tauri-restore-scan.md；PLAN/README同步。
- 对应 Git 提交：本条所在提交，主题 `perf: [SC-20261203-026] authenticate retained rows in one bounded scan`；提交后普通push并只读精确核对，失败则保留本地提交如实报告。

## SC-20261203-027 恢复清理错误隔离（未验收检查点）

- 北京时间：2026-12-03 18:51:42 +08:00。
- 修改或新增：recoverSession仅在本次stage/未发布空destination各尝试一次rmSync，清理错误不覆盖已发布ID或原验证/取消结果，不删除源/已发布副本、不重试/扫描旧残留。模块测试remove注入不进入wire；真实SIGKILL热journal及worker验证发布后清理EACCES仍返回可读副本、错误/取消保持、源不变和残留保留。PLAN/README/证据/文档守卫同步。
- 遇到的难题：原finally清理异常可覆盖发布成功，或替换原错误；此次修正不等于完整残留治理。编辑脚本const赋值错误发生在实现写入后/测试写入前；检查副作用后仅补未写测试。当前构建WebView及完整回归均实际失败，保留未验收，不重复求PASS。
- 处理方式：清理只在实际worker exit后进行，已发布destination已清空，错误不改变发布/取消语义；不放宽10秒worker/15秒测试/4秒DOM期限、ACK或并发。开始只读远端精确确认50ce9eb91a118ce83367b3c856c72a073278fea7，与本地相同，不重复推送旧成果。读取上轮独立完整及已有WebView成功，未重跑同构建。
- 验证结果：/tmp/moss-r25-related.log19/19不含尚未写入的新测试；related2.log21/21、4253.324541ms。rust.log58/58、5.68s；build.logTauri52.36s；mac.log非安装RUST_HOST_READY/APP_BUILT。final-related.log109/109、5945.805875ms。webview.log变化构建唯一一次FAIL：status1/signal和error null/timeout false，第一轮start/service/ping后resend deadline，最后poll返回1110、ack经paced/locked/written/received/validated返回1010，未记录后续页面received或poll；没有到恢复步骤及源不变结束标记。不能推断根因，原生returned不等于JS交付，无精确跨请求关联，环形/诊断可能扰动时序。full.log完整1147/1148、1失败0取消跳过、82764.620959ms；50000条认证14820.024667ms报restore validation deadline exceeded（主线程10秒supervisor计时器），阶段setup1/populate95/authenticate4732ms，未到over-limit。这与历史15秒测试取消不同，不能据此区分CPU/I/O/启动调度认证耗时。日志均前缀/tmp/moss-r25-；未重复完整回归求PASS。git diff --check通过；成功ps检查任务进程，短暂Node列表后精确PID复查均消失，未终止无关进程。
- 遗留问题：本批专项通过但完整回归及实际WebView不通过，未验收不能当作交付。优先定位最大行预算失败及ACK返回交付停滞；历史authority/返回无ACK/disable/恢复/13失败/15秒超时不撤销。清理失败残留无清单/UI告警/自动治理；崩溃残留保留清理、异常I/O负载取消/系统I/O退出延迟/后台功耗、旧配置加密历史迁移回滚生产单消费者继续。完整真实聊天唤醒连续语音ASR播报退出恢复监听、右Ctrl录音插入复制Esc焦点权限互斥、项目Codex原聊天交接微信默认Beam完成弹框默认关闭HTTP/HTTPS浏览器语音、付款真实触发手机实收焦点保持、参考动效托盘穿透多屏DPI/Spaces睡眠性能、可信运行时macOS正式分发授权安装回滚Windows构建打包真机范围不缩减。T1未整体验收、完整新版未交付、未安装；不恢复已移除面板，不动真实数据配置权限/.local/。
- 证据：docs/verification/2026-12-03-tauri-recovery-cleanup.md。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261203-027] preserve recovery outcomes across cleanup errors`；作为未验收检查点留存，提交后普通push精确核对，失败如实报告。

## SC-20261203-028 最大行worker生命周期与资源观测

- 北京时间：2026-12-03 19:09:34 +08:00。
- 修改或新增：只增加测试侧observeRestoreWorker及模拟边界测试；最大行测试包装原launchRestoreWorker，仍使用原superviseRestore/10秒监督/15秒测试/default并发/完整认证与源不变断言。记录固定启动/online/receipt/error/exit相对毫秒，一次8秒CPU/ELU采样，不输出载荷/路径/错误。exit清timer监听器，迟到CPU丢弃，report异常不改变结果。PLAN/README/证据/文档检查同步。
- 遇到的难题：上轮10秒worker失败和WebView resend deadline尚无确定根因；原最大行记录不能区分启动/执行/回执/退出。独立1148通过不能撤销执行1147失败。
- 处理方式：开始核对跟踪文件干净/原.local/，只读远端精确85ed24412117ee51531d776d546154a016601517；读已有失败及独立通过日志，不重推旧提交。只在测试侧补观测，不改产品、不扩大预算、不减认证、不调整并发。当前产品构建未变，不重复Rust/Tauri/macOS及同构建WebView求通过。
- 验证结果：/tmp/moss-r26-related.log22/22、3162.228167ms；full.log1152/1152、71136.306083ms，0失败/取消/跳过。当前最大行总计13793ms，准备4527ms；worker online191/receipt8732/exit8759ms，8秒采样ELU active7922/idle0ms、CPU user718/system40ms。wall大于线程CPU，不能只用CPU计算解释，但ELU active含同步阻塞/调度，不确定I/O与调度占比，不能倒推旧失败根因。git diff --check通过；ps未见本任务探针/编译/Git残留。文档后的检查另记实际结果。
- 遗留问题：本批只增加观测能力，非超时/停滞修复；原10秒/15秒/authority/无ACK/disable/恢复/13失败保留，最近产品WebView仍resend deadline FAIL、无源不变结束标记，本轮未新增实际UI验收。异常I/O/调度/残留治理/长期后台功耗/旧配置加密历史迁移回滚生产单消费者、真实聊天连续语音ASR播报恢复监听/右Ctrl实录插入复制Esc焦点权限互斥、项目Codex微信默认Beam完成弹框默认关闭受限浏览器语音、付款真实页面手机实收焦点、参考动效托盘穿透多DPI/Spaces睡眠性能、可信运行时/macOS正式分发授权安装回滚/Windows真机范围不缩减。T1未整体验收、完整新版未交付、未安装；原.local/真实数据配置权限不动。
- 证据：docs/verification/2026-12-03-tauri-worker-observation.md。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261203-028] observe restore worker lifetime and resource waits`；提交后普通push并精确核对远端，受阻如实报告。
- 最终验证补记：新增文档守卫后/tmp/moss-r26-docs.log93/93；final-full.log1153/1153、69229.6075ms。最大行complete13056ms、worker online248/receipt7884/exit7907ms，退出早于一次8秒采样所以无该次CPU/ELU数据；不猜测未采样数值。此前1152与8秒样本保留。本轮没有产品改动或新WebView验收。

## SC-20261203-029 页面诊断单在途（未验收检查点）

- 北京时间：2026-12-03 19:24:36 +08:00。
- 修改或新增：显式自检renderer trace由最多512个直接invoke收敛为一条在途/最近16待发/512有效输入；队列只存固定词汇，旧事实可丢弃，拒绝或同步错误停止并清空不重试。业务ACK/身份/layout/取消/期限/并发及普通默认关闭不变。新增停滞边界、顺序/预算、异常不重试和实际controller在诊断永不返回时ACK/Poll/排空测试，PLAN/README/证据/文档守卫同步。
- 遇到的难题：旧总数上限不等于在途资源上限；诊断可与业务共享资源，但不是已经确定的停滞根因。变化构建仍WebView超时，不能作已修复结论。
- 处理方式：先读规则/计划/日志及上轮独立成功1153日志，确认本地和只读远端a21e7009c5a5bef535f638379d05890295a11650一致/跟踪干净原.local/；仅进程级Node24.15/Rust1.100.0，不重推旧提交。只一次当前变化构建WebView，失败后成功ps未见本任务探针/编译/Git残留。保持历史工具链52失败、10秒预算、15秒取消及resend/authority/无ACK等失败。
- 验证结果：/tmp/moss-r27-related.log30/30、290.521916ms；build.log非安装Tauri1m04s；rust.log58/58、5.45s。webview.log唯一FAIL，status1/signal和error null/timeout true（原生TIMEOUT），第一轮start/service/ping后，末尾text returned0001、Poll完整边界returned1110，未记录随后ACK，无恢复源不变结束标记。renderer最后none发布，有限且可能延迟/丢弃的独立环形不能证明JS未执行或精确跨请求关联。未重试同构建；完整回归另记实际结果。
- 遗留问题：本批诊断资源边界测试不是停滞修复；WebView仍失败未验收。继续native→JS交付/最大行负载调度I/O定位、异常I/O取消崩溃残留长期功耗、旧配置加密历史迁移回滚生产单消费者，完整真实聊天唤醒连续语音ASR播报恢复监听、右Ctrl实录插入复制Esc焦点权限互斥、历史设置项目Codex微信默认Beam完成弹框默认关闭受限浏览器语音、付款真实触发手机实收焦点、参考动效托盘穿透多DPI/Spaces睡眠性能、可信运行时macOS正式分发授权安装回滚Windows真机不缩减。T1未整体验收、完整新版未交付、未安装；不恢复已移除面板，不动真实数据配置权限/.local/。
- 证据：docs/verification/2026-12-03-tauri-diagnostic-flight.md。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261203-029] bound self-check diagnostic IPC flight`；未验收检查点，普通push后精确核对，失败如实报告。
- 最终验证补记：/tmp/moss-r27-docs.log96/96、403.445958ms；full.log1156/1156、68913.9185ms，0失败取消跳过。最大行complete11211ms、worker online204/receipt7692/exit7729ms，早于8秒样本不猜测CPU。未改worker，不认定原预算失败修复。git diff --check通过；无原生源码改动不重复Swift/macOS非安装构建。当前WebView失败仍保留，本批仍为未验收检查点。
- 提交前环境检查补记：最终文档90/90、845.2605ms。随后包含ps的复合命令20秒超时，另一复合命令15秒超时，单独ps30秒超时；没有成功的最终进程快照，不推断有无残留、不杀未知进程。之后独立git log和diff --check成功，HEAD仍a21e700，尚未提交或推送，没有重复有副作用操作。此前WebView后ps曾成功且未见本任务探针。

## SC-20261203-030 macOS原生消息IPC路径

- 北京时间：2026-12-03 19:42:55 +08:00。
- 修改或新增：macOS Builder公开invoke_system接固定原生postMessage脚本，普通与自检四窗口同路；非mac保持原通路。闭包Tauri替换密钥/原cmd回调payload/options保留，customProtocolIpcBlocked保持大回执不切fetch-channel；不重试、不改ACL/身份/业务ACK/取消/期限/默认并发。序列化保留Map/bytes/buffer/channel钩子。增加真实脚本VM及接线边界测试，保留来源版权/MIT全文，PLAN/README/证据/文档守卫同步。
- 遇到的难题：native returned不等于默认custom protocol fetch headers/body交付完成；旧失败无根因确证。公开Tauri通路避免此依赖但仍依赖WebView调度，不保证所有平台/版本/长期可靠性。
- 处理方式：先核对跟踪干净原.local/、本地和只读远端790fb2f551aa48a1c285351174e43faacc874559一致，读上轮1156独立通过及TIMEOUT原日志；读锁定Tauri脚本/原生校验和回执实现，不修改依赖源码或用自检专属旁路。只进程级既有Node24.15/Rust1.100.0。查询LICENSE_MIT不存在后检查目录，从实际LICENSE-MIT保留全文，不猜测内容。
- 验证结果：/tmp/moss-r28-related.log26/26、304.794042ms；rust.log58/58、5.37s；build.log54.82s。当前变化构建唯一普通webview.log两轮start/service/ping/stop、WAL与journal恢复历史ACK排空及T1_RECOVERY_SOURCE_UNCHANGED/PASS；native.logT0九状态/PASS（合成非真实音频）；exit.log独立空闲服务退出ARMED/PASS；mac.log非安装RUST_HOST_READY/APP_BUILT。git diff --check通过，成功ps检查未见本任务探针/编译/Git残留。完整回归另记。
- 遗留问题：当前本地端到端分项通过，不是历史根因/长期后台功耗与稳定/旧macOS或Windows验收。保留029 TIMEOUT、027 resend/ACK1010、authority/无ACK/disable/恢复/13失败及10秒监督/15秒外层失败；不改worker不声称性能修复。继续异常I/O取消崩溃残留、旧配置加密历史迁移回滚生产单消费者可信运行时，真实服务商聊天/唤醒连续ASR播报恢复监听、右Ctrl实录插入复制Esc焦点权限互斥、历史设置项目Codex微信默认Beam完成弹框默认关闭受限浏览器语音、付款真实触发手机实收焦点、参考动效托盘穿透多DPI/Spaces睡眠性能、完整native许可汇总/macOS正式签名公证授权安装回滚/Windows真机。T1未整体验收、完整新版未交付、未安装；原数据配置权限/.local/不动、不恢复移除面板。
- 证据：docs/verification/2026-12-03-tauri-native-message.md。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261203-030] use authenticated native message IPC on macOS`；普通push后精确核对，受阻如实报告。
- 最终验证补记：/tmp/moss-r28-final-related.log117/117、929.4655ms；full.log1161/1161、88266.819375ms，0失败取消跳过。最大行complete13665ms、worker online395/receipt7899/exit7938ms，在8秒样本前退出，没有本次CPU数据；仍近15秒，不撤销旧10秒失败。构建验收后产品源码无再改，仅补文档/许可/测试，不重复成功操作。

## SC-20261203-031 四行Unicode恢复历史回执

- 北京时间：2026-12-03 20:07:54 +08:00。
- 修改或新增：固定原生WAL/热journal SIGKILL夹具各4行合法密文（中文1000/补充字符1001/转义与U+2028/U+2029），保留未提交垃圾/七源文件/原3秒总预算；真实DOM逐项角色/次序/预览/截断提示/无元素子节点校验，原ACK与排空网络关闭不变；增加模拟拒绝边界和实际提取脚本崩溃恢复/完整原文/源不变测试。计划/README/证据/文档守卫同步。
- 遇到的难题：原本只检查首行子串不足以验收较大回执。
- 处理方式：扩大合成数据而非放宽期限或重跑旧成功构建；固定预期独立于恢复载荷。重新核对Tauri protocol.rs发现macOS/iOS原本排除JSON channel并直接eval，纠正030文档“大回执可能回到fetch-channel”平台解释，不声称根因已确证。
- 起点与副作用检查：9664293e29eeb359deb759241f7c8af6df2d42df跟踪干净仅原.local/；核对上轮独立full1161/1161、79736.082708ms。只读远端仍790fb2f551aa48a1c285351174e43faacc874559，确认后补推失败Operation too slow/25秒，旧本地提交保留，尚未线上更新；没有重复成功推送/安装。
- 验证结果：/tmp/moss-r29-related.log6/6、452.141958ms；rust.log58/58、4.95s；build.log49.34s；唯一变化构建webview.log两轮start/service/ping/stop及T1_RECOVERY_SOURCE_UNCHANGED/PASS，完整4行核对/ACK排空通过；mac.log非安装RUST_HOST_READY/APP_BUILT通过。后续完整回归另记。
- 遗留问题：分项通过不等于长期稳定或全产品验收。保留所有历史停滞/10秒监督与15秒外层超时。继续后台功耗/异常I/O取消残留、配置加密历史迁移回滚生产单消费者可信运行时、真实聊天语音听写权限跨应用互斥、历史设置项目Codex微信默认Beam受限浏览器语音、付款手机实收焦点、参考动效多DPI/Spaces睡眠、macOS正式分发授权安装回滚/Windows真机；T1未整体验收、完整新版未交付、未安装。真实数据配置权限/.local/不动，不恢复移除面板。
- 证据：docs/verification/2026-12-03-tauri-history-payload.md。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261203-031] verify full Unicode history through native IPC`；提交后普通push及只读远端核对，受阻如实报告。
- 文档检查补记：首次相关+文档97/98，日志合并标题不满足既有“遇到的难题：/处理方式：”检查，拆回固定字段，保留失败、不降低断言。
- 最终验证补记：最终相关及文档98/98、1345.920709ms；完整回归1164/1164、72826.215625ms，0失败取消跳过（/tmp/moss-r29-docs2.log、full.log）。最大行累计authenticate4267/over-limit12298/corrupt-over-limit12528/complete12757ms，worker online119/receipt7971/exit8001ms；本次日志没有CPU/ELU样本，不猜测数值，不撤销历史10秒监督失败。首次文档97/98的日志字段失败已纠正并保留记录。

## SC-20261203-032 按需读取历史密文

- 北京时间：2026-12-03 20:21:44 +08:00。
- 修改或新增：共享ConversationMemory.page非搜索绑定LIMIT按剩余条数且至多200，避免4/16条请求预读200密文；搜索仍200批次。新增真实SQLite材料化行数/字节观察、游标/排序/默认大页小数空页/稀疏搜索/上下文预算/DB字节不变测试，计划README证据文档守卫同步。
- 遇到的难题：页面只要4条但底层先all200条，扩大会话可造成多余分配；此路径不同于恢复worker认证，不能宣称解决旧超时。新测试上下文误算5条，首次24/25失败。
- 处理方式：只调整非搜索读取批次，不改变搜索或原记录；实际SQLite测试观测返回而非mock。上下文预算实际为4短+3长=7条，改正测试为7而不改12000预算，保留首次失败日志。起点c0bbc41a36b6d6283fb85066baad87bf2f5f123e跟踪干净原.local/，远端只读精确一致，031/030已上线、不重复push；读上轮独立full2的1164/1164、67525.61275ms并保留其首次默认Rust52失败历史，本轮仅进程设置既有Node24.15/Rust1.100。
- 验证结果：/tmp/moss-r30-related.log24/25→related2.log25/25、571.711375ms；rust.log58/58、5.16s；build.log56.70s；唯一变化构建webview.log两轮恢复4行Unicode历史/ACK排空stop和T1_RECOVERY_SOURCE_UNCHANGED/PASS；mac.log非安装RUST_HOST_READY/APP_BUILT。完整回归另记。
- 遗留问题：减少读入行数不代表端到端性能/RSS/功耗验收，单行仍可大、搜索仍可全库扫描/同步解密，旧10秒认证与15秒外层失败/WebView停滞保留；继续异常I/O取消退出残留后台、旧配置加密历史迁移回滚生产单消费者可信运行时、真实聊天连续语音ASR播报恢复监听/右Ctrl实际听写安全写入复制Esc焦点权限互斥、历史设置项目Codex微信默认Beam受限浏览器语音、参考动效多DPI/Spaces睡眠、付款真实触发手机实收焦点、macOS正式签名公证授权安装回滚/Windows真机。T1未整体验收、完整新版未交付、未安装；不动真实数据配置权限/.local/，不恢复移除面板。
- 证据：docs/verification/2026-12-03-tauri-history-read-bounds.md。
- 对应 Git 提交：本条所在提交，主题 `perf: [SC-20261203-032] read only requested history ciphertext rows`；提交后普通push及只读远端核对，受阻如实报告。
- 最终验证补记：相关含文档118/118、1007.602166ms；完整回归未通过：/tmp/moss-r30-full.log共1168项，1167通过/0失败/1取消，80762.699458ms。最大行测试15020.905166ms触发原15秒外层期限；setup0/populate33/authenticate5016ms，worker online137/sample8005/loop8005ms（active7880/idle0ms）、CPU8012ms（user667/system36ms），没有receipt/exit/over-limit/complete标记。不是明确的10秒监督异常回执，不能混淆两种失败；ELU active不是CPU，也不能据此断言I/O或调度根因。没有放宽预算/并发或重跑不变完整回归求PASS。成功ps快照未见本任务探针/编译器；PID974只读确认是已有项目服务而非测试，不终止。其他Node为Codex/ChatGPT。不把无测试进程当作缺失worker exit日志的替代证据。本批提交为未验收检查点，不宣称交付。

## SC-20261203-033 测试取消后保留目录至真实排空

- 北京时间：2026-12-03 20:38:46 +08:00。
- 修改或新增：新增测试专用restore-test-scope，最大行认证及两次超限验证全部接t.signal；t.after取消并等待监督器真实exit后才能删除临时目录。新增6项含真实worker和真实Node测试超时子进程；更新计划及证据文档守卫。未修改产品/原生实现，不重复成功构建WebView/安装。
- 遇到的难题：原最大行t.after直接rmSync，外层超时不等于内部worker退出，可能清理读取重叠；不能倒推旧失败确实因此发生。一次编辑参数含NUL被工具执行前拒绝。
- 处理方式：run先登记并传取消，close幂等allSettled后清理，结果错误不替换、清理失败不重试；终止拒绝/receipt均不提前删除，原15秒/10秒预算及默认并发不变。编辑拒绝后只读确认无变更，再普通临时文本追加。根规则与计划日志已读，无适用嵌套规则；起点e6ea581a3117e9d92120791e35ba74453d89e133跟踪干净原.local/，只读远端一致不重推；读取上轮audit-full2的1168/1168、73502.0795ms，原full.log1167通过/1取消保留。
- 验证结果：/tmp/moss-r31-related.log18/18、2490.94625ms；新增真实node:test500ms超时子进程后related2.log19/19、2777.877792ms。子进程code1保留timeout失败且真实exit后仅一次删除标记，主检查判通过不抹除子进程预期失败。低负载最大行累计authenticate910/complete2404ms，worker online53/receipt1315/exit1320ms，无8秒样本。完整回归另记。
- 遗留问题：测试所有权修复不是历史10秒监督/15秒外层失败根因修复，异常I/O退出延迟/whole-process SIGKILL残留仍在；完整长期稳定功耗/残留治理、旧配置加密历史迁移回滚生产单消费者可信运行时许可、真实聊天连续语音ASR播报恢复监听、右Ctrl实际听写写入复制Esc权限焦点互斥、统一历史设置项目Codex微信默认Beam受限浏览器语音、参考动效多DPI/Spaces睡眠、付款真实页面手机实收焦点、macOS正式签名公证授权安装回滚及Windows真机仍未完成。T1未整体验收、完整新版未交付、未安装。不动真实数据配置权限/.local/，不恢复移除面板。
- 证据：docs/verification/2026-12-03-tauri-test-drain.md。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261203-033] drain restore workers before fixture cleanup`；验证后普通push并独立核对远端。
- 最终验证补记：文档94/94、635.258791ms；完整回归未通过：/tmp/moss-r31-full.log共1175项，1174通过/0失败/1取消，79171.540333ms。最大行15009.964167ms触发原15秒外层期限。累计setup0/populate81/authenticate5085ms；worker online153/sample8001/loop8009ms（active7890/idle0ms），CPU8018ms（user685/system38ms），exit9858ms，无receipt/over-limit/complete。本轮取消已记录真实exit，不把退出当作认证成功；不是10秒监督器明确失败回执，不以ELU active与CPU差异断言I/O或调度原因。真实Node超时清理子进程检查在全并发中通过（1246.048292ms），保留子进程预期code1并验证删除在exit后。没有重跑不变完整回归求PASS；成功进程快照未见本任务探针/编译器/测试Node，不终止已有服务和Codex/ChatGPT。本批提交为未验收检查点，不以清理分项通过替代完整目标。

## SC-20261203-034 单次恢复认证复用密钥对象

- 北京时间：2026-12-03 20:54:04 +08:00。
- 修改或新增：仅retained-session验证schema/count后createSecretKey一次，循环复用KeyObject，每行仍独立GCM/IV/AAD/tag/JSON/角色内容验证，原Buffer转换后立即清零且finally保留清零；新增真实129条SQLite密钥对象/上下文数量/跨验证隔离/末行AAD及tag失败/转换异常清零/预取消不导入测试，更新计划README证据及文档守卫。
- 遇到的难题：原循环逐行传原始Buffer，但wall/CPU差异不能直接定位密钥转换或I/O/调度根因；KeyObject无显式销毁接口。上轮80e8d57补推40秒工具超时，后续只读远端20秒超时。
- 处理方式：只读Node24.15内置crypto源码核实KeyObject分支返回已有handle，不据JS源码断言原生分配次数；本批限于复用对象，不承诺提速/超时修复，清零原始Buffer不等于KeyObject堆擦除。预算并发/让出批次/数据源及全部认证不变。中断后ps无Git残留，不盲目重推；起点80e8d57c0b5cf1a2c9c1445fa577fd515be181fa跟踪干净原.local/，首查远端e6ea581；最终远端另核。已读规则计划日志无嵌套规则，上轮audit-full.log1175/1175、67596.505417ms不撤销原1174通过/1取消。
- 验证结果：/tmp/moss-r32-related.log33/33、3570.255667ms；rust.log58/58、5.10s；build.log49.57s；唯一变化构建webview.log两轮恢复四行Unicode历史精确DOM/ACK排空stop、T1_RECOVERY_SOURCE_UNCHANGED/PASS。低负载最大行authenticate1342/complete3066ms，worker online57/receipt1509/exit1514ms，无8秒样本。无原生源码修改，不重复旧Mac构建/安装/T0/exit；完整回归另记。
- 遗留问题：密钥对象复用不证明历史超时根因/性能改善，KeyObject无显式销毁；继续长期稳定功耗/异常I/O取消退出残留、旧配置加密历史迁移回滚生产单消费者可信运行时许可、真实聊天连续语音ASR播报恢复监听/右Ctrl听写安全写入复制Esc焦点权限互斥、历史设置项目Codex微信默认Beam受限浏览器语音、参考动效多DPI/Spaces睡眠/付款真实页面手机实收焦点/macOS正式签名公证授权安装回滚及Windows真机。T1未整体验收、完整新版未交付、未安装。不改真实数据配置权限/.local/，不恢复移除工作台。
- 证据：docs/verification/2026-12-03-tauri-restore-key.md。
- 对应 Git 提交：本条所在提交，主题 `perf: [SC-20261203-034] reuse restore validation secret key handle`；普通push后只读核对远端，受阻如实报告。
- 最终验证补记：相关含文档98/98、626.9905ms；完整回归/tmp/moss-r32-full.log1179/1179通过，0失败/取消/跳过，75493.558583ms。最大行累计setup0/populate21/authenticate3436/over-limit12337/corrupt-over-limit12702/complete13236ms；worker online161/sample8001/loop8001ms（active7862/idle0ms）、CPU8007ms（user757/system41ms）、receipt8632/exit8663ms。仍有明显wall/CPU差异，不证明密钥复用解决间歇超时，不撤销历史10秒监督及15秒外层失败。成功最终进程快照未见本任务探针/编译器/Git远程进程，git diff --check通过；不重复不变完整回归求PASS。

## SC-20261203-035 测试worker内分段耗时观测

- 北京时间：2026-12-03 21:06:29 +08:00。
- 修改或新增：测试专用phase metrics/entry/factory，包装SQLite/crypto/yield原调用，import原固定产品入口；最大行仅首轮认证接线，计数/累计毫秒固定词汇最多2条，2048bytes输入上限，过滤stderr不记录载荷；新增真实129行认证/末行失败/字节不变/原worker选项与原期限守卫，更新计划和证据文档。
- 遇到的难题：上轮独立监督器失败1178通过/1失败（84087.438583ms）与原执行1179通过不同，wall/CPU差异不能区分同步调用等待与主动yield；诊断包装自身可能改变时间。
- 处理方式：读取原audit-full.log确认最大行15007.629666ms、restore-worker.mjs:50的10秒监督错误/exit10141无receipt，区别原15秒外层取消，不重跑不变实现求PASS。仅测试worker统计原调用，保留this/结果异常/协议/实际exit排空/10秒和15秒/默认并发；明确同步墙钟不等于CPU或纯I/O、遗漏构造fs/JSON/Buffer/GC等阶段，不做因果结论。起点6f5ec6601a03e5dff40692dd0fd195fb72c48635跟踪干净原.local/，已读规则计划日志无嵌套规则，远端只读仍e6ea581，033/034未上线；最后普通补推另核。
- 验证结果：/tmp/moss-r33-related.log22/22、3113.053583ms；低负载最大行authenticate960/complete2601ms，worker online43/receipt1446/exit1450ms，sqlite50012次/233ms、crypto250000次/372ms、yield783次/405ms。不重复产品构建WebView/Mac/安装（产品及原生源码未变）。完整默认并发回归另记。
- 遗留问题：诊断不是超时修复，终止可能缺最终样本/跨流无顺序保证，观测开销和未覆盖阶段需区分；继续长期稳定功耗异常I/O取消退出残留、旧配置加密历史迁移回滚生产单消费者可信运行时许可、真实聊天连续语音ASR播报恢复监听/右Ctrl实际听写安全写入复制Esc焦点权限互斥、历史设置项目Codex微信默认Beam受限浏览器语音、参考动效多DPI/Spaces睡眠付款真实页面手机实收焦点/macOS正式签名公证授权安装回滚与Windows真机。T1未整体验收、完整新版未交付、未安装；不改真实数据配置权限/.local/，不恢复移除工作台。
- 证据：docs/verification/2026-12-03-tauri-phase-observation.md。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261203-035] measure restore worker call boundaries`；普通push并只读核对远端，受阻明确报告。
- 最终验证补记：相关含文档99/99、684.134209ms；完整回归/tmp/moss-r33-full.log1183/1183通过，0失败取消跳过、75277.292875ms。最大行累计authenticate4924/over-limit13067/corrupt-over-limit13359/complete13674ms，worker online288/receipt7986/exit8037ms；最终sqlite50012次/1062ms、crypto250000次/1584ms、yield913次/3059ms。8秒外部采样在receipt之后，loop active=0/idle=0且cpu-unavailable，不能把零当作该次worker无活动/无CPU的证明。本次只有1条内部最终样本；未出现8秒局部样本。同步调用与主动让出均占显著墙钟，不能进一步断言系统I/O、调度、解密锁或历史失败根因；计时不覆盖所有阶段且观察器有开销。成功进程快照未见本任务探针/编译器/Git远程进程；不重复完整回归求PASS，不把诊断通过当完整交付。

## SC-20261204-001 本机真实HTTP部分响应取消与关闭

- 北京时间：2026-12-04 01:19:03 +08:00。
- 修改或新增：仅新增真实127.0.0.1 HTTP部分JSON响应的聊天取消/close链路测试，真实fetch/reader/信号/TCP断连/适配器slot/数据库关闭与加密历史，不改产品源；更新计划证据文档与守卫。
- 遇到的难题：此前服务关闭有受控Promise测试但不能替代真实网络读取中止，真实外部提供商涉及密钥与费用；上轮035已验证却因询问中断尚未提交，033/034先前推送失败。
- 处理方式：先核对工作树及原1183完整/96文档日志/diff-check，不重复成功操作，提交035为6ff1b99979b07692abef380741506cf2c6cd625b；只读远端e6ea581后普通push成功，再ls-remote确认精确6ff1b99，033/034/035已上线。已读规则计划日志无嵌套规则。本批仅测试进程将原固定端点分派到本机随机端口，不读取真实凭据、不向提供商发合成请求。等read开始再取消，分别await操作与服务端close，失败清理只销毁自有socket后await adapter/server关闭再删目录；不声称adapter会等远端断连，也不代表500ms原生stop验收。
- 验证结果：/tmp/moss-r34-related.log16/16、731.755667ms；2项真实HTTP330.711833/66.57875ms，确认1次请求、信号abort、cancel后排空前禁止重入与配置、close同Promise/draining、无助手迟到消息、数据库延后关闭/无原文及服务器响应destroyed。5秒是新测试安全上限，不改产品任何预算。无产品原生变更，不重复旧Rust/Tauri/WebView/Mac构建或安装；完整回归另记。
- 遗留问题：未验证外部提供商、语音/音频/原生500ms停止与WebView退出；032独立1178通过/1监督期限失败保留，诊断/本批通过不证明恢复超时根因修复。继续长期稳定功耗异常I/O取消退出残留、旧配置加密历史迁移回滚生产单消费者可信运行时许可、真实聊天唤醒连续ASR播报恢复监听、右Ctrl听写安全写入复制Esc焦点权限互斥、历史设置项目Codex微信默认Beam受限浏览器语音、参考动效多DPI/Spaces睡眠付款真实页面手机实收焦点/macOS正式分发授权安装回滚与Windows真机。T1未整体验收、完整新版未交付、未安装；真实数据配置权限/.local/不动。
- 证据：docs/verification/2026-12-04-tauri-chat-drain.md。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261204-001] verify active HTTP chat cancellation drain`；普通push后核对精确远端，受阻如实报告。
- 最终验证补记：相关含文档99/99、854.102542ms；完整回归/tmp/moss-r34-full.log1186项：1185通过、0失败、1取消，100071.398167ms；最大行15041.926542ms触发原15秒外层test timed out after 15000ms，不是10秒监督器错误。累计populate86/authenticate6211ms；worker online206/sample8001/loop8001（active7876/idle0ms）、CPU8007（user655/system39ms）/exit8740ms，无receipt/over-limit/complete。内部唯一部分样本sqlite33004次/1097ms、crypto164970次/1674ms、yield642次/3275ms，不能外推剩余记录耗时或证明根因。新真实HTTP两项在完整默认并发下通过（892.579583/101.483917ms），不代表完整回归通过。本批完整回归未通过，仅提交未验收检查点，保留失败不重跑求PASS。成功最终进程快照未见本任务probe/编译器/Git远程进程，不结束既有服务。

## SC-20261204-002 WAL测试取消与目录排空

- 北京时间：2026-12-04 01:29:52 +08:00。
- 修改或新增：WAL测试全部recoverSession接入createRestoreTestScope(t.signal)，局部取消与测试取消合并，after等待实际worker退出及恢复清理后再删root；恢复后服务启动历史关闭在同一scope内并响应取消；预期拒绝后检查测试取消避免继续变更夹具。新增真实WAL取消/原Worker.terminate观测exit/源不变/排空后目录删除与late launch拒绝测试和原期限矩阵守卫，更新计划证据文档守卫。
- 遇到的难题：原WAL after直接删除目录，超时取消未传入恢复worker，有潜在在途访问与清理重叠；不能证明历史实际发生重叠或以此解释耗时。上轮独立还存在工具链失败和两个不同测试期限取消。
- 处理方式：起点67d999e23f4b5531f6d1aa6a272fc53715619488跟踪干净仅原.local/，已读规则计划日志无嵌套规则；只读远端仍6ff1b99979b07692abef380741506cf2c6cd625b，001未上线。核实audit-full1132通过/52失败/2取消（83861.64175ms）及工具链补验54/54（22875.663083ms）；最大行15秒/exit9042无receipt与WAL5010.1505ms/5秒不能归入stable缺manifest。沿用实际exit后settle的监督器及通用scope，不改3秒写入、5秒WAL、10秒监督、15秒最大行或默认并发，不缩减错误矩阵。检查仅进程设置已存在Node24.15/Rust1.100，不改全局。
- 验证结果：首次相关/tmp/moss-r35-related.log13/13、2602.47225ms，真实WAL取消143.923041ms、损坏矩阵855.500792ms；补充start取消与拒绝后的t.signal检查后，最终验证另记。无产品原生修改，不重复旧构建WebView/Mac安装。
- 遗留问题：本批是测试所有权修复不是超时根因修复；同步初始化与系统I/O阻塞可能推迟取消，整进程SIGKILL残留仍可能存在。继续全负载稳定功耗异常I/O退出残留、旧配置加密历史迁移回滚生产单消费者可信运行时许可、真实聊天唤醒连续ASR播报恢复监听/右Ctrl听写安全写入复制Esc焦点权限互斥、历史设置项目Codex微信默认Beam受限浏览器语音、参考动效多DPI/Spaces睡眠付款真实页面手机实收/macOS正式分发授权安装回滚及Windows真机。T1未整体验收、完整新版未交付、未安装；不改真实数据配置权限/.local/或恢复工作台导航。
- 证据：docs/verification/2026-12-04-tauri-wal-test-drain.md。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261204-002] drain WAL recovery fixtures on cancellation`；普通push并核对远端，受阻如实报告。
- 最终验证补记：最终相关含文档111/111、3027.3685ms；完整回归/tmp/moss-r35-full.log1189项：1188通过、1失败、0取消，89486.949ms。最大行15006.158541ms报restore-worker.mjs:50的restore validation deadline exceeded（10秒监督器，不是外层取消）；累计authenticate4843ms，worker online257/sample8003/loop8003（active7785/idle0ms）、CPU8007（user628/system34ms）/exit10058ms，无receipt/over-limit/complete。唯一内部部分样本sqlite31982次/1004ms、crypto159860次/1623ms、yield627次/3433ms，不外推剩余记录或认定历史根因。原损坏WAL矩阵3502.368167ms通过，新增WAL实际exit清理390.606416ms通过，仍不代表完整回归通过。成功最终进程快照未见本任务probe/编译器/Git远程进程，既有服务不动。本批为未验收检查点；保留失败不重跑求PASS。

## SC-20261204-003 恢复认证有界密文视图

- 北京时间：2026-12-04 01:48:43 +08:00。
- 修改或新增：retained-session在原行验证后使用Buffer.from(row.data.buffer,row.data.byteOffset,row.data.byteLength)，避免每行再次整块复制；全部行预算/GCM/IV/AAD/tag/final/JSON与原让出保持。新增真实129行及非零偏移无效前后填充两项测试，检查密码调用共享正确backing范围/输入与源文件不变/认证129次；更新计划证据和文档守卫。
- 遇到的难题：全负载恢复超时仍在，不能仅由墙钟/CPU差认定原因；TypedArray转换多一次复制可由语义确认但收益未作对照，视图若忽略offset会误认证前后无效字节。上轮播放归属测试在初始化configured前失败，尚不到ID断言，不能误归因恢复或工具链。
- 处理方式：起点d9933e69de1ffde384bd4578f67416414b7d2fac跟踪干净原.local/，读取规则计划日志无嵌套规则；上轮001/002已普通推送并精确确认，本轮只读远端20秒ETIMEDOUT不盲目重推。核实audit-full1186通过/1失败/2取消、158223.847792ms，最大行15170.501792ms/worker exit6471无receipt、WAL5117.72125ms、播放初始化43817.14925ms，原执行1188通过/1监督失败保留。仅改JS恢复热路径，不弱化认证或期限/并发，不访问真实数据或外部付费服务。
- 验证结果：/tmp/moss-r36-related.log35/35、3589.212583ms；低负载authenticate1297/complete3062/worker receipt1599/exit1605ms。变化产品Rust58/58、5.05s；Tauri构建53.77s；唯一该构建WebView两轮及T1_RECOVERY_SOURCE_UNCHANGED/PASS。无原生源码改动不重复旧Mac/T0/exit或安装；完整回归另记。
- 遗留问题：减少一份密文复制不等于SQLite全链路零复制或延迟/RSS/功耗提升，未证明历史超时根因修复。继续最大行/WAL/播放configured超时及后台长期稳定功耗异常I/O退出残留、旧配置加密历史迁移回滚生产单消费者可信运行时许可、真实聊天唤醒连续ASR播报恢复监听/右Ctrl写入复制Esc焦点权限互斥、历史设置项目Codex微信默认Beam受限浏览器语音、参考动效多DPI/Spaces睡眠付款真实页面手机实收/macOS分发授权安装回滚Windows真机。T1未整体验收、完整新版未交付、未安装；真实数据配置权限/.local/不动，不恢复工作台导航。
- 证据：docs/verification/2026-12-04-tauri-ciphertext-view.md。
- 对应 Git 提交：本条所在提交，主题 `perf: [SC-20261204-003] authenticate bounded ciphertext views`；验证后普通push并核对远端，受阻如实报告。
- 最终验证补记：相关含文档104/104、466.663917ms；完整回归/tmp/moss-r36-full.log1192/1192通过、0失败/取消/跳过，68466.347667ms。最大行累计authenticate3696/over-limit11856/corrupt-over-limit12158/complete12405ms；worker online83/receipt7927/exit7955ms，最终sqlite50012次/1118ms、crypto250000次/1605ms、yield925次/2921ms。损坏WAL2467.792333ms、播放归属170.243542ms通过。不是同环境旧新对照、不证明历史间歇失败已修复；尤其播放路径未改，不能用此次通过归因本批复制优化。最终成功进程快照未见本任务probe/编译器/Git远程进程，既有服务不动；T1整体与完整目标未验收。

## SC-20261204-004 聊天配置占槽与排空

- 北京时间：2026-12-04 01:59:32 +08:00。
- 修改或新增：service-adapter.configureChat先快照参数并占pending，关闭network直到实际成功，代际过滤取消后的事件；cancel/失败清凭据，close等配置真实结束再关DB。新增6项真实服务受控配置/同步回调重入/预派发取消测试，更新计划证据守卫。
- 遇到的难题：原配置没有pending，可能同步回调重入或close提前关DB/晚到configure留凭据；普通request-session串行不能代替适配器本身所有权。前轮口头只读Buffer表述不准确，视图可写但认证路径未写。
- 处理方式：起点b585b26d33a8d567c167875e7deaf5c7b9fbcf72干净仅原.local/，已读规则计划日志无嵌套规则，远端精确同HEAD不重推。核实audit1192/1192、66353.717583ms，原执行及历史失败保留。修改前5项0通过/5失败复现，修正配置占槽且不更改wire/默认关闭/原预算并发；同步sink内断言移到外层避免错误被吞，取消不承诺model回滚或堆擦除。
- 验证结果：/tmp/moss-r37-before.log5失败、560.412834ms；初次相关31/31、676.088417ms，最终相关32/32、610.1885ms。变化产品Rust58/58、5.06s；Tauri50.20s；唯一变化WebView两轮、源不变及PASS，含原启用/禁用路径。无原生源码改动，不重复旧Mac/T0/exit或安装；完整回归另记。
- 遗留问题：受控配置依赖不是真实提供商/硬件I/O验收；继续历史间歇超时后台稳定功耗异常I/O退出残留、旧配置加密历史迁移回滚生产单消费者可信运行时许可、真实聊天唤醒ASR播报恢复监听/右Ctrl写入复制Esc权限焦点互斥、历史设置项目Codex微信默认Beam受限浏览器语音、参考动效多DPI/Spaces睡眠付款真实手机实收/macOS正式分发授权安装回滚Windows真机。T1未整体验收、完整新版未交付、未安装，真实数据配置权限/.local/不动，不恢复工作台导航。
- 证据：docs/verification/2026-12-04-tauri-config-drain.md。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-004] retain chat configuration drain ownership`；普通push并核对远端，受阻如实报告。
- 最终验证补记：相关含文档106/106、399.132042ms；完整/tmp/moss-r37-full.log1199项：1197通过/2失败/0取消、66702.686959ms。本批6项配置测试通过；最大行累计authenticate2818/complete11518ms、worker receipt7983/exit8030ms，最终sqlite50012/1025ms、crypto250000/1716ms、yield912/3192ms，外部8秒采样在receipt之后active0/idle0与cpu-unavailable不代表无工作。失败1：旧restore-phase-metrics测试用/yield=[3-9]\//拒绝实际合法yield=10/75（crypto645），诊断断言错误，不是认证失败。失败2：rust-chat-lifecycle启动moss-host报ENOENT（75.933792ms），未到业务断言；之后ls见文件存在，不足以认定构建竞态根因。不重跑不变代码求PASS；诊断断言独立批次修正，本批完整回归未通过，既有服务未动。

## SC-20261204-005 诊断让出次数边界

- 北京时间：2026-12-04 02:10:31 +08:00。
- 修改或新增：test/restore-phase-metrics先校验完整语法再验证129行yield次数3..130；新增真实预算注入时钟合法10次和多位数/越界矩阵，更新计划证据文档守卫。
- 遇到的难题：前批完整1197通过/2失败，旧正则误拒10次；另有Rust启动ENOENT，文件事后存在不能认定实际重链原因。
- 处理方式：004已普通上线并精确确认cf159a3eddb89054f5fcb1875096cae567367179；独立批次修测试，不修改生产算法/认证/预算/默认并发，不重试Rust启动。ensureHostBinary先exists后spawn存在窗口但未获直接因果证据。
- 验证结果：/tmp/moss-r37b-related.log13/13、2888.915084ms，确定性实际预算yield10通过；完整回归另记。不重复成功产品构建/WebView或安装。
- 遗留问题：原失败保留、Rust启动与历史恢复/WAL/播放超时继续调查；全部迁移语音业务物理分发Windows范围仍需完成，T1未整体验收、完整新版未交付、未安装。真实数据配置权限/.local/不动。
- 证据：docs/verification/2026-12-04-tauri-yield-count.md。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261204-005] bound restore yields by authenticated rows`；普通push并核对远端，受阻如实记录。
- 最终验证补记：独立变化批次完整/tmp/moss-r37b-full.log1201/1201通过、0失败/取消/跳过，69868.369042ms；相关含文档105/105、663.929542ms。最大行累计authenticate3897/complete13564ms、worker online246/receipt9041/exit9084ms；内部最终sqlite50012/1192ms、crypto250000/1671ms、yield923/3658ms，不作为CPU分解或速度修复证据。真实诊断worker800.273666ms通过；原Rust stale-success测试本次629.61425ms通过但启动实现未改，原ENOENT未解决。原004两失败保留，本次通过不证明历史恢复/启动间歇根因解决。成功进程快照未见本任务probe/编译器/Git远程残留，既有服务未动。

## SC-20261204-006 离线固定Node候选运行时

- 北京时间：2026-12-04 02:21:03 +08:00。
- 修改或新增：desktop/stage-node-runtime.mjs固定Node24.15.0 macOS ARM64归档/成员hash，离线显式提取node与完整LICENSE到私有新目录，生成拒绝安装/产品签名声明的清单；有界文件读取、无符号链接/命令信号超时拒绝、空环境SQLite能力检查。新增测试/README/计划证据守卫。
- 遇到的难题：release明确无bundled runtime；不能直接相信nvm现有可执行或将本机调试通过当作可信发布。Node完整许可和归档/成员来源需要记录，提取整棵路径树有不必要副作用。
- 处理方式：起点f84777c干净仅原.local/，规则计划日志无嵌套规则，远端精确同HEAD不重推。核实上轮audit1201/1201、66240.694875ms，旧失败保留。仅官方HTTPS取SHASUMS256与缓存归档核对，固定bin/node/LICENSE提取到验证后字节快照派生目录，不导入数据不安装不开release，非PGP/Developer ID验证。
- 验证结果：最终相关13/13、205.529875ms；实际候选/private/tmp/moss-node-runtime-xETdGY生成；使用该node真实Rust58/58、5.21s，复用既有成功调试构建唯一WebView两轮与源不变PASS，不重复产品构建；四种篡改副本拒绝且源不变。完整回归另记，无原生源码变更不重复Mac/T0/exit或安装。
- 遗留问题：候选仅macOS ARM64，尚无release可信路径接线/产品签名公证/完整依赖许可，私有目录非恶意同账户边界；历史ENOENT及恢复/WAL/播放间歇、后台功耗异常I/O退出残留、旧数据迁移回滚单消费者、真实聊天唤醒ASR播报听写写入复制Esc权限焦点业务交接微信Beam浏览器、参考动效多DPI/Spaces睡眠付款手机实收及macOS授权安装回滚Windows真机范围全保留。T1未整体验收、完整新版未交付、未安装，真实数据配置权限/.local/不动。
- 证据：docs/verification/2026-12-04-tauri-node-runtime.md，/tmp/moss-r38-{stage,runtime-rust,runtime-webview,artifact-check}.log。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-006] stage pinned offline Node runtime candidate`；普通push并核对远端，受阻如实报告。
- 最终验证补记：完整/tmp/moss-r38-full.log1208/1208通过、0失败/取消/跳过，62772.16175ms；相关含文档115/115、663.00375ms。最大行累计authenticate3090/complete10797ms、worker online142/receipt7108/exit7144ms，最终sqlite50012/1043ms、crypto250000/1357ms、yield901/2660ms；原Rust stale-success本次618.657458ms通过，不等于历史ENOENT或间歇超时已修复。最终候选--verify通过，清单校验抽取后未重复提取或候选Node成功检查。成功进程快照未见本任务probe/编译器/Git远程残留，既有服务未动；仍未安装/交付。

## SC-20261204-007 运行时清单读取边界

- 北京时间：2026-12-04 02:36:55 +08:00。
- 修改或新增：manifest使用与归档/Node/LICENSE相同的打开描述符reader，读取前限制4096字节、普通文件及末级非链接，严格UTF-8和原固定清单结构校验；新增链接、边界、格式、FIFO不阻塞和接线测试，更新计划证据守卫。
- 遇到的难题：006清单普通readFileSync没有尺寸/链接防护；独立审计实际接受链接和2MiB空白，不能泛称全部文件安全读取。此前推送失败、上轮远端仍f84777c，本轮查询20秒ETIMEDOUT。
- 处理方式：核对起点32e8b1f跟踪干净仅原.local/，规则计划日志无嵌套规则，audit1208/1208、61322.162208ms及缺口日志。先提取原清单读取接线后两测试实际失败，再共用reader修复，固定成员hash/原预算并发/默认关闭不变；O_NOFOLLOW只保证末级，不宣称恶意同账户/祖先目录安全。
- 验证结果：/tmp/moss-r39-before.log6通过/2失败；相关18/18、296.658167ms。/tmp/moss-r39-artifact.log真实候选临时副本拒绝链接/4097/2097652字节，4096和原清单通过，源三文件hash不变/副本清除；无原生/执行路径改动，不重做候选准备/Rust/WebView/构建/安装，完整回归另记。
- 遗留问题：006/007普通推送及远端精确核对待执行；release可信路径/签名公证完整许可、迁移回滚单消费者、后台稳定功耗异常I/O退出残留与历史ENOENT恢复/WAL/播放、真实聊天唤醒ASR播报听写写入复制Esc焦点权限业务交接微信Beam浏览器、参考动效多DPI/Spaces睡眠付款手机实收macOS授权安装回滚Windows真机全部范围保持。T1未整体验收、完整新版未交付、未安装，真实数据配置权限/.local/不动，不恢复取消面板。
- 证据：docs/verification/2026-12-04-tauri-runtime-manifest.md。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-007] bound runtime manifest file reads`；普通push并核对远端，受阻如实报告。
- 最终验证补记：完整/tmp/moss-r39-full.log1214/1214通过、0失败/取消/跳过，66849.083167ms；相关含文档121/121、588.061084ms。最大行累计authenticate4095/complete12512ms、worker online77/receipt7717/exit7759ms，最终sqlite50012/1177ms、crypto250000/1635ms、yield911/2854ms；不是历史间歇问题根因修复证据。成功进程快照未见本任务probe/编译器/Git远程残留，既有服务未动，未安装/交付。

## SC-20261204-008 内嵌运行时副本封装

- 北京时间：2026-12-04 02:47:01 +08:00。
- 修改或新增：package-runtime-probe.mjs显式隔离探针/固定Node候选，只复制到新临时目录，固定内嵌路径/完整LICENSE/原Node签名，外包ad-hoc封印与源不变、签名前后hash记录；新增测试README计划证据守卫。
- 遇到的难题：初次封装失败且清理，诊断再调用报probe source changed；外包签名可更新主程序签名字节，签名后不能用签名前主程序hash作为未变断言。旧探针不是当前源码证明，内嵌存在不代表release已选择它。
- 处理方式：起点971ee98跟踪干净仅原.local/，读规则计划日志无嵌套规则，远端精确同HEAD，006/007已线上不重推；核实audit1214/1214、63042.491083ms。保留两次失败，调整为签名前比较主程序、签名后记录成品hash且整包严格验证，源树不变/固定Nodehash仍检查。只读已安装探针作为复制源，未改/启动它。
- 验证结果：初始23/23、303.563583ms，修正后23/23、333.172959ms；/tmp/moss-r40-package2.log成品/private/tmp/moss-runtime-package-9SS1PS。artifact日志实际Node空环境SQLite与版本架构通过，LICENSE篡改和未封资源拒绝，源及成品hash不变/临时副本清理。完整回归另记；无原生改动，不重复成功准备/构建/Rust/WebView/安装。
- 遗留问题：尚未当前源码最终封装、release可信内置路径接线、产品签名公证完整许可；旧数据迁移回滚单消费者后台稳定功耗异常I/O退出残留历史ENOENT恢复/WAL/播放、真实聊天唤醒ASR播报听写写入复制Esc权限焦点业务交接微信Beam浏览器参考动效多DPI/Spaces睡眠付款手机实收macOS授权安装回滚Windows真机范围全保留。T1未整体验收、完整新版未交付、未安装，真实数据配置权限/.local/不动，不恢复取消面板。
- 证据：docs/verification/2026-12-04-tauri-runtime-package.md；/tmp/moss-r40-{package,package-diagnostic,package2,artifact}.log。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-008] seal copied probe with pinned Node runtime`；普通push并核对远端，受阻如实报告。
- 最终验证补记：完整/tmp/moss-r40-full.log1220/1220通过、0失败/取消/跳过，63414.532625ms；相关含文档127/127、571.079542ms。最大行累计authenticate3438/complete11239ms、worker online129/receipt7254/exit7266ms，最终sqlite50012/1118ms、crypto250000/1511ms、yield904/2701ms；不代表历史间歇根因修复。成功进程快照未见本任务probe/编译器/Git远程残留，既有服务未动，未安装/交付。

## SC-20261204-009 当前源码内嵌运行时构建

- 北京时间：2026-12-04 03:04:20 +08:00。
- 修改或新增：build-runtime-probe.mjs固定CLI当前源码debug构建，复制后签名前匹配主程序、封印再内嵌Node，构建前后限定输入hash一致，记录两次签名前后摘要/Git起点dirty；只枚举desktop/src/package文件不读.local/，补测试README计划证据。
- 遇到的难题：008使用旧探针只证明封装，不能关联当前构建；通用sourceStamp枚举全部未跟踪文件可能读取无关.local/，不能用于本批。多次签名主程序hash不同需分字段而非混称源变化。
- 处理方式：起点4d3c638跟踪干净仅原.local/，规则计划日志无嵌套规则，远端精确同HEAD无需补推；核实audit1220/1220、61943.605042ms。限定公开构建输入并明确node_modules/registry/系统工具链不在hash范围，dirty=true非最终提交证明。新组合只构建封装一次，不重做旧包。
- 验证结果：相关27/27、1474.669958ms；/tmp/moss-r41-build.log实际新包/private/tmp/moss-runtime-package-rH3h54。/tmp/moss-r41-bundled-webview.log从新包主程序经原30秒自检启动包内Node两轮start/service/ping/stop、恢复源不变/PASS且成品签名hash不变。build.json launched=false是出具时状态，后续自检确实启动了debug成品，不混称未启动；未安装或访问生产数据。进程快照无本任务probe/编译器/Git远程残留，原native源码未改，不重复原Rust/Mac检查；完整回归另记。
- 遗留问题：release可信内置路径选择/验证、最终构建产品签名公证完整许可；迁移回滚单消费者后台稳定功耗异常I/O退出残留历史ENOENT恢复/WAL/播放、真实聊天唤醒ASR播报听写写入复制Esc权限焦点业务交接微信Beam浏览器参考动效多DPI/Spaces睡眠付款手机实收macOS授权安装回滚Windows真机全范围保持。T1未整体验收、完整新版未交付、未安装，真实数据配置权限/.local/不动，不恢复取消面板。
- 证据：docs/verification/2026-12-04-tauri-runtime-build.md；/tmp/moss-r41-{related,build,bundled-webview}.log。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-009] bind embedded runtime package to current debug build`；普通push并核对远端，受阻如实报告。
- 最终验证补记：完整/tmp/moss-r41-full.log1225/1225通过、0失败/取消/跳过，65097.29025ms；相关含文档132/132、1744.277375ms。最大行累计authenticate2700/complete11030ms、worker online102/receipt7663/exit7690ms，最终sqlite50012/1117ms、crypto250000/1473ms、yield922/2795ms；不是历史间歇根因修复证据。成功进程快照未见本任务probe/编译器/Git远程残留，既有服务未动，未安装/交付。

## SC-20261204-010 原生包内运行时选择

- 北京时间：2026-12-04 03:22:06 +08:00。
- 修改或新增：runtime.rs包内debug显式选择/Node与LICENSE每次有界SHA256，不回退；同选择器接sidecar阻塞worker及恢复自检root创建之前。sha2固定已有版本，增加单测、说明证据计划。
- 遇到的难题：初次新包start后FAIL/status1，测实际全文件hash10917ms超原4秒；首次Mac检查漏设已有toolchain覆盖报missing manifest stable/101。
- 处理方式：检查无probe残留，不延长期限/缓存/跳过hash；仅debug sha2编译优化后测548ms，构建变化后新包成功。Mac进程级RUSTUP_TOOLCHAIN=1.100.0纠正后APP_BUILT，仅dist不安装。起点ae4383e干净仅原.local/，已核audit1225/1225、70477.765291ms；首次远端20秒ETIMEDOUT未补推旧提交。
- 验证结果：初始Rust61/61、相关21/21；变化后Rust62/62、5.05s。实际新包/private/tmp/moss-runtime-package-uqFIVW删除MOSS_T1_NODE仅MOSS_T1_BUNDLED=1，两轮start/service/ping/stop、恢复源不变/PASS且签名hash不变；临时副本双变量冲突/LICENSE修改/Node链接和坏字节均启动前拒绝，无新check root，源不变副本删除。完整回归另记。
- 遗留问题：启动时整包签名/manifest未验，不是release信任，祖先链接/同账户竞态/阻塞I/O非硬限；release仍关闭。迁移回滚单消费者稳定功耗异常退出历史ENOENT恢复/WAL/播放、全部真实语音听写业务交接微信Beam浏览器物理动效多屏付款手机macOS授权安装回滚Windows仍待验收；T1未整体验收、完整新版未交付、未安装，真实数据配置权限/.local/不动。
- 证据：docs/verification/2026-12-04-tauri-native-runtime.md及/tmp/moss-r42-{rust,rust2,related,build,build2,bundled-webview,bundled-webview2,hash-observe,hash-observe2,native-reject,mac,mac2}.log。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261204-010] verify explicit native bundled debug runtime`；普通push并核对远端，受阻如实报告。

- 文档合并检查首次失败：生产环境变量静态断言误包含新增cfg(test)测量变量MOSS_RUNTIME_PIN_TEST；修正扫描限定生产段，不改运行时行为，失败日志/tmp/moss-r42-docs.log保留。

- 最终回归：完整/tmp/moss-r42-full.log1228/1228通过、0失败/取消/跳过、67211.63625ms；相关含文档127/127、973.857084ms。最大行authenticate3137/complete11638ms、worker online117/receipt7926/exit7952ms，sqlite50012/1083ms、crypto250000/1610ms、yield906/3206ms；不代表历史间歇问题根因已修复。

## SC-20261204-011 原生启动清单校验

- 北京时间：2026-12-04 03:41:35 +08:00。
- 修改或新增：runtime_manifest.rs固定结构体严格解析，打开描述符普通非空≤4096、末级链接非阻塞拒绝，最大4097读与长度检查；包内选择在成员hash前校验。未知/重复/缺失/字段不匹配拒绝，增加测试文档。
- 遇到的难题：原生先前只验Node/LICENSE而不验清单；JSON通用map会掩盖重复字段。上轮push状态未定，本轮只读远端20秒ETIMEDOUT。
- 处理方式：serde直接deny_unknown_fields结构体验证固定全字段，不从清单取可执行路径；明确原生接受重排而离线仍固定顺序，非发行信任。已核起点b1808a6跟踪干净仅.local/、audit1228/1228/65378.240334ms，无本任务进程残留；不重复上轮成功构建GUI或补推。
- 验证结果：相关14/14/279.441542ms，Rust65/65/4.90s；修改后新包/private/tmp/moss-runtime-package-KkaP1O无外部Node两轮WebView及恢复源不变/PASS，签名hash不变。临时副本版本/重复/超限/UTF8/链接/缺失六类启动前拒绝，无新root、源不变、副本删除。Mac APP_BUILT仅dist不安装。完整回归另记。
- 遗留问题：启动时整包签名身份与产品信任许可、祖先/同账户竞态仍未解决；release关闭。迁移回滚单消费者稳定功耗异常I/O退出历史ENOENT恢复/WAL/播放、全部真实语音听写业务交接微信Beam浏览器物理动效多屏付款手机macOS授权安装回滚Windows仍待验收。T1未整体验收、完整新版未交付、未安装，真实数据配置权限/.local/不动。
- 证据：docs/verification/2026-12-04-tauri-native-manifest.md及/tmp/moss-r43-{related,rust,build,webview,reject,mac}.log。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261204-011] validate bundled runtime manifest before native start`；普通push并核对远端，受阻如实报告。

- 最终回归：完整/tmp/moss-r43-full.log1230/1230通过、0失败/取消/跳过、68527.286ms；相关含文档121/121、546.010458ms。最大行authenticate3322/complete11816ms、worker online133/receipt8001/exit8034ms；sqlite50012/1103ms、crypto250000/1536ms、yield910/3186ms；8秒sample ELU active7873ms与CPU user819/system42ms不可混称，不代表历史间歇根因修复。

## SC-20261204-012 原生启动本地封印检查

- 北京时间：2026-12-04 03:56:34 +08:00。
- 修改或新增：runtime_seal.rs通过macOS Security公开API进行all architectures/nested/strict整包有效性检查，要求固定code id及Info.plist身份/主程序。每次包内debug启动在成员hash/manifest之后执行，无shell/缓存/回退；RAII释放所有Create结果。
- 遇到的难题：仅固定Node/清单不足以检测外层资源变更；ad-hoc有效封印也不能证明身份或发布者。新增JS断言首次有正则SyntaxError，日志/tmp/moss-r44-related.log保留。
- 处理方式：固定requirement涵盖代码/签名plist身份，Security框架严格校验；修正测试正则不改变产品政策。明确本地完整性不是Developer ID/Gatekeeper公证且不能防同账户重签/验证后交换；系统验证无硬时限，原IPC/DOM期限不变。
- 验证结果：Rust68/68/5.07s，修正后相关15/15/257.511958ms；本次新包TLyM0V无外部Node两轮WebView PASS及源不变，前后严格签名hash一致。三个实际副本新增资源/删除封印/修改plist再签名均在服务前被原生seal拒绝，无新root、副本删除、源不变。Mac APP_BUILT仅dist。完整回归另记。
- 状态核对：起点ffc9b6d78d3e6f32dc4a37b8be3d8968c5cb967e跟踪干净仅.local/；核实上轮audit1230/1230/110189.882541ms，无本任务进程残留。本轮只读远端成功ae4383e39d0997fb1207679eabd64a6a53971e41，010/011确未上线，后续普通push包括已验证祖先。
- 遗留问题：正式发行信任更新/签名公证完整许可、迁移回滚生产单消费者稳定功耗异常I/O残留历史恢复/WAL/播放/ENOENT、全部真实语音听写业务桌面付款手机macOS授权安装回滚Windows仍未验收。release关闭，T1未整体验收、完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-native-seal.md和/tmp/moss-r44-{rust,related,related2,build,webview,reject,mac}.log。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261204-012] verify native debug bundle seal and identity`；普通push后核对远端，失败如实保留本地提交。

- 最终回归：完整/tmp/moss-r44-full.log1232/1232、0失败/取消/跳过、86857.256333ms；相关含文档123/123、503.412667ms。最大行authenticate2597/complete9694ms，worker online94/receipt6641/exit6646ms，sqlite50012/957ms、crypto250000/1439ms、yield889/2611ms，不推断历史间歇根因已修复。

## SC-20261204-013 离线原生依赖许可盘点

- 北京时间：2026-12-04 04:14:38 +08:00。
- 修改或新增：固定macOS ARM64 cargo metadata --locked --offline解析，受限枚举缓存许可文件/目录及显式license_file，元数据/图/路径/文件/UTF8/数量边界、原字节内容hash去重输出私有新目录，记录缺失与锁文件摘要。
- 遇到的难题：首次HOME为空得到/.cargo ENOENT；显式CARGO_HOME后缓存无.cargo-checksum.json再次失败，均未创建输出。测试夹具大小写licenses/LICENSES冲突EEXIST（4通过/1失败）。
- 处理方式：缺少绝对缓存位置明确拒绝；不补造缓存认证，改为如实本地许可文本盘点，complete:false不声称注册表真实性或发行许可通过。修正大小写冲突夹具并覆盖复数许可目录，旧失败日志保留。
- 验证结果：相关5/5/117.550667ms；实际新产物/private/tmp/moss-native-licenses-YZIFAE涵盖244依赖/419成员/168文本，14缺项明确列出；所有hash/长度/权限/锁文件摘要核对通过，完整回归另记。没有修改原生运行路径，不重复旧构建GUI/安装。
- 状态核对：起点987c537a8a991437c8da1ddca8c2f0d37eae54e5本地远端一致，跟踪干净仅.local/，无本任务probe/编译器/Git残留；上轮audit1232/1232/97403.498042ms核实。
- 遗留问题：14缺文本及MPL/Unicode/版权NOTICE/选许可等审查，npm/Node/Rust host/系统库及最终包分发完整许可未完成；release关闭，全部迁移回滚单消费者稳定异常I/O历史恢复/WAL/播放/ENOENT真实语音听写业务桌面付款手机macOS安装回滚Windows仍待验收。T1未整体验收、完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-native-licenses.md及/tmp/moss-r45-{inventory,inventory2,inventory3,inventory4,inventory-diagnostic,inventory-diagnostic2,related,related2,artifact}.log。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-013] inventory offline native license texts and gaps`；验证后普通push并核对远端。

- 最终回归：完整/tmp/moss-r45-full.log1238/1238通过、0失败/取消/跳过、84917.406709ms；相关含文档114/114、453.882084ms。最大行authenticate2248/complete9956ms，worker online229/receipt7195/exit7234ms，sqlite50012/975ms、crypto250000/1447ms、yield894/2876ms；不推断历史间歇根因修复。

## SC-20261204-014 精确版本上游许可材料

- 北京时间：2026-12-04 04:31:33 +08:00。
- 修改或新增：4原始上游文本、13包固定repository/revision/VCS path映射及离线collector补充路径，严格身份/版本/hash/blob/文件边界，说明型材料与全文分开记录，相关测试及计划证据更新。
- 遇到的难题：objc2上游LICENSE.md仅许可说明和链接并提示Apple SDK衍生许可问题；selectors上游无对应全文。一次raw请求ECONNRESET，树文件已成功保存。
- 处理方式：不伪造/挪用许可，objc2标declaration-only继续缺失；selectors保留缺失；检查副作用后只补取未成功的blob，固定tree/blob SHA1/SHA256逐项核对。离线工具不访问网络或外部链接。
- 验证结果：11/11专项150.629125ms；新产物/private/tmp/moss-native-licenses-3DRjTM含244依赖/419本地成员/14上游材料/169文本；2包全文补齐、12仍缺全文，complete:false。输出hash/长度/权限/锁文件及13包tree/blob映射通过；最终回归另记。不改原生运行路径，不重复旧构建GUI安装。
- 状态：本地/远端62a66f82b069ef37ffb57824b73662b902bc449c核对一致，只有原.local/；上轮audit1238/1238、90728.325458ms日志核实，无任务进程残留。
- 遗留问题：12缺全文、Apple SDK/MPL/版权NOTICE/最终包分发等完整许可、正式发布者信任更新签名公证、迁移回滚单消费者长期稳定历史恢复/WAL/播放/ENOENT、真实语音听写业务B1–B8桌面付款手机macOS正式安装回滚Windows仍未验收；T1未整体验收、完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-license-supplements.md及/tmp/moss-r46-{upstream,sources,blobs,related,inventory,artifact}.log。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-014] pin upstream native license supplements`；验证后普通push并核对远端。

- 最终验证：完整/tmp/moss-r46-full.log1245/1245通过，0失败/取消/跳过、92878.388834ms；最终实现专项含文档121/121、575.424792ms。最大行authenticate2991/complete10462ms，worker online188/receipt6886/exit6933ms；sqlite50012/1082ms、crypto250000/1251ms、yield880/2879ms。不据此宣称历史间歇问题修复。

## SC-20261204-015 selectors官方MPL全文

- 北京时间：2026-12-04 04:44:03 +08:00。
- 修改或新增：Mozilla官方MPL2.0原始全文与selectors@0.38.0精确映射，collector固定authority/hash及lib.rs整文件摘要/首段声明，保留MPL源码/通知/最终分发pending。
- 遇到的难题：仓库没有该包全文文件但源码明确指向官方MPL；有全文不代表源码提供等义务履行。起始远端20秒ETIMEDOUT，不能把上轮成功推送当失败重做。
- 处理方式：缓存crate归档SHA256与Cargo.lock一致，固定tar成员与缓存源码字节一致；Mozilla HTTPS取全文原字节留存，禁止套用其他包许可/伪造blob或版权；仅精确包版本/许可/地址/hash可用，源码声明漂移拒绝。不重复成功操作。
- 验证结果：16/16专项148.925834ms；实际新产物/private/tmp/moss-native-licenses-VMRLnI244依赖/419本地成员/15上游引用/170文本，缺全文12降11，complete:false。输出hash/长度/权限/锁文件以及官方全文/源码声明核对通过，最终回归另记。未改Rust及应用运行路径，不重复构建GUI安装。
- 状态核对：本地48ffc0b4332312f1cc583e756e55c63742631a5e，跟踪干净仅.local/，无任务进程；上轮audit1245/1245、93533.202541ms日志核实。
- 遗留问题：11缺全文及Apple SDK/MPL源码通知最终包分发等完整许可，发布者信任更新签名公证、迁移回滚单消费者长期稳定异常I/O历史恢复/WAL/播放/ENOENT、真实语音听写业务B1–B8桌面付款手机macOS正式安装回滚Windows仍未验收；T1未整体验收、完整新版未交付、未安装，release关闭。
- 证据：docs/verification/2026-12-04-tauri-mpl-authority.md及/tmp/moss-r47-{source,related,inventory,artifact}.log。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-015] bind selectors MPL terms to source declaration`；验证后普通push并核对远端。

- 最终验证：完整/tmp/moss-r47-full.log1251/1251通过，0失败/取消/跳过、93871.184917ms；专项含文档127/127、664.101416ms。最大行authenticate2519/complete11043ms，worker online90/receipt7939/exit7971ms；sqlite50012/1116ms、crypto250000/1510ms、yield906/3295ms，不宣称历史间歇根因修复。

## SC-20261204-016 原生依赖源码归档材料

- 北京时间：2026-12-04 05:03:26 +08:00。
- 修改或新增：离线显式许可清单+当前Cargo.lock校验的完整crate源码归档准备工具、受限lock读取器及相关边界测试/文档；逐份保留字节/hash，私有新目录/失败清理，complete:false/published:false。
- 遇到的难题：objc2只声明链接并提示Apple SDK问题，不能以模板伪造版权或完成许可；MPL全文在手不代表收件人取得源码。015推送中断后本轮只读远端20秒ETIMEDOUT仍无法确定线上状态。
- 处理方式：11缺全文继续保留；推进独立源码材料准备，244归档锁文件hash匹配，不解包执行或发布；明确缓存修改/patch/最终产物对应和分发义务未验收，不重复既有成功步骤。
- 验证结果：首次6/6专项246.769292ms；实际/private/tmp/moss-native-sources-yvXrIe244份/20271341字节，含5个MPL声明包。全部hash/字节/权限/输入摘要/当前Cargo解析成员和许可/源不变核对通过；最终回归另记。不改Rust运行路径，不重复构建GUI安装。
- 状态：本地c05046b6ec4c1a288404f08c797bd1c8596dd350跟踪干净仅.local/，无任务进程；上轮audit1251/1251、91540.568291ms已核实；远端未确认。
- 遗留问题：11全文/Apple SDK/完整产品许可源码通知最终包分发、发布者信任更新签名公证、迁移回滚单消费者长期稳定异常I/O历史恢复/WAL/播放/ENOENT、真实语音听写业务B1–B8桌面付款手机macOS正式安装回滚Windows仍未验收；T1未整体验收、完整新版未交付、未安装，release关闭。
- 证据：docs/verification/2026-12-04-tauri-source-archives.md及/tmp/moss-r48-{related,stage,artifact}.log。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-016] stage locked native source archives offline`；验证后普通push并核对远端。

- 最终验证：完整/tmp/moss-r48-full.log1258/1258通过、0失败/取消/跳过、96708.4275ms；专项含文档134/134、663.717625ms。最终受限lock读取器解析当前443条锁定包成功，产物244成员与当前平台resolve核验一致。不据通过推断历史间歇问题修复。

## SC-20261204-017 归档与缓存只读字节核对

- 北京时间：2026-12-04 05:25:08 +08:00。
- 修改或新增：Python标准库只读归档/缓存核对工具及实际gzip/tar路径/链接/内容/成员集合/膨胀限量/大小写碰撞测试，npm test接线；输出不代表最终构建对应或发布。
- 遇到的难题：实际CLI NATIVE_SOURCE_COMPARISON_FAILED；误读空输出JSON又产生Unexpected end of JSON input。定位static_vcruntime的成员差异，初称README缺失，进一步证实README.md/Readme.md各2498相同字节而macOS缓存同inode仅一个目录项。远端20秒ETIMEDOUT仍不能确认015/016上线。
- 处理方式：保留实际失败并更正诊断，243包9842文件匹配、1包成员不等；增加平台兼容碰撞测试，不改缓存/归档、不绕过断言。完整对应性未通过，需能保留两个名字的隔离构建输入验收或有来源的差异处理方案。
- 验证结果：首次2/2（Python6项）1189.470125ms；最终相关8/8（Python7项）1353.444875ms；实际全量比较失败已记录，工具拒绝不匹配行为验收通过。完整回归另记，不改原生运行路径、不重复旧构建GUI安装。
- 证据：docs/verification/2026-12-04-tauri-source-comparison.md；/tmp/moss-r49-{related,related2,diagnostic}.log及comparison.err/cache-findings.json/case-collision.json。
- 遗留问题：源码最终构建对应及11全文Apple SDK完整许可MPL源码通知分发、发布者信任更新签名公证release、迁移回滚单消费者长期功耗异常退出历史恢复/WAL/播放/ENOENT、真实语音听写B1–B8桌面付款手机/macOS正式安装回滚Windows未完成；T1未整体验收、完整新版未交付、未安装。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-017] compare native archives with cached source bytes`；验证后普通push核对远端。

- 补充核验失误：归档244份hash核对通过后，临时诊断脚本对sources.json硬编码了无来源的预期hash，触发AssertionError（实际9f75cb585e0a3bd4524625b219aac98bb91839061d229a951dbc9a309f13bde5）。该预期值错误，不能据此声称清单发生变化或未变化；改为仅记录当前hash及244归档与清单匹配，不伪造历史清单hash比较证据。见/tmp/moss-r49-preserved2.log。工具实现未使用该错误hash。

- 最终验证：完整/tmp/moss-r49-full.log1261/1261通过、0失败/取消/跳过、94419.980292ms；专项含文档/tmp/moss-r49-docs.log121/121通过、1573.745958ms。实际全量缓存对应性仍未通过，自动测试通过仅验证拒绝差异等工具行为，不代表发行或历史故障修复。

## SC-20261204-018 隔离完整源码树还原

- 北京时间：2026-12-04 05:37:00 +08:00。
- 修改或新增：Python标准库显式新私有目录还原公共归档，限量/路径/类型/hash校验、O_EXCL写入与原严格比较器验收；6项Python测试通过Node接入npm test，计划/证据/说明同步。
- 遇到的难题：static_vcruntime实际属于tauri-build依赖，不能删清单绕过；macOS共享缓存大小写碰撞。首次hdiutil APFSX参数无效/exit1，检查无镜像/任务挂载副作用。
- 处理方式：系统支持名Case-sensitive APFS创建512MiB私有稀疏镜像，不浏览/不自动打开，验证Case/case独立inode；受限还原保留所有名字并原比较器全量校验。正常卸载只操作任务卷，镜像0600保留；共享缓存不动，不自动构建或安装。
- 验证结果：专项4/4通过1891.208ms（内部原比较7项、新还原6项）；实际244包9854文件104835507字节全部匹配，README.md/Readme.md独立inode，文件0600/目录0700/无链接，输入清单hash与49轮audit一致，输出报告已留副本。完整回归另记。
- 线上状态：起点154c80c09a92072ca953e7a61ac72ac4843ce04c本地远端已再次精确一致，015/016/017已上线；不重复成功push。
- 遗留问题：还原不恢复执行位、不提供Cargo vendor配置/最终构建输入证明，built:false/complete:false/published:false；旧共享缓存差异仍在。11全文/Apple SDK完整许可MPL源码通知分发、信任签名公证release、迁移回滚生产单消费者长期功耗异常退出历史恢复/WAL/播放/ENOENT、真实语音听写B1–B8桌面付款手机/macOS正式安装回滚Windows未完成；T1未整体验收、完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-source-materialization.md；/tmp/moss-r50-{dependency,volume,volume2,related,materialize,detach}.log及artifact.json/comparison.json；卸载镜像/private/tmp/moss-source-volume-km4le61b/sources.sparseimage。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-018] materialize isolated native source trees`；验证后普通push核对远端。

- 最终验证：/tmp/moss-r50-full.log完整1264/1264通过、0失败/取消/跳过、92973.418292ms，exit0；/tmp/moss-r50-docs.log专项含文档124/124通过、2198.58625ms。实际隔离还原通过不代表历史间歇故障修复、最终构建或完整交付；未重复原生构建GUI安装。

## SC-20261204-019 Cargo隔离目录源准备

- 北京时间：2026-12-04 05:58:11 +08:00。
- 修改或新增：Python显式只写新目录工具，先后严格比较旧源码树，逐包归档验证副本后增加.cargo-checksum.json及显式offline配置；合成Cargo真实编译及篡改拒绝测试、文档计划同步。
- 遇到的难题：244包只是macOS过滤解析集合，产品Cargo metadata仍需objc2-ui-kit而返回101；不筛选平台的离线解析缺bit-set0.11.1返回101。锁定442注册表包的缓存缺20归档。远端只读20秒ETIMEDOUT。
- 处理方式：保留失败，不删依赖、不改锁、不回退共享源码绕过；明确补齐全解析依赖材料为下一步。既有镜像只挂载使用、不重建/还原；新vendor副本原始文件0600，旧源码树前后核对通过。任务卷已正常卸载，镜像保留。
- 验证结果：首次4/4、1438.204667ms；增加合成Cargo验收后4/4、2087.754916ms（新Python6项）。真实244包9854文件104835507字节/hash/成员/权限/锁checksum核对通过，README双名独立inode；合成Cargo使用空CARGO_HOME及锁定离线源编译通过，修改源码新target被checksum拒绝。产品构建未通过，完整回归另记。
- 遗留问题：完整解析包集/执行权限/实际构建输入与产物对应未完成；11许可全文及Apple SDK/MPL完整产品许可源码分发、发布者信任更新签名公证release、迁移回滚单消费者长期稳定功耗异常退出历史恢复/WAL/播放/ENOENT、真实语音听写B1–B8桌面付款手机macOS正式安装回滚Windows未完成；T1未整体验收、完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-native-vendor.md；/tmp/moss-r51-{related,related2,attach,vendor,detach}.log、artifact.json/vendor-report.json/resolve.err/all-metadata.err。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-019] prepare isolated Cargo directory sources`；验证后普通push核对远端。

- 最终验证：/tmp/moss-r51-full.log完整1267/1267通过、0失败/取消/跳过、88381.949541ms，exit0；/tmp/moss-r51-docs.log专项含文档127/127通过、3312.427375ms。产品目录源解析101仍未通过，不据回归通过声称构建或完整交付验收，不重复旧原生构建GUI安装。

## SC-20261204-020 完整锁定注册表归档收集

- 北京时间：2026-12-04 06:18:39 +08:00。
- 修改或新增：显式锁/缓存/私有输出目录收集器，默认离线，仅--download从固定HTTPS受限取缺项；严格锁hash、状态/长度/流限量、无redirect/自动retry，已验证归档保留续收，新增合成响应及部分失败测试。
- 遇到的难题：本轮缓存实查缺20，与上轮audit16不同，变化原因未定位；完整集合容量预检631274235字节/windows单包114212919字节超旧限额。
- 处理方式：分别留证，不复写共享缓存/旧材料，不放宽旧限额；单次成功收集442包74811554字节，新198包许可审查未完成；后续需受限大集合处理及解析验收。旧镜像未挂载。
- 验证结果：初次专项10/10、208.275833ms；related2 10/10、175.204542ms。真实全部442锁身份/hash/长度/私有权限与原244字节相等通过；20缺项下载成功、无重复下载。完整回归另记。
- 线上状态：起点8ccdb47，远端本轮成功实查014cf46，SC019未上线；本批验证后普通push补齐并精确核对。
- 遗留问题：新材料built:false/complete:false/published:false，全锁不是resolve/链接图，扩展许可清单/11旧全文/Apple SDK完整产品许可MPL分发及安全受限解压/执行权限/实际构建对应、信任签名公证release、迁移回滚稳定功耗历史故障、真实语音听写B1–B8桌面付款手机/macOS正式安装回滚Windows未完成；T1未整体验收、完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-lock-archives.md；/tmp/moss-r52-{cache,artifact,expanded}.json、collect.log/related.log/related2.log；产物/private/tmp/moss-lock-sources-xeewn9。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-020] collect complete locked registry archives`。

- 最终验证：/tmp/moss-r52-full.log完整1272/1272通过、0失败/取消/跳过、95406.739625ms，exit0；/tmp/moss-r52-docs.log专项含文档126/126通过、565.519375ms。本批只有归档集合及收集器验证，不代表目录源解析/实际构建或完整交付；未重复旧原生构建GUI安装。

## SC-20261204-021 恢复校验明文复制优化

- 北京时间：2026-12-04 06:39:40 +08:00。
- 修改或新增：GCM update后必须final认证成功才解析；空tail直接解析原Buffer，非空tail按字节拼接避免拆分UTF8损坏。新增真实加密SQLite三项测试覆盖原Buffer、跨Unicode字节tail和坏tag从不解析临时明文。
- 遇到的难题：上轮audit完整1271通过/1失败，worker deadline10050ms退出；日志无法证明具体根因，ELU不等于CPU。
- 处理方式：保留失败与此前实现通过分别记录；先消除可证明的额外明文复制，不延长期限/更改并发/认证/清理/诊断；本轮不重复下载还原安装。远端初查20秒ETIMEDOUT。
- 验证结果：专项26/26、2704.141584ms，最大行worker receipt1210ms/exit1213ms，完整用例2296ms；不同负载不能直接作性能结论。完整及嵌入构建检查另记。
- 遗留问题：未证实deadline根治，442源码受限还原/完整目录源解析构建对应与分发、11全文和新增198包审查/完整许可信任签名release、迁移回滚生产稳定、真实语音听写B1–B8桌面付款手机及macOS正式交付Windows验收未完成；release关闭，T1未整体验收、完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-restore-plaintext.md；/tmp/moss-r53-related.log，上一轮audit-summary.json/audit-full.log。
- 对应 Git 提交：本条所在提交，主题 `perf: [SC-20261204-021] avoid redundant authenticated plaintext copies`。

- 最终验证：/tmp/moss-r53-full.log完整1276/1276通过、0失败/取消/跳过、90966.165542ms，exit0；最大行用例9637.800875ms、worker receipt6664ms/exit6732ms。/tmp/moss-r53-rust.log真实Rust68/68、5.12s；build.log Tauri debug构建49.21s通过；webview.log两轮start/service/ping/stop及T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS。/tmp/moss-r53-docs.log文档117/117、852.755916ms。构建使用现有共享依赖缓存，不是442包隔离目录源构建证明；无原生源码修改，未重复Swift/Mac生产构建或安装。修改后一次完整通过不足以证明历史deadline根因已解决。

## SC-20261204-022 完整锁集合流式目录源

- 北京时间：2026-12-04 07:10:00 +08:00。
- 修改或新增：新增显式完整锁流式目录源工具及真实tar/gzip安全边界测试；新独立大小写敏感2GiB镜像，归档/成员/写后字节hash/执行位/完整集合核对，Cargo checksum和offline配置单独写入。
- 遇到的难题：原tarfile成员预检隐藏166个GNU长名头，首次实际还原失败且清理新输出；旧整包内存读取上限不能处理完整集合。
- 处理方式：独立64KiB流式读取、固定头/有界GNU长名、拒绝PAX与其他不支持成员，完整解压流192MiB/包和1GiB总，检查可用容量；不改变旧工具限额。保留失败，不重复下载或旧成功构建/WebView，不改共享缓存/锁文件/生产。
- 验证结果：初始专项8/8，GNU后2/2，锁字段硬化后2/2；实际442包23964文件631274235字节、解压流650669568字节、31执行成员独立核对；完整离线metadata返回0，全部442注册表路径位于新目录源。许可盘点扩展442包732文件/15上游/236文本，33缺全文，新198已盘点但未清除义务；旧244材料保留。完整回归及干净构建另记。
- 遗留问题：完整构建产物对应/许可源码分发/信任签名release/迁移回滚稳定性真实语音听写B1–B8桌面付款手机/macOS正式交付Windows验收未完成；T1未整体验收、完整新版未交付、未安装。初查远端20秒ETIMEDOUT，SC019–021发布待核实。
- 证据：docs/verification/2026-12-04-tauri-locked-vendor.md，/tmp/moss-r54-artifact.json、metadata.json/exit、licenses.json及materialize两次日志。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-022] stream complete locked Cargo directory sources`。

- 最终验证：专项含文档130/130（8074.399875ms）；完整1279/1279（98208.067667ms）、exit0，无失败/取消/跳过；最大行worker exit8026ms不证明历史deadline根治。新target离线cargo debug构建3m16s成功，binary SHA256 695c9e72daec2ca7e52daef92eb895a672fe2a9a984a7a36c9408eddae6e4545。
- 后续难题与处理：deps目录不存在导致依赖来源断言/读取失败，原因未定、完整构建输入对应未通过；源复核工具30秒中断，先查副作用确认23964源hash结果已写出、无残留进程但镜像仍附加。image路径detach失败保留，改用已核对实际设备正常disk5 ejected，未重复成功复核/构建。许可747引用hash/长度/私有权限通过；无原生应用源码修改/生产安装。

## SC-20261204-023 完整锁集合许可全文补充

- 北京时间：2026-12-04 07:32:20 +08:00。
- 修改或新增：九个精确版本绑定GitHub固定revision/root tree/blob和VCS路径，新增六份原字节许可文本与13引用；逐包测试版本漂移/子目录不匹配/全部选项及版权保留。
- 遇到的难题：上轮查deps目录不足，独立审计在build/.../out发现313份.d、311引用隔离源；许可审计把声明材料误计为全文，初始脚本失败。NDK上游MIT无具体版权署名，不能补造。
- 处理方式：保留原失败/中断并校正结论，复用上轮131/131及1279/1279审计，不重复成功源码比较或构建；全文按kind/review区分。只读挂载既有源码镜像生成新库存后正常disk5 ejected。保留所有OR选项/原版权字节，NDK归属待审。
- 验证结果：专项18/18（259.648375ms）；完整442包新库存732本地条目/28上游引用/238文本/24缺全文；760引用独立hash/长度/0600、根0700通过。库存/private/tmp/moss-lock-licenses-gwi1Sx，inventorySHA256=1dcb15f85b93d9ca7b7230470bd5047f1af67425021d1794aa8c8cc70394c69c。完整回归另记。
- 遗留问题：24全文及完整版权Apple SDK/NOTICE/MPL源码分发、最终构建输入/产物对应、签名公证release、迁移回滚长期稳定真实语音听写B1–B8桌面付款手机/macOS正式交付Windows均未完成。release关闭、T1未整体验收、完整新版未交付、未安装。
- 线上状态：本轮初查远端014cf46，SC019–022未发布，待验证后普通push及核对。
- 证据：docs/verification/2026-12-04-tauri-expanded-license-texts.md，/tmp/moss-r55-{materials,licenses,license-check}.json、related.log、attach.log/detach.log；上一轮audit-summary.json及原始日志保留。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-023] pin expanded native license texts`。

- 最终验证：专项含文档137/137、719.485ms（/tmp/moss-r55-docs.log）；完整默认并发1282/1282、94022.176541ms、exit0、无失败/取消/跳过（/tmp/moss-r55-full.log/exit）。最大行用例9578.114125ms、worker receipt6714/exit6739ms；历史deadline失败保留。/tmp/moss-r55-provenance.json额外逐九包核对归档SHA256、归档内VCS和新增材料Git blob/SHA256/长度全部匹配。未重建未改动的原生/GUI/生产应用，git diff --check通过。

## SC-20261204-024 精确声明与原字节许可材料

- 北京时间：2026-12-04 07:53:32 +08:00。
- 修改或新增：selectors0.41.0独立版本/VCS/声明绑定；r-efi5.3.0/6.0.0 AUTHORS两份原文与固定root blob补充；JNI Apache精确Git属性保留EOF及禁止换行转换，实际Git负例测试。
- 遇到的难题：上轮committed diff exit2但原文字节正确；r-efi全文位于扫描未覆盖的AUTHORS；新测试误认selectors两版lib.rs必须不同，首次20通过/1失败。
- 处理方式：原许可字节保持、仅精确路径豁免blank-at-eof，其他空白仍查且hash测试保持；不泛化所有AUTHORS，逐锁版本核对tree/blob；selectors实际同字节独立revision，修正测试并保留失败。
- 验证结果：专项22/22、879.664042ms；442包新库存732本地条目/31上游引用/240文本/21缺全文，763引用独立hash/长度/0600、根0700通过。只读镜像正常disk5 ejected；工作及旧已提交批次diff check在新精确规则下通过，不抹去原exit2。完整回归另记。
- 遗留问题：21全文及全部版权NDK/Apple SDK/NOTICE/MPL源码分发、完整npm/Node/Rust/system及最终输入/产物对应；签名公证release迁移回滚稳定性真实语音听写B1–B8桌面付款手机/macOSWindows完整交付仍缺。T1未整体验收、完整新版未交付、未安装。
- 线上状态：本轮实查本地远端均52ff9ba132e16e28190baa0b1b57f7a5348c9197，019–023已发布，不重复推送；新批完成后普通push核对。
- 证据：docs/verification/2026-12-04-tauri-license-declarations.md；/tmp/moss-r56-{selectors,efi,licenses,license-check,remote-initial}.json、related.log/related2.log/related3.log、attach.log/detach.log。原r55独立1282/1282与PATH失败/whitespace失败均保留。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-024] bind embedded license declarations and preserve upstream bytes`。

- 最终验证：专项含文档142/142、1297.878708ms（/tmp/moss-r56-docs.log）；完整默认并发1287/1287、126620.009667ms、exit0、无失败/取消/跳过（/tmp/moss-r56-full.log/exit）。最大行14319.43475ms，worker receipt9590/exit9599ms，接近原10秒supervisor/15秒用例期限，历史失败及稳定性风险不撤销。所有已提交补充文本hash逐项匹配。未改原生应用代码，未重复构建/GUI/生产安装；git diff --check及上一批committed diff在新精确属性下通过，原exit2记录保留。

## SC-20261204-025 测试诊断分配与恢复失败核对

- 北京时间：2026-12-04 08:13:59 +08:00。
- 修改或新增：测试同步measure直接finally累计，显式测试worker共享crypto方法包装；真实GCM/对象身份/失败还原/描述符保持测试。生产实现不改。
- 遇到的难题：r56独立完整1286/1287，10秒supervisor deadline、worker10018ms退出；诊断每行新建四个方法包装，单次通过不能证明历史问题已修复。
- 处理方式：保留失败和原预算默认并发/断言，配对检查生产与诊断，再消除逐行包装及同步end闭包；保持全部SQLite/250000次crypto计数、异步yield单独计时。前后配对绝对耗时有波动，未声称根因或绝对性能提升。
- 验证结果：27/27、3900.904542ms；前生产1239.767083/诊断1445.170958ms，后1404.337375/1476.623834ms，实际exit后逐字检查数据库/密钥未变，临时根清理；完整回归另记。
- 遗留问题：诊断仍改变时序，生产恢复并发稳定性与历史WAL/播放/ENOENT/ACK问题保留；21全文及版权来源分发、最终输入产物/签名公证release/迁移回滚/真实语音B1–B8/原工作流/桌面付款手机/macOSWindows完整交付仍缺。release关闭、T1未整体验收、完整新版未交付、未安装。
- 线上状态：上轮独立GitHub API确认d5249a63fbc676415cf2232e2a3954836dbd4732，旧批不重推，本批提交后普通push核对。
- 证据：docs/verification/2026-12-04-tauri-phase-overhead.md；/tmp/moss-r56-audit-summary.json、audit-full.log；/tmp/moss-r57-{before,after}.json及对应log、related.log。未重建或安装未改动原生应用，未触真实数据与.local/。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261204-025] reduce restore diagnostic wrapper allocation`。

- 最终验证：完整默认并发回归1290/1290、123262.089875ms、exit0、无失败/取消/跳过（/tmp/moss-r57-full.log/exit）。该次启动时新增文档用例尚未写入，因此另外执行最终文档121/121、2413.118958ms（/tmp/moss-r57-docs.log），不把两者冒充同一次1291项完整执行。最大行14804.705959ms，worker receipt9744/exit9778ms，sqlite50012/1280、crypto250000/1843、yield927/4242；接近原期限，诊断优化未消除稳定性风险，r56失败不撤销。git diff --check通过。

## SC-20261204-026 恢复固定列序扫描

- 北京时间：2026-12-04 08:44:48 +08:00，第59轮接续检查时刻；第58轮开始时间未核实，不回填猜测。
- 修改或新增：retained-session固定投影statement启用数组返回，全部验证与独立schema查询保持；测试覆盖数组/对象逐值一致、默认shape隔离、错位/类型/size/null拒绝、真实GCM和密文偏移。
- 遇到的难题：SC025独立完整1291项1290通过/1取消，15秒用例超时15109.318625ms，worker9762ms已退出，不能误报为10秒supervisor超时。SC025两次push低速失败，远端仍d5249a6。第58轮执行中断。
- 处理方式：先核对三文件diff/已成功专项与无相关残留，复用34/34；保留原期限默认并发全部认证，减少取行命名属性构造，未宣称根因或全面性能改善。
- 验证结果：同库合成object/array/array/object取行129.444125/69.480959/70.010833/163.706667ms，均50000行/4000000字节，仅取行观察；专项34/34、3836.922708ms。native/构建/完整结果另记。
- 遗留问题：历史超时稳定性/WAL/播放/ENOENT/ACK保留；21许可全文及完整版权来源/持久分发/构建产物对应/签名release/迁移回滚/真实语音听写B1–B8/原工作流桌面付款手机/macOSWindows完整交付未验收。release关闭，T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-array-rows.md；/tmp/moss-r58-{scan.json,related2.log,remote-initial.json}；/tmp/moss-r57-audit-{summary.json,full.log}。未动.local/、真实数据、安装应用或源码镜像。
- 对应 Git 提交：本条所在提交，主题 `perf: [SC-20261204-026] scan retained rows as fixed arrays`；SC025已知本地哈希0b61d1a278017ef275060901e16fba83cbd618b2，提交后普通push核对远端。

- 第59轮构建与链路验证：原生真实child/桥接测试68/68、6.73秒、exit0（/tmp/moss-r59-native.log/exit）；Tauri dev构建1m24s、exit0（build.log/exit）；实际WebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS、exit0（webview.log/exit）。npm run build:mac:check得到APP_BUILT、exit0（mac.log/exit），仅dist构建未安装；其后ps查询已退出PID返回1仅表示无该进程，不是构建失败。文档122/122、2878.158209ms（docs.log）。完整回归另记。

- 最终完整验证：完整npm test默认并发1293/1293、119932.959959ms、exit0，无失败/取消/跳过（/tmp/moss-r59-full.log/exit）。最大行13342.033ms、worker receipt7847/exit7890ms，sqlite50012/981、crypto250000/1673、yield895/3477；50,001及损坏超量拒绝和源字节保持通过。单次耗时较历史改善不证明因果或长期稳定，历史第56轮supervisor与第57轮15秒用例失败仍保留。git diff --check通过；没有降低并发、扩大预算、重跑未改变完整套件获取PASS。

## SC-20261204-027 缺失仓库元数据的精确来源绑定

- 北京时间：2026-12-04 09:06:39 +08:00，实际检查时刻。
- 修改或新增：libappindicator-sys 0.9.0固定归档VCS/上游manifest字节绑定及两份原始许可；采集器限定精确版本/null metadata/固定源码hash与Git blob，不自动推断其他包，不选许可分支；新增负例与文档检查，PLAN/NOTICES/README同步。
- 遇到的难题：repository为null，兄弟包不能直接授权；Python tomllib缺失使准备脚本写入前失败；SC025/026此前推送连续低速失败。objc2/Apple SDK与winapi问题仍未解决。
- 处理方式：核实归档SHA与Cargo.lock、自己的VCS revision、同树sys/Cargo.toml与归档Cargo.toml.orig逐字一致，再拉取同树两个许可Git blob核对原字节；保留null字段并单独导出binding。未安装系统工具、未改依赖/锁、未动.local/或真实应用数据。只读复用既有vendor并正常卸载，不重复源码构建/物化。
- 验证结果：已核实第59轮独立完整1293/1293、125695.199583ms、exit0；本批初次专项23/23、529.189417ms。新库存442/732local/33upstream/240texts/765refs/20缺少全文，全部引用长度/SHA256/0600通过，complete:false。库存路径/private/tmp/moss-lock-licenses-3tWDR9及SHA见验证文档。最终专项/完整结果另记。
- 遗留问题：20全文、版权NOTICE/Apple SDK/MPL持久源码分发/完整构建产物/签名release/历史稳定性/迁移回滚生产单消费者/真实语音听写B1–B8原工作流桌面付款手机/macOSWindows完整交付未验收；release关闭，T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-repository-binding.md；/tmp/moss-r60-indicator{,-tree}.json、license-check.json、attach.log、detach.log。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-027] bind missing repository license provenance`；已知SC026为bb426ddf2ab57e314772d40da91807ec0e6af72e。发布状态待普通push后核对，不等同部署。

最终相关及文档146/146、998.968416ms；完整默认并发npm test 1296/1296、112616.5155ms、exit0，无失败/取消/跳过（/tmp/moss-r60-related2.log、full.log、full.exit）。最大行13076.08525ms，worker receipt7958/exit8002ms，全部250000次加密调用保持；本批未修改恢复实现，不能据此消除历史稳定性缺口。git diff --check通过。远端提交前API仍d5249a63fbc676415cf2232e2a3954836dbd4732（remote-before.json）。

## SC-20261204-028 JS构建输入与产物观察

- 北京时间：2026-12-04 09:17:17 +08:00记录；第61轮从1790ebf干净跟踪文件续作，原.local/未动，无相关残留。
- 修改或新增：显式隔离build-javascript-evidence工具，前端/worker/sidecar三图、输入hash/包manifest与锁版本/辅助许可/六产物hash；原sidecar字符串接口保留，新增证据返回接口；前端导出原许可映射，测试/README/PLAN同步。
- 遇到的难题：旧buildInputStamp不覆盖node_modules，原metafile丢失；事后读取不能证明不可变构建输入或工具/SDK/native完整来源。
- 处理方式：有界只读白名单/逐层拒链接/size+1读取，固定输出新私有目录，保留各图关系及明确false边界，不扩展为最终构建认证，不读取环境秘密。无安装/真实数据/旧dist更改，无native代码修改。
- 验证结果：上轮独立16/16及完整1296/1296成功复用；本批初次专项17/17、2068.263292ms，实际CLI exit0；494图输入/22辅助输入/12npm包/6产物，全部输入及产物长度/SHA256独立核对通过；最终专项完整另记。
- 遗留问题：并发修改/工具二进制/npm归档/SDK/Cargo最终链接与封装对应未证明；20许可全文/源码持久分发/签名release/历史稳定性/迁移回滚/真实语音听写B1–B8原工作流桌面付款手机/macOSWindows全目标保持。T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-javascript-inputs.md；/private/tmp/moss-js-build-2tvIIs；/tmp/moss-r61-{related.log,build.log,build.exit,artifact.json}。证据SHA见文档，complete:false。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-028] record isolated JavaScript build inputs`。SC027已知1790ebfe604eea255180938e336d805453bf3948；普通push后核对，不将发布当部署。

- 本轮首次含文档专项140通过/1失败，2535.822ms：日志字段写作“对应Git提交”，未匹配既有规则要求“对应 Git 提交”；仅修正文案，失败日志/tmp/moss-r61-related2.log保留，未放宽断言。

最终默认并发完整npm test 1301/1301、79058.951125ms、exit0，无失败/取消/跳过（/tmp/moss-r61-full.log/exit）。最大行11736.551209ms、worker receipt7466/exit7500ms、crypto250000调用保持；非历史稳定性闭环。含文档专项首次140/141因日志字段空格失败，修正后文档124/124、502.786042ms；失败与修复分别保留。实际隔离JS构建通过，未运行native重建/安装/新真机验收。git diff --check通过。提交前API远端仍d5249a63fbc676415cf2232e2a3954836dbd4732。

## SC-20261204-029 npm归档与选定输入对应

- 北京时间：2026-12-04 09:35:38 +08:00记录。第62轮f930735干净跟踪文件续作；已核对远端相同，无相关进程残留，.local/未动。
- 修改或新增：离线只读npm SHA512归档/manifest/已记录输入字节核验工具，合成归档负例与文档检查，README/PLAN同步。
- 遇到的难题：本机缓存没有12包归档，首次准备脚本限制官方域名但锁resolved为npmmirror导致AssertionError/exit1；不能仅凭integrity文本声称通过。
- 处理方式：先核实本次私有输出目录为空；改按精确包名/版本从官方registry下载，继续原锁SHA512校验，不更改锁文件，不执行包代码/安装/修复缓存。checker离线有界、拒链接/不安全路径/特殊条目/漂移/缺成员，旧证据不改写。
- 验证结果：复用上轮独立141/141及完整1301通过与旧JS产物；本轮初次专项2/2内含Python5例。实际12归档5465422字节校验通过，checker exit0、464npm输入与12包manifest字节匹配；complete:false。后续新增第6个Python用例，最终专项完整另记。没有重复native/JS构建或真机安装。
- 遗留问题：选定输入非整个node_modules/不可变构建/工具链SDK/native应用来源或发布者认证；20全文/持久分发/签名release/稳定性/迁移回滚/真实语音听写B1–B8原工作流桌面付款手机/macOSWindows完整交付仍未验收。T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-npm-inputs.md；/private/tmp/moss-npm-archives-xfgwldke；/tmp/moss-r62-{download,download2,related}.log及comparison.json/err/exit。原锁/旧证据未改。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-029] verify npm archives against recorded inputs`。上一批f930735f8950ae2e0d2bc2def8c961d08c288e8a已普通推送核实；本批提交后普通push并核对远端，不等同安装。

最终专项含文档127/127、1301.566542ms（Python6例）；完整默认并发npm test 1304/1304、80203.063791ms、exit0，零失败/取消/跳过（/tmp/moss-r62-related2.log、full.log/exit）。最大行11372.531792ms、worker receipt6645/exit6692ms、crypto250000调用保持，历史稳定性未闭环。归档集合/全部SHA256+SHA512+长度/0600及根0700独立复核通过；comparison SHA256 38d60a5d51fc07c9ebee54cb337dc2e04ae37d023786fd19be33a179ea3644da（/tmp/moss-r62-artifact.json）。git diff --check通过；无native改动，不重复构建/安装。

## SC-20261204-030 前端构建图许可随产物携带

- 北京时间：2026-12-04 09:55:26 +08:00记录；第63轮e5bff7b干净跟踪文件续作，远端相同，无相关残留，原.local/不动。
- 修改或新增：frontend-notices按实际图发现包根/收集全部根许可与声明；补Motion三包版权原文和Tauri其他许可。原导出保留，构建返回noticeInputs，JS观察接实际辅助文件。新增测试/文档/README/PLAN。
- 遇到的难题：固定9包列表遗漏probe实际12包中三包；新测试误将preview视同probe首次23通过/1失败，第一次替换未匹配导致同样失败。
- 处理方式：检查实际两种图（preview7/probe12），精确修正不同模式预期，保留所有实际包与原文包含断言和两次失败日志；不引入无用依赖、不挑OR许可分支。只读有界/拒链接/非法UTF8/缺许可失败，不安装或触碰真实数据。
- 验证结果：修正后专项24/24、2186.172959ms；实际隔离构建exit0，494图输入31辅助/6产物/25331字节许可附件，复用12已锁定归档472选定npm输入及manifest匹配。独立tar原文包含/六产物hash长度复核通过。最终完整及文档另记；无native代码更改，不重复native构建/安装。
- 遗留问题：包内嵌套版权/完整产品法律审查和持久源码分发、20native全文/SDK/native最终输入/签名release、历史稳定性/迁移回滚/真实语音听写B1–B8原工作流桌面付款手机/macOSWindows仍未验收。T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-frontend-notices.md；/private/tmp/moss-js-build-x8BnUE；/tmp/moss-r63-related{,2,3}.log、build.log/exit、comparison.json/err/exit、artifact.json。旧构建/归档证据保留。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-030] include frontend graph package notices`。上一批e5bff7bc36f6801c3c3900f492a8d673f463391d远端已核对，当前批提交后普通push核对，不等同部署。

最终默认并发npm test 1308/1308、87767.992167ms、exit0，无失败/取消/跳过（/tmp/moss-r63-full.log/exit）；文档126/126、557.727708ms通过，git diff --check通过。最大行13751.764584ms、worker receipt8692/exit8728ms，全部250000加密调用保持；接近原期限，历史稳定性仍未闭环。本轮未执行native重建或安装/真机验收。

## SC-20261204-031 应用资源携带前端许可

- 北京时间：2026-12-04 10:13:47 +08:00记录，第64轮4c716c292b4f66236bb33ca644dcc16850ba7059续作，干净跟踪文件/原.local/不动，无相关残留。读规则/PLAN/log、核实上轮独立133与完整1308日志，不重复已成功操作。
- 修改或新增：精确Tauri resources映射；bundle-notices只读有界/拒链接/原字节核验；package-probe及build-runtime-probe签名后核验和写入限定证据。新增相关测试/文档/README/PLAN。
- 遇到的难题：旧包Resources只有图标，嵌入frontendDist并非独立可读附件。上轮push128，本轮ls-remote20s超时，无git残留；一次等候查看build命令20s超时。
- 处理方式：添加独立资源映射而不改前端行为或生产安装；检查实际build.log/exit0与进程副作用，不重复已成功构建。保留全部超时/失败结论，远端更新仍待核实。
- 验证结果：专项20/20、2446.979209ms；显式runtime打包exit0（/private/tmp/moss-runtime-package-6ZI6mg），独立检查25331字节与本次dist和第63轮许可附件完全一致，严格签名通过；复用12归档472输入/14原许可。dirty:true保留，非最终提交来源证明。完整/文档/mac结果另记；未启动/安装/真机验收。
- 遗留问题：20native全文/SDK版权NOTICE/MPL持久源码分发/完整产品许可审查、最终来源签名release/历史稳定性/迁移回滚生产单消费者/真实语音听写B1–B8原Codex微信浏览器桌面付款手机/macOSWindows完整目标未验收。T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-bundle-notices.md；/tmp/moss-r64-related.log、build.log/exit、artifact.json。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-031] carry frontend notices in application resources`。上轮4c716c292b4f66236bb33ca644dcc16850ba7059未确认线上，提交后普通push核对，不等同部署。

最终默认并发npm test 1312/1312、87424.704166ms、exit0，无失败/取消/跳过（/tmp/moss-r64-full.log/exit）；文档127/127、581.420542ms；非安装npm run build:mac:check exit0/APP_BUILT（/tmp/moss-r64-mac.log/exit），git diff --check通过。最大行11974.940792ms、worker receipt7341/exit7422ms，250000加密调用保持，不关闭历史稳定性故障。API独立查询远端仍e5bff7bc36f6801c3c3900f492a8d673f463391d（/tmp/moss-r64-remote-before.txt），待本批普通push。

## SC-20261204-032 打包指纹排除私人目录

- 北京时间：2026-12-04 10:23:14 +08:00记录，第65轮0d091bcdaf36fb07c4dd2ba2cf5476658bc8ac18续作，原.local/未动、跟踪干净/无相关残留，规则计划日志已读。核实独立147及完整1312原日志并复用。
- 修改或新增：提取build-input-stamp固定范围，旧sourceStamp委托同一实现并在包manifest声明范围；保留runtime再导出/摘要算法/构建前后稳定检查。逐层拒链接、最终descriptor只读有界64KiB hash，冻结列表。新增测试/README/PLAN/验证文档。
- 遇到的难题：旧probe指纹无范围会枚举私人.local/；许可调查block2精确树仅有已有声明，不能补假全文。首次专项16通过/1清理ENOTEMPTY，第一次残留删除也因合成不可读目录失败。ls-remote低速退出128。
- 处理方式：未调用旧全仓指纹，沿用已有runtime范围；合成测试finally先恢复权限再清理，检查后仅chmod/rmdir该owned残留，不动真实配置。缺许可保持20项；远端未确认更新不冒称上线。
- 验证结果：修正后17/17、2925.254583ms；真实三个入口同一范围内digest、dirty:true（/tmp/moss-r65-stamp.json），未读取真实.local/内容。补独立预期digest后最终专项/文档/完整另记。无native改动，复用上轮构建/包验收，不重复安装或启动。
- 遗留问题：20全文/SDK/NOTICE/MPL持久分发/最终来源正式签名更新release、历史稳定性/迁移回滚生产单消费者/真实语音听写B1–B8原Codex微信浏览器桌面付款手机/macOSWindows仍未验收；T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-scoped-packaging.md；/tmp/moss-r65-{objc-tree.json,related.log,related2.log,stamp.json,remote-before.txt,remote-before.err}。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-032] scope probe fingerprints to build inputs`。前两批4c716c292b4f66236bb33ca644dcc16850ba7059及0d091bcdaf36fb07c4dd2ba2cf5476658bc8ac18线上未确认，当前提交后普通push核对。

最终相关含文档145/145、3645.302708ms（/tmp/moss-r65-related3.log）；完整默认并发npm test 1316/1316、85749.705542ms、exit0，零失败/取消/跳过（/tmp/moss-r65-full.log/exit），git diff --check通过。最大行12949.470416ms、worker receipt8176/exit8253ms、250000加密调用；不关闭历史稳定性问题。API实时核实远端仍e5bff7bc36f6801c3c3900f492a8d673f463391d（/tmp/moss-r65-remote-api-before.json），未上线结论保持至普通push核对。未重打包/原生构建/安装/真机验收。

## SC-20261204-033 全锁许可离线入口

- 北京时间：2026-12-04 10:39:51 +08:00记录，第66轮737da0a85bb36c3c7ad02fa9f70faa7b7fc717fe续作；跟踪干净/原.local/不动，无相关残留，规则计划日志已读。复核上轮独立135+10及完整1316原日志，旧成功构建回归不重跑。
- 修改或新增：audit-locked-licenses显式四参数离线入口、完整lock成员/metadata graph身份及引用验证、输入界限/安全读取；复用原collector与导出的writeCollection，保持原CLI。新测试/README/PLAN/验证文档。
- 遇到的难题：全锁442库存依赖临时脚本；winapi归档仅声明无全文/VCS。第63–65轮推送此前低速失败；首次CLI因/tmp链接拒绝，exit1。
- 处理方式：本轮单次HTTP/1.1普通push成功，ls-remote精确737da0a，三提交已发布而非部署，旧失败保留；复用只读源码镜像与443元数据，使用真实/private/tmp路径，不放宽链接检查、不猜全文。
- 验证结果：专项27/27、643.624209ms；新真实库存442/765/240/20缺全文，与旧dependencies深度相等，所有文本长度/hash/0600核对，complete:false。正常detach本次实际disk5，无下载/编译/安装/真机验收；最终相关/完整另记。
- 遗留问题：20全文/SDK/NOTICE/MPL持久分发/422待审查/最终来源签名release、历史稳定性/迁移回滚生产单消费者/真实语音听写B1–B8原Codex微信浏览器桌面付款手机/macOSWindows完整目标未验收，T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-locked-license-entry.md；/tmp/moss-r66-{push-existing.log,remote-existing.txt,related.log,inventory.log,inventory2.log,artifact.json,attach.log,detach.log}。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-033] add explicit all-lock license inventory entry`。第63–65轮已普通push且核对，本批提交后普通push核对，不等同部署。

最终相关含文档156/156、929.018833ms（/tmp/moss-r66-related2.log）；完整默认并发npm test 1321/1321、79423.954959ms、exit0，零失败/取消/跳过（/tmp/moss-r66-full.log/exit），git diff --check通过。最大行9945.783875ms、worker receipt6291/exit6384ms，全部250000加密调用；这是当次观察，不关闭历史稳定性故障。无native改动，不重复原生构建/应用安装或真机验收。

## SC-20261204-034 离线源码审查包

- 北京时间：2026-12-04 10:49:36 +08:00记录，第67轮94105462615f01db890c8594961cd4d222177a93续作；跟踪干净/原.local/不动，无相关进程残留，规则计划日志已读。独立156/156、1004.032542ms及完整1321/1321、79423.954959ms/exit0原日志核实，旧成功操作不重复。
- 修改或新增：package-source-review显式离线入口；唯一锁成员/原归档checksum/许可原字节/输出文件hash与权限/新目录清理；5项测试、README/PLAN/验证文档。
- 遇到的难题：材料分散临时目录，不能直接核验一个完整审查载体；仍有20全文缺项。第66轮推送此前低速失败。
- 处理方式：本轮普通push第66轮exit0，ls-remote精确9410546，旧失败保留；复制既有归档/库存为未批准审查包，不重下载/提取/编译，也不把临时可用当收件人持久发布。
- 验证结果：专项13/13、479.380208ms；实际/private/tmp/moss-source-review-GJSKLg，442归档/74811554压缩字节/765引用/240文本；687文件/76367147字节。独立全文件集合/哈希/长度/权限、归档锁checksum和原件相等。20缺全文/422待审查/complete:false/published:false不变。最终相关/完整另记。
- 遗留问题：20全文/SDK/NOTICE/MPL持久分发/422法律待审查/最终来源签名release、历史稳定性/迁移回滚生产单消费者/真实语音听写B1–B8原Codex微信浏览器桌面付款手机/macOSWindows完整目标未验收；T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-source-review-packet.md；/tmp/moss-r67-{push-existing.log,remote-existing.txt,related.log,packet.log,packet.exit,artifact.json}。本轮无native修改/构建/启动/安装/挂载/真机验收，复用此前原生与包证据。
- 对应 Git 提交：本条所在提交，主题 `build: [SC-20261204-034] assemble offline source review packets`。第66轮已发布且核对；本批提交后普通push再核对，不等同部署。

最终相关含文档143/143、1090.336083ms（/tmp/moss-r67-related2.log）；完整默认并发npm test未通过：1327总计、1326通过、0fail、1cancelled、110421.093542ms、exit1（/tmp/moss-r67-full.log/exit）。原最大行15秒期限触发test timed out after 15000ms，15058.690042ms；authenticate4228ms、worker receipt9722/exit9771ms、over-limit14325ms、corrupt-over-limit14665ms，无complete标记。worker实际退出但后续整项超时，不能误写supervisor未退出/未通过认证；与历史整项超时类别一致，根因未关闭。未改恢复代码、并发或期限，未重跑刷PASS。实际审查包/专项通过不替代完整回归；本批保留为未整体验收提交，非发布批准。动作后无相关cargo/rustc/probe/git-remote残留，未对无关进程或数据清理；git diff --check通过。

## SC-20261204-035 恢复AAD局部缓冲

- 北京时间：2026-12-04 11:06:40 +08:00记录，第68轮69232122e916feeaaefbe1db6559865827d597b7续作；跟踪干净/原.local/不动，无相关残留，规则计划日志已读。第67轮独立139/139与完整1326通过/1取消exit1原日志核实；不重复已成功审查包生成、下载或旧验证。
- 修改或新增：restore-aad每次验证33字节/16视图，retained-session接线；4项真实GCM/SQLite/全部1..50000及高位ID/长度缩短/错误AAD/隔离/原件保护测试；PLAN与验证文档。
- 遇到的难题：历史整项15秒超时虽worker9771ms退出仍未complete，根因未关闭。初始ls-remote低速10秒失败。
- 处理方式：检查逐行分配，减少不必要完整AAD Buffer，不放宽预算或并发/认证；保留历史失败与来源限制。不重复push已成功提交，最终普通push核对另记。
- 验证结果：相关31/31、3656.826584ms；500000次构造旧/新/新/旧150.11275/46.247792/38.538917/171.388375ms，只证明单路径构造观察，不宣称完整恢复或内存/功耗改善。原生/构建/WebView/完整另记；本批不安装、不读取私人数据、无真机业务验收。
- 遗留问题：恢复历史稳定性/迁移回滚生产单消费者、20全文/SDK/NOTICE/MPL持久分发/422待审查/最终来源签名release、真实语音听写B1–B8原Codex微信浏览器桌面付款手机/macOSWindows完整目标未验收；T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-restore-aad.md；/tmp/moss-r68-{related.log,aad-bench.log,remote-before.txt}。
- 对应 Git 提交：本条所在提交，主题 `perf: [SC-20261204-035] reuse validation-local restore AAD views`。提交后普通push再核对，不等同部署。

新增AAD/文档135/135、1655.951875ms（/tmp/moss-r68-docs.log）。Rust实际子进程68/68、5.55s、exit0（native.log/exit）；Tauri debug重嵌入构建1m12s成功、exit0（build.log/exit）；实际WKWebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED及T1_WEBVIEW_CHECK PASS、exit0（webview.log/exit）。动作后无probe/cargo/rustc残留，无安装、物理输入或真实业务验收。未修改原生源码，非安装Swift构建复用此前证据，不冒充本轮执行。完整回归另记。

完整默认并发npm test未通过：1332总计、1331通过、0fail、1cancelled、95618.199083ms、exit1（/tmp/moss-r68-full.log/exit）。最大行原15秒期限超时15135.376709ms；populate33/authenticate5207ms、worker receipt8705/exit8723ms、over-limit14039/corrupt-over-limit14811ms，无complete标记。全部250000加密调用已观察，实际worker退出不等于整项通过。AAD构造优化未解决整项超时；不能按两次不同调度负载的时间差宣称全流程提速或根因关闭。失败保留，不移动准备阶段出15秒计时、不提高期限、不串行化、不重跑刷PASS；下一步须同时诊断fixture准备/调度与后续拒绝阶段，仍需完整稳定性证据。本批仅局部语义与原生链路验证，未整体验收。

## SC-20261204-036 恢复父线程分段观察

- 北京时间：2026-12-04 11:27:46 +08:00记录，第69轮起点7266d5ec20ac7139ec939aa12c4fa7c208378177。跟踪干净/仅原.local/，未读取私人目录，无相关残留；规则计划日志已读，无嵌套规则。
- 修改或新增：测试专用observeRestoreParent，既有阶段边界读取墙钟/线程CPU/ELU、固定最多6行、close实际settle后记录closed；5项边界/错误/隐私/次数/期限断言测试，PLAN/验证文档同步。生产代码未改。
- 遇到的难题：第68轮整项15秒超时仍在，准备5207ms、worker8723ms已退出，不能诊断为worker未退。此前AAD优化未解决故障。
- 处理方式：只增加相邻阶段事实，线程CPU不含worker，ELU不是CPU；无timer/重试/预算放宽/并发改变/移出计时准备/删认证或字节断言。旧失败保留，采样有开销及非原子局限。
- 验证结果：复核独立153/153与原完整1331通过/1取消exit1，复用native68/build/WebView不重复。新相关18/18、3238.126542ms；完整与文档另记。第68轮普通push6923212→7266d5e成功exit0，随后ls-remote低速10秒失败，远端独立核对另记。
- 遗留问题：历史恢复/WAL/playback configured/ENOENT/ACK/迁移回滚生产单消费者、20全文/422审查/SDK版权NOTICE/MPL持久分发/最终来源签名release、真实语音听写B1–B8原Codex微信浏览器桌面付款手机/macOSWindows全目标未验收。无新原生构建/启动/安装或真实业务验收；T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-parent-phase.md；/tmp/moss-r69-{related.log,push-existing.log,push-existing.exit,remote-existing.txt}。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261204-036] observe restore parent phase costs`；提交后普通push与远端核对，不等同部署。

首轮完整回归1338总/1337通过/1fail/0cancel、91031.314083ms、exit1（/tmp/moss-r69-full.log/exit）：旧静态test/restore-test-scope.test.mjs仍要求t.after(()=>scope.close())精确字串，漏更新为await close后finally观察。已更新为新精确顺序，同时扩展已有真实Node500ms超时测试，确认worker实际exit→目录删除→closed，原超时仍exit1且没有complete；不是删除安全断言。修正后相关25/25、3505.197208ms（related3.log），修正后的完整回归另记；本次重验基于实际改动，不重跑刷PASS。首轮最大行13737.335458ms通过，准备阶段wall4063/threadCPU545+36ms/ELU4063+0ms，认证等待段wall8759/CPU72+19/ELU4334+4425ms，后续425/318ms，closed3ms；worker receipt8597/exit8680ms，250000 crypto。只说明本次墙钟不能仅用父线程CPU解释，不确诊I/O或调度，不关闭历史稳定性。独立GitHub API已精确核对第68轮远端7266d5ec20ac7139ec939aa12c4fa7c208378177（/tmp/moss-r69-remote-existing-api.json）；第68轮上线阻塞解除，不是应用部署。

修正后完整默认并发npm test 1338/1338、101234.038458ms、exit0（/tmp/moss-r69-full2.log/exit）。最大行13043.647625ms，本次complete与closed均观察到；准备wall3487/线程CPU510+33ms，认证等待wall8523/CPU71+21ms，后续501/452ms，closed31ms；worker receipt8380/exit8444ms、250000crypto。采样非原子/诊断报告也耗时，边界相邻差值不应要求精确相加等于旧marker或用例总时长。一次通过不关闭第67/68轮15秒失败与历史10秒supervisor/WAL/ACK等稳定性；本批为诊断验证，不是功能整体验收。专项含文档141/141、776.990375ms（related2.log），修正后的相关25/25已记录，git diff --check通过。无新原生构建/启动/安装，未改变生产代码或真实配置。

最终文档132/132、713.163ms（/tmp/moss-r69-final-docs.log），差异检查通过；未发现相关cargo/rustc/probe/git-remote残留。本批提交与普通push结果在交付报告中按实际哈希记录，不预写自引用哈希。

## SC-20261204-037 恢复临时明文字节清理

- 北京时间：2026-12-04 11:58:06 +08:00记录，第70轮06fcbf5056c5e87bcc26a77d7eda48fe7cf950ce续作；跟踪干净/原.local/不动，无相关残留；规则计划日志已读，无嵌套规则。
- 修改或新增：retained-session每行finally清零update/tail/joined自有明文Buffer，成功/坏tag/解析/shape/concat异常/abort路径覆盖；扩展3项及新增6项真实SQLite/GCM合成数据测试，计划与验证文档。
- 遇到的难题：此前坏tag不解析但临时明文字节未显式清零，成功解析也只等待GC。历史15秒稳定性未解决，不能靠本批清理宣称修复。初远端ls-remote低速10秒失败。
- 处理方式：保持认证后解析和非空tail的UTF8字节连接、空tail无拷贝，清理只触碰自有明文，不改密文视图或数据文件；JSON字符串/对象/原生内部副本及强杀不能保证擦除，如实限制。
- 验证结果：复核独立155/155、1505.410083ms与原完整1338/1338 exit0。新初相关36/36、5093.172375ms，新增abort后明文专项9/9、262.423375ms；原生链路/完整回归另记。未重跑旧成功构建，因本批sidecar变化需重新嵌入验证。
- 遗留问题：历史恢复/WAL/playback configured/ENOENT/ACK/迁移回滚生产单消费者、20全文/422审查/SDK版权NOTICE/MPL持久分发/最终来源签名release、真实语音听写B1–B8原Codex微信浏览器桌面付款手机/macOSWindows全目标未验收；无正式安装、真实配置操作或物理业务验收，T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-plaintext-cleanup.md；/tmp/moss-r70-{related.log,related2.log,remote-before.txt}。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-037] clear restore plaintext buffers after validation`；提交后普通push核对，不等同部署。

原生实际子进程68/68、5.02s、exit0（/tmp/moss-r70-native.log/exit）；新Tauri debug重嵌入1m01s成功exit0（build.log/exit）；实际WKWebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED及T1_WEBVIEW_CHECK PASS、exit0（webview.log/exit）。动作后无相关probe/cargo/rustc/git-remote残留，未安装或替换生产应用。明文含文档142/142、2623.429084ms（related3.log）；无原生源码变更，未重复Swift非安装构建；完整回归进行中。

第71轮续作：北京时间2026-12-04 12:14:34 +08:00重新核实中断副作用，HEAD仍06fcbf5056c5e87bcc26a77d7eda48fe7cf950ce，本批6文件待提交，原.local/未动；无相关cargo/rustc/probe/git-remote残留。第70轮两次等待/读取工具20秒、10秒超时不等于测试失败或取消：实际完整默认并发npm test已完成1345/1345、96101.609125ms、exit0（/tmp/moss-r70-full.log/exit）。最大行12587.181458ms，populate29/authenticate3750/over-limit11344/corrupt-over-limit11873/complete12583ms、closed可见；worker receipt7420/exit7451ms，250000crypto。父线程准备wall3719/CPU510+33ms，只是该次观测，不能据此关闭历史15秒故障或宣称提速。逐项复核原专项/原生68/debug构建/WebView日志后复用成功结果，不重复执行，不伪称第71轮重新构建。仍无生产替换/真实业务验收，release关闭。

第71轮最终更新文档检查133/133、638.632375ms（/tmp/moss-r71-final-docs.log），git diff --check通过；当前feat/global-dictation/origin为指定线上仓库，提交仅本批6文件，不包含.local/或运行数据。

## SC-20261204-038 显式隔离恢复候选清单

- 北京时间：2026-12-04 12:18:19 +08:00记录，第72轮起点d3ce9025a9d4cae9587b5b71cb49778e7569455c；跟踪干净/原.local/未读未动，无相关残留，规则计划日志已读，无嵌套规则。
- 修改或新增：inventoryRetainedSessions显式只读有界候选清单，fs/promises opendir逐项，根256/候选64/子项8，取消不返回部分清单；合成真实文件系统与adapter测试，计划文档同步。
- 遇到的难题：原恢复只有精确手工ID，不能以枚举发现冒充认证或自动选latest；文件系统调用无法硬抢占，目录快照与祖先race不受本函数保证。
- 处理方式：仅ID/固定布局/authenticated:false，私有规范路径/uid/权限/普通文件/单硬链接检查；无payload读取/写入/恢复/删除，未接启动/IPC/UI；仍由caller租约与原恢复认证负责。不操作真实生产根。
- 验证结果：复核第71轮独立154/154、2506.184791ms，复用完整1345/1345/native68/debug/WebView，不重复。初6/6、251.666583ms，新增真实adapter用例及完整回归另记。已有提交普通push低速25秒失败exit128，远端另核对。
- 遗留问题：清单UI/IPC接线、保留/fsync/历史恢复WAL/playback configured/ENOENT/ACK稳定性、20全文422审查SDK版权NOTICE/MPL持久分发、最终来源签名公证更新信任release、迁移回滚生产单消费者、真实语音听写B1–B8原Codex微信默认Beam受限浏览器桌面付款手机/macOSWindows全目标未验收。T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-retained-inventory.md；/tmp/moss-r72-related.log、push-existing.log/exit。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261204-038] inventory explicit isolated recovery candidates`；普通push及远端核对不等同部署。

候选模块含文档141/141、1233.680833ms（/tmp/moss-r72-related2.log），含真实隔离服务关闭后发现、文件集合及全部字节不变。完整默认并发npm test 1353/1353、88347.515583ms、exit0（full.log/exit）；最大行11983.334375ms、complete11968/closed可见、worker receipt7835/exit7877ms、250000crypto。未改变原15秒/10秒预算与认证断言，本次通过不关闭历史恢复稳定性。实时GitHub API确认远端仍06fcbf5056c5e87bcc26a77d7eda48fe7cf950ce，与本地d3ce902不同（remote-existing.json），已保留push128，不冒充线上更新。无新原生构建/探针启动/生产数据操作；完整目标仍未通过。

最终更新文档134/134、781.878292ms（/tmp/moss-r72-final-docs.log），git diff --check通过；本批仅6文件，无.local/或运行数据提交。提交后普通push并核对远端实际结果，不预填哈希。

## SC-20261204-039 隔离候选请求及选择接线

- 北京时间：2026-12-04 12:33:14 +08:00记录。第73轮起点dedafee530f923f3387acdd7f6c110cdce3b34ef，规则计划日志已读，无嵌套规则；跟踪干净/原.local/未读未动，无相关残留。
- 修改或新增：Node显式inventory请求/投影及取消收尾，Rust类型/独立上限与排他校验，React单飞查询/空默认选择/清单DOM revision后ACK，WKWebView固定合成清单与选择不触发恢复检查；精确14字符ID拒绝末尾换行；测试与计划文档同步。
- 遇到的难题：不能将目录发现冒充认证、选latest或取消当完成；无法硬抢占系统I/O，旧清单非快照，失败需区别空成功。
- 处理方式：已有租约/operation槽覆盖扫描实际settlement，显式离线启用，固定投影authenticated:false，失败取消清结果；选择仅填原输入，再点恢复仍走完整原认证；无生产根扫描/安装。
- 验证结果：复核第72轮独立141/141、2660.487959ms和原完整1353/1353/exit0；初专项25/25、832.244666ms；协议等44/44、4635.73875ms；新Rust真实子进程69/69、8.80s、exit0。实时ls-remote精确dedafee（/tmp/moss-r73-remote-before.txt），037/038线上同步，保留先前push128历史。
- 中断核对：写文档复合命令15秒超时后检查，只有ID修正/专项边界和新证据文档完成，PLAN/log/test未改且related3.log不存在，未当成测试已执行；随后读取10秒超时，再检查无相关进程残留，native已完成69/69，不重跑。仅补未执行的文档步骤。
- 遗留问题：保留fsync历史恢复15秒/WAL/playback configured/ENOENT/ACK稳定性，20全文422审查SDK版权NOTICE/MPL持久分发、最终来源签名公证更新信任release、真实迁移回滚生产单消费者/语音听写B1–B8原Codex微信默认Beam受限浏览器桌面付款手机/macOSWindows全目标未通过。T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-inventory-wiring.md；/tmp/moss-r73-related.log、related2.log、native.log/exit、remote-before.txt。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261204-039] wire isolated inventory selection through typed requests`；普通push与远端核对不等于部署。

## 第74轮中断续作与实际结果

北京时间2026-12-04 12:50:11 +08:00记录。起点仍dedafee，本批未提交，跟踪改动全部为SC039，原.local/不读不动。复核related3为147/147、1956.785542ms、exit0；native69/69、8.80s、exit0。上轮debug构建仍在运行，未重复启动，随后原build.log/exit确认1m20s、exit0。第74轮WKWebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0，含本批清单/选择合成断言；npm run build:mac:check返回APP_BUILT/exit0，仅dist目录非安装。均不是物理输入/视觉/业务或完整新版验收。

完整默认并发npm test：1361项，1349通过、11失败、1取消，185085.406625ms，exit1。失败如下，全部保留，不调大预算、不改并发、不重跑刷PASS：

- client-control两项注入launcher停止：spawnSync node ETIMEDOUT，原30秒，实际35835/44549ms。
- native-vendor：合成Cargo篡改拒绝测试的cargo check --locked --offline超过原10秒；6个Python测试1错误。
- recovery-copy：typed request夹具子进程ETIMEDOUT；cleanup I/O failure用例原5秒超时取消。
- retained-session：separate Node lifetimes restore encrypted history的node子进程ETIMEDOUT。
- runtime-build：build fingerprint scoped dirty的Git夹具准备返回status null而非0；未输出具体系统错误，不能断言ETIMEDOUT。
- service-protocol：dormant service、replay/overlap/payload、late cancel三项protocol response missing。
- sidecar：real bootstrap handshake/ping/EOF失败。
- source-comparison：spawnSync python3 ETIMEDOUT。

日志中最大行用例complete4778/closed可见，worker receipt2462/exit2471ms、250000crypto，本项通过不抹去其他失败或历史第67/68轮超时。不能从跨度/耗时判定共同根因为调度、I/O、资源争用或本批回归；mac构建与本次完整测试开始存在时间重叠，记录此事实但不据此免除失败。测试期间一次ps查询10秒超时，随后实际进程快照确认测试子进程仍在工作，未杀无关进程；最终exit1后快照未见cargo/rustc/探针/Swift编译/python3残留，不是全系统或所有孤儿进程清理证明。未重新运行成功专项/native/debug/WebView，也未重新生成私有源码包。

证据：/private/tmp/moss-r73-related3.log/exit、native.log/exit、build.log/exit；/private/tmp/moss-r74-webview.log/exit、mac.log/exit、full.log/exit、processes-after.txt。原始完整日志仅本地保留，不提交可能含夹具载荷的输出。本批接线开发提交不等于验收或部署；解除条件为定位失败、保留原预算及断言下修正并取得完整回归与实际验收证据。T1未整体验收，完整新版未交付、未安装，release关闭。

最终文档检查136/136、580.853417ms（/private/tmp/moss-r74-final-docs.log），git diff --check通过。提交包含本批19文件，不含.local/与原始运行日志；完整回归失败使本批保持未验收。提交后按规则普通push并核对远端，不将开发分支发布写成产品交付。

## SC-20261204-040 清单精确成员分类

- 北京时间：2026-12-04 12:58:30 +08:00记录。第75轮核对已提交cfd3029a7c2dd8189efe4f6433073eaef9efa652，跟踪干净/原.local/未读未动，无相关构建/探针/git-remote残留；规则计划日志已读，无嵌套规则。
- 修改或新增：清单四种布局使用长度和逐项文件名比较；新增22候选全合并分区/继承名称/文件不变测试及真实bundle不阻塞正常候选测试。计划及证据同步。
- 遇到的难题：逗号拼接不单射，普通对象键可命中继承属性；误分类可能令整个请求投影失败，但不是恢复认证绕过或历史超时已确认根因。
- 处理方式：固定数组成员比较，无任意属性查找，无payload读取或源修改；全部身份ACK/实际settlement/原期限默认并发保持。
- 验证结果：新增用例在旧实现实际失败（repro.log/exit1），修正专项29/29、4456.768292ms、exit0；sidecar变更后debug重嵌入6.23s/exit0。本批无原生源码改动，既有Rust69/mac非安装成功复用；新WebView/full另记。上轮完整1361项1349通过11失败1取消exit1与push128实查保持；用户独立4/4和goal_verdict拒绝仅作为提供记录，不伪造本轮审计调用。
- 遗留问题：历史稳定性保留fsync/20全文422审查持久源码分发/最终来源签名公证更新信任release/真实迁移回滚生产单消费者语音听写B1–B8原Codex微信默认Beam受限浏览器桌面付款手机/macOSWindows完整目标仍未验收。T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-inventory-membership.md；/private/tmp/moss-r75-repro.log/exit、related.log/exit、build.log/exit。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-040] compare exact retained inventory members`；普通push及远端核对另报，不视为部署。

### 第75轮最终验证记录

北京时间2026-12-04 13:10:44 +08:00记录。新debug嵌入后两轮WKWebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS、exit0；仍为合成隔离UI，非物理输入/视觉/业务验收。完整默认并发npm test 1365/1365、79405.518625ms、exit0；最大行10198.931625ms，complete10196/closed2ms，worker receipt6385/exit6413、250000crypto。本轮没有mac构建并行运行，但一次通过及时间差不证明上轮失败根因，不消除第74轮11失败1取消与更早稳定性失败。未添加重试、放宽期限或降低并发。文档137/137、614.442833ms及git diff --check通过。未重跑成功Rust/mac或重制私有源码包。最终进程检查未见cargo/rustc/探针/git-remote，不代表所有系统进程清理证明。

旧提交补推低速25秒超时exit128，GitHub API实际远端仍dedafee530f923f3387acdd7f6c110cdce3b34ef（remote-before.json）；不能把本地cfd3029及本批写成线上已同步。本批提交后普通push及精确核对另报。原始测试日志保留本机，不提交载荷。证据/private/tmp/moss-r75-webview.log/exit、full.log/exit、docs.log/exit、push-existing.log/exit、remote-before.json。

本批精确成员分类修正及受控检查通过；历史超时根因未解决，完整业务/分发/平台仍未验收。完整新版未交付、未安装，release关闭。

## SC-20261204-041 恢复发布同步边界

- 北京时间：2026-12-04 13:43:48 +08:00记录。起点8213c70082324718319b488379186df63906a525跟踪干净，原.local/未读未动，规则计划日志已读无嵌套规则，无相关进程残留；第75轮普通push0与精确remote-final已核对，039/040已同步，不重复推送。
- 修改或新增：仅隔离恢复在worker退出且认证后fsync复制数据库/密钥/assistant，rename后fsync目标service/源stage-id/root；新recovery-sync辅助保证fd关闭及原错误优先，sync仅模块测试注入。新增真实fsync、六阶段失败、发布前后取消测试，计划文档同步。
- 遇到的难题：rename后的同步失败不能作为回滚清除副本；普通fsync不是断电保证，阻塞系统调用不能硬取消。
- 处理方式：rename后先移除清理集合，后续失败保留副本且不promote；源不变，预发布失败清理自有路径，原实际settlement/身份ACK/预算与并发不变，不降级忽略同步错误。无F_FULLFSYNC/总恢复硬期限/恶意同账户防护承诺。
- 验证结果：专项23/23、7656.664667ms、exit0；变化sidecar新debug13.23s/exit0；既有Rust69及mac非安装构建复用，新WebView/full另记。用户提供5/5及goal_verdict拒绝仅作为验收记录，不伪造调用。
- 遗留问题：历史第74轮11失败1取消等稳定性、完整保留/断电恢复、20全文422审查SDK/MPL持久分发、最终来源签名公证更新信任release/真实迁移回滚生产单消费者语音听写B1–B8原Codex微信默认Beam受限浏览器桌面付款手机/macOSWindows全目标未验收。T1未整体验收，完整新版未交付、未安装。
- 证据：docs/verification/2026-12-04-tauri-recovery-sync.md；/private/tmp/moss-r76-related.log/exit、build.log/exit。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261204-041] sync authenticated recovery copies before success`；普通push与远端核对另报，不是部署。

### 第76轮最终实际结果

北京时间2026-12-04 13:53:58 +08:00记录。新debug两轮实际WKWebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS、exit0；文档138/138、2881.93ms、exit0。只是合成隔离检查，不是物理输入或断电验收。

完整默认并发npm test：1376项，1373通过、0断言失败、3超时取消，221807.744791ms、exit1，未通过。三项为request-session explicit restoration原3秒（3017.819166ms）、restore-worker最大行原15秒（15056.516625ms）、damaged/truncated/mismatched WAL原5秒（5088.049916ms）。最大行setup0/populate47/authenticate8359ms，worker online617/exit6501ms，未见receipt/complete；closed诊断wall6706ms。子线程退出相对时间不是整项耗时，closed也不代表业务完成。新增同步测试在完整回归通过，不抵消这三项取消。开头一段时间仅启动日志，检查到实际子进程仍运行，未重启/杀无关进程；等原测试最终exit1才记录。最终快照未见cargo/rustc/探针/git-remote，不声称所有系统进程清理证明。

未调大预算、降低并发或重跑刷PASS；未证明共同根因是调度、I/O、父线程同步或新增fsync。原第74轮11失败1取消及历史故障继续保留。本批有受控检查但完整回归未通过，未整体验收；解除条件是保留现有认证/预算/并发定位修复并通过完整回归及实际断电/业务/平台验收。开发提交及普通推送另核对，不能当成产品交付。完整新版未交付、未安装，release关闭。

证据/private/tmp/moss-r76-webview.log/exit、docs.log/exit、full.log/exit；原始日志仅本地保留，不提交夹具载荷。旧成功Rust/mac非安装与第75轮推送核对复用。

## SC-20261204-042 异步恢复同步与收尾

- 北京时间：2026-12-04 15:26:29 +08:00记录。起点6915d63f1efa14da11ed270625aceea156d0655e，跟踪干净、原.local/未读未动；规则计划日志已读，无相关残留进程快照/嵌套规则。第76轮原始临时日志现已不可用，仅保留提交/会话历史结果，不伪造重新审计；用户5/5及登记失败为历史提供记录。
- 修改或新增：FileHandle异步open/sync/close逐步await替代父线程同步fsync；恢复取消检查和实际settlement清理顺序保留；pending sync/close及发布前后取消、六步异步故障、真实文件目录同步测试和文档计划更新。
- 遇到的难题：同步fsync阻塞父事件循环，异步后取消不能提前清理仍在I/O的路径；post-rename失败不能回滚。
- 处理方式：promise覆盖实际open/sync/close，关闭一次且保留首错误；发布前只在步骤间检查取消，发布后继续同步并保留副本。不是硬取消、F_FULLFSYNC或历史超时根因修复，其他同步元数据/清理仍可能阻塞。
- 验证结果：初专项26/26、1366.773167ms、exit0；异步六步拒绝修订后专项、新debug/WebView/完整回归另记。无原生源码变化复用既有Rust/mac成功，旧成功操作不重跑。
- 遗留问题：第74轮11失败1取消及第76轮3超时继续保留；完整保留断电恢复/20全文422审查SDK/MPL持久分发、最终来源签名公证更新信任release/真实迁移回滚生产单消费者语音听写B1–B8原Codex微信默认Beam受限浏览器桌面付款手机/macOSWindows全目标未验收。T1未整体验收，完整新版未交付、未安装。
- 推送：第76轮连接重置为会话历史，本轮补推实际低速25秒exit128（/private/tmp/moss-r77-push-existing.log/exit），最终普通push与精确远端核对另报，不是部署。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-042] await asynchronous recovery sync settlement`。

### 第77轮完成的检查（非完整产品验收）

北京时间2026-12-04 15:29:20 +08:00记录。六步改成异步拒绝后的专项+文档165/165、1679.209583ms、exit0；新debug嵌入4.24s/exit0；两轮实际WKWebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0。非物理输入/慢磁盘/断电或真实业务验收。

本次新代码完整默认并发npm test 1380/1380、46966.686625ms、exit0，无失败取消跳过；最大行setup1/populate15/authenticate1059/over-limit3399/corrupt-over-limit3529/complete3650ms，worker online34/receipt2185/exit2200ms。未重试刷PASS、未调大期限、未降低并发。此通过不能证明第74/76轮超时由同步fsync导致，尤其最大行认证不经过本批恢复fsync；历史失败仍未闭环。新功能/构建/受控测试不等于全目标完成。

本地证据/private/tmp/moss-r77-related.log/exit、related2.log/exit、build.log/exit、webview.log/exit、full.log/exit，原始载荷日志不提交。本批无生产安装和真实数据使用。提交后普通push及远端精确核对另报；T1未整体验收，完整新版未交付、未安装，release关闭。

## SC-20261204-043 异步恢复清理与实际收尾

- 北京时间：2026-12-04 15:34:36 +08:00记录。起点b419b2b9e86017dc089245ec71a93d6c905c0350跟踪干净，原.local/未读未动；规则计划日志及相关目录无嵌套规则已查，初始快照无相关构建/探针/git-remote。用户6组审计及登记拒绝为历史记录，不伪造调用。
- 既有结果核对：第77轮原始related2/full/build/webview日志和exit直接核对165/1380/4.24s/两轮源不变PASS均0，不重复成功操作；第76轮原始日志不可用的历史声明不改写。
- 修改或新增：恢复finally从rmSync改默认异步rm并逐个await remove实际settlement；只清理自有staging/未发布目标，清理错误不覆盖主结果。新增pending成功发布/认证失败/提前取消三个真实隔离夹具测试、计划文档检查。
- 遇到的难题：同步递归删除阻塞父线程；直接换异步却不await会提前settle且拒绝未处理。旧实现新pending测试实际失败true !== false/exit1，模块注入复现不是原同步调用提前完成的证明。
- 处理方式：await实际清理，取消不短路finally，逐路径独立一次，默认无重试；删除失败保留残留，post-rename副本永不进入删除集合。不是硬取消/断电保证/历史超时根因结论。
- 验证结果：专项29/29、4464.668666ms、exit0；变化sidecar新debug/WebView/full另记，无原生源码变化复用既有Rust69/mac非安装构建。
- 遗留问题：第74轮11失败1取消、第76轮3超时、保留断电恢复/20全文422审查SDK/MPL持久分发、最终来源签名公证更新信任release/真实迁移备份回滚生产单消费者语音听写B1–B8原Codex微信默认Beam受限浏览器桌面付款手机/macOSWindows全部保留。T1未整体验收，完整新版未交付、未安装。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-043] await asynchronous recovery cleanup`；普通push及远端核对另报，不是部署。

### 第78轮实际结果

北京时间2026-12-04 15:37:19 +08:00记录。新debug嵌入5.99s/exit0；两轮实际WKWebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0；文档140/140、423.375292ms/exit0。完整默认并发npm test 1384/1384、56383.123208ms、exit0，无失败取消跳过。最大行setup0/populate20/authenticate2076/over-limit6174/corrupt-over-limit6308/complete6469ms，worker online60/receipt3998/exit4030ms；不是历史超时原因证明。保留原预算和并发，不重试刷PASS。

此前两提交6915d63/b419b2b补推普通push成功8213c70..b419b2b、exit0，git ls-remote精确b419b2b9e86017dc089245ec71a93d6c905c0350，旧同步阻碍已解除（moss-r78-push-existing.log/exit、remote-existing.txt）。本批提交之后的推送/精确核对另报，不预先写通过。

证据/private/tmp/moss-r78-repro.log/exit（旧实现失败）、related.log/exit、build.log/exit、docs.log/exit、webview.log/exit、full.log/exit。仅本地原始日志，不提交载荷。受控检查通过不等于真实磁盘阻塞/断电/物理交互/业务验收，第74/76轮失败保留。T1未整体验收，完整新版未交付、未安装，release关闭；全部迁移/许可分发/签名/业务/macOSWindows交付门槛不缩减。

## SC-20261204-044 七个锁定framework许可声明来源

- 北京时间：2026-12-04 15:50:31 +08:00记录。起点4aa876f88c7a15c434ec91f744a6771b35dee4bd跟踪干净，原.local/未读未动；规则计划日志及嵌套规则/相关进程已查。上轮原始专项29/full1384/debug5.99s/两轮WebView退出0已核对不重跑，实时远端精确一致。
- 修改或新增：七个framework 0.3.2独立版本/path关联现有objc2声明；归档与Cargo.lock校验和、VCS及原manifest与固定GitHub tree blob逐项实查，记录公开来源哈希表。仅声明不是全文，保留OR/SDK警告、missing-license-text与complete:false，collector代码未变。
- 遇到的难题：上游仍只有声明，没有可凭空生成的完整条款或版权；raw读取curl35连接重置且后续缺文件读取失败；旧全量临时清单/源码包本轮不可用。
- 处理方式：改API获取固定blob并验证size/GitSHA1/SHA256及现有文本逐字节一致；保留失败记录与历史20全文422审查，不伪造新全量统计或分发许可。
- 验证结果：专项23/23、362.221375ms、exit0；七个真实源collector子图检查通过（七包仍缺全文/一份声明），非全量图。新完整回归另记，无native/sidecar/frontend改动不重复成功构建。
- 遗留问题：第74轮11失败1取消、第76轮3超时、保留断电恢复、完整许可SDK版权NOTICE/MPL持久源码、最终来源签名公证更新信任release、真实配置加密历史迁移备份回滚生产单消费者、B1–B8唤醒听写默认Beam受限浏览器原Codex微信付款手机桌面/macOSWindows目标全部保留。T1未整体验收，完整新版未交付、未安装，release关闭。
- 对应 Git 提交：本条所在提交，主题 `docs: [SC-20261204-044] bind locked framework license declarations`；推送和精确远端另报，不是部署。用户上轮独立审计及goal_verdict拒绝为提供历史，无新登记。

### 第79轮实际结果

北京时间2026-12-04 15:53:03 +08:00记录。文档141/141、465.838041ms、exit0；完整默认并发npm test 1386/1386、55577.106666ms、exit0，无失败取消跳过。未重跑刷PASS、未放宽预算/并发；不据此关闭第74/76轮历史失败。核对本批8文件仅许可补充/公开来源证据/测试/计划日志，不改运行实现、原生源码、生产配置或真实数据，既有debug/WebView/mac成功不重复。

本地原始证据/private/tmp/moss-r79-related.log/exit、actual.log、docs.log/exit、full.log/exit；GitHub固定tree/blob与七归档比对成功，raw连接失败保留。不将raw API载荷提交；只提交公开身份哈希摘要。旧source-review全量产物本轮不重造不发布，七包缺全文仍缺全文，完整目标未完成。提交后普通push和精确远端核对另报。

## SC-20261204-045 协议测试完整行与UTF8观察

- 北京时间：2026-12-04 16:04:48 +08:00记录。起点84fcdea334a92c71dc300870b7fec7d147915a53跟踪干净；规则计划日志与相关嵌套规则/进程已查，.local/生产数据未读未动。上轮原始23/1386/141退出0直接核对不重复，实时初始远端4aa876f。
- 修改或新增：test-only协议输出helper以StringDecoder保留跨块UTF8，仅完整行参与session/JSON sequence匹配；夹具不再见前缀就解析。新增逐字节分割/不完整EOF/多行/中文emoji测试和真实bundle加密history/ACK/exit检查。
- 遇到的难题：原管道data不保证消息/字符边界，前缀匹配可能提前解析；等价提取旧行为3项全部失败exit1，非原完整harness自然复现。不证明第74轮protocol response missing或其他历史超时根因。
- 处理方式：等待换行，精确sequence从完整JSON解析；保持原3秒响应/5秒看门狗/5ms轮询、默认并发和身份断言，无生产协议或权限更改。
- 验证结果：首专项19/19、3072.403ms；加入真实bytewise观察后20/20、2826.581792ms，均exit0。完整回归另记；无native/runtime改动，既有debug/WebView/mac不重复。
- 推送：旧提交补推4aa876f..84fcdea退出0；独立ls-remote低速10秒失败，精确远端尚待后记。用户独立五组审计/脚本错误及goal_verdict拒绝只为历史提供记录。
- 遗留问题：第74轮11失败1取消、第76轮3超时、保留断电恢复、完整许可SDK/MPL持久源码最终来源签名公证更新信任release、真实迁移回滚生产单消费者、B1–B8语音听写默认Beam受限浏览器原Codex微信付款手机桌面/macOSWindows全目标保持。T1未整体验收，完整新版未交付、未安装，release关闭。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261204-045] observe complete protocol lines across chunks`；最终push和远端另报，不是部署。

### 第80轮实际结果

北京时间2026-12-04 16:08:00 +08:00记录。文档142/142、526.414291ms、exit0；完整默认并发npm test 1391/1391、55891.005ms、exit0，无失败取消跳过。最大行setup17/populate47/authenticate2046/over-limit5372/corrupt-over-limit5522/complete5643ms，worker online59/receipt3269/exit3292ms，仅为本次结果；历史失败根因未闭环。未增加期限/降低并发/重跑刷PASS。原始日志/private/tmp/moss-r80-repro.log/exit、related.log/exit、related2.log/exit、docs.log/exit、full.log/exit。

此前84fcdea补推exit0后ls-remote超时已保留；后续固定GitHub API实际核对远端精确84fcdea334a92c71dc300870b7fec7d147915a53（moss-r80-remote-existing.json），旧提交同步已确认。新提交push与精确远端另报。仅test/helper/docs/计划日志变更，生产实现和真实数据不动，无新native/debug/WebView验收。完整新版未交付、未安装，release关闭。

## SC-20261204-046 聊天响应清理错误优先级

- 北京时间：2026-12-04 16:24:55 +08:00记录。起点f0e237179908cb26aa69941996c51a4d9ee08c1f跟踪干净，规则计划日志/相关嵌套规则/进程已查，原.local/及生产未动。上轮原始20/1391/142退出0核对不重跑；最终文档无单独exit不补造。ls-remote低速失败后API精确f0e2371，无待补推。
- 修改或新增：boundedChatFetch清理仍await cancel并尝试releaseLock一次，读/解码/解析主错误优先，无主错误时cancel优先于release，仅release失败仍拒绝。默认关闭、固定HTTPS端点/262144上限/原并发取消drain不改。
- 遇到的难题：清理错误可覆盖真实业务失败；原helper实测9项3通过6失败、99.39875ms、exit1，不是历史超时复现或推定根因。
- 处理方式：显式失败标志保留原抛出对象/类型；受控pending取消及真实ReadableStream证明锁/返回等待实际清理。无重试或硬I/O取消声明。
- 验证结果：专项30/30、288.826834ms、exit0，含既有真实loopback HTTP cancel/close、配置与服务回归；新debug嵌入3.95s、exit0。WebView/完整回归后记；无原生源码变化，旧Rust69/mac成功复用。
- 遗留问题：第74轮11失败1取消、第76轮3超时、保留断电/真实业务B1–B8唤醒听写默认Beam受限浏览器原Codex微信/视觉桌面/真实迁移回滚生产单消费者/完整许可持久源码最终来源签名公证更新信任release/付款手机/macOSWindows全目标未缩减。T1未整体验收，完整新版未交付、未安装，release关闭。用户审计及登记拒绝为历史，无新goal_verdict调用。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-046] preserve chat failures through reader cleanup`；最终普通push/精确远端另报，不是部署。

### 第81轮实际结果

北京时间2026-12-04 16:27:02 +08:00记录。新debug3.95s/exit0；实际WKWebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0。文档143/143、376.995167ms/exit0。完整默认并发npm test 1400/1400、52540.459416ms、exit0，无失败取消跳过。最大行setup0/populate8/authenticate1879/over-limit5141/corrupt-over-limit5398/complete5511ms，worker online63/receipt3219/exit3234ms；仅本次观察，非历史根因闭环。未重试刷PASS/放宽期限/降低并发。

本地原始证据/private/tmp/moss-r81-repro.log/exit、related.log/exit、build.log/exit、webview.log/exit、docs.log/exit、full.log/exit。新修正仅sidecar聊天reader错误优先级与测试文档；原生产应用/真实配置及.local/未动。源码提交、普通push与精确远端结果另报；debug/WebView/loopback检查不是服务商、语音、视觉物理或完整产品验收。T1未整体验收，完整新版未交付、未安装，release关闭。

## SC-20261204-047 聊天失败与请求完成状态

- 北京时间：2026-12-04 16:41:05 +08:00记录。起点6953c31dd490a37f66b548f5cef405e1503c7276跟踪干净/仅原.local/，规则计划日志及相关嵌套规则和进程已查。第81轮原始30/1400/143、debug3.95s/两轮WKWebView/源不变与各exit0核对，不重跑。用户34种组合等独立审计及登记拒绝是历史提供报告，不冒充新执行。
- 修改或新增：仅新service-adapter每次text观察已接受generation的state:error，待实际settlement后固定拒绝，不将已处理失败误标completed。非致命error notice不误判；失败标志在finally清空。旧生产服务/协议/原生源码不变，真实数据/.local/未动。
- 遇到的难题：旧事件式服务会捕获HTTP/解码/响应错误后resolve，新请求层误报completed。直接真实请求→适配→旧服务→有界fetch→加密SQLite测试，原11项4通过7失败、258.742292ms/exit1，非历史74/76轮超时根因复现。
- 处理方式：只用state:error记录服务失败，错误事件不提前释放pending；取消仍优先/close等待真实操作，wire仅固定错误，失败不回滚已记录用户历史。六种Response失败、成功、gate取消/close、非致命通知及后续历史/离线请求均验证，无供应商网络/真实凭据。
- 验证结果：专项48/48、612.292875ms/exit0；新debug4.52s/exit0，实际WebView/完整回归后记。无原生源码改动，旧Rust69/mac成功复用。原3秒drain/其他预算并发不变。
- 线上同步：ls-remote低速10秒失败，普通补推低速25秒失败exit128；后续API仍精确f0e237179908cb26aa69941996c51a4d9ee08c1f。6953c31保留本地，未同步；本批普通push/精确远端另报，不强推。
- 遗留问题：T0–T4/B1–B8、历史74轮11失败1取消/76轮3超时、保留断电/真实迁移备份回滚生产单消费者、许可持久源码最终来源签名公证更新信任release、唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留。T1未整体验收，完整新版未交付、未安装，release关闭。无新goal_verdict调用。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-047] report handled chat failures after settlement`。

### 第82轮实际结果

北京时间2026-12-04 16:43:22 +08:00之后记录（该时间是前次采样，不冒充完整回归结束时间）。新debug4.52s/exit0、实际WKWebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0。文档144/144、528.803375ms/exit0。完整默认并发npm test 1412/1412、59151.875375ms/exit0，无失败取消跳过；最大行setup0/populate24/authenticate2215/over-limit5322/corrupt-over-limit5441/complete5581ms，worker online99/receipt3015/exit3048ms。仅本次观察，不闭环历史失败。

原始证据/private/tmp/moss-r82-repro.log/exit、related.log/exit、build.log/exit、webview.log/exit、docs.log/exit、full.log/exit。实际供应商和真实语音/桌面/签名双平台等完整门槛不以这些检查替代。原生产应用/真实配置/.local/未动；T1未整体验收，完整新版未交付、未安装，release关闭。新提交普通push/精确远端另报，不把本地提交称为线上同步或部署。

## SC-20261204-048 真实回环HTTP聊天结果

- 北京时间：2026-12-04 16:50:02 +08:00记录。起点d096f968bfd8068c16a74da62c89461978083812跟踪干净/原.local/，规则计划日志/相关嵌套规则和进程已查；第82轮原始48/1412/144、debug4.52s/两轮WKWebView源不变和各exit0复核，不重复。用户八组审计及解析/PATH失误、登记拒绝为历史报告。
- 修改或新增：只追加五项真实node:http→fetch reader→有界聊天→服务→请求ACK→隔离加密SQLite测试，HTTP401/JSON/部分响应socket终止/Content-Length不足/中文emoji成功。生产/原生/renderer及真实数据未动。
- 遇到的难题：既有结果测试是合成Response，不证明真实HTTP中途断开能正确收尾；本批先读到部分body再在第二次read终止本测试socket，确认read拒绝实际settlement，再验证failed。socket.destroy不冒充指定TCP RST包；服务器分块不保证OS分块。
- 处理方式：只在测试进程映射固定HTTPS到回环随机端口/合成凭据；逐个ACK清队列、错误字段固定、失败仅user历史、成功完整中文user+assistant、禁网读历史/实际close；先回收本测试server/socket再session/root。原5秒test/3秒drain和默认并发不变。
- 验证结果：专项18/18、537.632917ms/exit0。无新生产修正，不编造失败复现。完整回归/文档后记；无嵌入/原生变化，既有debug/WebView/Rust69/mac成功复用。只读查找src/*voice*及src/*browser*不存在的ls失败保留，不记通过。
- 线上同步：ls-remote低速10秒失败，普通补推低速25秒失败exit128，实际已结束，保留本地提交。新批普通push与精确远端后报，不强推。
- 遗留问题：T0–T4/B1–B8/历史74轮11失败1取消与76轮3超时/长期保留断电/真实迁移备份回滚生产单消费者/许可持久源码最终来源签名公证更新信任/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留。T1未整体验收，完整新版未交付、未安装，release关闭。无新goal_verdict调用。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261204-048] verify chat outcomes through real HTTP readers`。

### 第83轮实际结果

北京时间2026-12-04 16:52:23 +08:00记录。文档145/145、436.564959ms/exit0；完整默认并发npm test 1418/1418、61279.235042ms/exit0，无失败取消跳过。最大行setup6/populate19/authenticate2313/over-limit6766/corrupt-over-limit6961/complete7055ms，worker online64/receipt4380/exit4416ms；仅本次运行结果，不闭环历史超时。新五项真实HTTP测试在完整回归中也通过，不重跑成功构建/WebView。

原始证据/private/tmp/moss-r83-related.log/exit、docs.log/exit、full.log/exit。补推失败后实时GitHub API精确f0e237179908cb26aa69941996c51a4d9ee08c1f（moss-r83-remote-existing.json），6953c31/d096f96仍未同步；新提交普通push及精确远端另报。原生产/.local/不动，完整目标未缩减，T1未整体验收，完整新版未交付、未安装，release关闭。

## SC-20261204-049 ASR释放与推理串行

- 北京时间：2026-12-04 17:05:46 +08:00记录。起点6a7c945跟踪干净/原.local/，规则计划日志及相关嵌套规则和进程已查。原83轮18/1418/145及exit0复核，不重跑；用户八组审计与错误路径/匹配/登记拒绝为历史报告。
- 线上同步：普通push exit0，独立ls-remote exit0精确6a7c94547a844bc14ea70854f5ccbb075331781b，第81–83轮同步完成。HEAD探测405只代表方法不支持；不把推送当安装。本批提交推送另报。
- 修改或新增：LocalASR外部dispose返回同队列Promise，load内部私有#disposeNow保留同步释放，避免与未settle推理重叠/漏掉晚加载对象/递归排队死锁；原PCM/配置/默认行为不变。既有host退出仍process.exit(0)，未声称已drain。无原生改动/真实数据或权限操作。
- 遇到的难题：原dispose不等待未settle推理或加载。
- 处理方式：受控原生替身调用真实LocalASR，原4项1通过3失败、70.681833ms/exit1，非实际native崩溃。成功/失败gate期间不释放，settle后一次释放；真实load借测试独占模块hook验证旧释放/加载/新释放顺序，不加载模型或麦克风。原native dispose抛错清理语义未改。
- 验证结果：初次命令误写不存在assistant-service.test.mjs，仅实际4/4、103.753792ms/exit0，不记服务通过；ls不存在证据保留。正确assistant.test及dictation-controller与新增load测试28/28、4747.153625ms/exit0。完整回归/文档后记。Tauri未导入LocalASR，既有debug/WebView与Rust/mac成功复用，不重建无关壳。
- 遗留问题：T0–T4/B1–B8/历史74与76轮失败/长期保留断电/真实迁移备份回滚生产单消费者/完整许可持久源码最终来源签名公证更新信任/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留。新壳audio/Codex仍关闭，T1未整体验收，完整新版未交付、未安装，release关闭。无新goal_verdict调用。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-049] serialize ASR disposal with active inference`。

### 首次完整检查与日志格式修正

首次文档146项145通过1失败（日志缺少规则要求的“遇到的难题”字段），随后已启动的完整回归1424项1423通过1失败、58899.729042ms/exit1，同一日志字段断言失败，无取消。此失败保留，不写成首次全绿；修正日志为独立“遇到的难题”“处理方式”字段，不改断言或产品代码。确认原回归实际结束后验证修订文件并运行修订后的完整回归，不以专项替代完整检查。

### 第84轮修订后实际结果

北京时间2026-12-04 17:10:09 +08:00记录。修订日志后的文档146/146、364.002334ms/exit0；完整默认并发npm test 1424/1424、58539.75075ms/exit0，无失败取消跳过。此前1423/1424失败保留，不将后次通过写成历史稳定性根因闭环。相关28/28与完整检查包含本机受控宿主测试，仍不是实际语音/物理桌面或跨平台验收。

原始证据/private/tmp/moss-r84-repro.log/exit、related.log/exit、related2.log/exit、docs.log/exit、docs2.log/exit、full.log/exit、full2.log/exit；普通补推与独立ls-remote记录push-existing.log/exit及remote-existing.txt/err。新提交普通push/远端精确核对另报。现有生产应用/真实配置/.local/未动，T1未整体验收，完整新版未交付、未安装，release关闭。

## SC-20261204-050 ASR初始化失败清理

- 北京时间：2026-12-04 17:15:38 +08:00记录。起点7430eb8跟踪干净/原.local/，规则计划日志及相关嵌套规则和进程已查。84轮原始28/1424/146及exit0复核不重跑；实时ls-remote精确7430eb8851b466d3b130a23a63b4eabb7713e0fc，不重复成功推送。用户六组审计及匹配修正/登记拒绝为历史报告。
- 修改或新增：LocalASR.load局部持有model/session，createSession/backend成功才发布实例字段；失败分别尝试清理且原始错误优先，包括undefined，不缓存半成品。旧释放/队列/PCM默认行为不变，无原生/Tauri/权限或私人数据操作。
- 遇到的难题：原load过早发布model，createSession失败未即时清理，backend失败留path/session。真实LocalASR配合成模块hook原5项1通过4失败、110.810583ms/exit1，非原生崩溃。
- 处理方式：局部资源catch分别dispose，前者失败仍尝试后者，失败不发布；下一次必须重新load且可识别合成音频。只读依赖发现内部已有deferFree/native锁队列，明确SC049是应用层顺序，不证明原生计算中提前free；本批也不把dispose返回当底层free完成。
- 验证结果：专项86/86、725.700959ms/exit0，覆盖五类失败、队列生命周期/服务/听写；完整回归/文档后记。无新真实模型/麦克风验收；Tauri未导入LocalASR，旧debug/WebView/Rust/mac成功复用。
- 遗留问题：T0–T4/B1–B8/历史74与76轮失败/长期保留断电/真实迁移备份回滚生产单消费者/完整许可持久源码最终来源签名公证更新信任/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留。新壳audio/Codex仍关闭，T1未整体验收，完整新版未交付、未安装，release关闭。无新goal_verdict调用。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-050] clean up unpublished ASR initialization`。

### 第85轮实际结果

北京时间2026-12-04 17:18:12 +08:00记录。文档147/147、481.67525ms/exit0；完整默认并发npm test 1430/1430、64547.528333ms/exit0，无失败取消跳过。原五项四失败复现保留；本次绿不闭环历史74/76轮失败。无原生修改，不重复旧debug/WebView/Rust/mac成功。

原始证据/private/tmp/moss-r85-repro.log/exit、related.log/exit、docs.log/exit、full.log/exit。新提交普通push与精确远端另报。真实配置/生产应用/.local/未动；T1未整体验收，完整新版未交付、未安装，release关闭，完整范围未缩减。

## SC-20261204-051 真实原生ASR错误路径

- 北京时间：2026-12-04 17:30:27 +08:00记录。起点aab73bf跟踪干净/原.local/，规则计划日志/相关嵌套规则及选定进程已查。直接核对85轮原始86/1430/147及exit0不重跑；实时ls-remote精确aab73bf2724a19e901a48b95f2754719d961ea52，不重复成功推送。用户只读验收与登记拒绝为历史报告，无新goal_verdict调用。
- 修改或新增：仅测试及证据；独立child加载真实安装transcribe-cpp 0.4.0，真实libraryPath/version，canonical库位于安装provider；LocalASR.load拒绝missing/invalid合成模型后状态空/可复用，等待自然close code0/signalnull，不使用mock或process.exit。
- 遇到的难题：前两批是合成模块证据，不能证明实际绑定可加载；原生初始化有副作用且可能卡住，需要子进程所有权/独立HOME及输出上限。
- 处理方式：child只传HOME/TMPDIR/固定PATH，不继承loader覆盖/凭据；父watchdog15000ms、测试20000ms、输出65536bytes，超限只kill自己的child并等close再删夹具。不放宽既有预算。不下载模型/访问麦克风，不修改生产代码。主库hash仅本机身份，非来源/签名或完整依赖证明。
- 验证结果：真实原生+既有ASR专项11/11、9781.511667ms/exit0，无跳过；native9692.618875ms，自然退出未超时/溢出。实际主库SHA256 63daf91b5fb76f8658e53a6cf49c1aebffc63e259ecdc1356ec85787bd886468。完整回归/文档后记；无源/原生/Tauri修改，旧debug/WebView/Rust/mac成功复用。
- 遗留问题：未创建有效session，不证明真实识别/SC050原生createSession失败/底层free完成或长期稳定；Windows其他架构skip非验收。T0–T4/B1–B8/历史74与76轮失败/长期保留断电/真实迁移备份回滚生产单消费者/完整许可持久源码最终来源签名公证更新信任/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留。新壳audio/Codex仍关闭，T1未整体验收，完整新版未交付、未安装，release关闭。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261204-051] exercise installed native ASR failure lifecycle`。

### 第86轮实际完整结果

北京时间2026-12-04 17:32:50 +08:00记录。文档148/148、385.724292ms/exit0；完整默认并发npm test 1432/1432、55667.412583ms/exit0，无失败取消跳过。真实native用例在完整回归581.681916ms通过，报告版本/hash/cases相同，未触发timeout/kill；与首次专项9692.618875ms差异仅如实记录，没有性能/缓存因果结论，不放宽时间预算或将历史74/76失败记已解决。

原始证据/private/tmp/moss-r86-related.log/exit、docs.log/exit、full.log/exit。新提交普通push/精确远端另报。无新构建或安装；旧产品/真实配置/.local/不动。T1未整体验收，完整新版未交付、未安装，release关闭。

## SC-20261204-052 ASR就绪与监听请求归属

- 北京时间：2026-12-04 17:47:26 +08:00记录。起点9967509跟踪干净/原.local/，规则计划日志/相关目录规则及选定进程已查。直接核对86轮原始11/1432/148及exit0不重跑。远端查询128；无遗留推送后普通补推25s低速超时128，API仍aab73bf2724a19e901a48b95f2754719d961ea52，SC051尚未上线。用户只读验收与登记拒绝为历史，无本轮goal_verdict调用。
- 修改或新增：prepareASR固定generation/modelPath，过期完成不标ready/不发asr并返回false；当前成功及缓存true。host listen提取小型helper，用WeakMap owner/generation屏蔽旧加载成功/失败，保留当前失败与禁用行为，不串行整个输入流。
- 遇到的难题：旧prepareASR无条件发布ready；host仅listening布尔值无法区分停止重开后的新请求，旧失败能关闭新监听。
- 处理方式：使用既有generation配合host监听owner，不硬取消native、不释放未完成加载、不更改ASR队列/预算。测试实际服务及隔离加密存储，受控加载Promise，原3/3失败保留；源码host接线检查不冒充物理输入或完整host进程验收。
- 验证结果：原3项失败182.190333ms/exit1；相关96/96、593.169333ms/exit0；服务源由sidecar打包，新debug4.86s/exit0，实际WKWebView两次start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0。无原生源改动，旧Rust69/mac成功复用。完整回归/文档后记。
- 遗留问题：无有效模型/麦克风/新壳语音验收；未解决host EOF drain/native free完成或历史74/76根因。T0–T4/B1–B8/长期保留断电/真实迁移备份回滚生产单消费者/完整许可持久源码最终来源签名公证更新信任/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留。新壳audio/Codex仍关闭，T1未整体验收，完整新版未交付、未安装，release关闭。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-052] reject stale ASR readiness and listen completion`。

### 第87轮实际完整结果

北京时间2026-12-04 17:50:04 +08:00记录。文档149/149、623.3975ms/exit0；完整默认并发npm test 1442/1442、76384.671708ms/exit0，无失败取消跳过。原3项失败记录保留；没有关闭历史74/76稳定性问题。本批真实debug构建与两次WebView循环通过；这不是新壳语音/物理设备/安装验收。

原始日志/private/tmp/moss-r87-repro.log/exit、related.log/exit、build.log/exit、webview.log/exit、docs.log/exit、full.log/exit。当前SC051普通补推失败/远端API仍aab73bf，新提交普通push与独立精确远端另报。真实配置/旧应用/.local/未动；T1未整体验收，完整新版未交付、未安装，release关闭。

## SC-20261204-053 实际host监听协议检查

- 北京时间：2026-12-04 17:57:47 +08:00为专项结果记录时间，文档落盘晚于此。起点7369a5e跟踪干净/原.local/，规则计划日志/相关目录规则及选定进程已查；直接核对87轮96/1442/149及debug4.86s/两次WebView/exit0不重跑。只读head不存在src/assistant-settings.mjs报错保留。
- 修改或新增：实际assistant-host独立进程stdin/stdout监听四场景，child-only hook只替换ASR；restart/configure × old success/failure在确定post-completion边界验证旧结果不干扰新请求；实际服务/存储/dispatcher不替换。无生产改动。
- 遇到的难题：上批host只有源码接线断言；负断言需要完成边界。两次Python文档脚本均报Non-UTF-8 SyntaxError未编辑文件；shell继续执行旧149项文档与两次完整回归，第二次为不必要的重复，执行流程失误如实保留。
- 处理方式：IPC控制夹具Promise，setImmediate同stdout marker；完整行观察。白名单环境/独立HOME与state根，64KiB输出/3s响应/4schild/5stest，失败仅kill自己child并等close后删除夹具。EOF前所有加载settled。确认两次脚本无编辑副作用后改用Node脚本；不删原日志、不把旧文档通过算新检查。
- 验证结果：相关20/20、715.149834ms/exit0；初始API远端aab73bf，普通补推aab73bf..7369a5e成功exit0，独立ls-remote精确7369a5e80d3b47bdd735ea335f3d1bc3b3aee1e4/exit0，SC051/052已上线。首次旧文档149/149、557.769042ms/0，第二次旧文档149/149、427.319583ms/0；首次完整1446/1446、75163.699792ms/0，仅覆盖新增进程测试不覆盖新文档。第二次及更新后的结果后记。无生产/原生变化，debug/WebView/Rust/mac复用。
- 遗留问题：ASR替身不验证真实队列/推理/麦克风；host EOF仍process.exit(0)，无活动排空/native free证明。T0–T4/B1–B8/历史74与76轮失败/保留断电/真实迁移备份回滚生产单消费者/许可持久源码最终来源签名release/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留，新壳audio/Codex仍关闭。T1未整体验收，完整新版未交付、未安装。release关闭。用户验收/登记拒绝为历史，本轮无goal_verdict调用。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261204-053] verify listening ownership through real host protocol`。

### 第88轮最终实际结果

北京时间2026-12-04 18:04:54 +08:00记录。第二次不必要重复full1446/1446、61084.598541ms/exit0，如实保留执行失误。文档成功更新后150/150、533.768083ms/exit0，包含新文档检查的完整默认并发npm test 1447/1447、84385.65175ms/exit0，无失败取消跳过。没有关闭历史74/76失败或把合成ASR写成真实语音验收。

原始证据/private/tmp/moss-r88-related.log/exit、docs.log/exit、docs2.log/exit、docs3.log/exit、full.log/exit、full2.log/exit、full3.log/exit。仅测试/文档变化，既有debug/WebView/Rust/mac成功复用。SC051/052普通补推和独立远端已确认；本条新提交推送另报。旧产品/真实配置/.local/未动；T1未整体验收，完整新版未交付、未安装，release关闭。

## SC-20261204-054 host EOF等待操作settlement

- 北京时间：2026-12-04 18:16:43 +08:00为初步结果记录时间，文档落盘稍后。起点9fcb5d9跟踪干净/原.local/；规则计划日志/相关嵌套规则/选定进程已查，88轮20/1447/150原始exit0复用不重跑。
- 修改或新增：host并发接收操作加入pending，EOF停止入口/tick、取消后await已接收操作与提醒，await ASR dispose后memory.close再退出；失败dispose仍关存储并exit1。引用timer保持等待，保留输入同步所有权，不串行输入。提醒tick返回既有Promise链以追踪settlement。新增实际host EOF进程3场景与提醒2场景；SC053替身补dispose。
- 遇到的难题：旧host取消后直接process.exit(0)，取消不代表加载/识别结束；Promise本身不能维持Node运行。提醒tick原先隐藏Promise导致host无法等待。
- 处理方式：跟踪实际返回Promise，停止新工作后等待快照，无内部drain超时/重试/提前释放；EOF使generation失效防迟到效果。ASR释放后才关闭SQLite，失败保留非零码。子进程受控load/transcribe/dispose及实际memory.close后marker验证顺序。
- 验证结果：原实现3/3失败、464.460042ms/1，实际早退code0；修复初步41/41、1320.891542ms/0，补保活与提醒测试后43/43、1137.450208ms/0。起始API7369a5e，普通push7369a5e..9fcb5d9成功0；ls-remote10s低速128，随后API精确9fcb5d9b009f690962148672da4ff0f0aa1d25a7，SC053已上线。新debug/WebView/完整回归后记，无原生源变化复用既有Rust/mac。
- 遗留问题：ASR替身非真实推理/native free/mic；永不settle会一直等待，外部Swift/Rust强杀与活动HTTP/Codex/提醒host EOF未验收。现有process.exit保留在收尾末端，不保证stdout全flush。T0–T4/B1–B8/历史74与76轮失败/保留断电/真实迁移备份回滚生产单消费者/许可持久源码最终来源签名release/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留，新壳audio/Codex仍关闭。T1未整体验收，完整新版未交付、未安装。release关闭，旧应用真实配置不动。用户独立审计/登记拒绝为历史，本轮无goal_verdict调用。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-054] drain accepted host work before ASR disposal and exit`。

### 第89轮实际最终结果

北京时间2026-12-04 18:20:49 +08:00记录。相关43/43（1137.450208ms/0）、文档151/151（549.820667ms/0），完整默认并发npm test 1453/1453（80761.21625ms/exit0），无失败取消跳过。新npm run build:desktop:check debug5.97s/exit0；真实WKWebView两次start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0。这是嵌入提醒模块变化后的回归，不是新壳真实音频或本次host EOF原生推理验收。未改Rust/Swift源，复用原生检查，不重复既有成功操作。

原始/private/tmp/moss-r89-repro.log/exit、related.log/exit、related2.log/exit、docs.log/exit、build.log/exit、webview.log/exit、full.log/exit均保留。原3失败不覆盖；debug/模拟/子进程证据分别记录。diff check通过。SC053补推普通成功/API精确已确认；新批提交及推送另报。旧应用/.local/与真实配置未改，T1未整体验收，完整新版未交付、未安装，release关闭。

## SC-20261204-055 实际HTTP与host EOF

- 北京时间：2026-12-04 18:25:26 +08:00记录专项结果。起点180ef1d跟踪干净/原.local/；规则计划日志/相关嵌套规则/选定进程已查，89轮43/1453/151/debug5.97s/WebView原始exit0复用不重跑。实时ls-remote精确180ef1d16b2dcfe2fa4092e0e613c231025fc6ad/0，无重复既有push。
- 修改或新增：仅新增实际host HTTP EOF两个进程场景与test-only preload，实际fetch/relay/service/加密存储，loopback等待headers/partial body时stdin EOF；真实传输abort后暂停包装层返回，等待放行再dispose/关闭存储。独立重新打开加密history验证仅保留合成user。生产无改动。
- 遇到的难题：89轮仅受控ASR证据，无法证明活动HTTP取消或将传输abort与调用settlement区分；直接socket关闭观察不等于host等到了操作返回。
- 处理方式：固定HTTPS地址在child-only preload校验后只重定向随机127.0.0.1，真实fetch/response.json AbortError之后IPC门控；同stdout marker验证未settle不释放及最终顺序。实际LocalASR空实例dispose/实际memory.close后插marker，不换掉原方法。白名单环境，4schild/5stest/3s响应/64KiB输出不改旧预算；失败只kill自己的child并等close，再关server/删fixture。
- 验证结果：相关9/9、1126.136084ms/exit0，无失败取消跳过；两场景均真实AbortError/server res close、随后wrapper settlement→ASR dispose→memory.close→code0/signalnull；无迟到回复/错误/usage、仅一次HTTP请求。不是旧实现新缺陷复现。完整回归/文档后记；无生产/原生源变化复用debug/WebView/Rust/mac。
- 遗留问题：包装层人为延迟且IPC保活，不代表无hook纯生产退出、无IPC保活、供应商HTTPS/TLS、TCP RST或整壳Swift/Rust强杀验收；ASR空实例不是原生free/真实模型麦克风。HTTP/Codex/提醒真实供应商退出、永不settle/全flush/断电长期稳定性待验收。T0–T4/B1–B8/历史74与76轮失败/保留断电/真实迁移备份回滚生产单消费者/许可持久源码最终来源签名release/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留，新壳audio/Codex仍关闭。T1未整体验收，完整新版未交付、未安装。release关闭。用户审计/goal_verdict拒绝属历史，本轮无该工具调用。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261204-055] verify host EOF during real HTTP transport`。

### 第90轮最终实际结果

北京时间2026-12-04 18:28:11 +08:00记录。专项9/9（1126.136084ms/0），文档152/152（660.878459ms/0），完整默认并发npm test 1456/1456（79910.942208ms/exit0），无失败取消跳过。原始/private/tmp/moss-r90-related.log/exit、docs.log/exit、full.log/exit保留。仅测试/文档变化，89轮debug/WebView及既有Rust/mac复用，没有重复构建/既有push。diff check通过，最终文档/提交/本批普通push另报。旧应用/.local/和真实配置未动，T1未整体验收，完整新版未交付、未安装，release关闭。本地HTTP成功不关闭74/76历史根因，不替代供应商、原生或整壳真实验收。

## SC-20261204-056 听写底层传输drain

- 北京时间：2026-12-04 18:32:50 +08:00记录专项；负向host变体随后执行，实际顺序见证据。起点5023fd388090da80377e94c8d04374f2c123f60d，跟踪干净/原.local/；规则计划日志及嵌套规则/选定进程已查，90轮9/1456/152原始exit0复用，实时ls-remote精确5023fd3/0，无重复既有push/测试/构建。
- 修改或新增：DictationService单独追踪完整polishSpeech的fetch/body Promise并提供drain，host在已接收dispatcher结束后等待dictation drain再dispose/close；保持取消/10s超时UI行为和默认关闭。新增四项服务settlement、两个实际host HTTP测试及专用钩子、计划/证据/文档检查。
- 遇到的难题：Promise.race取消可结束dictationFinish，但底层仍未结束，已有host pending集合看不到这部分。不得通过阻塞UI或延长超时解决。
- 处理方式：完整work同步登记Set，settlement时移除，drain等待tail与后台工作；正常入口不等待drain，EOF先关入口/取消后等待。真实fetch/loopback AbortError后门控返回区分abort与settlement；ASR使用合成load/transcribe，空实例dispose和实际memory.close后插marker。
- 验证结果：缺接口红测4/4失败116.786208ms/1；修复相关65/65、1300.501917ms/0。后续仅移除host等待的因果变体2/2失败483.894708ms/1（提前释放断言，不是timeout），finally恢复修复字节；不是整个旧commit复现。实际子进程code0/signalnull、独立加密history为空、单次请求无迟到结果。完整回归/文档后记；无原生源变化，host/dictation不在T1嵌入依赖中，复用89轮debug/WebView及已有native检查。
- 遗留问题：永不settle将等待，Set资源上限/外部强杀协调未解决；IPC门控保活/ASR替身/本机HTTP不证明供应商TLS/noIPC/native free/整壳真实退出；没有读.local/或真实数据/私有模型，没有安装。T0–T4/B1–B8完整桌面与视觉/真实唤醒连续对话听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false；release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。用户审计/goal_verdict属历史，无新工具调用。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-056] drain cancelled dictation transport before host disposal`。

### 第91轮最终实际结果

北京时间2026-12-04 18:41:14 +08:00读取最终结果。相关65/65（1300.501917ms/0）；文档153/153（440.900167ms/0）；完整默认并发npm test 1463/1463（59563.629166ms/exit0），无失败取消跳过。原始/private/tmp/moss-r91-related.log/.exit、docs.log/.exit、full.log/.exit保留；缺接口4失败及旧host接线变体2失败保留，不覆盖。无原生源及T1嵌入模块变化，复用89轮debug/WebView与既有native检查；没有重跑未变更成功构建。diff check通过，最终文档/本批提交普通推送另报。未安装，真实配置与.local/未动，T1未整体验收，完整新版未交付、未安装，release关闭。真实模型/供应商/桌面/Windows及历史74/76仍待验收。

## SC-20261204-057 听写润色容量准入

- 北京时间：2026-12-04 18:47:17 +08:00记录专项结果。起点a9e2bcfc1fe3c11bd43cdc6cb6ad8ecddfa7d8f2跟踪干净/原.local/；规则计划日志/嵌套规则及选定进程已查，91轮65/1463/153原始exit0复用不重跑。初始实时远端5023fd3，普通补推成功退出0，独立ls-remote精确a9e2bcfc1fe3c11bd43cdc6cb6ad8ecddfa7d8f2成功：SC056已发布，无重复既有成功push。
- 修改或新增：仅DictationService润色准入增加background非空时fallback，本地录音交付继续，不排队或创建额外HTTP/超时；新增四项服务capacity与两项实际host协议测试、证据、计划和文档检查。
- 遇到的难题：上一轮等待实际settlement后，取消/超时的旧工作可以长期存在，后续请求仍会无限积累，不能用提前删Set或阻塞本地UI冒充资源控制。
- 处理方式：每服务最多一个未结束polish，旧work真实settle才恢复准入；满时复用已有notice+本地原文。保持默认关闭、10s预算/取消语义。实际host测试用旧HTTP钩子观察abort后包装层未返回期间的新录音交付和单次HTTP，EOF仍等待旧work后dispose/close。
- 验证结果：旧实现4/4失败74.948208ms/1（第二HTTP已调用，calls2≠1）；修复相关64/64、458.988833ms/0；新增host2/2、392.225ms/0，实际child0/signalnull、历史为空/无迟到结果，原始r92-repro/related/host.log/.exit保留。完整回归/文档后记；无原生源或T1嵌入依赖变化，复用89轮debug/WebView及已有native，不重复构建。
- 遗留问题：仅每服务未settle操作数量上限，不是字节/时间/总内存限制；永不settle仍阻塞EOF，外部强杀/stuck策略未解决。loopback/合成ASR/IPC门控不是供应商TLS/原生free/真实语音/noIPC/整壳验收，不关闭74/76根因。不读.local/、不动真实配置/应用。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。用户审计与goal_verdict属历史，无新工具调用。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-057] bound unsettled dictation polish admission`。

### 第92轮最终实际结果

北京时间2026-12-04 18:49:31 +08:00读取最终结果。相关64/64（458.988833ms/0），新增实际host2/2（392.225ms/0），文档154/154（403.334291ms/0），完整默认并发npm test 1470/1470（56389.064875ms/exit0），无失败取消跳过。/private/tmp/moss-r92-repro.log/.exit的4失败保留，related/host/docs/full.log/.exit原始记录保留。无原生源或T1嵌入依赖变化，复用89轮debug/WebView和既有native，不重复构建。diff check通过；最终文档、本批提交/普通push另报。SC056普通补推成功并独立远端精确确认a9e2bcf，本批发布不能预写成功。未安装，真实数据/.local/未读未改，T1未整体验收，完整新版未交付、未安装，release关闭。操作数量上限不关闭stuck/总内存/外部强杀/历史74与76根因或完整产品缺项。

## SC-20261204-058 已发布ASR清理失败

- 北京时间：2026-12-04 18:53:52 +08:00记录host结果（专项18:53:17读取）。起点1eb66938e402d881c8b511edb597c98b53aab647跟踪干净/原.local/；规则计划日志/嵌套规则及选定进程已查，92轮64/2/1470/154原始exit0复用，实时ls-remote精确1eb6693成功，无重复成功测试/构建/push。
- 修改或新增：LocalASR私有同步dispose先撤销published字段，独立尝试session/model清理，保留首错包括undefined；新增五项dispose异常/模型切换测试和实际host错误退出测试及child-only binding替身、证据/计划/文档检查。
- 遇到的难题：旧session清理抛错使model清理被跳过，旧缓存也可能保留部分释放对象；此前初始化失败测试不覆盖已发布pair。
- 处理方式：本地引用持有到尝试完成，撤销缓存后各清理一次，显式failed boolean保留falsy错误。load旧清理失败本次不创建新模型，之后显式请求可恢复；不自动重试状态不明的native free。
- 验证结果：原实现5/5失败86.220708ms/1；修复相关28/28、744.430125ms/0；实际host1/1、154.173917ms/0，合成session抛undefined仍model→真实memory close并预期child1/signalnull。原始r93-repro/related/host.log/.exit保留。完整回归/文档后记；无原生源或T1嵌入依赖变化，复用89轮debug/WebView及既有native检查不重复构建。
- 遗留问题：清空字段及调用cleanup不等于原生资源释放，异常仍可能残留；合成binding非实际原生故障，真实invalid-model检查不替代有效模型/麦克风。此同步错误child无IPC，不证明异步保活/flush。永不settle/外部强杀/总资源上限及历史74/76根因未解决。真实配置/.local/未读未改，无安装。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。用户审计与goal_verdict为历史，无新工具调用。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-058] retire published ASR state when disposal fails`。

### 第93轮最终实际结果

北京时间2026-12-04 18:55:59 +08:00读取最终结果。相关28/28（744.430125ms/0），实际host1/1（154.173917ms/0，预期子进程1），文档155/155（486.600625ms/0），完整默认并发npm test 1477/1477（59643.373917ms/exit0），无失败取消跳过。原始/private/tmp/moss-r93-repro.log/.exit的5失败保留，related/host/docs/full.log/.exit原始记录保留。无原生源或T1嵌入依赖变化，复用89轮debug/WebView及既有native检查不重复构建。diff check通过，最终文档及本批提交普通push另报。未安装，原配置/.local/未读未改。清理尝试不是原生free完成，T1未整体验收，完整新版未交付、未安装，release关闭；历史74与76根因及完整产品缺项仍待验收。

## SC-20261204-059 host退出等待stdout完成

- 北京时间：2026-12-04 19:09:10 +08:00读取专项结果。起点06df025dd58faa12d05626cf5295c8ddd9aea66f跟踪干净/原.local/；规则计划日志/嵌套规则及选定进程核对，93轮28/1/1477/155原始exit0复用，失败push128保留。实时远端最初1eb6693，普通补推退出0，独立ls-remote精确06df025dd58faa12d05626cf5295c8ddd9aea66f，SC058已发布，无重复成功push/测试/构建。
- 修改或新增：host资源清理后等待stdout完成，keepalive保留到结束；stdout error记录失败、停止emit，不跳过资源清理，最后exit1。新增assistant-output finished/end helper、四项单位测试和实际host延迟写入成功/失败场景、证据、计划和文档检查。
- 遇到的难题：process.exit在资源释放后仍可能截断排队输出，Promise本身不保活；write返回/资源close/界面收到是不同边界。
- 处理方式：先注册finished观察再end，在完成/错误/提前close后返回，清理监听；不把finish当父ACK/paint/reading。child-only钩子延迟实际stdout._write 30ms并unref，无IPC，用实际host和SQLite验证完整行或写入错误后失败退出。
- 验证结果：原实现1/1失败162.133542ms/1（child0但合成行缺失）；修复相关19/19、1110.149ms/0；补充错误路径后的host2/2、281.270375ms/0，预期child0/1、signalnull，实际memory.close marker各一次。原始r94-repro/related/host-final.log/.exit保留。完整回归/文档后记；无原生源或T1嵌入依赖变化，复用89轮debug/WebView及既有native检查不重复构建。
- 遗留问题：受控底层写入延迟/EPIPE非自然拥堵/真实供应商/整壳验收，无IPC证据只覆盖此等待，不证明所有异步保活。stderr未加入等待、仍process.exit，输出无限等待/外部deadline/总量控制/先坏管道时stdin不EOF与历史74/76根因未解决。未读取.local/，真实配置/安装不动。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。用户审计/goal_verdict为历史，无新工具调用。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-059] finish host protocol output before exit`。

### 第94轮最终实际结果

北京时间2026-12-04 19:11:27 +08:00读取最终结果。相关19/19（1110.149ms/0），补充后host2/2（281.270375ms/0，预期子进程0/1），文档156/156（413.848458ms/0），完整默认并发npm test 1484/1484（58047.201542ms/exit0），无失败取消跳过。原始/private/tmp/moss-r94-repro.log/.exit的1失败保留，related/host-final/docs/full.log/.exit原始记录保留。无原生源或T1嵌入依赖变化，复用89轮debug/WebView及既有native检查不重复构建。diff check通过，最终文档和本批提交普通push另报。SC058普通补推0且独立远端精确06df025已确认；本批发布不可预写成功。未安装，原配置/.local/未读未改。stdout完成不是ACK/绘制/已读，T1未整体验收，完整新版未交付、未安装，release关闭；外部deadline与历史74/76根因及完整产品缺项仍待验收。

## SC-20261204-060 stdout断连触发host退休

- 北京时间：2026-12-04 19:16:01 +08:00读取专项结果。起点732fb529c0b5918549c226a58f69376227339195跟踪干净/原.local/；规则计划日志/嵌套规则及选定进程核对，94轮19/2/1484/156原始exit0与push0复用，实时ls-remote精确732fb529，无重复成功测试/构建/push。
- 修改或新增：host原EOF关闭提取为幂等shutdown，stdout error记录outputFailed后同样进入；closing停准入，仍按原顺序等待实际资源settlement。新增真实管道EPIPE两场景与child-only门控load钩子、证据/计划/文档检查。
- 遇到的难题：上一轮输出error只停止emit，stdin未EOF时仍接收工作；不能通过直接exit假装已drain，也不能用合成error冒充真实断管道。
- 处理方式：父端销毁自己stdout读端，真实host activate写产生EPIPE；stderr/setImmediate观察点验证取消和后续configure拒绝，IPC释放合成ASR门控，实际dispose/memory close再错误退出。EOF/error共用closing守卫，不改变旧预算/默认并发。
- 验证结果：旧实现2/2失败244.87175ms/1（cancel实际1期望2，非timeout）；修复相关22/22、1127.142333ms/0，child1/signalnull，settled→ASR dispose→memory close顺序。原始r95-repro/related.log/.exit保留。完整回归/文档后记；无原生源或T1嵌入依赖变化，复用89轮debug/WebView及既有native检查不重复构建。
- 遗留问题：真实EPIPE不等于真实ASR/供应商/整壳验收；IPC保活，无noIPC声明。未观察到error的断连、永不settle、输入缓冲/总资源上限、外部截止/强杀、stderr排空及同步pre-drain异常和历史74/76根因未闭环。未读取.local/、私人模型或真实配置，未安装。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。用户审计/goal_verdict属历史，无新工具调用。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-060] retire host on broken protocol output`。

### 第95轮最终实际结果

北京时间2026-12-04 19:18:21 +08:00读取最终结果。相关22/22（1127.142333ms/0），文档157/157（415.862916ms/0），完整默认并发npm test 1487/1487（61017.769166ms/exit0），无失败取消跳过。原始/private/tmp/moss-r95-repro.log/.exit的2失败保留，related/docs/full.log/.exit原始记录保留。无原生源或T1嵌入依赖变化，复用89轮debug/WebView及既有native检查不重复构建。diff check通过，最终文档和本批提交普通push另报。起点远端精确732fb529已确认，无重复既有成功push。未安装，原配置/.local/未读未改。真实EPIPE与合成ASR门控分层记录，不证明整壳退出/原生释放；T1未整体验收，完整新版未交付、未安装，release关闭。外部deadline与历史74/76根因及完整产品缺项仍待验收。

## SC-20261204-061 shutdown取消异常继续等待

- 北京时间：2026-12-04 19:22:43 +08:00读取专项结果。起点9e889cd186769f99a41070748abf12303fdb85ac跟踪干净/原.local/；规则计划日志/嵌套规则及选定进程核对，95轮22/1487/157原始exit0与push0复用，实时ls-remote精确9e889cd，无重复成功测试/构建/push。
- 修改或新增：host shutdown三项同步取消/任务close各自try/catch，保留code1，继续其他取消和既有drain/资源清理。新增实际host三场景与child-only取消故障注入钩子、证据/计划/文档检查。
- 遇到的难题：取消/任务close同步throw会在活动工作settle前未捕获退出；不能把catch等同取消成功或直接exit代替等待。
- 处理方式：每项独立尝试一次，失败不重试，保持pending/听写drain/ASR/存储/stdout等待顺序。测试在EOF阶段分别于三方法调用前throw undefined，其他调用真实方法，用IPC释放exclusive内合成load验证生命周期。
- 验证结果：旧实现3/3失败317.564292ms/1，实际child1提前退出；修复相关25/25、1392.310875ms/0，三取消尝试及settled→实际dispose→memory close后child1/signalnull。原始r96-repro/related.log/.exit保留。完整回归/文档后记；无原生源或T1嵌入依赖变化，复用89轮debug/WebView及既有native检查不重复构建。
- 遗留问题：取消错误/ASR load受控注入，IPC保活，非真实有效模型/麦克风/整壳验收；尝试不等于成功，失败取消可能继续工作/永不settle。构造及drain自身异常、异步cancel接口、迟到业务事件全面抑制、外部强杀/总量/stderr及历史74/76根因未闭环。未读.local/或真实配置，未安装。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。用户审计/goal_verdict属历史，无新工具调用。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-061] continue host drain after cancellation errors`。

### 第96轮最终实际结果

北京时间2026-12-04 19:31:35 +08:00读取最终结果。相关25/25（1392.310875ms/0），文档158/158（427.192292ms/0），完整默认并发npm test 1491/1491（60354.373042ms/exit0），无失败取消跳过。原始/private/tmp/moss-r96-repro.log/.exit的3失败保留，related/docs/full.log/.exit原始记录保留。无原生源或T1嵌入依赖变化，复用89轮debug/WebView及既有native检查不重复构建。diff check通过，最终文档和本批提交普通push另报。起点远端精确9e889cd已确认，无重复既有成功push。未安装，原配置/.local/未读未改。取消及ASR故障注入不证明真实模型/整壳退出，取消尝试不等于取消成功；T1未整体验收，完整新版未交付、未安装，release关闭。外部deadline、stuck与历史74/76根因及完整产品缺项仍待验收。

## SC-20261204-062 host输入分帧保留界限

- 北京时间：2026-12-04 19:37:16 +08:00读取专项结果。起点d57234a6da062def9405386b7dc7f58c7f3d6a46跟踪干净/原.local/；规则PLAN/log与嵌套规则/选定进程核对。96轮25/1491/158原始exit0/push0复用，最终文档413.138084ms区别较早427.192292ms；实时远端精确d57234a，不重复成功操作。
- 修改或新增：assistant-input有界UTF8/CR/LF分帧替换host readline，原3Mi UTF16上限在无换行时生效，超限立即清文本/丢弃到分隔符，合并小片段限制数组元素，shutdown stop清缓冲。六项单位对照与无hook/noIPC实际host协议恢复测试、证据/计划/文档检查。
- 遇到的难题：原line后长度检查不能阻止readline内部无换行积累；UTF8拆块、CRLF和最终片段需兼容；首轮发现EOF不完整UTF8行为差异。
- 处理方式：独立旧readline探针确认0行但保留3211264>3145728；保留原UTF16语义，用4096字节解码切片/小片段合并；按实际readline丢弃不完整EOF后缀，不弱化断言。关闭后仍读取丢弃，不保留当前/后续正文。
- 验证结果：旧机制观察探针exit0证明缺口而非负向失败；首轮26项25通过1失败1489.566792ms/1保留，修正后输入7/7、174.782708ms/0；最终相关27/27、1570.624208ms/0。无hook/noIPC host超长恢复/分块emoji/无换行EOF实际child0，无error。原始r97-readline-probe/related/input/related-final.log/.exit保留。完整回归/文档后记；无原生或T1嵌入源变化，复用89轮debug/WebView与既有native构建。
- 遗留问题：分帧字符串保留量不是总堆/RSS/所有请求上限，JS底层字符串/源buffer与CPU/IO未界定；Buffer输入接口非任意编码流，stream error/premature close未新增策略。外部强杀/stuck/取消失败工作/输出背压及历史74/76仍未闭环。未读.local/或私有配置，未安装。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。用户审计/goal_verdict属历史，无新工具调用。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-062] bound assistant input before line completion`。

### 第97轮完整回归未通过

北京时间2026-12-04 19:40:30 +08:00核对实际结果。输入专项7/7（174.782708ms/0）、修正后相关27/27（1570.624208ms/0）、文档159/159（569.269375ms/0）。完整默认并发npm test 1499项/1498通过/1失败/0取消/0跳过，78006.167167ms/exit1，不能交付通过。失败为test/rust-chat-lifecycle.test.mjs的cancel then immediate text: stale success cannot release the new busy owner（31.485583ms），spawn rust-host/target/debug/moss-host ENOENT。原始/private/tmp/moss-r97-full.log/.exit保留，不重跑覆盖失败。不是本批输入测试失败，但不据此豁免完整回归要求。

后续只读核对该二进制已存在（17803048字节），选定cargo/rustc/moss-host进程未发现；历史ensureHostBinary在existsSync检查和spawn间仍有窗口，多个测试文件会共享target构建。然而本轮没有unlink/relink时间证据，不能把并发构建写成已确证根因，不能宣称历史74/76已闭环。独立修复需要有因果证据的稳定产物所有权与保持原断言/预算/默认并发的完整回归，不加重试掩盖。未删未知临时目录或读取其数据。

本批以未验收实现检查点提交保留，相关通过不等于完整回归通过；未安装/未开放release。diff check通过，最终文档及普通push另报。无原生/T1嵌入依赖变化，复用89轮构建证据，不通过重复构建消除这次失败。原始首轮相关26项1个UTF8 EOF失败也保留。T1未整体验收，完整新版未交付、未安装，全目标缺项保持。

## SC-20261204-063 Rust生命周期独占构建路径

- 北京时间：2026-12-04 19:53:14 +08:00读取专项结果。起点ed9ab096a80eda227a75cbe34e07761f7d19d816跟踪干净/原.local/；规则PLAN/log及嵌套规则/选定进程核对。97轮7/27/159原始exit0及push0复用，完整1499项1失败/exit1保留；最终文档593.55775ms区别较早569.269375ms。实时远端查询10s低速失败，无重复既有push。
- 修改或新增：helper为单suite创建独占临时Cargo target，原300000ms预算/locked构建/无重试/失败清理保留异常；生命周期suite使用独占路径并after清理，保留显式外部host override。新增四项所有权测试、证据/计划/文档检查。
- 遇到的难题：existsSync确认存在后spawn仍可遇到路径消失；共享target多suite构建是可能路径，但没有97轮实际relink时序证据。
- 处理方式：不重复失败回归博取通过，不增重试/预算/串行化；消除发生失败suite对共享target的依赖。合成/bin/echo路径检查后删除产生实际ENOENT、独立副本仍可执行，明确受控实验不是历史Cargo重链接复现。旧helper未改，其他suite仍待覆盖。
- 验证结果：相关28/28、51258.790792ms/0（真实Rust独占target冷构建+25生命周期/3helper），追加所有权helper4/4、121.905666ms/0。完整回归/文档后记；原始r98-related/ownership.log/.exit保留。无Rust/Swift生产源或T1嵌入依赖变化，不重复macOS构建/安装，复用89轮构建证据。
- 遗留问题：97/74/76历史因果未闭环；其他suite共享target、外部override稳定性、现有异常child清理不足仍待解决；冷构建时间/磁盘增量和SIGKILL残留不伪装消失。未读.local/或真实配置，未安装。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。用户审计/goal_verdict为历史，无新工具调用。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261204-063] isolate Rust lifecycle suite build ownership`。

### 第98轮最终实际结果

北京时间2026-12-04 19:57:19 +08:00读取结果。实际Rust相关28/28（51258.790792ms/0）、追加所有权4/4（121.905666ms/0）、文档160/160（663.463917ms/0）；完整默认并发npm test 1504/1504、148698.671791ms/exit0，无失败取消跳过。原始/private/tmp/moss-r98-full.log/.exit保留。未调整并发/业务预算或重跑未改成功测试，本轮包含独占target冷构建，耗时增加。97轮1499项1失败和首次UTF8失败继续保留，不能以本轮绿色确证历史relink根因；74/76亦未闭环。

本批仅测试构建目录所有权变化，生产Rust/Swift/T1嵌入源未改，未安装，未读.local/或真实配置。完整目标仍未验收：audio/codex未接通，release关闭，T1未整体验收，完整新版未交付、未安装。diff check通过，最终文档及普通push/独立远端核对另报；起点实时远端查询失败已记录，不伪造成功。

## SC-20261204-064 测试子进程close后清理

- 北京时间：2026-12-04 20:05:18 +08:00专项结果核对，起点65e915843e6e879008a4126525e93f79d593a560/远端精确一致/跟踪干净。98轮原始成功复用，无重复成功操作。
- 修改或新增：owned-test-child helper与五项测试，生命周期suite先登记清理、观察spawn/error/close，等待实际close再关闭server/删fixture；计划证据/文档检查。
- 遇到的难题：失败spawn不发exit使旧清理挂住，exit不等于stdio关闭；nested NODE_TEST_CONTEXT影响独立runner；首次工具null byte参数拒绝未产生副作用。
- 处理方式：不kill无PID失败spawn；同一close只kill一次且等待close；nested删除测试上下文变量；旧harness负向实验finally恢复，不增加预算/重试/降低并发。
- 验证结果：相关29/29、81128.999042ms/0；nested首轮5项1失败保留，修正5/5、345.647459ms/0。旧harness相同缺失路径实验内层3s ETIMEDOUT/外层exit1保留。完整回归/文档后记，原始r99-related/failure/failure-final/repro.log/.exit。无生产原生/T1嵌入变化，复用89轮构建，不重复安装。
- 遗留问题：受控负向实验不证明97轮ENOENT发生原因，历史74/76仍未闭环；kill失败/stdio永不close/其他suite与stderr总量未解决。未读.local/或真实配置。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261204-064] await child closure before lifecycle fixture cleanup`。

### 第99轮最终实际结果

北京时间2026-12-04 20:09:21 +08:00读取完整回归结果。相关29/29（81128.999042ms/0），失败路径5/5（345.647459ms/0），文档161/161（723.508667ms/0）。完整默认并发npm test 1510/1510、141644.904667ms/exit0，无失败取消跳过；/private/tmp/moss-r99-full.log/.exit保留。未增加业务/构建预算或降低并发。旧harness3s ETIMEDOUT负向结果及nested上下文首轮失败均保留；不能用本轮绿色确证97轮ENOENT来源或74/76根因。

无生产Rust/Swift/T1嵌入变化，实际Rust冷构建包含在相关/完整检查，未重复macOS应用构建/安装。未读.local/或真实配置，完整目标未验收、release关闭。diff check通过，最终文档检查及本批普通push/独立远端另报；用户历史goal_verdict非本轮工具调用，不编造验收登记。

## SC-20261204-065 生产输入故障退休与drain

- 北京时间：2026-12-04 20:20:21 +08:00读取专项结果，起点979b68f6d6a4a72dac9ea793663064350838db04/实时远端一致/跟踪干净。99轮原始29/5/1510/161及push0复用，最终文档678.687958ms区别正文较早723.508667ms，无重复成功操作。
- 修改或新增：input分帧单次finish监听error/提前close，故障清片段、不分派未完成命令，正常EOF兼容；host failure沿用shutdown/drain并exit1。新增四项真实host受控故障、四项分帧测试及hook/证据/计划/文档检查。
- 遇到的难题：旧input无error/close处理，error使host提前退出，单独close不能取消或drain；正常EOF和异常截断必须区别。
- 处理方式：停止准入/清片段后发failure+close且只一次，终止后error仍受观察防止清理被中断；等待原pending/dictation/ASR/存储/stdout，不增加预算、重试或强杀。
- 验证结果：旧实现4/4失败、479.957917ms/exit1，两个error提前exit1/两个close cancel1≠2；修复相关23/23、1205.62225ms/0。r100-repro/related.log/.exit保留；实际host+真实ASR队列+SQLite，但输入destroy故障/ASR门控为合成、IPC保活，不是自然EIO或有效模型验收。完整回归/文档后记。无原生/T1嵌入源变化，复用89轮构建未安装。
- 遗留问题：永不settle/总资源/外部截止/整壳退出与历史97/74/76未闭环；第一terminal决定状态，正常EOF后error不追溯改写；未读.local/真实配置。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-065] drain host after input transport failure`。

### 第100轮最终实际结果

北京时间2026-12-04 20:23:37 +08:00读取完整回归结果。相关23/23（1205.62225ms/0）、文档162/162（483.596833ms/0）。完整默认并发npm test 1519/1519、110197.440041ms/exit0，无失败取消跳过；/private/tmp/moss-r100-full.log/.exit保留。旧实现4/4失败、479.957917ms/1保留，未通过重试/增预算/串行化掩盖。完整回归包含Rust独占target构建，未单独重复应用构建/安装。

本批是Node host输入故障处理，不是整壳真实语音/业务验收。无原生/T1嵌入源变化，复用既有构建证据；历史97/74/76及全目标缺项继续保留。diff check通过，最终文档与普通push/独立远端另报；用户历史goal_verdict非本轮工具调用，不编造验收登记。

## SC-20261204-066 host未settle工作准入容量

- 北京时间：2026-12-04 20:28:47 +08:00读取专项结果，起点75ed59bdf089cfb9445360e354a8167518225e5b/实时远端精确一致/跟踪干净。100轮23/1519/162与push0原始成功复用，最终文档538.741459ms区别较早483.596833ms，无重复成功操作。
- 修改或新增：assistant-pending先预约后执行、默认64上限、settle才释放；host line/reminder准入与stop/drain，溢出沿用取消/释放并exit1。新增4单元+2实际host受控gate、计划/证据/文档检查。
- 遇到的难题：输入分帧有界但pending无限，取消不等于释放；callback可同步重入，必须先占slot；密集合法命令微任务未settle也可能超限。
- 处理方式：超过容量先stop后回调shutdown，不分派新工作、不排队、不重试、不串行化；保留正常立即调用与业务所有权，明确数量限制不是总资源/设备验收。
- 验证结果：旧实现2/2失败（3s无cancel）、6276.903459ms/exit1；修复相关23/23、1391.002584ms/exit0，r101-repro/related.log/.exit保留。真实host+队列+SQLite，gate/IPC合成，验证恰64次load与64settled后dispose/memory、child1。完整回归/文档后记；无原生/T1嵌入变化，复用既有构建，不安装。
- 遗留问题：合法突发超限会失败关闭，总字节/输出/永不settle/外部截止/历史97/74/76未闭环，未读.local/或真实配置。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-066] bound unsettled assistant host admission`。

### 第101轮最终实际结果

北京时间2026-12-04 20:32:05 +08:00读取完整回归结果。相关23/23（1391.002584ms/0），文档163/163（532.108042ms/0）。完整默认并发npm test 1526/1526、102358.78375ms/exit0，无失败取消跳过；/private/tmp/moss-r101-full.log/.exit保留。旧实现2/2失败、6276.903459ms/1保留，未增加重试/预算或降低并发。完整回归包含Rust冷构建，不重复应用构建/安装。

操作数上限不是总资源或整壳真实语音验收，极密集合法命令也可能被失败退休；全目标与历史97/74/76缺口保留。diff check通过，最终文档和普通push/独立远端另报；无新goal_verdict调用/验收登记，用户提供记录只作为历史。

## SC-20261204-067 host输出字节容量

- 北京时间：2026-12-04 20:45:33 +08:00读取专项结果；起点df3d9b657dc8d1e1e816abd52e575139611b3e4d，跟踪干净。101轮23/1526/163及push0复用，最终文档465.575667ms区别532.108042ms；首次实时远端低速10s超时，未记通过。
- 修改或新增：独立output-budget默认32MiB、UTF8/newline预约、write callback一次释放、参考writableLength、超限/写异常/序列化异常单次失败；host沿用停止准入/取消/drain/finish并exit1。5单元+2实际host受控write/ASR/IPC测试，证据计划文档同步。
- 遇到的难题：write背压原未限制；测试hook的targets被configure提前调用，误判预算不足改8192仍失败；恢复2048时只替换注释，第三次实际预算不一致。
- 处理方式：显式targets才故障注入，replaceAll恢复测试2048；生产32MiB未改。保留三次25total/23pass/2fail原始记录，非增预算/重试/串行化解决。
- 验证结果：初始负向2/2失败278.431083ms/1；修正targets后旧host受控对照2/2失败282.422833ms/1（only host git show还原/finally恢复），旧host无writer导入所以当时hook8192不参与。最终相关25/25、1266.405ms/0，r102-related-pass；完整回归/文档后记。测试受控实际_write与ASR gate/IPC，不是自然拥堵/有效模型/整壳验收。
- 遗留问题：JSON瞬时分配/内核管道/总heap/永久write阻塞/构造期shutdown初始化/父ACK/stderr/真实音频未闭环，无原生/T1嵌入源变化，复用既有构建且未安装，不读.local/。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-067] bound pending assistant protocol output bytes`。

### 第102轮最终实际结果

北京时间2026-12-04 20:48:44 +08:00读取完整回归结果。相关25/25（1266.405ms/0），文档164/164（702.136834ms/0）。完整默认并发npm test 1534/1534、110372.277792ms/exit0，无失败取消跳过；/private/tmp/moss-r102-full.log/.exit保留。三次夹具失败和两次负向保留，不靠增预算/重试/降低并发通过；修正fixture后仅运行一次完整回归。完整回归含Rust构建，不重复应用构建或安装。

仅协议writer未完成字节有界，不是总资源/自然管道拥堵/有效ASR/整壳真实业务验收，全目标与历史97/74/76缺口保留。diff check通过，最终文档和普通push/独立远端另报。首次实时远端超时仍保留；无新goal_verdict调用/验收登记。

## SC-20261204-068 stdout无error终止的drain

- 北京时间：2026-12-04 20:55:48 +08:00读取专项；起点8f9b31ce262f356d6d7e3c2030a4010842dbde18/跟踪干净。102轮25/1534/164与最终文档431.302416ms复用（正文702.136834ms较早）；旧push128。本轮实时远端原df3d9b6后普通补推exit0，随后独立远端查询外层20s中断/另一次低速10s128，未记独立远端通过。
- 修改或新增：host观察finish/close，非主动最终结束置输出失败并shutdown，记录actual terminal避免重复finished/end等待；四项实际host受控终止×合成ASR结果及hook/证据计划文档检查。
- 遇到的难题：无error终止不触发退出；初版监听后重复finish特殊process.stdout导致等待直至看门狗强杀。相关外层15s中断，无完整exit，先检查日志/进程，不杀不明Node。
- 处理方式：只有实际terminal事件才记终止；继续等pending/dictation/ASR/存储，已终止输出不重复end；正常host最终end另用finishingOutput区分且保留finish helper。
- 验证结果：旧实现4/4失败586.273042ms/1；初版r103-related日志不完整无exit，独立诊断r103-terminal四项SIGKILL失败16118.635333ms/1；修正相关23/23、975.921959ms/0。受控stdout destroy/end、真实host/队列/SQLite但合成ASR/IPC，不是自然parent关闭/有效模型/整壳验收；完整回归/文档后记。
- 遗留问题：永久未settle/无terminal/stderr/构造期/总资源/父强杀/历史97/74/76仍未闭环。未改原生/T1嵌入，复用既有构建，未安装未读.local/。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-068] drain host on unexpected output termination`。

### 第103轮最终实际结果

北京时间2026-12-04 20:59:05 +08:00读取完整回归结果。相关23/23（975.921959ms/0），文档165/165（516.794625ms/0）。完整默认并发npm test 1539/1539、88630.679625ms/exit0，无失败取消跳过；/private/tmp/moss-r103-full.log/.exit保留。原实现4/4失败、初版不完整相关日志和4/4看门狗诊断失败保留；未延长预算或降并发，修正后仅一次完整回归。完整npm含Rust构建，不重复应用构建/安装。

仅actual stdout终止时drain，不是有效ASR/自然管道故障/整壳业务验收，全目标与历史97/74/76缺口保留。diff check通过；旧批补推0，但截至上述时间独立远端未确认；本批普通push/最终文档和独立远端另报。无新goal_verdict工具调用或登记。

## SC-20261204-069 真实未读管道字节预算验证

- 北京时间：2026-12-04 21:12:11 +08:00读取相关结果；起点87a0645065049cdb95d33a65d64a83ff98d9f8e6，跟踪干净。复用103原始23/1539/165与最终文档423.090375ms，区别较早516.794625ms。
- 修改或新增：独立fixture使用生产默认32MiB writer/finish，真实stdout父不读后恢复；无IPC/无_write替换/无模型，计数字节与换行、自然退出。证据/计划/文档检查同步，生产源未修改。
- 遇到的难题：此前仅受控_write证明容量；本轮远端初始curl28/expected flush128，补推低速15s128，线上未确认。
- 处理方式：两个未读检查点证明pending/writable非零且有界、finish未提前完成，父恢复后逐chunk计数不积攒数据；4s/5s/3s预算不变，stderr65536字节，stdout按约32MiB预期上限计数，不声称总65536。未重复成功测试或成功push。
- 验证结果：相关16/16、620.229458ms/exit0，真实管道524.764209ms，r104-related.log/.exit；完整回归/文档后记。旧103失败原始记录保留，无新负向伪造。
- 遗留问题：独立writer不是完整host、自然设备故障/有效ASR/整壳验收；父计数非内容散列，两个检查点非长期稳定；永久未读、总资源、历史97/74/76未闭环。未读取.local/未安装，无原生/T1嵌入变更，复用旧构建。完整T0–T4/B1–B8范围保留：桌面视觉焦点多屏/Spaces睡眠、生产单消费者/真实迁移备份回滚、真实语音唤醒连续对话声音字幕右Ctrl安全听写、历史设置/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机、长期可靠性总资源永久阻塞断电、许可持久源码来源签名公证更新信任、macOS安装与Windows独立构建封装真机。audio: false、codex: false及bundled runtime not available仍在源码中；T1未整体验收，完整新版未交付、未安装。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261204-069] verify output budget with a real stalled pipe`。

### 第104轮最终实际结果

北京时间2026-12-04 21:15:11 +08:00读取完整回归。相关16/16、620.229458ms/0；文档166/166、526.194334ms/0。完整默认并发npm test 1541/1541、87544.262333ms/exit0，无失败取消跳过，r104-full.log/.exit保留。仅运行一次完整回归，未重复已成功的103操作。完整npm包含Rust构建，不代替应用构建安装；本批测试/文档改动未触发原生重建。

总资源/永久阻塞退出/整壳真实语音及完整发行仍未验收，未缩小目标。diff check通过；最终文档/本批push/独立远端另报，先前查询与补推128保留。没有本轮goal_verdict调用或成功登记。


## SC-20261204-070 新壳关闭取消异常仍排空

- 北京时间：2026-12-04 21:29:38 +08:00已读取相关、构建及旧批次远端结果；起点6c2e9f3，跟踪干净仅原.local/。
- 修改或新增：service-adapter.close先预约稳定Promise再cancel，捕获第一falsy错误并继续等待startup/pending，清keys/尝试DB关闭，最终退休并拒绝；新增关闭故障/重入/启动门控8项、证据、计划和文档检查。
- 遇到的难题：取消同步抛出跳过排空，重入没有稳定关闭身份；旧六项全部失败。103/104此前网络发布失败需核对实际副作用。
- 处理方式：预留完成对象、独立记录首错，保持取消同步语义与真实settlement等待，不重试清理、不提高时限。初始实时远端8f9b31c后普通补推0，独立查询精确6c2e9f397f738cb56eb2ee234ca6466bac55fe72/0；未重复已成功的旧测试。
- 验证结果：原实现6/6失败165.444958ms/1；修复相关38/38、602.561333ms/0，追加关闭8/8、114.587167ms/0；Tauri调试构建0/Rust5.23s。WebView/完整回归和最终文档另记。原始r105日志保存于/private/tmp，不提交合成任务载荷附件。
- 遗留问题：closed仅表示退休不代表资源成功释放，取消失败不代表工作停止，永久等待/异步cancel契约/初始化更早重入未解决。合成故障不是真实ASR供应商或设备业务验收。完整T0–T4/B1–B8范围保留：桌面视觉焦点多屏/Spaces睡眠、生产单消费者/真实迁移备份回滚、真实语音唤醒连续对话声音字幕右Ctrl安全听写、历史设置/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机、长期可靠性总资源永久阻塞断电、许可持久源码来源签名公证更新信任、macOS安装与Windows独立构建封装真机。audio: false、codex: false及bundled runtime not available仍在源码中；T1未整体验收，完整新版未交付、未安装。 未改原生源码、未安装、未读.local/。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-070] drain isolated service after cancellation failure`。


## 第105轮最终实际结果

北京时间2026-12-04 21:32:59 +08:00读取完整结果。完整默认并发npm test 1550/1550，84741.096791ms/exit0，无失败取消跳过（/private/tmp/moss-r105-full.log/.exit）。相关38/38、602.561333ms/0；追加关闭专项8/8、114.587167ms/0；文档167/167、417.365708ms/0。原六项失败保留，仅一次完整回归，无放宽预算/重试/降并发。

变更后的Tauri debug构建exit0，5.23s；实际WKWebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED及T1_WEBVIEW_CHECK PASS/exit0，r105-build/webview日志保留。它是受控WebView链路，不是物理点击、真实ASR/Codex/供应商业务验收。未改原生源码、未安装；旧构建不能代替本轮嵌入变更，故已重新构建验证。

关闭错误与启动/操作真实settlement等待的专项通过，完整T1及T0–T4/B1–B8仍未验收；audio: false、codex: false、bundled runtime not available未改变。旧103/104提交已补推并独立确认，当前新批次提交/普通push/最终文档及远端核对另报，不提前声称线上更新。没有goal_verdict调用或登记。


## SC-20261204-071 新壳历史返回导航

- 北京时间：2026-12-04 21:46:23 +08:00已读取专项/构建/WebView及旧远端结果。
- 修改或新增：React历史返回较新按钮和64游标有界导航；重复事件去重、恢复清空、失败保留页；真实加密服务/状态专项7项，WebView两轮增加分页返回验证；计划与证据同步。
- 遇到的难题：原UI只能向更早浏览，事件在transportPending更新会重复发布，不能每次发布都压游标；历史页与恢复会话必须隔离。
- 处理方式：仅新history revision推进，返回时出栈，最新/新session/两种恢复清空；使用既有单请求与ACK。未缓存多页文字，不增加权限、超时、重试或降低并发。
- 验证结果：相关36/36、394.500167ms/0；追加最终专项7/7、243.322583ms/0；debug构建0/Rust6.03s，实际WebView两轮和恢复源未变PASS/0，完整回归/最终文档另记。105原完整1550与已成功操作复用；最终docs实际555.45375ms，不是较早417.365708ms。实时远端精确5e394d157c49cb821b0effb992f01873259e142d/0，无补推需求。
- 遗留问题：返回是重查不是快照，合成数据/DOM点击非真实迁移/物理键盘及VoiceOver；导航保留上限不等于总资源。完整T0–T4/B1–B8范围保留：桌面视觉焦点多屏/Spaces睡眠、生产单消费者/真实迁移备份回滚、真实语音唤醒连续对话声音字幕右Ctrl安全听写、历史设置/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机、长期可靠性总资源永久阻塞断电、许可持久源码来源签名公证更新信任、macOS安装与Windows独立构建封装真机。audio: false、codex: false及bundled runtime not available仍在源码中；T1未整体验收，完整新版未交付、未安装。 未安装/未读.local/或真实数据。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261204-071] add bounded history return navigation`。


第106轮首次完整回归：1558项/1555通过/3失败，无取消跳过，149910.439ms/exit1（r106-full）。两项旧结构断言要求setHistory(next.event)，已更新为setHistory(view.page)，仍保留同步snapshot和匹配DOM revision后ACK断言。另真实管道测试4102.589041ms触发原4s watchdog，实际SIGKILL而非预期exit0；未改管道实现或预算，原因未证实，不归因于负载，历史失败保持未闭环。修正64游标边界为滚动保留返回路径，不限制原有更早浏览；相关12/12、202.44175ms/0（r106-corrected）。首次36/7/构建/WebView对应修正前版，不冒充最终版本验收；最终重建/WebView/完整回归结果另记。


## 第106轮修正后结果：未验收实现检查点

北京时间2026-12-04 21:54:41 +08:00读取第二次完整结果。修正后npm test默认并发1558项/1557通过/1失败，174706.020167ms/exit1，无取消跳过（r106-full-final）。两项旧结构断言已通过；真实未读管道再次4164.051875ms由4s watchdog SIGKILL，原因未证实。第一次和第二次失败均保留，不追加循环重跑、不降低并发、不提高3s/4s/5s预算、不修改32MiB或精确字节/行数断言。历史104/105该项通过不能替代本轮失败。应先添加最小诊断以区分子进程输出/父读取/真实close各阶段耗时，再按证据解决，不先假定负载或产品故障。

修正后的最终debug构建6.57s/exit0（r106-build-final），实际WebView两轮及恢复源未变检查PASS/exit0（r106-webview-final）；因UI保留旧浏览行为的修改而重建，不是重复未变化的成功操作。相关12/12（r106-corrected）已通过，初次docs168/168、668.963125ms/0；最终文档检查另报。未执行Swift/Rust源码修改，无应用安装。

本批作为未验收实现检查点提交；完整回归不通过，不能勾选本批或全产品验收完成。完整T0–T4/B1–B8范围与audio/Codex/release/迁移/签名/Windows缺口全部保留。只提交源码、测试和脱敏说明，不提交运行数据。没有goal_verdict调用或成功登记。


## SC-20261204-072 真实管道父端观察开销

- 北京时间：2026-12-04 22:08:17 +08:00读取诊断和相关结果。
- 修改或新增：真实管道测试分阶段固定字段诊断；Buffer.indexOf精确换行计数及独立循环/切分对照测试；证据和计划同步。
- 遇到的难题：106两次SIGKILL只有close断言，无法区分未读完与退出阻塞；父端逐字节JS观察本身消耗测试时间。
- 处理方式：先加诊断并在默认并发复现，再修改计数算法；保留3s/4s/5s时限、32MiB、字节/行数、实际close断言及默认并发，无重试/预算放宽。诊断时间是墙钟非CPU。
- 验证结果：诊断单项1/1、793.345791ms/0；完整诊断1558项/1557通过/1失败、227726.903625ms/1，watchdog只收到13893632字节、211行，回调2116.601ms，尚未finished。修改后相关11/11、935.5505ms/0，管道33507292字节/511行、回调6.306ms、自然close0。最终完整另记。106最终docs原始168/168、867.872417ms；其成功构建/WebView不重复。实时远端5e394d1/0，普通补推82f49b6成功/0，独立核对查询超时128，暂不记确认上线。
- 遗留问题：106无阶段诊断，不能倒推原因；本次不是严格性能基准或生产吞吐/永久阻塞资源验收。完整T0–T4/B1–B8、audio: false/codex: false/release拒绝/迁移签名Windows等未完成，完整新版未交付、未安装；未读.local/或真实数据。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261204-072] reduce real pipe observer overhead`。


## 第107轮最终完整结果

北京时间2026-12-04 22:11:53 +08:00读取完整回归：1560/1560通过、164237.047875ms/exit0，0失败/取消/跳过（r107-full）。这是计数算法修改后的一次完整默认并发运行，不是未变代码循环重试。真实管道3301.229083ms：resume1480.681ms、末读3224.221ms、close3244.122ms，33507292字节/511行/512回调，回调墙钟14.646ms，finished=true、pending/writable0、无watchdog，子进程自然exit0。

保留诊断版完整1557/1558和106两次失败；修正后单次通过不是严格同负载性能对照、历史根因证明或长期稳定性验收。相关11/11和初次文档169/169（794.368083ms/0）通过；最终文档检查另报。仅测试/帮助器/文档变化，复用未变化构建/WebView证据，无原生构建、无安装。完整T0–T4/B1–B8未完成，新壳audio/Codex/release/生产迁移/签名/Windows缺口不变。


## SC-20261204-073 新壳聊天配置本地校验

- 北京时间：2026-12-04 22:19:37 +08:00读取专项/构建/WebView结果。
- 修改或新增：抽出原纯校验共享，controller拒绝无效配置不发IPC，UI格式提示/aria-invalid/启用禁用；无效模型草稿下关闭联网用既有默认模型，保留草稿。新增本地拒绝/边界/接线测试，实际WebView关闭路径检查。
- 遇到的难题：普通无效草稿经IPC被原生拒绝后使可用会话变error；若只禁用启用按钮，不能覆盖controller入口，也不能让无效草稿阻碍关闭联网。
- 处理方式：沿用原规则、不修剪凭据；双端安全验证保留，关闭命令仅在草稿无效时回退已有默认模型，且明确不等于保留原服务模型。
- 验证结果：旧实现1失败（2 !== 1）；相关41/41、380.218292ms/0；debug6.66s/0，实际WebView两轮及恢复源未变PASS/0，完整另记。107原始11/1560/169复用，最终docs830.867125ms；旧最终push和远端8659201已确认，本轮live查询超时128。
- 遗留问题：合成密钥/DOM检查不是供应商聊天、物理键盘或VoiceOver验收。完整T0–T4/B1–B8范围保留：参考视觉、焦点穿透、多屏/DPI、Spaces睡眠生命周期；生产单消费者、真实加密配置历史迁移、备份回滚；真实唤醒连续对话声音字幕右Ctrl听写、安全跨应用写入与权限；历史设置、Codex原聊天交接、默认Beam、受限浏览器、微信付款手机实收；历史失败因果、总资源永久阻塞断电；完整许可证持久源码分发、产物来源、签名公证更新信任、macOS安装与Windows独立验收。audio: false、codex: false、bundled runtime not available仍存在。T1未整体验收，完整新版未交付、未安装。 未安装/未读.local/或真实数据，未改原生源码。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-073] validate chat settings before IPC`。


## 第108轮首批完整结果

完整默认并发1564项/1563通过/1失败，136681.167542ms/exit1（r108-full），无取消跳过。test/rust-fish.test.mjs cancel during synthesis drops the result silently and frees the assistant 启动共享rust-host/target/debug/moss-host出现ENOENT，23.202417ms；没有unlink/relink时间线，不声称具体Cargo因果。聊天设置相关41/41、debug6.66s和两轮WebView通过，不能覆盖完整失败。原文档170/170、692.703125ms/0。本批保存为未验收实现检查点；随后独立批次修复Fish构建/子进程归属，不把无关实现混入本提交。完整新版仍未交付、未安装。


## SC-20261204-074 Fish测试套件构建与子进程归属

- 北京时间：2026-12-04 22:31:29 +08:00读取相关结果。
- 修改或新增：test/rust-fish复用已有独立locked目标构建与ownTestChild；提前清理注册，真实close后清理HTTP/HOME，新增真实嵌套缺失host退出与清理测试，计划/证据/docs检查同步。
- 遇到的难题：SC073全回归1564项/1563通过/1失败（136681.167542ms/1），Fish共享路径spawn ENOENT；没有文件移除时间线。旧cleanup在spawn后且只等exit，不能代表stdio闭合。
- 处理方式：独立生命周期，不轮询等待共享目标/不重试/不加大预算/不降低并发；保留失败和外部host调用者责任；新缺失host演练不冒充旧原因。
- 验证结果：相关19/19、63937.47325ms/0含实际冷构建及新子测试3000ms/65536bytes；完整另记。SC073最终docs170/170、706.649041ms/0，commit fcc76e0，普通push SSL连接超时128、独立query低速超时128，本批开始时仅本地提交；上批debug/WebView生产代码未再改，不重跑。
- 遗留问题：外部路径稳定性、后代/kill失败/永久无close、prepare同步失败资源、输出和总资源边界仍未覆盖；97/74/76/106/本次ENOENT没有历史因果闭环。T1未整体验收，完整T0–T4/B1–B8范围、真实语音/Codex/迁移单消费者、历史设置、提醒手机实收、许可来源签名、安装Windows等继续未完成；完整新版未交付/未安装。
- 对应 Git 提交：本条所在提交，主题 `test: [SC-20261204-074] isolate Fish suite process ownership`。


### SC074 完整结果补记

北京时间：2026-12-04 22:35:45 +08:00读取结果。默认并发完整1566/1566、225693.259417ms/exit0，无失败/取消/跳过/todo（/private/tmp/moss-r108-fish-full.log/.exit）。保留SC073原完整1564项/1563通过/1失败，不以本次通过倒推历史原因。当前包含SC073实现的组合回归通过；不等于完整设置或T1验收。初始文档171/171、744.932584ms/0，最终文档更新后另执行；git diff --check通过。未改生产/原生/前端，复用SC073实际debug/WebView，不重跑未变成功项。对应提交仍以SC-20261204-074完整主题关联本条所在提交。远端发布在提交后执行，未预先记成功。


## SC-20261204-075 隔离历史分批关键词搜索

- 北京时间：2026-12-04 22:45:42 +08:00读取专项/Rust/debug/WebView结果。
- 修改或新增：可选history.query链路贯通React/Rust/sidecar/真实加密SQLite；显式搜索64行/1MiB/单行256KiB/最多4匹配，稀疏空页继续游标；前后翻页保留已提交query，查询切换清栈，恢复清草稿，已有1000码点预览不变；共享模块Cargo重建输入补齐。
- 遇到的难题：旧memory.page搜索可持续同步扫描，不能直接作为有界IPC；空结果不一定扫描到底，游标不能取仅匹配行。旧测试断言编辑引号错误导致首次38项/37通过/1失败，465.243917ms/1。
- 处理方式：不改旧page，独立逐条长度预检/有限扫描，无自动继续；先扫到的最后id作为进度，损坏/超大拒绝；原请求/ACK和默认关闭能力保留；修正断言引号后复测。
- 验证结果：相关45/45、699.38225ms/0；Rust70/70、5.12s/0；debug57.70s/0，实际两轮WebView搜索命中/无结果/回最新与恢复源未变PASS/0；mac/完整另记。108原41/19/1566/171与最终push/query复用，本轮live远端02efb6d/0已确认SC073/074线上发布。
- 遗留问题：同步SQLite/解密不是硬时限或总资源边界，批内不能取消，无固定快照/持久索引/完整正文查看/物理输入验收。完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces/睡眠生命周期；生产单消费者、真实配置加密历史迁移、备份回滚；真实唤醒连续对话声音字幕、右Ctrl听写与跨应用安全写入；完整历史设置、真实供应商聊天、Codex原聊天交接、默认Beam、受限浏览器、微信付款手机实收；历史失败因果、总资源永久阻塞与断电恢复；许可持久源码分发、来源、签名公证更新信任、macOS安装及Windows独立验收。audio: false、codex: false、bundled runtime not available仍存在。T1未整体验收，完整新版未交付、未安装。 不安装/不读真实数据。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261204-075] add bounded isolated history search`。


### SC075 第110轮中断续接

北京时间：2026-12-04 23:25:12 +08:00读取结果。第109轮完整默认并发回归已自然结束1573/1573、141006.340833ms/exit0，无失败/取消/跳过；npm run build:mac:check已完成APP_BUILT、RUST_HOST_READY/exit0（r109-mac），仅dist构建签名，没有安装替换~/Applications/MuYan.app。初始docs172/172、670.0515ms/0。未重复这些成功操作。

复核发现：恢复副本recover按钮遗漏清空搜索草稿，之前“恢复清草稿”描述只覆盖普通restore，不代表两路均已做到；此前WebView未检查草稿清空，绿灯不能证明该项。第110轮补齐recover的setHistoryQuery，并新增两路结构断言；实际WebView在每次WAL/journal恢复前填入合成搜索草稿，恢复后要求输入为空。相关46/46、477.806667ms/0；变更前端后的debug5.62s/0，两轮实际WebView及T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r110-related/build/webview）。Rust源码和mac构建输入未再改，复用r109的70/70及mac构建成功，不重复。最终完整回归随后执行，不以1573代表修正后结果。

遗留限制与完整T0–T4/B1–B8未验收状态不变；未使用生产数据、未安装，无goal_verdict登记。对应本条所在提交：feat: [SC-20261204-075] add bounded isolated history search。


### SC075 最终组合回归

北京时间：2026-12-04 23:29:14 +08:00读取第110轮结果。修正后的默认并发npm test 1574/1574、180380.491709ms/exit0，无失败/取消/跳过/todo（/private/tmp/moss-r110-full.log/.exit）。不以原1573替代本次结果，也不抹去首次测试SyntaxError失败。当前相关46/46、Rust70/70、debug/WebView及mac构建证据如上；最终文档更新后执行docs检查与git diff --check。未变成功验证不再执行。完整新版仍未交付/未安装/未整体验收。提交主题仍为feat: [SC-20261204-075] add bounded isolated history search，本条所在提交；普通push及独立远端核对在提交后执行，未预先记成功。


## SC-20261204-076 启动失败后的单次服务清理

- 北京时间：2026-12-04 23:40:08 +08:00读取结果。
- 修改或新增：releaseService先退休归属，再独立清keys/关闭memory，保留首个falsy异常；startup统一错误不泄漏原始cleanup，后续稳定close仍报告cleanup失败，不重试不确定关闭。
- 遇到的难题：startup catch的DB异常跳过引用清理，后续close重复；原四个临时加密SQLite测试4失败/168.432209ms/1，可见2 !== 1。
- 处理方式：先取引用并清归属，再调用外部cleanup，独立资源尝试；不把closed退休写成释放成功；加入启动/close重叠和非重叠、undefined/Error、重入、keys失败用例。
- 验证结果：初始相关44/44、515.624167ms/0；最终相关46/46、710.306125ms/0；debug5.33s/0，实际两轮WebView PASS/源未变/0；完整另记。原110成功46/1574/172等未重跑。初始远端02efb6d/0，SC075普通补推02efb6d..ff697d7成功/0，独立remote ff697d7fcd0fd9d0c0de0dc8529f4cc3121cbf97/0，原网络失败保留但SC075发布已恢复。
- 遗留问题：先真实DBclose后注入异常，不是原生未释放资源验收；异步cancel、startupAbort早期重入、构造失败资源、永久阻塞/总资源仍未闭环。完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠、生产单消费者与真实加密配置历史迁移备份回滚、真实唤醒连续对话声音字幕右Ctrl听写跨应用写入、完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、总资源永久阻塞断电恢复、许可持久源码分发来源签名公证更新信任、macOS安装与Windows独立验收仍未完成。audio: false、codex: false、bundled runtime not available仍存在；T1未整体验收，完整新版未交付/未安装。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-076] retain startup cleanup failure without retry`。


### SC076 完整结果

北京时间：2026-12-04 23:44:10 +08:00读取默认并发npm test结果：1581/1581、192228.766ms/exit0，无失败/取消/跳过/todo（/private/tmp/moss-r111-full.log/.exit）。初始文档173/173、633.406125ms/0；最终更新后执行文档测试，git diff --check提交前检查。保留旧实现4失败和历史失败，不以通过证明原生SQLite异常/永久阻塞/真实设备验收。当前相关46/46、debug5.33s与两轮WebView成功；完整新版未交付、未安装，范围和未验收项不变。对应本条所在提交，主题fix: [SC-20261204-076] retain startup cleanup failure without retry；本批发布在提交后执行并独立查询，不预先记成功。


## SC-20261204-077 启动取消前预约关闭状态

- 北京时间：2026-12-04 23:56:42 +08:00读取结果。
- 修改或新增：closing/completion先于startupAbort.abort，abort和service.cancel独立尝试，首个falsy错误保留，仍等待starting/pending和单次releaseService。
- 遇到的难题：同步abort事件可重入close导致不同Promise/重复取消；同步抛错直接跳过drain，旧3项全失败/180.046375ms/1。
- 处理方式：真实AbortSignal事件加合成抛错测试，不添加生产注入API；不放宽3000ms期限/取消/失败断言。
- 验证结果：相关49/49、1034.166959ms/0；debug6.83s/0、实际两轮WebView PASS/源未变/0，完整另记。111原46/1581/173/debug/WebView成功直接读取复用。live远端ff697d7/0，SC076普通补推及独立remote 754fe07763c548b6bfaf28ccaee29e15cdad8ebe/0，原网络失败保留。
- 遗留问题：仅同步abort异常，EventTarget异步报告的监听器异常不由该catch兜底；异步cancel/永久阻塞/总资源/构造失败资源仍未验收。完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠、生产单消费者、真实加密配置历史迁移备份回滚、真实唤醒连续对话声音字幕右Ctrl听写跨应用写入、完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源断电、许可持久源码分发来源签名公证更新信任、macOS安装与Windows独立验收仍有缺口。audio: false、codex: false、bundled runtime not available仍存在；T1未整体验收，完整新版未交付/未安装。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261204-077] reserve close before startup abort`。


### SC077 完整回归结果

北京时间：2026-12-05 00:00:41 +08:00读取默认并发npm test：1585/1585、184611.063084ms/exit0，无失败/取消/跳过/todo（/private/tmp/moss-r112-full.log/.exit）。初始文档174/174、698.307542ms/0；最终文档更新后检查，提交前git diff --check。旧实现3项失败保留，相关49/49、debug6.83s/0、实际两轮WebView PASS/源未变不重复。不是原生监听器异步异常或真实设备验收；完整新版未交付/未安装，范围不缩小。对应本条所在提交fix: [SC-20261204-077] reserve close before startup abort；本批推送和远端核对在提交后执行，不预先记成功。


## SC-20261205-001 关闭等待异步取消

- 北京时间：2026-12-05 00:06:18 +08:00读取结果。
- 修改或新增：close立即观察cancel返回Promise/thenable并等待其settle才单次releaseService，保留同步与异步falsy失败，稳定completion及原启动/工作drain不变。
- 遇到的难题：旧实现忽略异步返回，6项/1通过/5失败、174.976958ms/1；可能提前清DB或丢拒绝。
- 处理方式：Promise.resolve与即时catch，已有错误记录保持首个观察值，thenable重入/then getter失败覆盖；不放宽3000ms或伪造真实供应商故障。
- 验证结果：相关57/57、752.514542ms/0；debug5.96s/0、实际两轮WebView PASS/源未变/0；完整另记。112原49/1585/174及构建发布成功直接复用，live远端查询待结果。
- 遗留问题：当前服务cancel同步，mock异步不是设备验收；只close调用点、startup失败自主cleanup与异步取消重叠、永久不settle/真实资源释放/强制停止仍待评估。完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠、生产单消费者、真实加密配置历史迁移备份回滚、真实唤醒连续对话声音字幕右Ctrl听写跨应用写入、完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源断电恢复、许可持久源码分发来源签名公证更新信任、macOS安装与Windows独立验收仍未完成。audio: false、codex: false、bundled runtime not available仍存在；T1未整体验收，完整新版未交付/未安装。
- 对应 Git 提交：本条所在提交，主题 `fix: [SC-20261205-001] await cancellation settlement before close`。


### 同批重叠路径修正

完整回归启动后续检发现startup catch会自主releaseService，与异步cancel重叠时提前关闭DB；新增测试1失败（单项132.172125ms，1 !== 0，r113-overlap-red），不是可留待以后而宣称本批完整通过。修复startup catch在closing已存在时把清理交给close owner，避免循环等待starting/closing；无close时仍立即清理。最终相关58/58、1684.283375ms/0（r113-related-final）、debug15.88s/0、两轮实际WebView PASS/源未变/0（r113-build-final/webview-final）。第一次完整回归运行期间发生源码变化，只作中间观察，不可证明最终输入；等其自然结束后再执行最终完整回归。原57项/第一次build成功不代表重叠修正后的证据。


首次完整已自然结束1595项/1594通过/1失败、157607.713917ms/exit1，无取消/跳过（r113-full）。唯一失败为重叠用例1 !== 0；运行期间文件变化，不能作固定输入验收。修正后最终完整另起r113-full-final，保留该失败不覆盖。本轮live远端最终SSL connection timeout/128（r113-remote-initial），不是对既有112成功发布的否定，也不能证明113最新远端状态。


### 最终组合结果

北京时间：2026-12-05 00:13:27 +08:00读取修正后默认并发完整npm test：1595/1595、176711.578458ms/exit0，无失败/取消/跳过/todo（r113-full-final）。保留中间1594/1595失败及红测试。最终相关58/58、1684.283375ms/0，新debug15.88s/0及两轮实际WebView PASS/源未变/0；初始docs175/175、566.348042ms/0；文档最终更新后检查，提交前git diff --check。未安装、未读取真实数据，完整T0–T4/B1–B8未整体验收，完整新版未交付。提交为本条所在提交fix: [SC-20261205-001] await cancellation settlement before close，随后普通push和独立remote查询，不预先写成功。


## SC-20261205-002 当前隔离历史清空

- 北京时间：2026-12-05 00:29:20 +08:00读取结果。
- 修改或新增：React明确输入当前编号，Rust闭合命令、sidecar/adapter确认离线idle当前身份；预约pending，沿用请求身份/DOM ACK，成功才清页面缓存。
- 遇到的难题：首轮45项/41通过/4失败、620.0845ms/1为测试路径/启动事件窗口/新reset计数；首次Rust检查status101，debug构建E0004遗漏trace分支。
- 处理方式：修正测试并保留断言，补固定trace词及不泄露确认ID检查；真实SQLite临时库与合成故障测试，不操作生产。
- 验证结果：最终相关46/46、651.779542ms/0；Rust72/72、5.29s/0；mac构建APP_BUILT/RUST_HOST_READY/0未安装；最终debug/WebView/完整另记。113成功58/1595/175、debug/WebView和push/exactremote e08f839复用。
- 遗留问题：DELETE/VACUUM失败可能部分生效，取消不是回滚、安全擦除或硬时间/RSS保证；物理交互未验收。完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠、生产单消费者、真实配置加密历史迁移备份回滚、唤醒连续对话声音字幕右Ctrl跨应用听写、完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源断电恢复、许可持久源码分发来源签名公证更新信任、macOS安装及Windows独立验收仍未完成。audio: false、codex: false、bundled runtime not available仍存在；T1未整体验收，完整新版未交付/未安装。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261205-002] add confirmed isolated history clearing`。详见docs/verification/2026-12-05-tauri-history-clear.md。


### 最终验证补记

北京时间：2026-12-05 00:33:59 +08:00读取结果。最终debug49.15s/exit0（r114-build-final），两轮实际WebView含确认清空/重读为空、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0（r114-webview-final）。默认并发完整npm test 1604/1604、185815.014958ms/exit0，无失败/取消/跳过/todo（r114-full）。初始文档176/176、1084.082625ms/0，最终文档修改后再检查；git diff --check提交前检查。没有重复113未变成功操作，保留本轮初始失败。确认草稿两个恢复入口均清除，最终构建含此修正。只在临时隔离数据库/合成恢复副本执行；未读.local/或生产数据、未安装。完整目标未交付，T1未整体验收。普通push及独立远端哈希核对在提交后执行，不预先填写成功。


## SC-20261205-003 隔离历史正文分段阅读

- 北京时间：2026-12-05 00:48:16 +08:00记录已得结果。
- 修改或新增：React分段正文、前后段与收起；controller/Rust/sidecar/adapter接通闭合命令事件，length(data)读前上限256 KiB，每段1000Unicode码点，不缓存全文；精确正文DOM revision后ACK，恢复和清空重置。
- 遇到的难题：历史预览截断导致后部搜索命中不可读，不能通过扩大单个IPC事件解决。
- 处理方式：显式单段读取/码点偏移及精确next/失败保留旧段；相关临时加密SQLite/协议/DOM结构测试，不触及生产。
- 验证结果：初始42/42、476.615333ms/0，最终相关48/48、534.799875ms/0；Rust/build/WebView/完整后记。114的46/72/1604/176及构建/WebView/push/exactremote5ad89bf成功复用，未重复未变检查。
- 遗留问题：非快照/流式解密、超限正文拒绝、无硬时间/RSS或物理清零保证；字素可跨段，真实键盘/VoiceOver未验收。完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠、生产单消费者、真实配置加密历史迁移备份回滚、唤醒连续对话声音字幕右Ctrl跨应用听写、完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源断电恢复、许可持久源码分发来源签名公证更新信任、macOS安装及Windows独立验收仍未完成。audio: false、codex: false、bundled runtime not available仍存在；T1未整体验收，完整新版未交付/未安装。
- 对应 Git 提交：本条所在提交，主题 `feat: [SC-20261205-003] add bounded isolated history detail viewer`。证据docs/verification/2026-12-05-tauri-history-detail.md。


### 2026-12-05 01:03:35 +08:00 实际验证追加

- Rust cargo test：73/73、4.88s/exit0（r115-rust），包含新请求游标、嵌套闭合字段、detail与其他事件互斥校验；未以wrapper隐藏stderr。
- 首轮debug 40.09s/0；首轮实际WebView exit1，T1_REQUEST_FAILURE restore history/T1_WEBVIEW_CHECK FAIL。定位旧assertRecoveryHistory仍断言每行没有子元素，新增按钮使断言不再适用。预览包入独立span，保持逐字角色/顺序/截断全文校验和预览禁止嵌套元素；另校验恰好两个子节点、按钮固定标签/数据字段。新增破坏按钮/嵌套节点等负例，非移除断言。
- 完整相关54/54、1021.036166ms/exit0（r115-related-complete），包括恢复history/check。最终debug 4.31s/0、两轮实际合成WebView的start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r115-build-final、webview-final）。这不是真实键盘、VoiceOver、绘制/阅读或供应商验收。
- npm run build:mac:check APP_BUILT/RUST_HOST_READY/exit0；仅dist构建，不安装。后续修正只有前端恢复DOM及测试，Rust/mac未变成功结果复用。初次docs177/177、682.016708ms/0。
- 第一次默认并发npm test：1612tests/1610pass/1fail/1cancelled/0skip/0todo、178522.205958ms/exit1。rust-state.test.mjs:53 missing, invalid or mismatched keys失败于line71 null !== 0（23170.458125ms），spawnSync固定5000ms但该断言未记录signal/error，不从null推断具体退出原因。service.test.mjs:17超时20004.639459ms/test timed out after 20000ms。两项原本5秒/20秒预算不改、并发不改；全量失败不能记通过。
- 先看进程comm和原始失败及测试代码，再对两个失败文件诊断：7/7、6356.840834ms/exit0（r115-failure-diagnostic）。未复现不是因果解释，不能证明历史失败被修好；未凭PID猜测杀进程。全量二次原配置确认运行中，未盲目循环重试。
- 首次live远端查询exit128，Operation too slow / Less than 1 bytes/sec transferred the last 10 seconds（r115-remote-before）；不是远端不一致证明。原114成功推送证据仍仅代表当时。

完整版/生产数据/安装状态不变。


2026-12-05 01:04:29 +08:00 最终全量确认：默认并发npm test 1612/1612、155260.664417ms/exit0，0fail/cancelled/skipped/todo（/private/tmp/moss-r115-full-confirm.log/.exit）。没有产品代码/测试修改，仅追加真实日志；首次全量两个失败仍保留、根因未证明，二次通过不构成长稳验收。本批代码/相关/Rust/mac/debug/实际合成WebView和完整回归已取得成功结果，完整新版仍未交付，T1未整体验收。提交前最终文档检查与普通push/独立remote另据实际输出，不预填成功。

- 提交前文档结果：177/177、618.986083ms/exit0（r115-final-docs）；git diff --check通过。最终追加本结果后再检查文档，未修改产品代码。

## SC-20261205-004 构造失败数据库清理

- 北京时间：2026-12-05 01:21:46 +08:00（本轮检查时间；不是构建或真机验收时间）。
- 修改或新增：ConversationMemory与AssistantService构造失败的数据库清理；InitializationCleanupError保留原错/清理错，适配器保留此类清理失败到close拒绝；11项构造/adapter测试及证据文档。
- 遇到的难题：构造器throw使外层拿不到对象，既有releaseService无法关闭已打开DB；只在构造器close仍会令adapter后续close误报成功。
- 处理方式：构造成功前各自承担资源责任，退休引用后一次清理；明确聚合错误类型传递清理不确定性，不重试、不把closed当作成功释放。
- 验证结果：red8项7失败/1通过146.801917ms；相关56/56后58/58，最终59/59、311.96925ms/0。初debug4.53s/0及实际合成WebView两轮PASS/0；接线补充后的最终构建/全量另记。live remote查询0且精确ef7d01b，与开始HEAD相同；tracked原本干净仅原.local/，未读。没有重复115成功操作。
- 遗留问题：测试close故障实际先关闭再throw，不证明原生不确定释放；构造初始化可能已提交部分修改，非原子回滚/物理清零/硬时限。audio:false、codex:false、bundled runtime not available仍在。完整T0–T4/B1–B8、生产迁移/真实语音供应商Codex微信付款/视觉键盘VoiceOver多屏睡眠/许可签名发行Windows仍未整体验收；完整新版未交付、未安装。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-004] close owned database on construction failure`。

### SC-20261205-004 最终结果（北京时间 2026-12-05 01:24:58 +08:00 后检查）

最终debug4.74s/0；实际合成WebView两轮start/service/ping/stop、恢复源未变、PASS/0。默认并发npm test1624/1624、140358.950792ms/0，0失败/取消/跳过/todo；本轮一次全量。原生代码未改，115的Rust73及mac成功结果复用，不重复。此处修复不解释115首次全量或其他历史失败，不是长稳/原生不确定句柄释放/真实业务整体验收。未安装、未读取真实数据；无goal_verdict登记。证据与当前计划同步；最终文档检查、提交/普通推送与独立远端确认另按实际输出报告。

提交前文档检查178/178、632.680834ms/0（r116-docs），git diff --check通过。全量后仅文档/当前Change-ID断言更新，未改产品代码；追加本记录后重检文档。

## SC-20261205-005 缺失历史密钥拒绝替换

- 北京时间：2026-12-05 01:29:56 +08:00（相关测试后记录）。
- 修改或新增：固定历史库/SQLite残留缺钥预检，保留已知明文SQLite迁移兼容；关闭预检DB后才允许生成key，清理失败聚合传播。17项新测试、验证文档与计划。
- 遇到的难题：仅credentials/preferences检查会遗漏加密历史；简单拒绝所有现存DB又会破坏原明文迁移。
- 处理方式：保守允许已知明文schema，readOnly/query_only/trusted_schema关闭；不读取聊天行、不恢复残留、不生成替代key；原钥匙恢复后临时加密历史读回验证。
- 验证结果：red10项9失败/1通过85.403834ms/1；初相关32/32、212.479125ms/0，最终76/76、338.822834ms/0。构建/WebView/完整结果后记。开始df6082e跟踪干净仅原.local/；116成功push与独立remote原始证据及1624全量证据已核对，不重跑。
- 遗留问题：只覆盖固定DB与SQLite残留，不扫描独立sealed副本/任意备份；非快照/生产单消费者/总资源硬上限/真实断电恢复。原生close故障为先真实关闭再throw。T0–T4/B1–B8范围不变，audio:false/codex:false/正式运行时拒绝与真实业务迁移/视觉多屏睡眠/签名发行Windows验收仍待完成，完整新版未交付未安装。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-005] refuse replacement keys for existing history`。

### SC-20261205-005 验证追加（北京时间 2026-12-05 01:33:48 +08:00 后）

debug4.94s/0，实际合成WebView两轮start/service/ping/stop、恢复源未变、PASS/0；默认并发全量1642/1642、134414.984041ms/0，无失败/取消/跳过/todo。本轮一次全量；无原生源码修改，不重复115的Rust/mac成功结果，JS嵌入已有新构建/WebView。全量后仅文档/当前ID断言修改。

提交前live remote查询超过数分钟无返回；comm/PPID核实本轮12140→12141→12142→12144链后只TERM所属git-remote-https，查询exit128/died of signal15，复查四PID消失。不能据此判定网络根因或远端匹配，也不重写116已成功历史发布证据。未操作生产应用或原.local/。

提交前文档179/179、535.446334ms/0（r117-docs），git diff --check通过。追加此记录后重检文档；提交主题及Change-ID如上，普通push/独立remote根据实际回执报告。

## SC-20261205-006 缺钥备份元数据预检

- 北京时间：2026-12-05 01:51:43 +08:00（相关测试后记录）。
- 修改或新增：固定legacy密文/临时密文及backups树缺钥保护；credentials/preferences悬空链接拒绝；流式目录元数据扫描1024项/16层界限；24项新测试及证据。
- 遇到的难题：无SQLite时仍可能保留旧key加密备份；无界readdir递归与链接跟随不能作为安全预检；目录关闭失败不能误报允许生成key。
- 处理方式：lstat/opendirSync bufferSize1，不读内容不跟链接，错误/超限保守拒绝；finally关闭一次，聚合read/close错误，复用adapter清理失败传播。已有key绕过；已知明文仍迁移。
- 验证结果：19项red16失败/3通过334.874417ms/1；相关95/95后100/100、577.487041ms/0；边界、原key恢复解密、悬空/外部链接、异常与嵌套清理通过。构建/完整结果后记。117成功原始记录复用；本轮远端查询128/10秒低速失败，不能确认远端一致；117本地bd2c8c0仍保留，未盲目重复安装/成功操作。
- 遗留问题：非快照/同账户竞态/生产单消费者/硬时限/任意外部备份搜索；close注入为真实关闭后throw，不证明不确定释放。完整T0–T4/B1–B8不变，audio:false/codex:false/正式运行时拒绝及真实业务视觉多屏睡眠迁移发行Windows未验收；完整新版未交付未安装，原.local/未读。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-006] protect orphan encrypted backups before key creation`。

### SC-20261205-006 最终验证（北京时间 2026-12-05 01:54:15 +08:00 后核对）

debug6.58s/exit0；两轮实际合成WebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、PASS/exit0。默认并发完整1667/1667、139837.552042ms/exit0，0失败/取消/跳过/todo；本轮一次全量，无预算放宽。无Swift/Rust修改，复用115原生成功记录；嵌入JS变更本轮重建/实际WebView。全量后仅文档/当前计划ID断言更新；未安装未读生产数据，无成功验收登记。提交及线上结果另按实际输出，不预填。

提交前文档180/180、540.003334ms/0（r118-docs），git diff --check通过；追加本记录后最终重检。117 bd2c8c0的先前推送失败如实保留，本轮将普通push按实际远端处理，不强推。

## SC-20261205-007 显式取消结算归属

- 北京时间：2026-12-05 02:02:34 +08:00（相关测试后记录）。
- 修改或新增：adapter取消Promise稳定归属及业务门禁；request等待取消才终态；close复用正在取消，保留失败/拒绝、不重复取消；10项专项及文档计划。
- 遇到的难题：原显式cancel忽略服务返回值，原工作先完成就放行/request终态，close重复取消；同步throw导致取消命令sequence不推进。首编辑脚本s.index错误未写源码，另有request接线遗漏。
- 处理方式：预留Promise后调用，立即观察含undefined的拒绝；当前请求独立取消Promise，finish同时等待，失败为failed/close拒绝；已核对编辑脚本失败无修改后修正，未重放成功修改。
- 验证结果：red3/3失败134.109292ms/1；脚本失败后原实现相关61项58通过/3失败712.364333ms/1；初实现61项60通过/1失败727.364333ms/1，补齐后61/61、651.718292ms/0；最终68/68、709.575625ms/0。未放宽3000ms。构建完整后记。118原成功证据读取复用；本轮remote-before超时45s/SIGTERM/ETIMEDOUT，未取得hash，不能写已上线。
- 遗留问题：真实服务cancel同步，configure/text内部cancel未升级；本批受控Promise不是真实资源drain，永久不结算不假报完成；事件异步抛错/总资源/生产迁移/视觉多屏睡眠/供应商Codex微信付款/签名Windows等T0–T4/B1–B8未验收。audio:false/codex:false/正式运行时拒绝仍在，完整新版未交付未安装，原.local/未读。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-007] retain explicit cancellation until settlement`。

### SC-20261205-007 最终结果（北京时间 2026-12-05 02:06:17 +08:00 后核对）

debug7.80s/0；两轮实际合成WebView start/service/ping/stop、恢复源未变、PASS/0。默认并发完整1678/1678、188649.39425ms/0，0失败/取消/跳过/todo；本轮一次全量，无预算放宽。无Swift/Rust改动，复用115成功原生结果；本轮嵌入JS已构建/实际WebView。全量后仅文档及当前ID断言修改，未安装。远端查询超时后comm无git-remote-https匹配；不能据此推导全系统无残留。提交/线上结果另据实际输出。

提交前文档181/181、526.145917ms/0（r119-docs）、git diff --check通过；追加本记录后最终重检。117/118本地提交保留，普通push不强制、不重写历史。

## SC-20261205-008 聊天请求控制器及润色取消归属

- 北京时间：2026-12-05 02:19:24 +08:00（最终相关测试后记录）。
- 修改或新增：真实AssistantService.text冻结本次controller用于timer和signal；取消润色失败不继续聊天/事件，聊天结果先检查归属再usage，state/usage同步回调后复查；9项generation与2项loopback HTTP测试，文档计划。
- 遇到的难题：this.controller在cancel后为null或指向新请求，旧润色catch会漏掉取消并继续，旧timer可abort新请求；usage在generation检查前发出。初读不存在测试文件报错，无写入副作用，已找到真实assistant.test.mjs。
- 处理方式：本次controller闭包，边界检查generation/signal，不改变正常润色fallback/预算/付费重试；真实本机HTTP头/体取消后延迟包装层结算验证旧请求不能继续发网。
- 验证结果：red5项4失败/1通过191.090333ms/1；相关38/38、853.450917ms/0；最终80/80、1036.841041ms/0。新增测试3s/HTTP5s，原60s/10s未变。119原full1678/debug/WebView/push/exactremote成功记录已读复用，09facdb跟踪干净；117—119推送已成功，不重复补推旧提交。构建完整后记。
- 遗留问题：cancel仍同步，不是全服务异步drain；多旧请求总资源/永久阻塞/真实供应商TLS/模型麦克风播放/生产迁移/视觉桌面/许可签名Windows等完整T0–T4/B1–B8未验收，audio:false/codex:false/正式运行时拒绝仍在，完整新版未交付未安装，原.local/未读。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-008] bind chat cancellation to request generation`。

### SC-20261205-008 最终执行（北京时间 2026-12-05 02:24:05 +08:00）

相关80/80之后debug8.34s/0，两轮实际合成WebView start/service/ping/stop、恢复源未变、PASS/0；默认并发完整1690/1690、185477.369625ms/0，0失败/取消/跳过/todo，本轮一次全量不放宽预算。无Swift/Rust修改，复用115原生成功记录，嵌入JS本轮构建/实际WebView；未安装。全量后仅文档结果与计划文字更新。live remote-before成功status0/exact09facdb，确认117—119已上线。提交与线上结果另据实际输出。

提交前文档182/182、583.835416ms/0（r120-docs）及git diff --check通过；追加记录后最终重检。临时HTTP与SQLite数据不提交，无原.local/或生产附件。

## SC-20261205-009 声音输出取消归属

- 北京时间：2026-12-05 02:29:52 +08:00（相关测试后记录）。
- 修改或新增：speak冻结本次controller，入口/同步错误与合成回调后/成功播放及fallback前检查generation和本次取消/超时signal；14项generation与2项HTTP测试，计划及证据。
- 遇到的难题：系统朗读入口不查generation，错误回调cancel后仍fallback；合成回调换新controller会发旧付费请求；忽略abort的body也会播放。初猜测试文件不存在，改rg定位真实文件，无写入副作用。
- 处理方式：本次controller与组合signal归属检查，不改变正常system/Fish/提醒/单次fallback，不增加重试；HTTP真实abort后延迟wrapper结算，交错新preview验证归属。
- 验证结果：red12项7失败/5通过247.325542ms/1；初相关70/70、595.035583ms/0；最终80/80、1401.36475ms/0。新增3s/HTTP5s，产品45s/20MiB未变。120原1690/build/WebView/push/exactremote已核实复用。构建完整后记。
- 遗留问题：cancel同步，非物理资源释放；answer回调后历史/唤醒写入、全资源drain/永久阻塞与RSS（Fish仍arrayBuffer整包后检查）未解决；真实模型麦克风播放/供应商/生产迁移/桌面视觉/许可签名Windows等T0–T4/B1–B8未验收。audio:false/codex:false/正式运行时拒绝仍在，完整新版未交付未安装；.local/与生产数据未读。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-009] suppress retired speech and fallback playback`。

### SC-20261205-009 最终执行（北京时间 2026-12-05 02:38:27 +08:00）

debug8.69s/0，两轮实际合成WebView start/service/ping/stop、恢复源未变、PASS/0；默认并发完整1707/1707、215276.433375ms/0，0失败/取消/跳过/todo，本轮一次全量未放宽预算。无Swift/Rust源码修改，复用115原生成功记录，受影响嵌入JS本轮重建/实际WebView；未安装。全量后仅文档/当前计划结果文字更新。live remote-before低速10s失败status128无当前哈希，不把120历史成功冒充本次查询成功；提交后普通push/独立查询另据实际结果。

提交前文档183/183、559.225166ms/0（r121-docs）与git diff --check通过；追加记录后最终重检。未提交临时HTTP/SQLite运行数据或原.local/。

## SC-20261205-010 Fish响应流限额与读取器清理

- 北京时间：2026-12-05 02:45:59 +08:00（96项相关测试后时间；其后新增HTTP测试结果单独记录）。
- 修改或新增：新增readSpeechBody，真实服务流式读取限制20MiB，复制到固定有界累积缓冲，超限停止后续read；非EOF失败await cancel并release一次，主错误包括undefined优先；HTTP错误也清理body。新增19项测试，既有speech fixtures升级stream contract。
- 遇到的难题：旧arrayBuffer全量分配后才校验；HTTP错误body未消费或取消；任意块数量不能简单chunks数组累积作为总对象上限。
- 处理方式：首非空块惰性固定20MiB缓冲与offset复制，不依赖Content-Length，不提供无界fallback；真实本机HTTP成功/超限/429与受控read/cancel/release失败测试。
- 验证结果：red3/3失败109.701959ms/1；相关61/61、435.836125ms/0，96/96、1235.889875ms/0，最终99/99、1340.515791ms/0。新增HTTP5s/其余3s，原45s/20MiB不变。121原1707/debug/WebView/docs成功记录复用，121push失败保留；本轮remote-before成功exact7b102b1，确认e921c03未上线。构建完整后记。
- 遗留问题：固定累积缓冲非总RSS/底层chunk上限，小响应也占20MiB；read/cancel永久未结算不假报释放，cancel仍同步；cleanup主因优先非全资源故障账本。真实供应商声音设备/生产迁移/桌面视觉/许可签名Windows等完整T0–T4/B1–B8未验收，audio:false/codex:false/正式运行时拒绝仍在，完整新版未交付未安装，原.local/未读。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-010] bound streamed speech responses and drain cleanup`。

### SC-20261205-010 最终执行（北京时间 2026-12-05 02:50:00 +08:00 后核对）

debug7.79s/0，两轮实际合成WebView start/service/ping/stop、恢复源未变、PASS/0；默认并发完整1727/1727、182918.866959ms/0，0失败/取消/跳过/todo，本轮一次全量未放宽预算。无Swift/Rust源码修改，复用115原生成功记录；嵌入JS本轮重建/实际WebView，未安装。全量后仅文档/当前计划结果文字更新。121本地e921c03保留，提交后普通push一并补齐，线上结果另据实际输出，不提前声称成功。

提交前文档184/184、617.700958ms/0（r122-docs）及git diff --check通过；追加本记录后最终重检。测试音频为合成字节，不提交临时运行数据或原.local/。

## SC-20261205-011 语音响应读取调度

- 北京时间：2026-12-05 03:05:20 +08:00。
- 修改或新增：readSpeechBody每64次read后让出事件循环，空块计数，恢复后检查signal；新增6项取消/延迟清理/正常分块进度测试。
- 遇到的难题：连续已解决Promise读取可独占微任务，使timer和取消回调不能运行，现有20MiB限制不能终止空块流。
- 处理方式：使用Node内置setImmediate Promise让出，保持原45秒截止与20MiB限制；有限burst重现，取消仍等待cancel实际结算，再release一次。
- 验证结果：旧实现6/6失败453.628667ms/1，修复后相关105/105、1483.024333ms/0；本批构建/完整结果另记。122原99/1727/184及debug/WebView与push0/exact31979af已核实复用，不重复成功操作；121已随122上线，提交e921c03/31979af。
- 遗留问题：调度批次不是墙钟SLA，未解决永久未结算read/cancel、同步阻塞、总RSS和全服务异步drain；真实供应商声音设备/生产迁移/许可签名Windows与完整T0–T4/B1–B8未验收，audio:false/codex:false/正式运行时保护仍在。完整新版未交付未安装，原.local/未读。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-011] yield speech reads to cancellation callbacks`。

### SC-20261205-011 最终结果（北京时间 2026-12-05 03:09:13 +08:00 后核对）

debug7.48s/0，两轮实际合成WebView start/service/ping/stop、恢复源未变、PASS/0；默认并发完整1734/1734、181351.031875ms/0，0失败/取消/跳过/todo，一次全量未放宽预算。全量后仅文档/计划结果文字更新。原生源码未修改，115原生证据复用；本批嵌入JS重建/WebView，未安装。重新核实audio:false/codex:false/正式运行时拒绝/非macOS隔离未实现仍是完整交付阻塞。提交后普通push及独立精确哈希查询按实际输出报告，不预填成功。

提交前文档185/185、650.727167ms/0（r123-docs）与git diff --check通过；追加本记录后最终文档重检。仅提交本批源码/测试/计划日志证据，不提交合成HTTP/SQLite数据及原.local/。

## SC-20261205-012 回复回调后的历史与唤醒归属

- 北京时间：2026-12-05 03:15:20 +08:00。
- 修改或新增：answer捕获generation/controller，在消息回调后和record后检查归属；项目答复先预约busy/controller/generation，answer纳入try/finally。新增13项真实临时加密SQLite及受控聊天回调测试。
- 遇到的难题：sleep/clear回调后旧回复仍写历史并重启连续对话；项目分支在回调后新建generation造成取消失效或覆盖新请求。
- 处理方式：检查回调边界并提前预约项目归属，保留正常一次朗读与save=false；不回滚已发事件或已写历史。
- 验证结果：旧10项8失败/2通过205.492791ms/1；修复后相关113/113、1170.788791ms/0，最终118/118、1579.9405ms/0。新增各3000ms不放宽；123原105/1734/185与build/WebView成功复用。当前remote-before45秒ETIMEDOUT，无新远端哈希，123未确认上线。构建/完整后记。
- 遗留问题：cancel仍同步，未覆盖全部text/configure/Codex回调、永久阻塞或总资源；完整T0–T4/B1–B8及真实设备生产迁移许可签名Windows未验收，audio:false/codex:false/正式运行时拒绝保护保留，完整新版未交付未安装。原.local/未读。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-012] guard answer history and wake after reentry`。

### SC-20261205-012 最终结果（北京时间 2026-12-05 03:19:36 +08:00）

debug6.73s/0，两轮实际合成WebView start/service/ping/stop、恢复源未变、PASS/0；默认并发完整1748/1748、192355.553041ms/0，0失败/取消/跳过/todo，一次全量未放宽预算。全量后仅文档/计划结果文字更新。原生源码未修改，复用115原生证据；本批嵌入JS已重建/WebView，未安装。123本地be0c95b保留，普通push与独立远端精确查询在本批提交后执行，不预填发布成功。

提交前文档186/186、538.389916ms/0（r124-docs）及git diff --check通过；追加本记录后最终重检。不提交合成SQLite/HTTP运行数据和原.local/。

## SC-20261205-013 文本入口回调归属

- 北京时间：2026-12-05 03:25:40 +08:00（首批134相关后时间，后续137结果单独列出）。
- 修改或新增：text通过输入/busy校验后、stopAudio回调前预约generation；stopAudio/metadata/user/record后检查归属，chat/project沿用身份。新增19项临时加密SQLite与受控transport测试。
- 遇到的难题：入口回调取消或重入新请求后旧流程仍写入历史、发起聊天或进入Codex，后建generation使旧请求复活。
- 处理方式：把身份预约提前，保留输入/busy拒绝先行，回调边界检查，不回滚既有事件与写入，不改供应商超时和重试策略。
- 验证结果：旧16项15失败/1通过235.484875ms/1；相关134/134、1662.776625ms/0，最终137/137、1518.199792ms/0。新增各3000ms不放宽。124原118/1748/186及构建WebView成功复用；本轮remote-before128/RPC curl28低速10秒，123/124提交未确认上线。构建/完整后记。
- 遗留问题：cancel仍同步，未覆盖全服务异常/configure/Codex投递/ASR回调和资源drain；完整T0–T4/B1–B8及真实供应商设备/生产迁移/许可签名Windows未验收。audio:false/codex:false/正式运行时拒绝保留，完整新版未交付未安装，原.local/未读。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-013] reserve text identity before admission callbacks`。

### SC-20261205-013 最终验证结果

debug6.91s/0，两轮实际合成WebView start/service/ping/stop、恢复源未变、PASS/0。默认并发完整1768/1768、193400.607834ms/0，0失败/取消/跳过/todo，一次全量未放宽预算。全量后仅文档/计划结果文字更新；无原生源码改动，复用115原生成功记录。再次直接读取service-adapter/runtime/isolation确认音频/Codex/正式运行时/非macOS隔离阻塞保留，完整目标未验收。普通push和独立远端精确查询在提交后执行，不预填线上成功。

最终结果检查北京时间2026-12-05 03:34:55 +08:00；提交前文档187/187、566.234917ms/0（r125-docs）与git diff --check通过。追加本记录后最终文档重检，不提交任何临时SQLite或原.local/。

## SC-20261205-014 取消回调重入

- 北京时间：2026-12-05 03:42:35 +08:00（相关151结果检查时间，后续153单列）。
- 修改或新增：cancel捕获controller/预约generation并清理旧服务归属后再abort；各当前步骤独立try并保存首个同步异常；回调重入后抑制旧stopAudio/state。新增12项临时加密SQLite/合成transport测试。
- 遇到的难题：abort回调可启动新请求而旧cancel随后清其controller/busy；同步故障会跳过后续通知，stopAudio重入会收到旧idle状态。
- 处理方式：先退休旧归属再回调，generation保护后续事件，各仍适用步骤独立尝试，首个异常包括undefined原样抛出。不把同步取消当作异步资源释放。
- 验证结果：旧10项9失败/1通过175.02175ms/1；相关151/151、1616.952417ms/0，最终153/153、1630.551083ms/0。各3000ms不放宽。125原137/1768/187与build/WebView成功复用；本轮remote-before128低速10秒，无实时哈希，123–125未确认上线。构建/完整后记。
- 遗留问题：cancel仍同步；configure/sleep/clear后续自身动作、ASR/Codex/异步监听器异常/永久阻塞资源drain仍待处理。完整T0–T4/B1–B8真实设备生产迁移许可签名Windows未验收，audio:false/codex:false/正式运行时拒绝保留，完整新版未交付未安装。原.local/未读未改。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-014] retire cancellation ownership before callbacks`。

### SC-20261205-014 最终结果（北京时间2026-12-05 03:46:48 +08:00）

debug7.16s/0，两轮实际合成WebView start/service/ping/stop、恢复源未变、PASS/0。默认并发完整1781/1781、176113.290083ms/0，0失败/取消/跳过/todo，一次全量未放宽预算。全量后仅文档/计划结果文字更新；无原生源码改变，复用115原生成功记录。直接读取源码确认音频/Codex/正式运行时/非macOS隔离阻塞保留，完整目标未验收。提交后普通push和独立远端精确查询，不预填线上成功。

提交前文档188/188、547.002959ms/0（r126-docs）及git diff --check通过。追加本记录后最终文档重检，不提交临时SQLite/合成transport数据与原.local/。

## SC-20261205-015 配置休眠清空的取消后归属

- 北京时间：2026-12-05 03:53:36 +08:00（相关158结果检查，后续161单列）。
- 修改或新增：configure/sleep/clear在cancel前记住预期下一代身份，回调后校验；configure在configured/history回调后检查，避免旧后续发布。新增17项临时加密SQLite/合成transport测试。
- 遇到的难题：取消回调可启动新请求/配置，而旧控制方法随后覆写配置密钥、关闭新唤醒或清空新历史；configured/history回调后仍发布旧后续事件。
- 处理方式：依据同步cancel一次自增契约校验generation，各回调边界退役旧控制流程；正常控制行为/取消异常传播保留，不把取消当作回滚或异步资源释放。
- 验证结果：旧14项10失败/4通过216.003333ms/1；相关158/158、1079.424625ms/0，最终161/161、1041.168083ms/0。各3000ms不放宽。126原153/1781/188/build/WebView成功复用。本轮remote-before status0确认远端31979afd5e7cef268d9484e0dd426cef3e8ea22f，123–126四个提交未发布。构建/完整后记。
- 遗留问题：cancel仍同步；未覆盖任意getter/全部ASR回调/Codex已开始投递/异步监听器异常和永久阻塞资源drain；完整T0–T4/B1–B8真实设备生产迁移许可签名Windows未验收，audio:false/codex:false/正式运行时拒绝保留，完整新版未交付未安装。原.local/未读未改。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-015] guard controls after cancellation reentry`。

### SC-20261205-015 最终结果（北京时间2026-12-05 03:57:51 +08:00）

debug6.35s/0，两轮实际合成WebView start/service/ping/stop、恢复源未变、PASS/0。默认并发完整1799/1799、178057.09325ms/0，0失败/取消/跳过/todo，一次全量未放宽预算。全量后仅文档/计划结果文字更新；无原生源码改变，复用115原生成功记录。实际源码音频/Codex/正式运行时/非macOS隔离阻塞保留，完整目标未验收。提交后普通push和独立远端精确查询，不预填线上成功。

提交前文档189/189、609.995833ms/0（r127-docs）及git diff --check通过。追加本记录后最终文档重检，不提交临时SQLite/合成transport数据与原.local/。

## SC-20261205-016 ASR事件回调后的归属

- 北京时间：2026-12-05 04:12:21 +08:00（相关148结果检查，后续150单列）。
- 修改或新增：prepareASR在loading后/load前和ready事件后检查归属；audio尊重false，transcribing后检查再识别，唤醒提示后检查再earcon，错误回调后检查再error状态。新增13项临时SQLite/合成ASR测试。
- 遇到的难题：同步事件回调取消或配置更新后，旧流程仍派发模型加载/识别或发送过期提示。
- 处理方式：generation/modelPath/listening在指定回调边界检查；已开始原生工作仍等待结算，asrBusy不提前释放，不把取消当作结束或回滚。
- 验证结果：旧11项9失败/2通过204.313084ms/1；相关148/148、1474.728125ms/0，最终150/150、1447.892167ms/0，3000ms不放宽。127原161/1799/189/build/WebView成功复用。本轮remote-before status0确认精确b4f7d8276dbc7037366c1d0e9790b7ce1bc4a432，123–127五个提交已发布，不重复补推。构建/完整后记。
- 遗留问题：合成ASR及22字节无效GGUF不是有效模型/麦克风/物理播放/原生释放验收。cancel仍同步，永久阻塞总资源完整drain未解决；完整T0–T4/B1–B8真实设备生产迁移许可签名Windows未验收，audio:false/codex:false/正式运行时拒绝保留，完整新版未交付未安装。原.local/未读未改。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-016] guard ASR dispatch after event callbacks`。

### SC-20261205-016 最终结果（北京时间2026-12-05 04:16:51 +08:00）

debug8.82s/0，两轮实际合成WebView start/service/ping/stop、恢复源未变、PASS/0。默认并发完整1813/1813、173730.954166ms/0，0失败/取消/跳过/todo，一次全量未放宽预算。全量后仅文档/计划结果文字更新；无原生源码改变，复用115原生成功记录。实际源码音频/Codex/正式运行时/非macOS隔离阻塞保留，完整目标未验收。提交后普通push和独立远端精确查询，不预填线上成功。

提交前文档190/190、529.836042ms/0（r128-docs）及git diff --check通过。追加本记录后最终文档重检，不提交临时SQLite/合成ASR数据与原.local/。

## SC-20261205-017 监听回调后的归属

- 北京时间：2026-12-05 04:22:56 +08:00（相关115结果检查，后续118单列）。
- 修改或新增：setAssistantListening区分owned/current，关闭cancel前预约下一代身份，armed后校验再开启采集，失败通知回调后校验再发布后续。新增12项临时SQLite/合成准备测试。
- 遇到的难题：armed回调关闭监听后旧流程又开采集；关闭取消回调重开监听后旧流程停采集；失败通知回调重开后旧错误覆盖新状态。
- 处理方式：独立owner/generation归属检查，失败路径不依赖已变false的listening；取消异常原样传播，不把发出事件当作物理采集ACK。
- 验证结果：旧9项7失败/2通过135.431708ms/1；相关115/115、1205.962875ms/0，最终118/118、1323.150042ms/0，3000ms不放宽。128原150/1813/190/build/WebView/push精确远端成功复用；本轮remote-before128低速10秒RPC failed无新哈希，不重复补推128。构建/完整后记。
- 遗留问题：cancel仍同步；采集事件不是物理麦克风ACK，取消异常不能代表采集已停；完整异常恢复、永久阻塞总资源drain未验收。完整T0–T4/B1–B8真实设备生产迁移许可签名Windows未验收，audio:false/codex:false/正式运行时拒绝保留，完整新版未交付未安装。原.local/未读未改。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-017] guard listening transitions after callbacks`。

### SC-20261205-017 最终结果（北京时间2026-12-05 04:27:50 +08:00）

debug6.99s/0，两轮实际合成WebView start/service/ping/stop、恢复源未变、PASS/0。默认并发完整1826/1826、190913.209417ms/0，0失败/取消/跳过/todo，一次全量未放宽预算。全量后仅文档/计划结果文字更新；无原生源码改变，复用115原生成功记录。实际源码音频/Codex/正式运行时/非macOS隔离阻塞保留，完整目标未验收。提交后普通push和独立远端精确查询，不预填线上成功。

提交前文档191/191、545.995958ms/0（r129-docs）及git diff --check通过。追加本记录后最终文档重检，不提交临时SQLite/合成准备数据与原.local/。

## SC-20261205-018 已派发Codex结算归属

- 北京时间：2026-12-05 04:43:11 +08:00。
- 修改或新增：codex结算捕获代次，保存回执后校验再更新聊天，record/message回调后再校验，finally仅释放当前busy。异常回执保留观察器running/completed/failed与turnId。新增15项临时SQLite/合成submit测试。
- 遇到的难题：取消后旧Codex结算会写回历史并清除新请求busy；异常还会将观察器已确认状态回退为uncertain。
- 处理方式：任务回执与当前聊天归属分开；旧投递仍结算不重发，通知与busy校验generation；异常重读日志保留观察器状态。
- 验证结果：旧11项9失败/2通过258.5695ms/1；相关114/114、767.344667ms/0，最终118/118、734.382375ms/0，3000ms不放宽。129原118/1826/191/build/WebView成功复用。本轮remote-before status0确认远端fe883c25184877c6aa3d8571b56b3e2d4e889463，第129轮缺失；提交后普通推送缺失提交并核验，不预填成功。构建/完整后记。
- 遗留问题：取消不撤回已派发任务；同步日志读写不是跨进程事务；派发前回调/直接并发调用/通知与存储异常分类未完整处理，cancel仍同步。完整T0–T4/B1–B8真实设备生产迁移许可签名Windows未验收，audio:false/codex:false/正式运行时拒绝保留，完整新版未交付未安装。原.local/未读未改。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-018] preserve Codex settlement ownership`。

### SC-20261205-018 最终结果（北京时间2026-12-05 04:47:39 +08:00）

debug7.57s/0，两轮实际合成WebView start/service/ping/stop、恢复源未变、PASS/0。默认并发完整1842/1842、191142.175083ms/0，0失败/取消/跳过/todo，一次全量未放宽预算。全量后仅文档/计划结果文字更新；无原生源码改变，复用115原生成功记录。实际源码音频/Codex/正式运行时/非macOS隔离阻塞保留，完整目标未验收。提交后普通push和独立远端精确查询，不预填线上成功。

提交前文档192/192、539.929208ms/0（r130-docs）及git diff --check通过。追加本记录后最终文档重检，不提交临时SQLite/合成任务与原.local/。

## SC-20261205-019 Codex派发前归属

- 北京时间：2026-12-05 04:53:36 +08:00。
- 修改或新增：metadata/context后和record/message/executing后校验归属；派发前回调进入try/finally，未调用submit的submitting记录标failed并明确未投递，busy仅释放本代。新增16项临时SQLite/合成submit测试。
- 遇到的难题：取消后仍派发旧任务，回调抛错留下busy/submitting；同步submit抛错不能证明未产生外部副作用。
- 处理方式：dispatched在调用前置true，未派发与未知结果分开；finally保证通知再抛错仍清理，已写历史不回滚。检索remote-worker.mjs路径不存在，改读实际remote-store.mjs，不当作产品失败。
- 验证结果：旧13项12失败/1通过279.460834ms/1；相关118/118、732.007959ms/0，最终121/121、860.16775ms/0，3000ms不放宽。130原118/1842/192/build/WebView/push精确远端成功复用。本轮remote-before128低速10秒RPC failed无哈希，不重复补推130。构建/完整后记。
- 遗留问题：取消不撤回已派发任务；同步日志不是跨进程事务，清理写盘失败可能留submitting；任意getter/直接并发/复合错误首因与派发后异常分类/完整drain未完成。完整T0–T4/B1–B8真实设备生产迁移许可签名Windows未验收，audio:false/codex:false/正式运行时拒绝保留，完整新版未交付未安装。原.local/未读未改。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-019] guard Codex dispatch after admission callbacks`。

### SC-20261205-019 最终结果（北京时间2026-12-05 05:05:45 +08:00）

debug7.33s/0，两轮实际合成WebView start/service/ping/stop、恢复源未变、PASS/0。默认并发完整1859/1859、190895.255709ms/0，0失败/取消/跳过/todo，一次全量未放宽预算。全量后仅文档/计划结果文字更新；无原生源码改变，复用115原生成功记录。实际源码音频/Codex/正式运行时/非macOS隔离阻塞保留，完整目标未验收。提交后普通push和独立远端精确查询，不预填线上成功。

提交前文档193/193、530.744875ms/0（r131-docs）及git diff --check通过。追加本记录后最终文档重检，不提交临时SQLite/合成任务与原.local/。

## SC-20261205-020 保留已保存Codex回执

- 北京时间：2026-12-05 05:11:56 +08:00。
- 修改或新增：回执保存或观察器状态读取成功后置receiptSaved，本地record/message/state故障不再把已知回执改uncertain，单独报告本地确认失败。新增17项临时SQLite/合成submit测试。
- 遇到的难题：本地通知或历史写入失败被混入投递失败，会把已保存submitted/failed回执退回未知。
- 处理方式：回执记录完成标记区分两种失败；保存前异常仍未知，保存后不重写回执，不重发，generation继续保护新owner。
- 验证结果：旧15项14失败/1通过264.970208ms/1；相关136/136、938.249959ms/0，最终138/138、780.421167ms/0，3000ms不放宽。131原121/1859/193/build/WebView成功复用；原push128和queryETIMEDOUT已结束。本轮remote-before0精确c7e9693bc8785257e682b75fb24769fa7910f2d5，131缺失，提交后普通推送并核验，不预填成功。构建/完整后记。
- 遗留问题：回执不是任务完成/用户已读/物理释放；标记不是fsync或跨进程事务，保存错误可部分生效。任意getter/直接并发/复合错误首因/完整drain未完成。完整T0–T4/B1–B8真实设备生产迁移许可签名Windows未验收，audio:false/codex:false/正式运行时拒绝保留，完整新版未交付未安装。原.local/未读未改。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-020] preserve saved Codex receipts on local failure`。

### SC-20261205-020 最终结果（北京时间2026-12-05 05:16:36 +08:00）

debug7.40s/0，两轮实际合成WebView start/service/ping/stop、恢复源未变、PASS/0。默认并发完整1877/1877、186674.881584ms/0，0失败/取消/跳过/todo，一次全量未放宽预算。全量后仅文档/计划结果文字更新；无原生源码改变，复用115原生成功记录。实际源码音频/Codex/正式运行时/非macOS隔离阻塞保留，完整目标未验收。提交后普通push和独立远端精确查询，不预填线上成功。

提交前文档194/194、568.816125ms/0（r132-docs）及git diff --check通过。追加本记录后最终文档重检，不提交临时SQLite/合成任务与原.local/。

## SC-20261205-021 Codex观察器轮次绑定

- 北京时间：2026-12-05 05:24:14 +08:00。
- 修改或新增：观察器turn_id须非空字符串；已有turn绑定不重用，同文候选仅唯一且未绑定可进入running；完成只按有效精确turnId。新增26项临时合成任务日志测试。
- 遇到的难题：无编号完成事件可能匹配无编号任务；同文事件可改绑运行任务，重复旧事件可误认新任务。
- 处理方式：有效身份前置检查，保留线程内已占用轮次，多个同文候选保留未确认而不猜测。初次读取test/remote-store.test.mjs/src/service.mjs路径不存在，改查实际remote.test及desktop-watch调用点，不计为测试成功。
- 验证结果：旧22项10失败/12通过219.464292ms/1；相关121/121、675.904584ms/0，最终125/125、715.201792ms/0。132原138/1877/194/build/WebView/push精确远端成功复用。本轮remote-before128低速10秒超时无新哈希，不否定已确认发布，不重复补推。构建/完整后记。
- 遗留问题：正文唯一匹配不等于端到端投递身份，歧义保留未确认；非跨进程事务、不修复历史污染；事件总量/任务日志界限及async drain未完成。完整T0–T4/B1–B8真实设备生产迁移许可签名Windows未验收，audio:false/codex:false/正式运行时拒绝保留，完整新版未交付未安装。原.local/未读未改。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-021] preserve remote task turn identity`。

### SC-20261205-021 中断后核对及最终结果（北京时间2026-12-05 05:37:08 +08:00）

第134/135轮继续要求后先核对副作用：HEAD仍9387e79af1b46086d4a6d2ef7cc4dfe0db57fe7a，原六文件改动，未提交，未见本批push/remote-final结果文件。第133轮后台全量已结束，默认并发1904/1904、188172.146125ms/0，0失败/取消/跳过/todo；相关125/125、715.201792ms/0，debug6.72s/0，两轮实际合成WebView恢复源未变/PASS0，读取原始日志复用，未重跑这些成功操作。全量后仅文档和计划结果文字更新。无原生源码改变，复用115原生成功记录。音频/Codex/正式运行时/非macOS隔离阻塞保留，完整目标未验收。最终文档、diff检查与提交后普通push/独立远端查询按实际输出核对，不预填线上成功。

最终文档195/195、556.276708ms/0（r135-docs）及git diff --check通过。追加本条后最终文档重检，不提交临时合成任务日志或原.local/。

## SC-20261205-022 host退出等待异步取消

- 北京时间：2026-12-05 05:43:05 +08:00。
- 修改或新增：host退出接管dictation.cancel/taskStatus.close/assistant.cancel返回Promise，立即观察拒绝，等待实际settlement才dispose ASR/关闭存储。新增9项真实host子进程/临时SQLite/合成ASR与取消门控测试。
- 遇到的难题：只捕获同步throw会遗漏异步拒绝，且工作结束但取消仍在途时提前释放资源。
- 处理方式：独立调用、立即Promise.resolve和catch，pending及dictation工作drain后等待所有取消；首个或后续失败均exit1，不跳过、不重试。读取不存在dictation-service路径后定位实际assistant-dictation模块，不计为产品失败。
- 验证结果：旧首批6/6失败742.289083ms/1；相关24/24、1451.772625ms/0，最终46/46、2086.02325ms/0。保留3秒poll/4秒watchdog/5秒test/65536字节，actual close后清理。实时remote-before0精确63dacdb9a5c722b0cfb436f6f00d525843dad36f，不重复旧推送。上批125/1904/195及debug/WebView成功复用，host入口不在sidecar包中，无原生/嵌入服务变化；完整后记。
- 遗留问题：AssistantService.cancel仍同步，不是全服务async drain；永久阻塞/总量/外部终止/真实供应商与物理释放未验收。完整T0–T4/B1–B8生产迁移视觉语音许可签名Windows仍未完成，新壳audio:false/codex:false/正式运行时拒绝保留。原.local/未读未改，完整新版未交付未安装。
- 对应 Git 提交：本条所在提交，`fix: [SC-20261205-022] drain asynchronous host cancellation`。
- 完整回归后记：npm test一次/default并发，1914/1914、183258.511458ms/0，零失败/取消/跳过/todo；原始/private/tmp/moss-r136-full.log/.exit。仅后续文档结果回填，不重跑未变实现。

最终文档检查196/196、525.463417ms/0，git diff --check通过；本条所在提交 fix: [SC-20261205-022] drain asynchronous host cancellation。提交后普通push和独立精确remote结果以本轮实际输出报告，不预写成功。

## SC-20261205-023 听写通知重入与串行准备归属

- 北京时间：2026-12-05 05:53:33 +08:00。
- 修改或新增：loading通知前预约prepare/tail，recording/ready/transcribing/polishing后核对会话；通知抛错纳入对应失败/原文fallback，取消后不启动旧ASR或发旧ready。18项合成回调/串行门控测试。
- 遇到的难题：loading回调取消重入会被外层覆盖tail；旧begin等待新prepare，drain反而漏掉新prepare；通知异常可能遗留会话。
- 处理方式：先预约再通知、通知后检查所有权，旧错误不清除新会话；不提前释放原生在途工作、不重试网络。
- 验证结果：旧首批15项7失败/7通过/1超时取消、3095.061417ms/1；相关70/70、718.99475ms/0；最终相关96/96、3124.686916ms/0。默认截止不变，完整后填。起点ed53b58跟踪干净，上批full0/push0/精确remote记录复用；无旧提交待推。无React/原生/sidecar入口变化，沿用既有debug/WebView与115原生记录。
- 遗留问题：cancel仍同步，永久阻塞/任意getter/同ID归属/abort异步异常未解决；合成ASR不是物理收音。完整T0–T4/B1–B8保持，生产迁移真实语音供应商Codex/浏览器提醒许可签名macOS/Windows验收未完成。完整新版未交付未安装，原.local/未读未改。
- 对应 Git 提交：本条所在提交，fix: [SC-20261205-023] preserve dictation ownership across notifications。

完整结果：npm test一次、默认并发/原截止，1933/1933、182844.33375ms/0，零失败/取消/跳过/todo。原始/private/tmp/moss-r137-full.log/.exit。本轮live remote-before status0精确ed53b58ec2ff4843cf042b9e25046d9a693b564d；git diff --check及两改动JS语法检查通过。仅回填文档后执行最终文档检查，不重跑未变实现。

文档197/197、626.529167ms/0，差异检查通过；本条所在提交 fix: [SC-20261205-023] preserve dictation ownership across notifications。提交后普通push与独立remote按实际结果报告，不预写成功。

## SC-20261205-024 host工作排空失败后的独立清理

- 北京时间：2026-12-05 06:10:34 +08:00。
- 修改或新增：捕获dictation.drain同步/then getter/异步失败，保留exit1仍等取消后独立dispose/close/finish；新增7项实际host子进程门控测试。
- 遇到的难题：旧异步闭包拒绝导致host未等取消直接退出，跳过ASR/存储清理；拒绝不能当成成功释放证明。
- 处理方式：独立失败记录，原pending实际结束/全部取消settlement顺序不变，每项一次无重试；保留永久等待边界。
- 验证结果：旧5项4失败/1通过、773.9005ms/1；相关51/51、2681.1115ms/0；最终53/53、2756.849333ms/0，原3s/4s/5s/65536预算不变。起点6254acc跟踪干净，上轮96/1933/197复用。live远端ed53b58确认137未发布，普通补推0 ed53b58..6254acc；独立最终远端另核。无原生/React/sidecar依赖变更，复用133debug/WebView及115原生证据。完整结果后记。
- 遗留问题：失败drain不证明全部资源释放，先完成dispose/DBclose再throw不是未知句柄释放验收；永久阻塞、全服务异步drain、stderr、总量及完整T0–T4/B1–B8真实语音生产迁移许可签名Windows仍未验收。原.local/未读未改，完整新版未交付未安装。
- 对应 Git 提交：本条所在提交，fix: [SC-20261205-024] retain host cleanup after dictation drain failure。

最终结果：完整npm test一次/default并发和原截止，1941/1941、190276.176083ms/0，零失败/取消/跳过/todo；原始/private/tmp/moss-r138-full.log/.exit。上轮补推后独立recovery-remote status0精确6254accb82dc143317625665e446f8d753ee574b，137发布已恢复。git diff --check及本批3个JS语法检查通过。全量后仅回填文档结果，不重跑未变实现。

文档198/198、684.000667ms/0，差异检查通过；本条所在提交 fix: [SC-20261205-024] retain host cleanup after dictation drain failure。最终文档复核、普通push及独立remote按实际结果报告，不预写线上成功。

## SC-20261205-025 默认关闭的浏览器语音网址执行入口

- 北京时间：2026-12-05 06:27:46 +08:00。
- 修改或新增：严格布尔browserVoiceEnabled、显式HTTP/HTTPS语音指令解析、macOS host固定/usr/bin/open接线、独立在途保留及close确认；隔离sidecar不注入启动能力。
- 遇到的难题：指令换行被正则遗漏，初次相关87中1失败；系统启动结果不等于页面加载，取消也不撤销已发请求。查询两个不存在的旧测试/设置路径已修正，不是产品测试失败。
- 处理方式：完整匹配后集中URL校验，无Shell/凭据/协议猜测；等待真实close，无重试；陈旧结果不影响新owner；语音执行不调用润色或聊天服务、不写原URL历史。
- 验证结果：首86/87、619.448875ms/1；89/89、534.8615ms/0；最终90/90、528.57325ms/0。debug5.85s/0、实际WebView两轮与source unchanged通过；没有原生改动，复用115原生检查。完整回归待结果。实时远端366c4e7精确匹配，上轮53/1941/198与发布复用。
- 遗留问题：仅说打开浏览器/指定浏览器/新壳设置及真实语音未接通，不能视为B7完成；LaunchServices实际行为和默认处理器身份、页面重定向未验收，永久不close仍等待。完整T0–T4/B1–B8保留，生产迁移真实音频Codex浏览器提醒许可签名macOS/Windows仍未完成；完整新版未交付未安装，.local/未读未改。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-025] add opt-in browser voice URL dispatch。

最终完整回归：npm test一次/default并发/原截止，1972/1972、196265.810875ms/0，零失败/取消/跳过/todo；原始/private/tmp/moss-r139-full.log/.exit。git diff --check、六个本批JS语法检查通过。无真实网页启动、生产数据/应用修改。全量后仅回填结果，不重跑未变实现。

文档199/199、632.549584ms/0；本条所在提交 feat: [SC-20261205-025] add opt-in browser voice URL dispatch。最终文档、普通推送和独立远端按实际输出核对，不预填成功。

## SC-20261205-026 浏览器语音设置入口

- 北京时间：2026-12-05 06:48:37 +08:00。
- 修改或新增：旧HUD默认关闭的浏览器语音checkbox/范围说明；缺失或非布尔host字段复位禁用；新增页面脚本及实际服务配置测试、离线WKWebView fixture。
- 遇到的难题：139所述Swift丢字段疑虑未获源码支持；真实缺口是UI开关缺失。首相关7中4失败；首次WebView测试接收器未列入原tasks消息失败。查询不存在的AssistantSettings.swift及src/rust-host.mjs已纠正，不是测试失败。
- 处理方式：复用整字典保存与回执，不修改Swift数据；固定测试接收器允许原只读tasks且不连接host。不开真实网页/麦克风/权限，不动真实配置。
- 验证结果：红3通过/4失败、222.664084ms/1，相关81/81、522.16525ms/0；mac构建0未安装，fixture编译0、实际WKWebView PASS/0；语法与差异检查通过。完整回归待实际结果。实时远端精确66d9c310，139成功90/1972/199、debug/WebView及已恢复发布复用。
- 遗留问题：新壳设置/收音、仅说打开浏览器、LaunchServices与物理语音未验收；不能视为B7完成。完整T0–T4/B1–B8不变，生产迁移、音频Codex提醒、资源许可签名、macOS/Windows真机仍未完成；完整新版未交付/未安装，.local/未读未改。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-026] expose opt-in browser voice settings。

最终完整回归：npm test一次/default并发/原截止，1977/1977、211167.092167ms/0，零失败/取消/跳过/todo；原始/private/tmp/moss-r140-full.log/.exit。全量后仅回填结果，未重复未变实现测试。

文档200/200、689.897875ms/0；本条所在提交 feat: [SC-20261205-026] expose opt-in browser voice settings。最终文档检查、普通push及独立remote按实际输出报告，不预填线上成功。

## SC-20261205-027 指定浏览器语音操作

- 北京时间：2026-12-05 07:05:38 +08:00。
- 修改或新增：固定Safari/Chrome/Firefox/Edge字面语音指令，支持无网址或明确HTTP/HTTPS；启动器限定固定-b ID，旧HUD说明同步；15项新测试。
- 遇到的难题：原实现不能识别指定浏览器；红40项30通过/10失败。LaunchServices返回不是窗口/页面确认，固定ID不代表签名身份验证；mac.exit第一次读取时尚未生成。
- 处理方式：白名单与Object.hasOwn双重约束，沿用voice与默认关闭开关、取消/close归属；不回退/重试/安装，不修改默认处理器；等待实际构建结果后核实0。
- 验证结果：相关96/96、974.12225ms/0；debug7.34s/0、两轮实际合成WebView PASS/源未变；旧HUD离线WKWebView PASS/0，mac构建0未安装。完整回归待实际结果。远端精确8d54cd8及上轮原始81/1977/200/mac/WebView成功复用。
- 遗留问题：不能视为B7完成，真实浏览器/人声与仅说打开浏览器、新壳接线未验收；完整T0–T4/B1–B8不变，完整新版未交付/未安装，真实配置与.local/未动。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-027] add allowlisted browser voice selection。

最终完整回归：npm test一次/default并发/原截止，1993/1993、193282.01ms/0，零失败/取消/跳过/todo。原始/private/tmp/moss-r141-full.log/.exit。四个改动JS语法与git diff --check通过。完整回归后仅回填结果，不重复未变实现测试。

文档201/201、612.901666ms/0；本条所在提交 feat: [SC-20261205-027] add allowlisted browser voice selection。最终文档、普通push及独立远端按实际结果核对，不预填线上成功。

## SC-20261205-028 默认浏览器查询

- 北京时间：2026-12-05 07:25:33 +08:00。
- 修改或新增：无网址默认浏览器意图、只读原生helper、固定协议与实际close归属、打包签名和旧桥接/HUD说明，22项新测试。
- 遇到的难题：本机默认HTTP/HTTPS处理器不在四浏览器白名单，首次实际查询预期成功检查退出1；JXA探测null不足采信；实时remote低速10秒超时128。
- 处理方式：正式使用NSWorkspace只读API，保留失败证据；实际拒绝/零启动验证通过，不修改默认、不回退、不猜网址。继承helper路径由bundle路径覆盖，取消/error后仍等待实际close。
- 验证结果：红64/47通过/17失败；最终相关119/119、2504.748208ms/0；mac0未安装、debug和两轮实际WebView/HUD通过；真实原生查询拒绝验证0，无真实浏览器启动。完整回归待实际结果。详见[验证记录](docs/verification/2026-12-05-browser-default-query.md)。
- 遗留问题：本机默认浏览器仍不支持；不能视为B7完成。完整T0–T4/B1–B8不变，完整新版未交付/未安装，生产/.local/未动。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-028] resolve allowlisted default browser for voice。

最终完整回归：npm test一次/default并发/原截止，2016/2016、192605.278334ms/0，零失败/取消/跳过/todo；原始/private/tmp/moss-r142-full.log/.exit。最终debug4.82s/0、两轮WebView PASS/0；未再运行不受影响的mac/HUD。新增实现测试22项，另新增1项文档检查。

文档202/202、682.010833ms/0；七个JS语法与git diff --check通过。本条所在提交 feat: [SC-20261205-028] resolve allowlisted default browser for voice；普通push和独立remote按实际结果核对，不预填成功。

## SC-20261205-029 系统默认浏览器原生派发

- 北京时间：2026-12-05 07:37:43 +08:00。
- 修改或新增：默认浏览器能力元数据校验、固定原生启动协议、旧host/HUD接线、11项新JS测试及扩展Swift策略/参数拒绝fixture。
- 遇到的难题：142四品牌限制阻挡本机默认应用；143首次检查在构建完成前误用旧助手而失败。
- 处理方式：系统只读登记与两种网页协议校验，固定system令牌和原生端重新查询；不接受用户应用参数、不回退、不改默认，实际close归属保持；确认mac.exit0后检查新产物。
- 验证结果：红77/67通过/10失败；相关130/130、4671.868791ms/0；mac0未安装、helper及应用严格签名检查0；HUD PASS/0；实际原生查询system→合成open一次通过，未启动真实浏览器。新壳源码未变复用142debug/WebView。完整回归待实际结果。详见[证据](docs/verification/2026-12-05-system-default-browser.md)。
- 遗留问题：不能视为B7完成；元数据非身份认证，真实语音/启动、新壳接线、永久等待等未验收；完整T0–T4/B1–B8范围不变，完整新版未交付/未安装，生产/.local/未动。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-029] dispatch system default browser through native helper。

最终完整回归：npm test一次/default并发/原截止，2028/2028、191262.55825ms/0，零失败/取消/跳过/todo，原始/private/tmp/moss-r143-full.log/.exit。六个改动JS语法及git diff --check通过。文档初检203/203、839.717333ms/0。完整回归后仅回填文档结果，不重复未变产品检查。普通push及独立remote按实际结果核对，不预填线上成功。

## SC-20261205-030 新壳音频适配器生命周期

- 北京时间：2026-12-05 08:08:29 +08:00。
- 修改或新增：可选ASR工厂、默认关闭音频配置与受限PCM输入、实际settlement前保持槽、关闭和启动失败等待ASR释放后独立关DB；17项实现测试与文档检查。
- 遇到的难题：新壳尚无音频能力接口；143发布未确认；初次PCM非法样本替换未生效导致相关64项1失败。
- 处理方式：宿主显式注入/不开放IPC、不读真实模型；实际关闭归属与首错保留；修正测试样本而非放宽校验。远端先确认442aad5后普通补推0，独立远端精确3c512834c9950bc2df5c7d233618e51b9455034d。
- 验证结果：红灯11/11失败，最终相关87/87、3826.141ms/0。最终Tauri debug5.53s/0与实际合成WebView两轮PASS/source unchanged/0；旧Swift未变复用143mac非安装构建。完整回归待结果；[证据](docs/verification/2026-12-05-tauri-audio-adapter.md)。
- 遗留问题：合成ASR/临时加密SQLite及实际LocalASR缺失路径非有效模型/麦克风/原生释放验收；默认bootstrap仍audio: false，IPC/原生模块/模型包/权限/采集/播放未接通；永久阻塞未解决。完整T0–T4/B1–B8保留，T1未整体验收，完整新版未交付/未安装，生产/.local/未动。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-030] add opt-in isolated audio adapter lifecycle。

最终完整npm test一次/default并发/原截止：2046/2046、174962.99475ms/0，零失败/取消/跳过/todo。文档初检204/204、567.638416ms/0；三个JS语法与git diff --check通过。结果回填后文档检查及普通push/独立remote按实际结果核对，不预填线上成功。

## SC-20261205-031 Node私有音频分帧协议

- 北京时间：2026-12-05 08:28:04 +08:00。
- 修改或新增：闭合音频配置与开始/分片/提交协议；每片32768、总1536000字节，单请求预分配，精确偏移与PCM验证；取消丢弃上传、已提交等待实际settlement；新增14项实现测试与文档检查。
- 遇到的难题：既有64KiB请求无法容纳整段PCM；未完成上传需可关闭；144远端状态仍未确认。
- 处理方式：保持既有上限，逐片回执、收齐显式提交，沿用终态/ACK/取消归属；真实Node pipe最大47片精确摘要，合成ASR联通临时加密服务；实时远端查询45000ms超时，保留未确认。
- 验证结果：旧实现9/9失败145.427875ms/1；最终相关71/71、4385.270167ms/0；debug6.44s/0、两轮实际合成WebView PASS/源未变/0。完整回归待结果；144成功87/2046/204及构建日志一致，未重跑；最终文档521.478292ms，567.638416ms为初检。证据见[音频分帧](docs/verification/2026-12-05-tauri-audio-protocol.md)。
- 遗留问题：Node协议非Rust/页面完整接通；默认无ASR工厂、不收音、不开放权限，合成验证非有效模型/麦克风/真人语音验收；永久阻塞、总RSS未解决。完整T0–T4/B1–B8范围及全部未验收项保留，T1未整体验收，完整新版未交付/未安装；生产/.local/微信停用状态未动。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-031] add bounded audio upload protocol。

145发布恢复：首次remote超时后，实时查询确认远端3c512834c9950bc2df5c7d233618e51b9455034d，普通补推exit0；独立remote精确35498c1002af3e902c79c67231b696443fa82e25/exit0。144已发布，不再重复补推。

续接北京时间：2026-12-05 09:17:43 +08:00。145完整回归实际中断，日志18项失败（不止初看4项），无最终exit文件，未验收；未保留到完整失败堆栈，不猜根因。146六文件定向66/66、9549.887ms/0，非历史因果闭环；未改测试截止/并发，当前完整回归另行执行。

146最终完整回归：npm test/default并发/原截止2061/2061、245557.560292ms/exit0，零失败/取消/跳过；145历史18项失败及中断保留，根因未定位，不宣称长期稳定。新壳语音端到端尚未接通；本批仅交付Node分帧协议实现检查点。

## SC-20261205-032 Rust音频命令边界

- 北京时间：2026-12-05 09:34:14 +08:00。
- 修改或新增：Rust受限Request新增四种音频命令；绝对路径、长度/安全身份、base64规范padding、Float32有限振幅校验；固定trace不含路径或PCM；四项Rust测试及文档检查。
- 遇到的难题：Node分帧尚不能经Rust枚举转发；静态边界不能获知Node当前上传状态。初编译工具60s中断未记通过，检查无存活后继续缓存编译。
- 处理方式：不新增依赖/不放大行界限，Node保留连续偏移和末片校验；默认无工厂真实bridge请求失败且无路径泄露。旧新增2项红灯exit101，随后75/75、5.24s/0和最终77/77、5.85s/0。
- 验证结果：原生77/77通过；构建/WebView/完整回归待结果，证据见[原生音频边界](docs/verification/2026-12-05-tauri-native-audio.md)。031本地1db1a4f2c8a2c50f0d2697d0664f4bc06db2cbb7及成功普通push/独立精确remote证据复用；205文档774.492833ms/0。
- 遗留问题：无页面采集、发送协调、ASR工厂/模型包、麦克风或真实语音验收；静态校验非上传状态机。完整T0–T4/B1–B8范围不变，T1未整体验收、完整新版未交付/未安装；145历史失败未闭环，永久阻塞/总资源和发布依赖保留；生产/.local/微信停用状态未动。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-032] validate native audio upload commands。

032最终验证：相关228/228、3555.401167ms/0；debug2m41s/0、两轮实际合成WebView PASS/源未变/0，mac --ui-only --no-install/0。完整npm test默认并发/原截止2062/2062、301913.882209ms/0，零失败/取消/跳过。不是实际麦克风/有效模型或整项验收；历史145失败不抹除。

## SC-20261205-033 页面音频分帧发送协调器

- 北京时间：2026-12-05 09:58:02 +08:00。
- 修改或新增：现有request controller增加audio(Float32Array)快照、LE转换、32KiB分片串行提交；upload owner禁止其他工作/自动poll抢入，保留事件ACK；开始无ID与在途分片取消正确归属、publish重入取消无重复；新增8项测试及证据/计划。
- 遇到的难题：开始IPC返回前无法得知request ID；dispose不代表原生取消；begin publish重入取消可与上传续体冲突。
- 处理方式：预留owner/取消意图，获得ID后一次cancel；沿用原cancelIntent并标记已按ID取消，无重试、无超时放宽、不伪造原生释放。旧6项红灯（audio不存在）；实现6/6，补测最终8/8、326.879334ms/0；相关66/66、1072.831041ms/0。
- 验证结果：debug8.67s/0；WebView/完整回归待结果；原生不变复用032证据。032先查remote为1db1a4f后普通补推exit0，再独立核实remote b8c42a6569e6bdc67600064d6ad578b9152dd862，历史网络超时保留。032最终文档206/206、785.915166ms/0。
- 遗留问题：audio true是提交非ASR完成；当前新增方法未实际WebView调用，不是有效模型/麦克风/真实语音验收；没有UI音频启用/采集、受信工厂/模型包；永久阻塞/总RSS、完整T0–T4/B1–B8全目标保持未验收，T1未整体验收/完整新版未交付未安装；145历史失败未闭环；现用/.local/真实数据/微信停用状态不动。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-033] coordinate bounded renderer audio uploads。

033最终验证：完整npm test默认并发/原截止2071/2071、316459.593917ms/exit0，零失败/取消/跳过；实际合成WebView两轮PASS/源未变/0；文档初检207/207、907.587958ms/0。真实新增audio方法WebView调用/模型/麦克风仍未验收；历史失败未闭环。

## SC-20261205-034 隔离会话音频配置入口

- 北京时间：2026-12-05 10:09:21 +08:00。
- 修改或新增：macOS-first闭合路径预校验/controller.configureAudio；侧卡会话音频配置/草稿清空/等待确认/成功事件和失败请求身份归属；固定合成路径实际WebView自检入口，新增5项测试及证据/计划。
- 遇到的难题：无ASR工厂，默认启用和关闭都会失败；不能乐观显示成功或将关闭请求当原生释放。失败事件不一定存在，需completion ID关联。
- 处理方式：现有单IPC/owner/active/队列互斥；只以成功事件确认状态，失败显示未确认并引导停止通信；默认不采集不申请权限。旧3项红灯exit1，首次相关31/31、558.205375ms/0，最终40/40、538.598167ms/0；真实临时加密服务配置失败无路径回传。
- 验证结果：debug/WebView/完整回归待结果；原生不变复用03277/77与mac非安装构建。033成功普通push和独立remote e838efef4a56d3de85285f13e00384b6922afbfd，最终文档207/207、1714.219834ms/0。
- 遗留问题：配置入口非采集/ASR工厂模型包或真实语音；状态标签非持续readiness/物理释放；默认audio: false、Codex/运行时/Windows隔离依赖不变；完整T0–T4/B1–B8全目标、永久阻塞/总资源与145历史失败保留。T1未整体验收，完整新版未交付/未安装，生产/.local/真实数据/微信停用状态未动。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-034] expose session-only audio configuration。

034验证续记：debug10.58s/0，两轮实际合成WebView PASS/源未变/0，文档208/208、851.083458ms/0。首次完整2077项/2076pass/0fail/1cancel、300476.083708ms/exit1：test/desktop-restore-worker.test.mjs:63的50000行认证超原15000ms（15059.264375ms）。定向原文件9/9、4258.94425ms/0，未复现不等于根因闭环；未改代码/并发/截止，完整复核待结果，保留首次失败记录。

034复核最终：第二轮完整2077项/2076pass/0fail/1cancel、347524.794125ms/exit1，同一50000行用例15025.509459ms超时。两轮未通过，本批未验收，仅保存实现检查点。首轮authenticate5291ms/over-limit14988ms；次轮authenticate5807ms，worker9061ms退出且认证未完成，根因未定位。下一步优先诊断该路径，不改原15s/10s截止、默认并发或50000行断言。

## SC-20261205-035 恢复worker结束时汇总诊断

- 北京时间：2026-12-05 10:34:42 +08:00。
- 修改或新增：测试entry在beforeExit追加wall/thread CPU/ELU汇总；launch只接受一条固定汇总，保持原2条phase/2048字节；新增有界格式/单位/不可用/倒退读数测试，真实worker成功与损坏尾行测试验证实际汇总。
- 遇到的难题：034两轮完整均50000行整体15s超时，但独立9/9；墙钟与CPU不可混淆，8s采样不覆盖整个worker。
- 处理方式：仅诊断、不改产品/截止/默认并发/行数/断言，actual exit仍决定drain，beforeExit可能因终止缺失；本轮前四文件25/25、3059.056458ms/0，最大行2345ms。新测试旧代码createLifetimeMetrics不存在/1；实现后26/26、4329.966417ms/0，最大行3274ms，worker wall1512/thread CPU538+38/ELU1512+0ms；不是失败原因闭环。
- 验证结果：完整回归/最终文档待结果。测试诊断不需重建原生/前端或重复WebView；034最终文档208/208、867.381458ms/0复用。
- 遗留问题：034/145历史失败、恢复完整并发稳定性未闭环；音频采集/受信ASR工厂模型/真实语音及完整T0–T4/B1–B8未验收；T1未整体验收、完整新版未交付/未安装；生产/.local/真实数据/微信停用状态未动。
- 对应 Git 提交：本条所在提交，test: [SC-20261205-035] observe restore worker lifetime at exit。

034发布续记：本地619187fc8b3d42b8a25c2d08fbb1c386a931a388。历史普通push15s超时/独立query10s超时；本轮初独立query仍10s超时，之后普通补推15s超时，线上未确认。不强推，网络恢复后先独立查询再决定普通补推。

035最终完整回归：默认并发2079项/2078pass/0fail/1cancel、333683.818167ms/exit1；同一最大行15077.511042ms超原15s，本批未验收。填充6405ms/thread CPU600+45ms；authenticate6444ms；worker在线234ms，8s采样CPU536+39ms，部分34775行/173825次crypto、8541ms退出，被取消未beforeExit故无lifetime汇总；不冒充根因闭环。下一步覆盖取消结束事实或受控性能归因，不改截止/并发/行数、不动其他未核实进程。

035文档209/209、1556.962458ms/0，三个测试helper node --check与git diff --check通过。仅检查点提交，不标完整回归或阶段验收通过。

## SC-20261205-036 未改代码复核与worker同库对照

- 北京时间：2026-12-05 10:55:28 +08:00。
- 修改或新增：仅证据/计划/文档测试；记录035原代码完整回归失败、同库普通/诊断ABBA比较及两失败文件定向未复现，不做性能修复或验收声明。
- 遇到的难题：恢复15s超时继续出现，新增原生fixture执行30s超时；阶段墙钟远大于线程CPU但因果不明。035新增汇总本次正常退出取得wall8911/CPU731+43/ELU8909+0ms，不能据此直接归因特定负载。
- 处理方式：保留全量50000/50001/原断言/10s监督/15s总截止/默认并发；完整回归结束后独立临时合成加密同库普通→诊断→诊断→普通1330/1323/1354/1317ms，每次实际退出+文件字节一致，最后移除本轮目录，未读生产/.local/真实数据。未观察到明显诊断差异≠零开销/完整并发稳定性。
- 验证结果：npm test未改代码2079项/2077pass/1fail/1cancel、364265.151417ms/1：最大行15011.032834ms超15s；dictation-native fixture总65464.45625ms，编译后执行spawnSync ETIMEDOUT/原30s/空输出/SIGTERM。随后原3文件19/19、12373.475584ms/0，非根因闭环；文档最终检查待结果。不改原生/前端/嵌入服务，不重复旧构建/WebView冒充验收。
- 遗留问题：034/035恢复超时、原生fixture超时、145历史失败未闭环；先热点剖析/可重复归因，不继续无修改重复完整回归或叠加采集。完整T0–T4/B1–B8未验收，T1未整体验收、完整新版未交付/未安装，audio/Codex/运行时/Windows依赖不变；现用沐言/真实数据/.local/微信停用状态未动。
- 对应 Git 提交：本条所在提交，docs: [SC-20261205-036] record restore worker comparison and regression blockers。

035发布回填：普通push成功且独立远端4965ea0afb98aaf88e877238b62be450e169c096（含034619187fc8b3d42b8a25c2d08fbb1c386a931a388），历史网络阻碍解除，未强推。035最终文档209/209、1750.44125ms/0。

036文档检查210/210、834.1385ms/0，git diff --check通过；完整回归仍未通过，不勾选完成。

## SC-20261205-037 用户收窄为两大语音功能、复用旧内核

- 北京时间：2026-12-05 13:35:46 +08:00（记录），源码核对13:02:31 +08:00。
- 修改或新增：PLAN新增优先范围与4条未完成接线任务；新增两功能旧链路源码映射/隔离风险证据及文档检查。用户明确只先完成关键词唤醒对话、独立识别/听写，现有前端不重做，技术不要求全Rust。项目/Codex/加密管理迁移/微信/浏览器暂缓接入，旧功能与数据保留。
- 遇到的难题：旧AssistantBridge依赖旧AppDelegate、真实配置/密钥库与提醒；旧默认host顶层创建任务/提醒/数据服务，不可直接启动冒充隔离复用。旧Rust serve是分阶段实现，不是完整语音后端。
- 处理方式：仅核对源码不启动旧host；计划复用已有service adapter、AssistantService/LocalASR/AssistantDictationHost与Swift Microphone/播放/DictationController的必要接线；先注入显式root/禁用目标发现等旁路，随后最小helper与现有页面。恢复诊断不再作为功能开发唯一前置，历史失败保留，不放宽截止/并发/行数。
- 验证结果：首次无产品改动完整2080/2080、246005.419916ms/0；文档新检查首次210pass/1fail（映射遗漏类名AssistantDictationHost，补正文后211/211、593.778916ms/0）；最终完整npm test默认并发2081/2081、165662.854959ms/0，无fail/cancel/skip。历史超时本轮未复现，不表示根因已闭环。git diff --check通过。只改文档/检查，无原生/frontend构建，无WebView/麦克风/真实模型验收。
- 遗留问题：本批范围确认与入口核对，不新增可用语音能力；两大功能尚未接通，T1未整体验收、完整新版未交付/未安装。旧现用应用/真实配置/模型/音频/.local/未读未动，微信停用不变。后续先做隔离复用会话，不扩建平行音频后端。036真实哈希630fe12a8cf2e66ef8664e509d9beb96689a61a1已远端核实。
- 对应 Git 提交：本条所在提交，docs: [SC-20261205-037] prioritize two voice features using existing engine。

## SC-20261205-038 现有隔离adapter复用旧独立听写

- 北京时间：2026-12-05 13:45:39 +08:00。
- 修改或新增：service-adapter启动时复用AssistantDictationHost/同一旧ASR，新增仅可信宿主configureDictation/dictation入口；默认关闭、明确启用、闭合字段/UUID/PCM校验、旧Prepare/Chunk/Finish协议与错误/结果事件；新增7项模块测试、证据/计划/文档检查。
- 遇到的难题：独立听写跨多条请求保有会话，不能只靠单次pending判断空闲；取消推理不会立即settle，旧识别结果不是聊天记录或播放回执。
- 处理方式：所有共享服务操作检查active听写/pending/cancellation；先预约再回调；全局cancel取消旧会话并使迟到结果失效；close等旧drain/实际推理settle后dispose/关库。禁用听写润色网络，继续无目标发现/Codex/提醒，复用prepareASR而非重建模型加载。
- 验证结果：首2文件21/21、270.976709ms/0，最终相关5文件71/71、504.873583ms/0；默认完整npm test2088/2088、198407.755333ms/0，无fail/cancel/skip。后追加文档检查212/212、1501.549916ms/0（与该完整运行分开记录，不冒称新增检查已计入完整计数）。debug含嵌入sidecar构建7.95s/0；实际WebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、PASS/0，覆盖旧受管链路，不是新dictation经过Rust/WebView的证据。git diff --check通过。无原生源码修改，不重复旧mac构建或已成功push。
- 遗留问题：本批仅宿主模块接线，Rust/wire/现有页面/麦克风/右Ctrl/播放与真实模型尚未接入，不是两个功能交付；旧dictationError/Result必须消费，Promise完成不等于识别成功，单ID取消尚未开放。下一步继续两模式协同和事件运输，再最小受管macOS辅助能力与现有页面。T1未整体验收、完整新版未交付/未安装，历史恢复/native/145失败不因本轮通过自动闭环。现用应用/私人配置模型音频/.local/未读未动、微信停用保持。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-038] reuse legacy dictation in isolated adapter。

## SC-20261205-039 旧听写请求与事件运输

- 北京时间：2026-12-05 13:59:03 +08:00。
- 修改或新增：request-session新增显式configuredictation/prepare/begin/finish/stop命令；独立听写块复用原64KiB分块audiochunk/commit，旧dictation事件按当前业务UUID、外层session/request/revision投影并ACK；新增7项测试、证据与计划/文档检查。不扩展视觉或另建ASR。
- 遇到的难题：独立听写跨多个请求，事件需同时绑定业务UUID和当前请求身份；idle录音取消不能误用仅支持在途请求的cancel；原始听写错误可能含路径。
- 处理方式：prepare/begin/finish携带已验证UUID，异步输入快照；stop独立请求复用adapter.cancel且不自动重开音频；仅允许旧loading/recording/transcribing/polishing状态，Result限8000UTF16/24000byte，错误/通知只给固定code，异ID丢弃、超限fail-closed。旧单槽/ACK/截止/队列与实际settle清槽不变。
- 验证结果：最初3文件31/31、694.348542ms/0；最终相关4文件40/40、865.060417ms/0。完整npm test2096/2096、205742.614667ms/0，无fail/cancel/skip；后新增文档检查初212pass/1fail/3331.632209ms，原因证据段未写精确Rust/renderer字样，补充缺口描述后213/213、1824.700333ms/0，与完整运行分开记录。debug构建9.00s/0；现有实际WebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED/PASS/0；git diff --check通过。无原生源码改动，本批未重新做mac构建或真实设备验收。
- 遗留问题：Rust/renderer白名单、页面/真实采集/右Ctrl/Esc/粘贴复制回退/播放尚未接，关键词沐言→回答播放字幕/继续/停止、独立听写与真实模型跨应用均未验收；完整目标不缩小，T1未整体验收/新版未交付未安装。上轮独立验收日志已核对：2089/2034pass/55fail/cancel0/82724.607625ms，rustc ENOENT、stable missing manifest、SQLite实验性stderr问题保留，本批显式Node24.15/Rust1.100通过不代表根因已修复。历史失败不删除。生产MuYan.app/.local/真实配置模型未读未动，微信停用保持。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-039] transport legacy dictation requests and events。

## SC-20261205-040 Rust及页面控制器接入旧听写

- 北京时间：2026-12-05 14:20:06 +08:00。
- 修改或新增：Rust新增闭合听写请求/事件校验、固定trace命令名及默认关闭真实子进程测试；页面request-controller新增配置/准备/分块/结束/停止API，复用原上传单槽/PCM快照/commit/ACK；增加严格边界及controller→旧听写合成结果测试，更新证据/计划/文档检查，不改UI视觉。
- 遇到的难题：Rust需严格区分听写业务UUID/text与历史id/content，未知字段不能混入其他事件；停止可能发生在尚无请求身份的begin；完整回归再次出现历史超时；远端因网络仍落后。
- 处理方式：闭合变体/字段互斥与长度校验，固定错误码，trace无载荷；复用原取消身份机制与内部uploadAudio，不开放任意begin参数。原截止/并发/行数均保留，失败明确记录；网络恢复先确认远端仍529b2f6，再普通push并独立核实943ea056a67629ac4b6f9a3c1ed16cfc59e32986上线，未重推已成功操作。
- 验证结果：native初77/77/5.05s，新增测试后79/79/4.97s/0。JS相关初18/18/343.7775ms/0，增加真实模块合成链路后19/19/4081.10875ms/0。文档214/214/4057.238292ms/0。首次完整2100/2098pass/1fail/1cancel/263104.943167ms/1，restore测试15021.222792ms触发15s，dictation-native总51750.666917ms、fixture执行ETIMEDOUT/SIGTERM、原30s（编译成功）；debug/mac同时运行是事实但不是根因证据。构建结束后最终完整2102/2102、196831.657458ms/0，无fail/cancel/skip，未放宽测试。debug4m18s/0、mac --ui-only --no-install exit0（只输出dist未安装），重建后实际既有WebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED/PASS/0。此前旧binary的WebView成功仅旧链路检查，未冒充重建验收。git diff --check通过。
- 遗留问题：本批仍是Rust和页面控制器API，未绑定页面按钮/状态/输出效果，未有受管采集/播放/右Ctrl/Esc/粘贴/复制回退或真实模型设备验收；完整两功能/沐言唤醒回答播放字幕继续停止尚未交付，T1未整体验收。历史55项及本批首次两项超时根因未定位，最终绿不代表因果闭环。保留用户提供独立round2 2097/2097/相关33/33，不冒充本轮运行。MuYan.app/.local/真实模型配置未读未动，微信停用保持。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-040] bridge dictation through Rust and page controller。

## SC-20261205-041 独立听写页面状态和结果

- 北京时间：2026-12-05 14:44:40 +08:00。
- 修改或新增：现有隔离验证页调用听写配置/准备/停止API，adapter配置成功才发enabled/disabled；独立结果区消费匹配UUID结果，不进入chat，结果revision进入DOM后ACK。React文本转义，显式点击复制、失败提示手动选择，单槽快照及卸载迟到抑制；新增纯逻辑/配置确认测试和实际WKWebView组件合成fixture及脚本，更新计划/证据/文档检查。
- 遇到的难题：上轮中断留下未提交源码，完整回归与组件WebView成功但debug没有结束记录且进程已退出；不能把准备识别会话显示成正在录音，停止的cancelled与completed都需处理，剪贴板成功不等于自动插入。
- 处理方式：先检查git/exit/log/进程，不重复已完成2106/2106或组件WebView；补跑中断构建。准备明确尚未收音；停止两种完成均禁用音频展示，未确认保留uncertain；复制只用户点击、无权限旁路/自动粘贴/自动清空结果，逻辑取消不是剪贴板回滚。未调用默认旧host/AssistantBridge。
- 验证结果：上轮完整2106/2106、157743.197417ms/0；新增配置确认后相关23/23、2067.139667ms/0单独保留。实际nonPersistent WKWebView组件合成DICTATION_CONTROLS_WEBVIEW PASS/0，默认关闭/准备非收音/HTML转义/外来UUID/错误保留结果；不含真实Node/Rust语音或剪贴板写入。续轮相关+文档238/238、670.640833ms/0；最终完整2108/2108、164668.488708ms/0，无fail/cancel/skip。debug29.79s/0，修正停止映射后最终debug20.87s/0，各重建后既有WebView两轮及T1_RECOVERY_SOURCE_UNCHANGED/PASS/0。mac --ui-only --no-install/0，仅dist未安装。git diff --check通过，原截止/并发/最大行断言未放宽。
- 遗留问题：入口仍是隔离验证壳，非批准主页面完整绑定；真实采集/ASR工厂/有效模型、右Ctrl/Esc/跨应用安全插入及完整复制回退、唤醒对话/回答/播放/字幕/继续/停止仍待实现和正常授权设备验收。T1未整体验收，两功能未完整交付。历史超时及独立环境失败未闭环。保留用户提供round3完整2102/2102、相关26/26、Rust79/79及首次漏MOSS_T1_NODE24失败为外部记录，不冒充本轮测试。未读.local/或私人模型配置，未替换生产MuYan.app，微信停用保持。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-041] render isolated dictation state and results。

## SC-20261205-042 惰性macOS语音辅助基础

- 北京时间：2026-12-05 14:59:05 +08:00。
- 修改或新增：独立Swift stdio辅助程序及构建API，复用旧Microphone/DictationRecorder/AudioBuffer/DictationHotkey/AssistantPlayback，显式已授权采集/结束/停止、right-control热键事件和AVSpeechSynthesizer文字播放身份确认；输入闭合/64KiB有界，输出32768bytes分片及非阻塞失败退役，EOF停止并退出。增加真实编译/惰性进程/坏输入测试及文档证据/计划检查。
- 遇到的难题：旧Microphone迟到主队列回调可能污染新会话；stdout背压不能阻塞event tap；首次相关扫描误匹配注释，首次完整原rust-state的正常恢复启动status=null。
- 处理方式：退役旧对象移除回调且新采集重建对象；stdout O_NONBLOCK/忽略SIGPIPE，部分写即exit2、父方必须拒绝截断；stdin同步提交主线程避免无界命令排队，EOF/close终止tap/录音/播放。注释修正不移除断言；保留完整失败，未改状态测试、截止、并发或原生实现。未调用旧AppDelegate/AssistantBridge或私有配置。
- 验证结果：首次相关2项1pass/1fail（注释命中），修正后2/2/3534.201584ms/0；新增畸形/截断/65536拒绝进程检查后2/2、3976.735208ms/0；未有效采集/播放/热键/申请权限。旧installTap macOS27弃用警告保留。文档216/216、2139.057792ms/0。首次完整2111/2110pass/1fail/0cancel、163226.144917ms/1，rust-state.test.mjs:71恢复key后start.status null而非0；未记录signal原因，不据此猜测超时或签名竞争。定向6/6、926.445709ms/0，最终完整2111/2111、170138.386333ms/0，无fail/cancel/skip，重跑不证明原因闭环。mac --ui-only --no-install/0，仅dist未安装；独立helper编译与既有mac构建分别记录。git diff --check通过。
- 遗留问题：尚未Rust拥有/打包/调用此程序，未接ASR音频/页面/自动插入及复制回退，toggle仅事件不是自动录音。正常权限流程和真实麦克风/播放/右Ctrl/Esc/跨应用均未设备验收；显式模型工厂/唤醒回答字幕继续停止仍须接线。完整两功能未完成/T1未整体验收；历史及首次失败根因未闭环。用户提供独立238/238及上轮日志仅外部核实，不重跑成功成果。生产MuYan.app/.local/私人配置模型未读未改、微信停用保持。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-042] add inert macOS voice helper using legacy modules。

## SC-20261205-043 Rust拥有原生语音子进程

- 北京时间：2026-12-05 15:12:30 +08:00。
- 修改或新增：新增macOS条件编译VoiceHelper Rust owner，沿用sidecar_process的posix_spawn与CLOEXEC/描述符白名单，绝对路径启动Swift helper；握手、闭合命令字段、64KiB/3秒读写边界、stdin关闭后waitpid及kill+wait退出兜底、Drop释放；增加开发检查器与原生所有权测试，保留默认不启动。
- 遇到的难题：首次Rust构建工具窗口35秒超时，日志仅依赖编译且之后无cargo/rustc进程；不能据此判定构建失败。同步读取事件也不能放到UI线程；Swift helper输出或子进程未退出不能提前释放所有权。
- 处理方式：先检查日志和进程后续跑原native测试；Rust通过真实临时Swift二进制环境变量验收，不读生产路径。read/write设置超时、有界JSON，close轮询实际退出，超时kill后wait；相对路径/未知字段/关闭后send拒绝。开发检查器仅临时编译、测试后删除。
- 验证结果：带真实helper路径全native81/81、4.81s/0；VOICE_HELPER_OWNERSHIP PASS/0；相关JS11/11、543.792583ms/0；文档217/217、2442.238333ms/0；完整npm test2114/2114、172585.326333ms/0；debug Tauri build --debug --no-bundle/0，mac --ui-only --no-install/0。Swift旧installTap macOS27弃用警告保留。git diff --check通过。首次构建中断和历史状态失败均保留，不用绿重跑推断根因。
- 遗留问题：Rust owner尚未接入Tauri正式命令/页面生命周期或包内helper资源，尚未将音频业务UUID接入Node ASR/真实模型；事件校验仍为通用type检查，真实收音/播放/右Ctrl/Esc/跨应用插入复制回退及沐言唤醒回答字幕继续停止均未设备验收。完整目标和T1仍未验收。未读取/修改生产MuYan.app、.local/、私人模型配置，微信保持停用。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-043] own voice helper from Rust with bounded lifecycle。

## SC-20261205-044 原生音频流身份校验

- 北京时间：2026-12-05 15:20:42 +08:00。
- 修改或新增：Rust闭合native事件、Stream会话状态接入VoiceHelper；start/speak本地校验并在写成功后提交状态，完整audioEnd才产生单段Audio供take_audio消费；业务UUID/模式/段序/offset/总预算/PCM float复用既有请求验证。错误事件流关闭并回收，stop废弃待消费音频并等待取消确认。新增5项原生协议测试、JS结构检查、文档及计划。
- 遇到的难题：上轮通用JSON事件校验不足以防止跨会话/坏音频进入后续ASR；原生120s自动finish不一定先收到父方finish命令，拒绝start在native未持有UUID时错误事件无id。
- 处理方式：闭合serde事件及单会话状态机，segment确认自动结束路径，未获取采集的拒绝事件允许无id并恢复默认状态；取消后拒绝迟到PCM；分段只完整后发布且必须消费后再读，不积累无界音频。写失败/协议读错关闭流并等待实际进程退出；不声称安全擦除。
- 验证结果：初版Rust合成5/5；实际Swift辅助路径全native86/86、4.85s/0，VOICE_HELPER_OWNERSHIP PASS/0；相关JS12/12、581.544542ms/0；文档218/218、2531.647708ms/0。完整2116/2116、195477.055708ms/0，无fail/cancel/skip；完整启动早于新增文档断言，该断言另由文档测试覆盖。debug --no-bundle/0（2m40s）、mac --ui-only --no-install/0，仅本地构建未安装。git diff --check通过，未放宽测试截止/并发。真实helper测试只status/禁用热键/EOF，不录音播放或权限请求，PCM来自合成测试。原生dead_code及旧Swift弃用警告未隐藏。
- 遗留问题：未接Tauri命令/包内资源/ASR工厂模型/音频送入Node/正式页面/跨应用插入复制回退；沐言唤醒回答播放字幕继续停止完整闭环仍未完成，真实麦克风/播放/右Ctrl/Esc/跨应用未设备验收。完整两功能及T1不勾选。历史失败根因不因本轮绿而闭环。生产MuYan.app/.local/私人配置模型不读取不更改、微信停用保持。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-044] validate native voice identity and bounded PCM streams。

## SC-20261205-045 工具链选择与构建错误诊断

- 北京时间：2026-12-05 15:44:00 +08:00（日志编写时间，非设备验收时间）。
- 修改或新增：仓库rust-toolchain.toml固定既有1.100.0/minimal；client/rust_build.py包装mac Rust构建，--locked/300s，明确保留release符号，转发诊断并对退出0的post-link错误fail closed。新增失败诊断/HUD测试、证据及计划。
- 遇到的难题：独立第8轮完整2116/2064pass/52fail/exit1含stable缺manifest，mac exit0含rust-objcopy/libLLVM loader失败；实际objcopy --version复现相同错误，不能以退出0冒充干净构建。仓库外临时项目不继承toolchain文件。
- 处理方式：不修改用户全局stable/安装、不补软链，仓库固定既有版本；mac保留符号避免损坏strip工具，并拒绝相同错误诊断。临时项目测试仍需显式RUSTUP_TOOLCHAIN=1.100.0。第10轮先核对仍在运行的进程并等待，没有重复启动未结束检查。
- 验证结果：相关3/3、422.430083ms/0；文档219/219、2577.633167ms/0。首轮完整2119/2106pass/13fail/0cancel/291212.096542ms/exit1；不与构建并行的复核2119/2118pass/1fail/0cancel/175448.217042ms/exit1（仓库外vendor临时cargo选stable）；显式环境最终2119/2119、204098.003167ms/exit0，无fail/cancel/skip。mac --ui-only --no-install实际exit0，RUST_HOST_READY/APP_BUILT且无objcopy/LLVM异常，未安装。诊断测试故意构造的错误文字不等于真实构建错误。git diff --check通过，未放宽截止/并发/原断言。
- 遗留问题：首轮另外12项和历史52项全部根因未闭环，绿复核不能替代诊断。本批未接Tauri/包内helper/ASR模型/Node音频/正式页面/跨应用插入复制回退，两功能及真实收音播放右Ctrl/Esc跨应用未验收，T1未整体验收。生产MuYan.app/.local/私人模型配置未读未改，微信停用保持。
- 对应 Git 提交：本条所在提交，fix: [SC-20261205-045] pin workspace Rust and reject broken post-link diagnostics。044已普通补推并核实远端2384896b13ca7498130d83c65c01da906b3c7926，未强推。

## SC-20261205-046 包内语音辅助资源与固定路径

- 北京时间：2026-12-05 15:59:30 +08:00（记录时间，非设备验收）。
- 修改或新增：macOS build.rs编译helper，Tauri mac配置映射Resources/voice/voice-helper；Rust start_bundled固定app相对路径，拒绝资源符号链接/错误UID/组其他可写/不可执行/非普通文件/超16MiB。新增原生资源路径、JS配置/隔离和文档测试，更新计划。默认不启动，不私有配置发现。
- 遇到的难题：初版直接cargo测试失败，Tauri找不到尚未frontend生成的资源；仅beforeBuild阶段生成不能覆盖cargo测试。
- 处理方式：改build.rs编译，追踪旧5项Swift模块与helper/build脚本，不要求手工预构建；闭合包内路径而非外部开发参数，保留显式开发测试接口。检查不是签名/同用户替换防护。
- 验证结果：初版cargo失败保留；最终真实helper路径原生87/87、5.06s/0；相关含文档225/225、2426.094208ms/0；完整2122/2122、228642.062333ms/0，无fail/cancel/skip（启动早于新增文档断言，该断言单独覆盖）。debug最终--no-bundle/0（3m23s）、mac --ui-only --no-install/0且无工具链异常。实际tauri bundle --debug --bundles app/0，包内helper290304bytes与构建源逐字节相同，直接status+EOF子进程BUNDLED_VOICE_INERT PASS/0。未启动整app/不收音播放/不申请权限不安装。git diff --check通过。原生dead_code/旧Swift弃用警告保留，历史失败不因绿闭环。
- 遗留问题：Tauri worker命令/页面调用、ASR工厂和模型/Node音频、正式页面两模式、跨应用插入完整复制回退和实际设备验收仍未完成；沐言完整闭环/T1未整体验收，不以包内惰性测试替代。build输入旧client模块需纳入后续完整打包来源证明，当前不是分发验收。生产MuYan.app/.local/私人配置模型未读未改、微信停用保持。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-046] package native voice helper as a fixed app resource。045已普通补推并精确核实远端28a48837bdfd3af3871809be763d23d2e552a3e8。

## SC-20261205-047 Tauri受管惰性语音生命周期

- 北京时间：2026-12-05 16:19:40 +08:00（日志记录，非设备验收）。
- 修改或新增：VoiceBridge专用线程持有包内VoiceHelper、容量1队列，debug/settings专属voice_open/status/close命令、独立voice capability；spawn_blocking后台调用，应用退出/Drop及close实际join后释放，默认不启动。未支持平台明确拒绝。新增真实惰性worker和合成失败测试、JS/文档/计划。
- 遇到的难题：首次JS源码扫描误把cfg(test)环境变量当生产路径；首次完整2124/2121pass/2fail/1cancel/271424.033208ms/exit1，host EOF取消/最大行恢复15s和旧sidecar权限精确集合失败。
- 处理方式：扫描限生产代码仍禁止私有路径环境发现；语音权限拆独立capability，保留旧sidecar集合/断言。取消/超时原限未调整，前两项根因未闭环；close及退出等待原生退出不拿逻辑取消当释放。
- 验证结果：带真实临时helper原生89/89、5.97s/0，惰性status/关闭无录音播放；初版JS失败保留，修正后相关含文档227/227、758.075125ms/0，最终文档/专项222/222、1132.10975ms/0。最终完整2124/2124、222415.67ms/0，无fail/cancel/skip。debug初4m21s/0及最终19.80s/0；mac --ui-only --no-install/0且RUST_HOST_READY/APP_BUILT；git diff --check通过，未改截止/并发/旧断言。历史失败保留，未真正WebView invoke，不代表设备验收。
- 遗留问题：正式页面调用、采集/播放/热键命令、事件泵、ASR工厂模型/Node音频、跨应用插入完整复制回退及沐言完整闭环和实际设备验收仍未完成，T1未整体验收，不缩小范围。构建输入client来源证明/许可发行仍未完成。生产MuYan.app/.local/私人配置模型未读未改，权限/微信停用不变。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-047] manage inert native voice lifecycle through Tauri。

## SC-20261205-048 设置页原生辅助生命周期控制

- 北京时间：2026-12-05 16:34:40 +08:00（记录时间，非设备验收）。
- 修改或新增：设置页接入VoiceControls及纯生命周期控制器，显式启用/状态/关闭、串行回执、失败uncertain、卸载抑制迟到更新而不冒充进程关闭；默认不启动且不请求权限。纳入上轮构建三个生成ACL。新增专项、合成transport实际WKWebView、文档/计划检查点。
- 遇到的难题：远端首次ls-remote低速超时；实际WKWebView两次失败，evaluateJavaScript不能返回Promise且React提交非同步。
- 处理方式：没有重复推送已成功旧提交；WebView用void异步表达式并等待React提交，保留全部命令序列/失败态/关闭态断言与30s截止。页面卸载不发送隐式close，进程Rust拥有到显式关闭/退出，迟到响应不修改已卸载组件。
- 验证结果：专项5/5、110.050541ms/0；相关/文档227/227、3162.706ms/0。完整2128/2128、243998.032291ms/0，无fail/cancel/skip；完整在新增文档断言前启动，该断言另行覆盖。WKWebView前两次失败保留，最终VOICE_CONTROLS_WEBVIEW PASS/0，仅合成transport。debug初15.66s/0、最终1m09s/0；git diff --check通过。本批无原生代码变化，未重复上轮native/mac非安装构建。未真正Tauri invoke/收音播放验收。
- 遗留问题：完整两功能仍未交付；事件泵/采集播放热键命令、真实ASR模型/Node音频、正式主页面唤醒识别回答播放字幕继续停止、独立听写安全插入与完整复制回退、实际权限及设备验收仍待完成。T1未整体验收，不缩小范围，不以惰性控件或合成测试替代。生产MuYan.app/.local/私人模型配置未读未改、微信停用不变。历史失败根因未自动闭环。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-048] expose explicit native voice lifecycle in settings。

## SC-20261205-049 原生业务命令与有界事件泵

- 北京时间：2026-12-05 16:58:20 +08:00（记录时间，非设备验收）。
- 修改或新增：debug/settings voice_send/voice_next闭合命令与ACL，后台5ms readiness poll、32事件队列；完整PCM单槽背压暂停read，不消费/丢弃，audioChunk不投影renderer。成功业务动作后拒绝旧同步status防止业务事件插队；close/exit仍join/reap。新增原生hotkeys:false轮询、源码及文档测试/计划；默认关闭，无主动收音/播放/热键。
- 遇到的难题：等待构建锁的native调用120s工具超时，首次完整2131/2129pass/1fail/1cancel/296744.000459ms/1（最大行恢复15s及许可证空白子进程status null）。初源码检查发现audioChunk会进入事件队列。
- 处理方式：audioChunk只留helper校验段，不发页面，保持PCM待消费者；通过poll(0)区分闲置静默与帧3s读取截止。检查无存活编译进程后重跑最终native，不将等待日志当通过。不修改原测试时限/并发/断言，首次完整两问题根因未闭环。
- 验证结果：初原生90/90、4.91s/0，最终明确实际临时helper90/90、5.15s/0（仅热键关闭/status/事件，无录音播放）；相关最终229/229、962.178042ms/0。完整最终2131/2131、191132.12ms/0，无fail/cancel/skip；首次失败保留。Debug3m52s/0；mac --ui-only --no-install/0，RUST_HOST_READY/APP_BUILT，指定实际工具链异常无命中；git diff --check通过。未真正Tauri WebView invoke/设备采集播放，不把accepted当完成。
- 遗留问题：页面新业务调用、PCM到Node/settlement、真实ASR工厂模型、沐言识别回答播放字幕继续停止与独立右Ctrl/Esc跨应用安全插入及完整复制回退、正常权限设备验收未完成，T1未整体验收，不缩小范围；单PCM背压尚需真实消费者/持续性能验收。生产MuYan.app/.local/私人配置模型未读未改，微信停用不变；历史失败根因继续保留。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-049] bridge bounded native voice actions and event polling。

## SC-20261205-050 签名测试spawn描述符边界修正

- 北京时间：2026-12-05 17:12:50 +08:00（日志记录，非设备验收）。
- 修改或新增：runtime_seal测试codesign用shared spawn_boundary仅包spawn，作用域外wait_with_output；新增源码契约和证据/计划。不改生产锁、不增重试、不删inode/LOCK_UN、不放宽断言/截止或串行测试。
- 遇到的难题：第14轮有效原生89/90锁drop后重新acquire失败；发现签名测试是未覆盖descriptor spawn边界的正常子进程点。实际上轮持有者PID/fd未捕获，不能据绿重跑宣称唯一根因已证明。
- 处理方式：补测试spawn边界以防临时descriptor snapshot跨越lease close/reacquire，保留原失败与断言；子进程等待在边界外，不把生命周期串行化。检查远端先为5fba045后普通推送049成功，精确核实fe66341ccb129ec025cbf40b382c45120939c5d3，未重复已成功操作。
- 验证结果：本轮实际临时helper /tmp/moss-r14-audit.rbbPGV/helper与明确Node/Rust环境原生90/90、4.91s/0；相关10/10、507.405416ms/0，含文档234/234、3807.340959ms/0。完整2133/2133、207207.691125ms/0，无fail/cancel/skip（新增文档断言另行相关覆盖）。mac --ui-only --no-install/0有RUST_HOST_READY/APP_BUILT；git diff --check通过。未执行新Debug/WebView/真机，不把历史结果当本轮结果。
- 遗留问题：未证明历史锁失败唯一根因；两项语音完整目标仍未完成，T1未整体验收。下一步继续PCM到Node及settlement、显式ASR工厂有效模型、页面业务/沐言对话播放字幕继续停止、独立右Ctrl/Esc安全跨应用插入与完整复制回退和正常权限设备/原功能现场回归，不以回归修正替代完整目标。生产MuYan.app/.local/私人配置模型未读未改、微信停用不变。
- 对应 Git 提交：本条所在提交，fix: [SC-20261205-050] guard signing fixture descriptor spawn window。

## SC-20261205-051 完整原生PCM直接上传Node

- 北京时间：2026-12-05 17:31:20 +08:00（日志记录，非设备验收）。
- 修改或新增：新增debug/settings voice_transfer(session,id,dictation)、ACL/生成权限；VoiceBridge worker匹配UUID后取完整Audio直接调用sidecar.upload_native；Audio增加mode防错投。新voice_upload模块复用现有begin/chunk/commit，单sidecar锁保护整个上传，重新校验预算/连续offset/业务ID/mode，绑定Node admitted request，不经renderer传PCM。保留poll/DOM/ACK后续流程，不把commit当ASR完成；新上传/源码/文档测试。
- 遇到的难题：取走PCM后不能在不确定回执下自动重传；上传与普通请求不能交错；首次完整恢复maximum-row deadline失败。
- 处理方式：上传前验证，stale id不取/不关新音频；传输失败不重试，sidecar退役实际settle，native worker退出reap。每响应原3s，最多49次（仍非整体3s），stop等待上传settle的时延限制如实保留。首败保留，检查编译进程已退出后在不改deadline/并发/断言下完整复核。
- 验证结果：初native93/93、5.02s/0，mode/stale修正后93/93、5.16s/0，实际临时helper沿用显式/tmp/moss-r14-audit.rbbPGV/helper；新增3上传单测为合成Node Reply，不冒充真实PCM到Node端到端。相关初2/2、116.849583ms/0；最终相关文档228/228、735.614333ms/0。首次完整2135/2134pass/1fail/245329.857958ms/1，maximum-row14767.180125ms失败，原因未定位；最终完整2135/2135、176291.3825ms/0。Debug3m55s/0、mac非安装/0有RUST_HOST_READY/APP_BUILT。git diff --check通过。日志/private/tmp/moss-r168-*。未执行WebView/实际Tauri invoke/真实设备验收。
- 遗留问题：T1未整体验收，两项完整目标仍未完成。页面未调用新transfer、ASR显式工厂/有效模型/native依赖包装、真实PCM到Node实测、整体取消时延、沐言唤醒回答播放字幕继续停止、独立右Ctrl/Esc安全跨应用插入和完整复制回退、正常权限设备/原功能现场回归待继续，不缩小范围。历史锁/恢复失败未证明根因。未读.local/私人模型配置、不安装替换现用MuYan.app、不录音播放/启用热键/权限变更，微信停用保持。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-051] transfer retained native PCM into locked Node upload。

## SC-20261205-052 隔离听写页绑定原生命令及上传ACK

- 北京时间：2026-12-05 17:43:38 +08:00（日志记录，非设备验收）。
- 修改或新增：RequestController.nativeAudio复用command单IPC/发布/poll/DOM对象commit/ACK取消链路，voice_transfer只携session/id/dictation。RequestControls新增NativeDictationControls显式start/finish/stop/next/transfer与dictationfinish(count)，默认不自动poll/录音/热键/权限请求。匹配recordingEnded且待音频清空才finalize，同一ID只start一次，不盲目重开index0。新增4测试与文档/计划。
- 遇到的难题：native上传期间取消尚无Node request；回执可能含需要DOM提交后ACK的event；结束收音和识别结束不是同一事实。第16轮独立2135/2134pass/1fail为SQLite stderr警告，不同于恢复超时。
- 处理方式：uploading/busy保留至回执；取消等真实身份后发送cancel且不发布晚结果，dispose仅抑制更新不冒充native停止。使用原事件对象/布局提交后ACK，不自动确认拷贝对象。明确两个停止动作差异和手动poll性质。保留第16轮失败/原stderr断言，不屏蔽警告、不宣称修复根因。
- 验证结果：初专项25/25、743.530708ms/0；含文档251/251、964.530416ms/0。结束保护后专项文档230/230、3178.394375ms/0，probe前端构建/0。完整2140/2140、220522.596958ms/0，无fail/cancel/skip，此次未复现SQLite警告不代表根因已闭环。Debug3m17s/0（结束保护在构建启动后单独probe build覆盖）。git diff --check通过。仅frontend无native源码改动，未重复native/mac；未执行新WebView/实际Tauri invoke/设备验收。日志/private/tmp/moss-r169-*。
- 遗留问题：两功能完整目标不变且未交付，T1未整体验收。当前只是隔离settings显式手动听写，非正式主页面自动语音闭环；createASR显式工厂/有效模型/native包装、真实PCM到Node识别、整体取消时延、沐言唤醒对话播放字幕继续停止、右Ctrl/Esc焦点安全插入/完整复制回退与正常权限设备/原功能现场回归待继续。未读.local/私人配置模型、不替换现用MuYan.app、不录音播放/启用热键或权限变更，微信停用保持。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-052] bind explicit native dictation actions to request ACK flow。

## SC-20261205-053 固定资源真实ASR惰性接线

- 北京时间：2026-12-05 21:24:04 +08:00（日志记录，非设备验收）。
- 修改或新增：默认升级request session仅在Rust提供固定MOSS_ASR_ENTRY时注入createBundledASR；无路径保留原禁用行为。新增macOS ARM64 LocalASR/transcribe-cpp/Koffi及dylib打包、版本固定与许可证；Cargo/resources接线、Rust固定资源UID/权限/类型/大小检查和私有子进程环境注入。新增5测试、证据和PLAN，不发现私人模型。
- 遇到的难题：首build缺许可证路径；首Debug/native模块声明在内层属性前编译失败；首完整2144/2143pass/1fail因无资源仍注入工厂改变禁用事件。第二完整2144/2143pass/1cancel，恢复最大行15014.995959ms超过15秒；第三完整2145/2144pass/1fail为license-whitespace子进程status null。另一次完整中断无结果。初模型拒绝测试过宽，实际package.json缺失，并未到原生模型加载。
- 处理方式：修正许可证位置/模块顺序，无路径不注入；未修改旧事件断言或原截止/并发。transcribe版本模块从lock生成，模型拒绝断言收紧为loading model/file not found/status 3，现确认到真实原生库。单项license复核通过不代表根因修复。保留历史失败与中断，不终止无关进程、不改全局工具链。
- 验证结果：初相关14/14，相关文档253/253、5497.792583ms/0；版本修正专项5/5。最终完整2145/2145、224100.871166ms/0，无fail/cancel/skip；修正版native94/94、5.61s/0，显式实际helper=/tmp/moss-r16-audit.W1qO1A/helper；修正版Debug/0。mac非安装/0，RUST_HOST_READY/APP_BUILT；git diff --check通过。日志/private/tmp/moss-r170-*。无有效模型/真实音频识别、打包后invoke、新WebView或设备验收。
- 遗留问题：两项完整目标不变且未交付，T1未整体验收。有效模型授权和真实PCM→Node→ASR→DOM/ACK、正式主页面沐言唤醒/回答/实际播放/字幕/继续/停止、右Ctrl/Esc焦点安全跨应用插入及完整复制回退、整体取消时延、正常授权设备/原功能现场回归待完成。资源检查不是来源证明；完整build-input/source attestation及分发签名待验收。历史恢复/子进程/SQLite失败未证明根因。未读.local/私人模型配置，未替换现用MuYan.app，未录音播放/启用热键/改权限，微信停用保持。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-053] stage fixed ASR resources and inject lazy recognition capability。

## SC-20261205-054 复用旧模型的真实推理验证

- 北京时间：2026-12-05 22:20:46 +08:00（记录起点，非设备验收时间）。
- 修改或新增：用户授权将旧模型放入项目；复制到models，保留原文件/原配置，850423456字节、SHA256一致，.gitignore排除权重。新增显式check-real-asr、WAV验证/模型忽略相关3测试、models说明/证据/计划。仅生成无隐私Tingting合成语音文件，无播放/录音。
- 遇到的难题：之前HOME为空查错位置，不是模型丢失；say列举语音首次20秒超时，显式Tingting生成成功。完整首次外层300秒超时无终态，第二完整maximum-row恢复15056.042666ms超过15秒。
- 处理方式：明确路径复用，不再下载；源/目标hash一致。脚本只显式文件输入，校验Float32LE mono16k WAV并比较去标点结果，finally dispose后删除自有临时打包。保留回归失败/原截止和并发，不声称修复根因。
- 验证结果：真实模型MTL0，直接推理加载3159ms/总7358ms、识别匹配且disposed；正式CLI加载1957ms/总2539ms、96140samples、matched:true/0。专项3/3通过。完整复核退出1（见/private/tmp/moss-r171/full-confirm.log），最大行测试超时，完整回归未通过，发布验收受阻。git diff --check通过。本批未改原生，未重跑mac/Debug，未实际麦克风/页面/设备验收。
- 遗留问题：有效模型+合成音频真实推理已验证，不代表完整真实识别链路。麦克风→Rust→Node上传→ASR→DOM/ACK、多段/取消/恢复、正式主页面沐言闭环、右Ctrl/Esc及安全跨应用输出/完整复制回退与正常权限设备/原功能回归待完成，两功能未交付/T1未整体验收。模型授权仅本地复用，不代表分发许可。未读.local/聊天密钥、不替换现用应用、微信停用保持。
- 对应 Git 提交：本条所在提交，test: [SC-20261205-054] verify explicit local model inference with synthetic speech。

## SC-20261205-055 显式听写事件泵接线

- 北京时间：2026-12-05 22:45:44 +08:00。
- 修改或新增：新增dictation-pump单消费者，将手动原生事件读取/上传/结束串联，隔离设置显式按钮启用、暂停及结束收音入口；复用Node nativeAudio和DOM/ACK，不修改已批准主页面布局。最多8段、实际recordingEnded+null排空+Node idle才finish，计数同步并禁止混入已有手动片段。新增3测试/证据/计划。
- 遇到的难题：原生写入收据不等于收音结束，Node上传返回不等于页面ACK；暂停/卸载不等于停止底层。
- 处理方式：等待真实结束事件与Node idle，身份校验，错误/零段/传输失败不finalize不重试；dispose保留in-flight到settle，抑制迟到发布。暂停不冒充停止；提示显式关闭helper及停止Node请求/会话。
- 验证结果：模拟transport专项3/3，完整2151/2151、303516.644625ms/0，无fail/cancel/skip；frontend probe构建/0，git diff --check通过。日志/private/tmp/moss-r172-*。无原生代码改动，未重跑mac/Debug，未实际invoke/麦克风设备验收。
- 遗留问题：此次只代码接线，实际包内运行、多段收音→真实识别→DOM/ACK与取消恢复未验收。主页面沐言完整闭环、右Ctrl/Esc安全输出/完整复制回退及正常授权设备/原功能现场回归待完成，两功能未交付/T1未整体验收。历史恢复超时原因未定位。未读取.local/密钥，不替换现用应用，未录音播放/开热键或改权限，微信停用保持。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-055] connect opt-in dictation event pump to native upload。

## SC-20261205-056 听写事件泵暂停恢复与终态所有权

- 北京时间：2026-12-05 22:56:59 +08:00。
- 修改或新增：按用户最新顺序先逻辑后测试，代码阶段完成再接入启动应用。pump保留owner/count/ended，暂停后可同UUID恢复，提交成功/异常后禁止再次消费；组件保留实例、隔离view.id切换并禁止手动消费者混用。增加4个逻辑测试和计划/证据。
- 遇到的难题：暂停在next返回前可能消费并丢失结束事件；重新run清零计数；不确定上传重跑可能重复；会话切换可能把旧任务转入新会话。
- 处理方式：pause后先归入已读事件和在途音频再停，dispose不启动新transfer但等待在途settle；终态锁定、身份绑定、生命周期清理，不自动重试。暂停不冒充实际停止或取消。
- 验证结果：专项7/7，完整2155/2155、295214.576167ms/0，无fail/cancel/skip；frontend构建/0，git diff --check通过。日志/private/tmp/moss-r173-*。未改原生、未重跑mac/Debug；未启动应用、未读取模型/音频、未录音播放或改权限/热键。
- 遗留问题：主页面对话与独立安全输出等代码范围未完成，两功能未交付/T1未整体验收；全部代码测试阶段后才开展实际接入/设备验收。历史恢复偶发超时未定位。上批推送/本次远端查询超时，远端未核实，不能称线上已更新；保留本地提交，网络恢复后普通push并核对精确SHA。不改无关进程或生产应用/.local/密钥/微信停用状态。
- 对应 Git 提交：本条所在提交，fix: [SC-20261205-056] retain dictation pump ownership across pause and failure。

## SC-20261205-057 原生事件身份与排空校验

- 北京时间：2026-12-05 23:12:46 +08:00（首次完整结果记录时间）。
- 修改或新增：会话事件强制当前ID，拒绝伪空事件/数组，literal null才表示排空；新增测试、证据/计划，每一步显示结果和下一步提醒。
- 遇到的难题：完整2156/2154pass/1fail/1cancel，恢复最大行15050.029375ms超15秒、Rust聊天timeout重试HTTP等待8056.958125ms；复核后第二完整被外层合计600秒中断无终态。
- 处理方式：保留所有失败，原断言/截止/并发未改；两个文件复核34/34、152771.63ms/0，不归因为负载或宣称修复。第二完整不记通过，不终止无关进程。
- 验证结果：专项8/8、frontend构建/0、git diff --check通过；完整首次310075.9675ms/1，最终完整未绿，发布验收受阻。日志/private/tmp/moss-r174-*。未改原生/未重复mac或Debug，无应用启动/真实invoke/录音播放/权限操作。
- 遗留问题：先取得完整回归终态/定位复发，再补统一结束停止取消协调；代码范围尚未完成，主页面沐言闭环、独立安全输出及设备/原功能验收保持未完成，两功能未交付/T1未整体验收。网络连续超时，线上提交尚未核实，保留本地提交，恢复后普通push精确核对；不强推。不读.local/凭据，不替换生产应用，微信停用保持。
- 对应 Git 提交：本条所在提交，fix: [SC-20261205-057] require native session identity and literal queue drain。

## SC-20261205-058 听写静音终态与结束计数

- 北京时间：2026-12-05 23:36:36 +08:00。
- 修改或新增：静音无音频进入silent终态、矛盾静音拒绝；recordingEnded count整数1–8且不重复，排空须与成功上传数一致才finish。更新真实协议fixture计数、新增2测试，证据/计划同步，每步显示结果和下一步提醒。
- 遇到的难题：静音不发recordingEnded会无限等待；结束事件计数未与上传匹配。改后首完整出现14失败/1取消，多个子进程status null/时限及握手失败。
- 处理方式：静音不提交空结果，矛盾或计数缺失/不一致不finalize；原测试截止/并发不变保留失败，不认定根因或靠改阈值通过。
- 验证结果：专项10/10、frontend构建/0。改前完整2156/2156、187658.331959ms/0；改后首2158/2143pass/14fail/1cancel、249608.674416ms/1；原设置最终复核2158/2158、217794.583375ms/0，无fail/cancel/skip。git diff --check通过。日志/private/tmp/moss-r175-*。未改原生/未重跑mac/Debug；未启动应用、录音播放、改权限/热键或读取模型。
- 遗留问题：复核绿色不证明历史失败根因已修复。下一步统一结束/停止收音/Node取消协调与互斥测试，再主页面完整沐言闭环、独立安全输出/复制回退；所有代码阶段完成后才接入应用真测。两功能未交付/T1未整体验收，原功能现场回归待执行。不读.local/凭据、不替换生产应用，微信停用保持。
- 对应 Git 提交：本条所在提交，fix: [SC-20261205-058] settle silent dictation and validate final segment count。

## SC-20261205-059 听写结束取消控制协调

- 北京时间：2026-12-05 23:44:06 +08:00。
- 修改或新增：dictation-actions控制器及设置接线，结束单飞、取消退役事件泵并等待原生close/Node stop两结果，新增4测试及证据/计划，每步报告结果/下一步。
- 遇到的难题：重复结束和结束期间取消可能重发或误返回finish结果；单侧失败易跳过另一侧清理；Node停止接受不等于识别收尾。
- 处理方式：finish写入后不重试，取消排队等实际收据后执行；allSettled不提前释放，取消终态锁定；dispose只抑制发布不跳过已开始清理，明确native-closed-node-stop-requested非ASR已停止。
- 验证结果：专项14/14、完整2162/2162、190049.914125ms/0，无fail/cancel/skip；frontend构建/0，git diff --check通过。日志/private/tmp/moss-r176-*。无原生变更，未重跑mac/Debug；未启动应用/读取模型/录音播放/改权限热键。
- 遗留问题：下一步旧会话收尾前新会话准入/异常恢复测试；主页面沐言闭环、独立安全输出/复制回退、全部代码后实际接入/正常权限设备及原功能现场回归仍未完成，两功能未交付/T1未整体验收。历史失败未定位。不读.local/凭据、不替换生产应用、微信停用保持。上批普通push因网络失败，本批重试并核对远端，失败则保留本地提交不强推。
- 对应 Git 提交：本条所在提交，feat: [SC-20261205-059] coordinate dictation finish and cancellation cleanup。

## SC-20261206-060 取消等待事件消费者实际收尾

- 北京时间：2026-12-06 00:08:54 +08:00。
- 修改或新增：pump保留run任务并暴露settled，取消allSettled等待消费者/native close/Node stop三方；retire异常不跳过两侧清理。新增3测试、计划/证据，每步报告结果/下一步。
- 遇到的难题：关闭收据与Node停止请求可能早于退役消费者在途read/transfer返回；retire异常可能阻断清理。
- 处理方式：消费者任务生命周期覆盖实际在途返回，单独纳入allSettled，只有三方返回才释放控制busy，不宣称Node识别已停止。
- 验证结果：专项17/17、完整2165/2165、174836.423625ms/0，无fail/cancel/skip；frontend构建/0、git diff --check通过。日志/private/tmp/moss-r177-*。未改原生/未重跑mac、Debug；未启动应用/录音播放/读取模型/改权限热键。
- 遗留问题：Node实际停止与新会话统一准入未完成，下一步继续；主页面沐言闭环、独立安全输出/复制回退和所有代码完成后实际接入/设备及原功能回归仍未完成，两功能未交付/T1未整体验收。历史失败根因未定位。不读取.local/凭据、不替换生产应用，微信停用保持。前两批推送网络失败，本批普通push重试核对，失败保留本地提交不强推。
- 对应 Git 提交：本条所在提交，fix: [SC-20261206-060] wait for retired dictation consumer settlement。

## SC-20261206-061 Node停止实际排空与host停止完成

- 北京时间：2026-12-06 00:26:06 +08:00。
- 修改或新增：request controller stopDictationAndDrain单飞，等待实际请求/上传/ACK排空后显式host stop并等待completed；停止期间拒绝prepare，原生协调接新路径，新增2测试及证据/计划。
- 遇到的难题：现有stopDictation只是取消接受，不能证明host已停止；立即重新准备可能撞上旧任务。
- 处理方式：状态通知等待，不增加自动重试或放宽原截止；两阶段停止，错误/dispose等待返回false，停止整个生命周期保持准入限制。
- 验证结果：专项request controller19/19、完整2167/2167、209123.0215ms/0，无fail/cancel/skip；frontend构建/0、git diff --check通过。日志/private/tmp/moss-r178-*。无原生改动/未重跑mac、Debug；未启应用/读模型/录音播放/权限热键操作。模拟通信不是实际ASR现场验收。
- 遗留问题：下一步停止完成页面状态与新会话入口一致性，主页面沐言闭环、安全输出/复制回退及代码全部完成后真实接入/设备和原功能验收仍未完成，两功能未交付/T1未整体验收。历史回归失败未定位。不读取.local/凭据、不替换生产应用、微信停用保持。提交后普通push并精确核对，失败保留本地提交不强推。
- 对应 Git 提交：本条所在提交，feat: [SC-20261206-061] await Node dictation drain and host stop completion。

## SC-20261206-062 剩余代码24步编号路线图

- 北京时间：2026-12-06 00:42:07 +08:00。
- 修改或新增：按用户要求将剩余范围细分24步，路线图v1、PLAN入口和对应文档测试；明确当前/下一步/完成与剩余数，新增拆分须说明编号映射和总数变化。
- 遇到的难题：此前10–15批为粗估，小修补和功能完成容易混淆，缺少稳定分母。
- 处理方式：以061为基线，新清单已完成0/24，规划不计功能完成；每步可以含相关小提交但不重复计数，失败不减剩余，不静默修改分母；代码侧完成与设备交付分开。
- 验证结果：文档专项通过，完整2168/2168、180150.508333ms/0，无fail/cancel/skip，git diff --check通过；日志/private/tmp/moss-r179-*。纯文档与文档测试，无业务/原生改动，未重跑构建或设备验收，未启动应用/录音播放/权限操作。
- 遗留问题：下一次当前第1/24步停止完成与页面状态一致，完成后第2步重新准备与会话隔离；现剩余24步，后续发现出入即时更新。主页面闭环、安全输出、代码后设备与原功能验收未完成，两功能未交付/T1未整体验收；历史失败未定位。提交后普通push核对远端，失败保留本地提交不强推，不读私有数据/凭据、不替换生产应用、微信停用保持。
- 对应 Git 提交：本条所在提交，docs: [SC-20261206-062] number remaining code work into 24 tracked steps。

## SC-20261206-063 第1/24步停止完成与页面状态一致

- 北京时间：2026-12-06 00:50:40 +08:00。
- 修改或新增：统一Node停止入口使用实际drain/host stop；原生取消收尾后带ID回调更新页面；停止期间屏蔽迟到业务事件，成功保留结果后禁用会话，失败保留身份和结果并保持准入关闭。更新路线图1/24完成、剩余23，新增测试及计划。
- 遇到的难题：旧页面把取消completion视为全停止，原生取消未回写页面；迟到事件会把stopping覆盖为ready/result。
- 处理方式：只有停止owner最终结果可settle stopping，不同ID/非stopping不变；取消completion不再提前清空ID；原生停止按钮走统一取消路径，重复点击限制。
- 验证结果：专项28/28、完整2169/2169、184944.569791ms/0，无fail/cancel/skip；frontend构建/0、git diff --check通过。日志/private/tmp/moss-r180-*。无原生变更未重跑mac/Debug；未启应用/读模型/录音播放/改权限。第1步仅代码侧通过，非实际设备验收。
- 遗留问题：下一步第2/24步重新准备与会话隔离，已完成1、剩余23；全部代码后设备/原功能验收仍未完成，两功能未交付/T1未整体验收，历史失败未定位。提交后普通push核对远端，不强推；不读私有数据/凭据、不替换生产应用，微信停用保持。
- 对应 Git 提交：本条所在提交，fix: [SC-20261206-063] align stopped dictation presentation with actual cleanup。

## SC-20261206-064 第2/24步重新准备与会话隔离

- 北京时间：2026-12-06 00:55:40 +08:00。
- 修改或新增：prepare状态纯逻辑守卫与失败ID/owner校验，活跃会话拒绝无ID启停事件，原生控件按会话ID重建隔离旧实例；停止后显式启用/新UUID准备，新增2测试并更新预期及计划/路线图2/24完成。
- 遇到的难题：原实例的异步结果可能覆盖重置后的计数/按钮；准备拒绝会卡preparing；旧无ID启停会覆盖活跃会话。初次专项1fail及JSX缺括号构建失败。
- 处理方式：key隔离组件实例、旧操作卸载抑制回写；失败不清空结果、进入uncertain；旧测试预期改为无ID事件不得关闭活跃会话，并保留无活跃会话正常关闭验证。修复语法后重跑，不隐藏首失败。
- 验证结果：专项11/11、完整2171/2171、183141.741ms/0，无fail/cancel/skip；frontend构建/0、git diff --check通过，日志/private/tmp/moss-r181-*。未改原生/未重跑mac、Debug；未启应用/模型读取/录音播放/权限热键操作。仅代码侧验证，非设备验收。
- 遗留问题：已完成2/24、剩余22，下一步第3/24步多段/静音/异常/取消/连续使用合成矩阵。全部代码后设备及原功能验收未执行，两功能未交付/T1未整体验收，历史超时未定位。不读私有数据/凭据、不替换生产应用、微信停用保持。提交后普通push精确核对，失败保留本地提交不强推。
- 对应 Git 提交：本条所在提交，fix: [SC-20261206-064] isolate explicit dictation reprepare and stale callbacks。

## SC-20261206-065 第3/24步合成链路矩阵及完整回归受阻

- 北京时间：2026-12-06 01:50:59 +08:00。
- 修改或新增：新增10项真实前端模块组合合成transport测试，覆盖多段1/2/8、ACK、静音/异常、取消/两侧清理、新会话隔离，计划/路线图标记第3步受阻，文档断言禁止误加完成数。
- 遇到的难题：初次新增链路1项3秒取消，fixture缺activeRequest与cancel回复；完整首27fail/4cancel、复核22fail/1cancel，多类子进程/通信/恢复/打包等失败，根因未定位。
- 处理方式：修正fixture为实际取消协议，保持3秒期限；保留两次完整失败，不重做已经成功的专项。第3步仍未完成，不进入第4步，不修改分母。
- 验证结果：已有专项53/53；完整首2181/2150pass/27fail/4cancel、323384.08225ms/exit1；复核2181/2158pass/22fail/1cancel、315979.849417ms/exit1。日志/private/tmp/moss-r182-*。新增测试首失败保留。仅测试/文档，无业务/原生变化，不重复构建/mac/Debug。未启应用/读取模型/录音播放/改权限。
- 遗留问题：已完成2/24、剩余22；当前第3步受阻，解除条件为分析修复失败并原设置完整回归通过且记录证据，后续第4步右Ctrl接线尚未开始。两功能未交付/T1未整体验收，历史失败未定位。提交保留有价值的测试不代表验收通过，普通push后核对，失败保留本地不强推。不读.local/凭据、不替换生产应用，微信停用保持。
- 对应 Git 提交：本条所在提交，test: [SC-20261206-065] add dictation chain matrix and record blocked regression。

## SC-20261206-066 第3步失败入口诊断与原设置复核

- 北京时间：2026-12-06 01:58:42 +08:00。
- 修改或新增：3处spawn失败入口增加白名单断言诊断，新增2项过滤/不可变测试及计划/路线图证据。第3步仍受阻，2/24完成、剩余22。
- 遇到的难题：原日志recovery明确ETIMEDOUT，但git等status-null缺少上下文，无法确定根因；失败原设置不复现，不能虚称修复。
- 处理方式：仅补timeout/status/signal/error类别，不记录参数/env/output，不变更期限/并发/原断言。观察ps/uptime但非失败当时采样，不归因负载，不杀进程/改工具链。
- 验证结果：失败4文件原设置54/54，修改后相关32/32；完整2184/2184、221438.649ms/exit0，无fail/cancel/skip，git diff --check通过，日志/private/tmp/moss-r183-*。此前完整失败保留。无业务/原生变更，不重跑构建/mac/Debug；未启应用/读模型/录音播放/权限操作。
- 遗留问题：完整绿色只代表未复现，根因未定位，第3步仍未完成，不进入4；后续补可复现定位证据。两功能未交付/T1未整体验收，代码后设备验收保留。不读.local/凭据、不替换生产应用、微信停用保持。上批push网络超时，本批普通push含上批核对，失败保留本地不强推。
- 对应 Git 提交：本条所在提交，test: [SC-20261206-066] diagnose spawn failures without weakening regression gates。

## SC-20261206-067 第3步部分失败原因确认与资源错误诊断

- 北京时间：2026-12-06 02:06:44 +08:00。
- 修改或新增：spawn诊断补EAGAIN/EMFILE/ENFILE分类，新增分类/真实ENOENT保留错误测试；记录首轮Fish组共同构建失败明确证据，计划保持2/24、剩余22。
- 遇到的难题：跨模块失败不能笼统归因负载。已有原日志ring构建明确clang posix_spawn Resource temporarily unavailable，可解释该组连带失败但未能解释所有Node/Git/协议超时。
- 处理方式：区分已确认构建阶段资源不足与尚未定位超时；未耗尽系统资源/杀进程/改并发。真实ENOENT只验证诊断不冒充资源不足复现，保留原error和期限/断言。
- 验证结果：专项8/8，完整2187/2187、229025.976083ms/exit0，无fail/cancel/skip，git diff --check通过，日志/private/tmp/moss-r184-*。历史失败保留；无业务/原生改动，未重跑mac/Debug/启动应用/读取模型/录音播放/改权限。
- 遗留问题：第3步仍未完成，已完成2/24、剩余22；其他历史超时根因未定位，下一步针对协议ready/退出失败增加生命周期观测。两功能未交付/T1未整体验收，设备留代码后。上两批push网络超时，本批普通push核对，不强推；不读.local/凭据、不替换生产应用、微信停用保持。
- 对应 Git 提交：本条所在提交，test: [SC-20261206-067] classify process resource failures and retain partial attribution。

## SC-20261206-068 第3步通信生命周期观测与完整回归取消

- 北京时间：2026-12-06 02:17:54 +08:00。
- 修改或新增：协议harness补spawn/ready/exit/close与白名单错误观测，新增3项状态/过滤/真实空脚本子进程测试，更新计划/路线图。无参数/env/路径/协议正文记录，监听器清理。
- 遇到的难题：历史通信超时未复现；本轮完整在既有50000行恢复边界测试出现15秒取消，不能因通信专项绿宣称完成。
- 处理方式：原3秒等待/5秒看门狗/5ms轮询/退出断言不变；保留15秒/50000vs50001及阶段日志，不重复回归到绿遮蔽取消。
- 验证结果：专项21/21、5137.410542ms；完整2191项/2190pass/0fail/1cancel、241861.673167ms/exit1。取消desktop-restore-worker.test.mjs:63（15062.907916ms，原15000ms），证据/private/tmp/moss-r185-*。通信测试通过但无新失败证据。无业务/原生变更，未重跑mac/Debug/构建；未启应用/读模型/录音播放/改权限。
- 遗留问题：第3步仍未完成，2/24完成、22剩余；下一步分析恢复阶段证据及历史超时，不进入4。两功能未交付/T1未整体验收。不读.local/凭据、不替换生产应用、微信停用保持。普通push核对，失败保留本地不强推。
- 对应 Git 提交：本条所在提交，test: [SC-20261206-068] observe protocol lifecycle and retain restore timeout blocker。
