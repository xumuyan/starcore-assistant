# 星核助理实施计划

更新日期：2026-12-03（北京时间）。本计划区分已有基线、本期新增功能和后续范围。未勾选项均未验收完成。

## 当前优先范围（SC-20261205-037，用户最新明确）

以现在对好的前端页面为准，旧内核逻辑复用，不要求全部Rust重写。本期只交付两个大功能：监听关键词“沐言”后语音对话，以及独立语音识别/听写。项目选择、Codex交接、加密数据改造/迁移、微信提醒、浏览器等暂缓接入，不删除旧实现，不改变真实数据或微信停用状态。下文历史范围与验收结论保留；历史“当前下一步”是当时记录，当前执行优先级以本节为准。

- [ ] 复用旧AssistantService/LocalASR/AssistantDictationHost及已有隔离adapter，明确临时root与无目标发现/无提醒注入；先合成协议、取消、两模式互斥，再接真实模型。
- [ ] 复用Microphone/播放/DictationController等必要macOS能力，通过最小受管辅助程序接Rust；不直接实例化依赖旧AppDelegate/真实配置库的AssistantBridge。
- [ ] 现有前端绑定实际唤醒/识别/回答/播放/字幕/停止状态，独立听写保持原快捷键、文字输出与失败复制回退；视觉不重做。
- [ ] 隔离真实麦克风验收两个功能，权限正常授权；原有MuYan.app不替换，未经显式配置不读私人模型或凭据。构建/合成/WebView不能替代设备验收。

本次源码核对与边界见[旧内核两功能接线](docs/verification/2026-12-05-voice-reuse-scope.md)。完整npm test 2080/2080、246005.419916ms/0，本次未复现历史超时但未定位原因；历史失败保留。T1未整体验收，完整新版未交付/未安装。恢复最大行诊断不再作为开发唯一前置，完整回归失败仍必须记录并阻碍发布验收。

## 剩余代码编号进度 · v1（SC-20261206-062）

[24步详细清单](docs/verification/2026-12-06-code-roadmap.md)。总计24步，代码侧已完成2步、剩余22步，第1–2步通过代码侧验证（第2步专项11/11、完整2171/2171、frontend构建）；当前第3步：听写合成链路测试矩阵进行中/受阻（专项53/53；完整首27fail/4cancel、复核22fail/1cancel，详见路线图SC-20261206-065）。066诊断进展：失败文件原设置54/54、诊断相关32/32、完整2184/2184；仅未复现，根因尚未定位，仍不完成。067确认首轮Fish共同构建失败含clang posix_spawn资源不足，不能解释其他历史超时；专项8/8、完整2187/2187，本步骤仍受阻。068生命周期观测专项21/21，完整2190pass/1cancel（既有50000行恢复15秒超时），仍受阻；不重跑到绿掩盖失败。解除条件：定位并处理失败、原设置完整回归通过且保留证据；未完成不进入第4步，剩余22不变。设备未验收。已有061及以前基线不重复计数，本次规划不计功能完成。每次显示当前/总数、本步结果、测试/构建、提交/远端、已完成/剩余、下一步编号与目标；新增/拆分工作须说明原因与编号映射并即时更新总数，失败不减剩余。24步全部代码及代码侧测试通过后才启动应用实际验收；代码侧完成不代表两功能交付，不提前开启录音/播放/权限。后续历史“下一步”以本节编号为准。

061逻辑检查点：Node协调停止等待取消实际排空、上传/ACK释放再显式host stop及completed；停止期间拒绝prepare，dispose/error不算成功。专项19/19、完整2167/2167、frontend构建通过。下一步停止完成的页面状态/新会话入口一致性，主页面/安全输出仍未完成，不启动应用。见[事件泵](docs/verification/2026-12-05-dictation-event-pump.md)。

060逻辑检查点：取消还须等待退役事件消费者实际settled，retire失败亦执行close/Node stop，专项17/17、完整2165/2165及frontend构建通过。只确认消费者收尾；Node实际停止及新会话统一准入仍待完成，下一步继续该项，暂不启动应用。见[事件泵](docs/verification/2026-12-05-dictation-event-pump.md)。

059逻辑检查点：结束单飞/不确定不重试，取消先retire事件泵再allSettled等待原生close与Node stop；结束在途时取消排队，不宣称ASR已settle。专项14/14、完整2162/2162及frontend构建通过。下一步异常恢复/新会话实际收尾准入，继续主页面/安全输出，不启应用。见[事件泵](docs/verification/2026-12-05-dictation-event-pump.md)。

058逻辑检查点：静音明确终态不提交空结果；结束事件count必须1–8并等于成功传输数，拒绝矛盾/重复。专项10/10、frontend构建通过。改前完整2156/2156；改后首2158/2143pass/14fail/1cancel，原设置复核2158/2158，历史子进程失败原因未定位。下一步统一结束/停止/Node取消协调及互斥测试，主页面/安全输出继续；暂不启动应用。见[事件泵](docs/verification/2026-12-05-dictation-event-pump.md)。

057逻辑检查点：原生结束等会话事件强制当前UUID，只有literal null表示排空，专项8/8/frontend构建通过。完整2156/2154pass/1fail/1cancel；两失败文件复核34/34不代表根因修复，第二完整外层中断无结果，发布验收受阻。每一步显示本步结果及下一步提醒；下一步完整回归终态/复发问题，再统一结束停止取消协调，不提前启动应用。见[事件泵](docs/verification/2026-12-05-dictation-event-pump.md)。

当前执行顺序（SC-20261205-056，用户最新明确）：先完成逻辑代码与相关/完整回归、必要构建；代码阶段完成后，再接入并启动应用进行真实验收。期间不提前录音/播放/启用权限或热键。逻辑检查点：事件泵暂停保留UUID/计数/结束事件，不确定上传终态禁止重试，切换会话隔离旧任务；专项7/7、完整2155/2155及frontend构建通过。主页面闭环、安全输出和完整设备阶段仍未完成，见[事件泵](docs/verification/2026-12-05-dictation-event-pump.md)。

055代码检查点：隔离听写显式事件泵串联voice_next→nativeAudio→结束排空→finish，等待Node idle/既有ACK，失败不自动重传。相关3测试、完整2151/2151及frontend构建通过，非真实设备验收。见[事件泵](docs/verification/2026-12-05-dictation-event-pump.md)。主页面和安全输出/设备范围未完成，不能称代码端整体完成。

054实际推理检查点：用户授权旧模型复制到models（源保留、权重不提交），SHA一致；固定打包LocalASR真实模型Metal MTL0推理合成语音匹配，CLI加载1957ms/总2539ms。见[真实模型证据](docs/verification/2026-12-05-real-model-inference.md)。仅有效模型+合成音频推理通过，非麦克风→上传→DOM/ACK验收。完整回归复核maximum-row15秒超时，发布验收受阻；两功能/T1仍未完成，后续保持全部范围。

053代码检查点：默认请求会话仅在Rust提供固定资源路径时惰性注入LocalASR；新增macOS ARM64 ASR/Koffi/dylib打包和资源检查，无路径保持原禁用行为。修正包内版本查找，收紧测试验证真实原生无效模型错误，非有效识别证据。完整2145/2145、native94/94、Debug及mac非安装通过；本批历史恢复超时/license子进程异常未定位。见[固定ASR资源](docs/verification/2026-12-05-bundled-asr.md)。两功能未交付/T1未整体验收；下一步真实PCM→有效模型→DOM/ACK、正式主页面闭环及独立安全输出/设备验收，范围不缩小。

038代码检查点：现有隔离adapter复用旧AssistantDictationHost，共享ASR与pending，默认关闭/显式启用、听写无聊天memory写入、活跃听写互斥、取消及close等实际settle后dispose。相关71/71、debug/现有WebView通过；尚未接Rust/wire/页面/麦克风/右Ctrl/播放，不勾选整项。见[听写复用](docs/verification/2026-12-05-dictation-reuse-adapter.md)。下一步继续两模式协同及事件运输，再最小受管macOS辅助能力与现有页面绑定，不扩展范围外功能。

039代码检查点：Node请求通道新增旧听写Prepare/分块Chunk/Finish/Stop与显式配置，复用64KiB上传/commit/ACK/取消持槽机制，严格业务UUID与隐私事件投影。相关40/40、debug及既有WebView回归通过；Rust/renderer白名单与页面/真实辅助能力未接，不勾选两功能。见[请求运输证据](docs/verification/2026-12-05-dictation-request-wire.md)。独立验收此前2089/2034pass/55fail保留，rustc ENOENT/stable manifest/SQLite警告未据此全部归因或闭环；完整目标仍按037推进。

040代码检查点：Rust闭合听写命令/事件及页面request-controller API接入，复用原上传/ACK/取消身份；native79/79，JS相关19/19。新增真实Rust→Node默认关闭拒绝及controller→旧听写结果合成链路，仍不是真实语音交付。见[本批证据](docs/verification/2026-12-05-dictation-native-controller.md)。下一步绑定页面状态/结果效果并补最小受管Swift采集/播放/听写辅助，真实设备验收继续未勾选。039远端本轮已普通push并核实943ea05上线；040首完整回归2100/2098pass/1fail/1cancel，restore15s与native fixture30s超时，保留为发布阻碍，不放宽截止/并发。

041代码检查点：隔离验证页实际调用听写配置/准备/停止API、消费匹配UUID结果并在结果DOM revision提交后ACK；用户点击复制及拒绝手动回退提示，不自动复制。见[页面结果证据](docs/verification/2026-12-05-dictation-page-result.md)。中断前完整2106/2106、组件合成WebView通过；仍未有真实采集/快捷键/插入或主界面完整绑定，不勾选两功能。下一步受管macOS能力与显式ASR配置，不将准备状态冒充录音。

042代码检查点：新增可编译stdio Swift辅助程序，复用旧采集/听写热键/播放对象身份，惰性/显式命令、已授权检查、输入有界、非阻塞输出及EOF退出。见[受管辅助基础](docs/verification/2026-12-05-managed-voice-helper.md)。尚未Rust拥有/打包/调用、没有ASR音频运输/主页面绑定/跨应用输出，真实设备能力未验收，不勾选功能完成。后续接Rust生命周期、显式ASR加载及两模式闭环，保留全部范围。

043代码检查点：Rust显式原生子进程所有者复用posix_spawn描述符白名单，握手/有界读写/EOF等待退出及kill+wait兜底；带实际Swift路径native81/81和独立所有权检查器通过。见[原生进程所有权](docs/verification/2026-12-05-rust-voice-owner.md)。未Tauri调用/打包/ASR/页面音频接通，未业务音频身份全语义校验，设备未验收，不勾选完整两功能。后续继续这些接线与跨应用输出及正常授权验收，不将开发API当产品交付。

044代码检查点：Rust owner接入闭合native事件/业务UUID/模式与音频分片校验，复用PCM校验、完整段才发布、单段消费槽、错误流关闭回收及取消迟到拒绝。见[音频流证据](docs/verification/2026-12-05-native-audio-stream.md)。带真实helper原生86/86（音频为合成），未ASR/Tauri页面/跨应用或真实设备验收，不勾选两功能。后续继续显式模型接入和受管页面调用/包内资源与两模式闭环。

045阻碍修复：独立第8轮完整2116/2064pass/52fail及mac exit0内objcopy/libLLVM错误保留，不能沿用044绿替代；仓库固定既有1.100.0工具链，mac保留release符号并对退出0的post-link错误fail closed，不修改用户全局工具链。见[构建诊断](docs/verification/2026-12-05-build-toolchain-diagnostics.md)。044本轮普通补推并精确核实2384896上线。完整两功能仍未完成，后续继续Tauri/模型/正式页面/跨应用及真实设备验收，不以本批阻碍修复缩小范围。

046代码检查点：mac cargo构建Swift helper并作为固定Resources/voice/voice-helper资源映射，Rust新增start_bundled及固定路径安全检查，不再只依赖外部开发路径。带真实helper原生87/87；初版缺资源失败保留，改build.rs覆盖直接cargo构建。见[包内资源](docs/verification/2026-12-05-bundled-voice-resource.md)。尚未Tauri worker/命令/页面启动/ASR/Node音频/跨应用或真实设备验收，不勾选两功能，完整范围保持。

047代码检查点：Tauri debug/settings ACL新增voice_open/status/close，包内固定路径、后台线程持有、容量1队列、退出join回收且默认不启动，真实helper原生89/89。见[worker生命周期](docs/verification/2026-12-05-voice-worker-lifecycle.md)。尚未WebView调用验收/页面/采集事件泵/ASR/Node音频/跨应用或真实设备验收，仍不勾选两功能；下一步继续完整接线而非把惰性命令当交付。

048代码检查点：设置页显式voice_open/status/close按钮及严格生命周期回执，默认关闭、失败uncertain、卸载迟到抑制且不冒充native关闭；三个生成ACL纳入跟踪。见[设置控件](docs/verification/2026-12-05-voice-settings-controls.md)。专项及合成WKWebView通过，不是真正Tauri invoke/采集或主页面两模式交付。仍保留ASR/Node音频/采集播放热键事件泵/跨应用输出及设备验收完整范围未完成。

049代码检查点：debug/settings新增voice_send/voice_next，后台5ms ready poll及32事件队列、单完整音频槽背压；复用既有闭合字段与身份校验，业务后拒绝同步status防止插队。见[业务事件泵](docs/verification/2026-12-05-voice-business-pump.md)。真实helper90/90仅hotkeys:false惰性链路，不是麦克风/播放/真正WebView invoke验收；页面动作绑定/PCM到Node/ASR模型及完整两个功能/设备验收仍未完成，未勾选。

050回归修正检查点：第14轮有效native89/90锁重获失败保留；发现签名测试codesign spawn未覆盖已有描述符边界，补shared边界仅包spawn、作用域外wait，不改生产锁/原断言/时限/并发。native90/90是本轮修正结果，不单独证明历史唯一根因。见[签名测试spawn边界](docs/verification/2026-12-05-native-fixture-spawn-boundary.md)。049本轮普通push并核实远端fe66341。完整两功能/PCM到Node/ASR/页面业务及设备验收仍未完成，下一步继续这些接线，不缩小范围。

051代码检查点：新增debug/settings voice_transfer直接在Rust worker将完整单槽PCM送现有Node begin/chunk/commit，sidecar单锁覆盖上传，业务UUID/mode/outer request身份校验、失败实际退役无自动重试。见[原生Node上传](docs/verification/2026-12-05-native-node-audio-transfer.md)。native93/93含合成Node回执上传测试，尚无真实native PCM→真实Node端到端/ASR/页面调用/整体取消时延或设备验收；两个完整功能仍未完成且不勾选，继续显式ASR与正式页面闭环/独立安全输出。

052页面接线检查点：隔离settings新增显式原生听写start/finish/stop/next及transfer→RequestController普通poll/DOM/ACK接线与dictationfinish(count)。默认无录音/权限/热键，卸载不冒充stop。见[原生听写页面接线](docs/verification/2026-12-05-native-dictation-page-binding.md)。仅合成invoke+真实controller测试，非实际Tauri invoke/ASR/正式主页面或设备验收；完整两功能未完成。第16轮独立2134/2135 SQLite警告与恢复超时分别保留，不能沿用绿结果宣称验收。

## 沐宿付款交接提醒

- [ ] SC-20261125-001 增加付款专用服务模式和独立队列。本地验证通知文案、去重、过期及 Codex 续写目标隔离。实际待验收：从沐宿交易页触发、已绑定 ClawBot 手机实收、付款页面前台与焦点保持。

打包检查点（SC-20261126-001）：补齐可追溯隔离打包工具 `desktop/package-probe.mjs`，新目录复制、签名前构建摘要核对、ad-hoc 整包签名与严格校验、源码变化拒绝及离线清单复核。工具不会安装或启动。下一步重新校验本批临时包，在安全空闲会话核实 PID/路径后验证鼠标所在副屏位置、逻辑尺寸、跨屏往返及焦点，再补 Spaces/睡眠/穿透等缺口。T0 未验收、T1 未启动；付款手机实收另行验收，旧沐言不删除。详见 [隔离打包验证](docs/verification/2026-11-26-probe-packaging.md)。

SC-20261126-002 手工反馈检查点：用户确认浮层期间输入成功、Esc关闭后继续输入，当前附图可见连续合成数字。仅记录本次场景反馈，运行PID/路径未独立核实，不证明副屏归属或混合DPI通过；下一步按鼠标所在屏重新唤出并做双屏往返。T0未验收，T1未启动。证据见 [本轮输入与Esc反馈](docs/verification/2026-11-12-tauri-t0-manual.md#本轮输入与-esc-手工反馈sc-20261126-002)。

SC-20261126-003 当前手测下一步：用户确认浮层按鼠标所在屏显示且文稿可输入；记录本次目标屏选择及输入保持分项反馈通过，不推断显示大小或混合DPI通过，运行PID/路径未独立核实。接下来测试圆环与字幕覆盖位置的鼠标点击穿透，并补显示大小确认。T0未验收，T1未启动。证据见 [双屏反馈及穿透步骤](docs/verification/2026-11-12-tauri-t0-manual.md#按鼠标所在屏显示与输入反馈sc-20261126-003)。

SC-20261126-004 当前手测进展：用户确认本次点击可穿过浮层，仅记为该场景用户反馈通过，不推断两个区域、拖动/滚轮或完整P05通过。下一步退出并从原临时目录重开，核对隐藏启动、临时热键默认关闭及显式启用后的唤出/Esc；大小/混合DPI仍待确认。T0未验收，T1未启动。证据见 [穿透反馈及重开步骤](docs/verification/2026-11-12-tauri-t0-manual.md#点击穿透手工反馈sc-20261126-004)。

重开检查点（SC-20261126-005）：用户反馈打开退出正常；精确路径打开及PID查询已有证据，但后续复查原PID仍在，不能宣称应用进程退出或猜测按钮故障。先验证Spaces切换后的唤出/输入/Esc，另补设置页退出及热键默认关闭；大小/混合DPI等仍待验收。T0未验收，T1未启动。证据见 [重开反馈与进程复查](docs/verification/2026-11-12-tauri-t0-manual.md#重开退出反馈及进程复查sc-20261126-005)。

桌面切换检查点（SC-20261126-006）：用户在Spaces手测指引后确认两边正常显示、没有残留，记录本次显示/无残留反馈通过，不推断独立Spaces配置完整验收。接下来确认双屏大小/裁切，应用级退出及热键默认关闭另行补验，自然睡眠待实际发生后测试。T0未验收，T1未启动。证据见 [桌面切换反馈](docs/verification/2026-11-12-tauri-t0-manual.md#桌面切换显示与残留反馈sc-20261126-006)。

退出重启检查点（SC-20261126-007）：用户明确点击设置退出后，精确路径进程查询无匹配；同包复核后重新打开，新PID 42673。记录本次退出后目标进程消失及同包启动通过，不代表全部资源释放；下一步观察隐藏启动、临时热键默认关闭，再验证显式开启后的唤出/Esc。T0未验收，T1未启动。证据见 [设置退出与同包重启](docs/verification/2026-11-12-tauri-t0-manual.md#设置退出与同包重启进程核验sc-20261126-007)。

重启默认状态检查点（SC-20261126-008）：用户确认同包重开后浮层未自动出现、临时热键开关默认关闭；记录本次两项用户反馈通过，不推断系统快捷键注册状态。下一步显式开启临时热键，验证重启后的唤出及Esc；大小/缩放、睡眠等缺口仍保留。T0未验收，T1未启动。证据见 [重启默认状态反馈](docs/verification/2026-11-12-tauri-t0-manual.md#重启隐藏浮层与热键默认关闭反馈sc-20261126-008)。

重启交互检查点（SC-20261126-009）：用户确认重启后显式开启热键可唤出并Esc收起；与SC007/008组成一次退出重开分项证据链，不代表完整生命周期验收。下一步检查托盘入口锚点、再次点击收起、展开一秒后外点关闭，快速外点边界另验。T0未验收，T1未启动。证据见 [重启后热键反馈](docs/verification/2026-11-12-tauri-t0-manual.md#重启后显式启用热键反馈sc-20261126-009)。

Beam实现检查点（SC-20261128-001）：用户要求菜单栏入口为一个整体，入口/设置/历史记录统一采用 https://libraries.dev/beam 效果；本批复用锁定BorderBeam实现单一外框，入口220×160纵向菜单，保留原命令与焦点行为。旧样式托盘验收暂停，新包整体动效/边缘裁切/托盘及外点交互待真机确认；浏览器检查超时不记通过。T0未验收，T1未启动。证据见 [整体Beam面板](docs/verification/2026-11-28-beam-panels.md)。

Beam安装检查点（SC-20261128-002）：用户授权替换已安装的旧测试探针；已将60b9280干净源码Beam包安装到 /Applications/MOSS T0 Probe.app，整包摘要/严格签名通过，旧探针备份保留，新PID 93672。旧沐言未动；菜单打不开的根因尚未确证，先真实点击新安装的菜单，检查整体Beam和两页/外点，再继续T0缺口。T0未验收，T1未启动。见 [安装记录](docs/verification/2026-11-28-beam-install.md)。

按钮外圈检查点（SC-20261128-003）：用户截图显示历史页退出按钮蓝色焦点外圈；本批限定probe面板去除按钮变体描边/默认轮廓，Tab焦点改用底色和下划线，高对比模式保留系统提示。修正版已安装并启动，待用户确认蓝圈消失和键盘操作；T0未验收，T1未启动。证据见 [按钮外圈修正](docs/verification/2026-11-28-button-focus.md)。

按钮线条检查点（SC-20261128-004）：用户确认按钮外圈消失，但附图显示收音外观按钮文字下划线；本批去除上一版焦点下划线，仅保留底色/文字颜色与开关滑块反馈，高对比例外不变。已安装修正版并核实启动，待确认无多余线条及键盘焦点可辨；T0未验收，T1未启动。见 [无下划线修正](docs/verification/2026-11-28-button-focus.md#sc-20261128-004-去除焦点下划线)。

T1通信检查点（SC-20261129-001）：用户确认前述界面检查可用并明确要求直接进入T1，开发顺序调整为T1通信/生命周期底座先行；不将该概括反馈扩展成睡眠/性能/CLI dev等未测项通过。T1已启动、未验收，T0完整矩阵仍有待补项，历史“T1未启动”表述仅代表当时状态。已接入设置页受限IPC、Rust受管真实Node子进程握手/健康检查/关闭，默认关闭且仅开发显式配置运行时可用；没有连接真实业务服务或数据。下一批先做隔离数据目录/系统单实例锁与无副作用服务适配，再接既有聊天/语音。详见 [T1受管通信首批](docs/verification/2026-11-29-tauri-t1-transport.md)。

T1隔离检查点（SC-20261129-002）：隔离目录与macOS进程间消费锁已接入默认关闭的开发启动链路；临时目录真实Node及独立争锁进程测试通过，父句柄关闭但子进程存活仍持锁。该锁仅覆盖新壳固定隔离目录，不是旧新产品的生产单消费者验收；真实整壳崩溃/WebView按钮仍待补。下一批提取无副作用服务适配、显式数据配置及有界命令/取消/drain，不直接导入旧服务或迁移真实数据。T1已启动、未验收。见 [隔离锁证据](docs/verification/2026-11-29-tauri-t1-isolation.md)。

T1服务适配检查点（SC-20261130-001）：新增显式服务适配层，创建无磁盘副作用，启动后仅使用新建会话/真实加密历史；原服务增加默认兼容的目标发现/数据库/请求迁移注入点。取消不当作完成，关闭等待真实操作结束；真实本地服务及受控异步测试通过，但尚未接入bootstrap/页面业务IPC，T1已启动、未验收。上一批8dd79d4已补推送并核对。下一批将固定业务模块打包进受管Node协议，先做本地无网络命令、事件身份与停止等待，再开放真实聊天配置；不直接迁移旧数据。见 [服务适配证据](docs/verification/2026-11-30-tauri-t1-service-adapter.md)。

T1固定服务检查点（SC-20261130-002）：固定服务模块已嵌入受管Node，settings显式本地服务检查可经Rust接通真实服务并返回空历史/外部能力关闭/数据库已关闭的定长回执；序号、失败退出、真实子进程回收与锁释放已有测试。T1已启动、未验收，尚未开放任意聊天或配置。下一批做新增按钮WKWebView端到端受控验收，并区分优雅关闭/强制退休，再推进请求身份/取消/事件ACK；本批未安装，旧产品不变。见 [本地服务IPC证据](docs/verification/2026-11-30-tauri-t1-service-ipc.md)。

T1 WebView检查点（SC-20261130-003）：实际WKWebView内部按钮→Rust→Node→隔离服务两轮start/service/ping/stop已通过受控自检，原生确认进度/实际进程回收与锁释放；stop明确区分graceful/forced/exited/not-running。T1已启动、未验收，自检不等于物理点击/视觉/真实业务验收，本批未安装。下一批优先验证带活动服务整壳退出/失联回收，再推进显式配置与请求身份/取消/事件ACK。见 [WebView证据](docs/verification/2026-11-30-tauri-t1-webview.md)。

T1退出检查点（SC-20261130-004）：存活空闲Node的真实WebView退出按钮→RunEvent::Exit→graceful回收/释放锁已取得自检证据；独立Rust父进程SIGKILL后通过kqueue观察Node退出、独立争锁与重新启动通过。不是整GUI SIGKILL或在途聊天/语音drain验收。两轮完整Rust并发旧锁重取断言失败、后续38/38通过，根因未定位；下一批优先调查并发锁稳定性，保留原断言/超时/并发，再推进业务配置与取消ACK。T1已启动、未验收，本批未安装。见 [退出与失联证据](docs/verification/2026-11-30-tauri-t1-exit.md)。

当前下一步（SC-20261205-036）：未改代码完整2079项/2077pass/1fail/1cancel、364265.151417ms/1；恢复15s与原生fixture执行30s均超时。全回归后同库普通/诊断ABBA四次约1.3s，原三文件19/19，未定位因果。本批仅调查文档，停止无修改重复全回归，下一步热点剖析/可重复归因，不降低行数/默认并发或放宽截止。见[对照证据](docs/verification/2026-12-05-restore-comparison.md)。035检查点：补充测试worker结束时wall/thread CPU/ELU固定汇总；相关26/26通过；完整2079项/2078pass/1cancel、333683.818167ms/1，同一15s超时仍在。本批未验收；被取消worker无beforeExit汇总，准备6405ms/thread CPU645ms，需继续定位而非放宽截止。历史034两轮超时未闭环。见[结束时诊断](docs/verification/2026-12-05-restore-lifetime.md)。034检查点：隔离音频配置UI/控制器预校验与真实默认服务拒绝检查，相关40/40通过；debug/WebView通过；首次完整2077/2076pass/1cancel（50000行认证超15s），定向9/9未复现，原因未定位，第二轮同样2077/2076pass/1cancel，347524.794125ms/1。本批未验收，下一步优先定位恢复最大行测试耗时，不放宽截止/降低并发或行数。默认无ASR工厂，配置会失败；麦克风采集/模型包和真实语音仍未接通；新壳音频/Codex/发布依赖仍待完成；完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠、生产单消费者、真实配置加密历史迁移备份回滚、唤醒连续对话声音字幕右Ctrl跨应用听写、完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源断电恢复、许可持久源码分发来源签名公证更新信任、macOS安装及Windows独立验收仍未完成。audio: false、codex: false、bundled runtime not available仍存在；T1未整体验收，完整新版未交付/未安装。 见[音频会话配置证据](docs/verification/2026-12-05-tauri-audio-settings.md)。

历史确认清空（SC-20261205-002）：113原58/1595/175、debug/WebView及e08f839发布证据复用。新增当前隔离会话清空，离线/idle/精确当前编号/显式确认，经React/Rust/sidecar请求归属与ACK，失败不报空库；取消不是回滚、不是安全擦除。最终相关46/46、651.779542ms/0；Rust72/72、5.29s/0；mac构建0未安装；初始4测试失败与E0004编译失败保留，最终debug49.15s/0、两轮实际WebView PASS/源未变，默认并发完整1604/1604、185815.014958ms/0，无失败/取消/跳过；未安装。完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠、生产单消费者、真实配置加密历史迁移备份回滚、唤醒连续对话声音字幕右Ctrl跨应用听写、完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源断电恢复、许可持久源码分发来源签名公证更新信任、macOS安装及Windows独立验收仍未完成。audio: false、codex: false、bundled runtime not available仍存在；T1未整体验收，完整新版未交付/未安装。 见[清空证据](docs/verification/2026-12-05-tauri-history-clear.md)。

历史异步取消（SC-20261205-001）：112原49/1585/174和debug/WebView及成功push/独立remote61a751e复用，live远端SSL超时128，旧成功发布不改写。close立即观察service.cancel返回值并等待settle再清理；旧6项/1通过/5失败、174.976958ms/1，相关57/57、752.514542ms/0，新debug5.96s/0、两轮实际WebView PASS/源未变。续检startup catch自主cleanup导致重叠测试1失败，已转交closing owner；最终相关58/58、1684.283375ms/0、debug15.88s/0和两轮WebView PASS。第一次完整运行期间修改源码不能作为最终证据，中间完整1595项/1594通过/1失败、157607.713917ms/1（重叠用例），修正后最终完整1595/1595、176711.578458ms/0，无失败/取消/跳过。只覆盖close调用点，当前服务cancel同步、测试合成；永久阻塞与真实资源drain未验收。完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠、生产单消费者、真实加密配置历史迁移备份回滚、真实唤醒连续对话声音字幕右Ctrl听写跨应用写入、完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源断电恢复、许可持久源码分发来源签名公证更新信任、macOS安装与Windows独立验收仍未完成。audio: false、codex: false、bundled runtime not available仍存在；T1未整体验收，完整新版未交付/未安装。 见[异步取消证据](docs/verification/2026-12-05-tauri-async-cancel-drain.md)。

历史启动取消（SC-20261204-077）：SC076普通补推成功且独立远端754fe07/0；111成功46/1581/173和debug/WebView直接读取复用。修复startupAbort先于closing预约的重入窗口：先预约唯一Promise，再独立abort/cancel，保留首个falsy错误且等待工作/清理；旧3项全失败/180.046375ms/1，相关49/49、1034.166959ms/0，debug6.83s/0、两轮实际WebView PASS/源未变。默认并发完整1585/1585、184611.063084ms/0，无失败/取消/跳过；不是整体验收。完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠、生产单消费者、真实加密配置历史迁移备份回滚、真实唤醒连续对话声音字幕右Ctrl听写跨应用写入、完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源断电、许可持久源码分发来源签名公证更新信任、macOS安装与Windows独立验收仍有缺口。audio: false、codex: false、bundled runtime not available仍存在；T1未整体验收，完整新版未交付/未安装。 见[启动取消证据](docs/verification/2026-12-04-tauri-abort-reservation.md)。

历史启动清理（SC-20261204-076）：SC075 ff697d7普通补推成功且独立远端确认/0；上轮46/1574/172及debug/WebView复用。本批修复隔离服务启动失败后数据库清理抛错造成重复close，先退休归属、独立清keys与DB、记住第一个falsy清理错误，后续close仍拒绝；旧测试4失败/168.432209ms/1，最终相关46/46、710.306125ms/0，debug5.33s/0、实际两轮WebView PASS/源未变。默认并发完整1581/1581、192228.766ms/0，无失败/取消/跳过；不是整体验收。完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠、生产单消费者与真实加密配置历史迁移备份回滚、真实唤醒连续对话声音字幕右Ctrl听写跨应用写入、完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、总资源永久阻塞断电恢复、许可持久源码分发来源签名公证更新信任、macOS安装与Windows独立验收仍未完成。audio: false、codex: false、bundled runtime not available仍存在；T1未整体验收，完整新版未交付/未安装。 见[启动清理证据](docs/verification/2026-12-04-tauri-startup-cleanup.md)。

历史隔离搜索（SC-20261204-075）：108最终41/19/1566/171原始记录复用；SC073/074最终推送及本轮live远端02efb6d确认成功，旧网络失败不再是当前阻塞。新增隔离会话显式关键词搜索，逐条检查、64行/1MiB/单行256KiB/4结果，稀疏空页可继续、不建明文索引；query随分页/ACK，改变查询清返回路径。初次测试引号错误失败保留，修复后相关45/45、Rust70/70、debug57.70s及实际两轮WebView通过，mac构建成功/0，109完整1573/1573、141006.340833ms/0；110续接发现recover草稿未清并补齐两路断言/实际WebView草稿清空检查，相关46/46、477.806667ms/0、debug5.62s/0、两轮WebView PASS/0，修正后完整1574/1574、180380.491709ms/0，无失败/取消/跳过；不代表整体验收。完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces/睡眠生命周期；生产单消费者、真实配置加密历史迁移、备份回滚；真实唤醒连续对话声音字幕、右Ctrl听写与跨应用安全写入；完整历史设置、真实供应商聊天、Codex原聊天交接、默认Beam、受限浏览器、微信付款手机实收；历史失败因果、总资源永久阻塞与断电恢复；许可持久源码分发、来源、签名公证更新信任、macOS安装及Windows独立验收。audio: false、codex: false、bundled runtime not available仍存在。T1未整体验收，完整新版未交付、未安装。 见[搜索证据](docs/verification/2026-12-04-tauri-history-search.md)。

历史Fish归属（SC-20261204-074）：SC073完整1564项/1563通过/1失败，Fish共享目标spawn ENOENT，无unlink/relink证据不猜因果；SC073本地fcc76e0，push/query网络失败未确认。Fish独立target/locked构建，立即子进程监听、真实close后清理服务器/HOME，缺失host子测试验证错误退出与清理；相关19/19、63937.47325ms/0，修改后默认并发完整1566/1566、225693.259417ms/exit0，无取消跳过；保留原失败，不宣称历史因果闭环。当前包含SC073的组合回归已通过。SC073聊天设置41/41、debug6.66s、实际两轮WebView、最终docs170/170复用。完整范围及未验收缺口不变，T1未整体验收、完整新版未交付/未安装。见[Fish归属证据](docs/verification/2026-12-04-fish-suite-ownership.md)。

历史设置校验（SC-20261204-073）：107原始11/1560/169和成功推送记录复用，本轮live远端查询超时128。修复新壳无效聊天配置导致会话退休：共享纯校验、controller本地拒绝、UI格式提示；无效模型草稿不阻止关闭联网。旧实现1失败，相关41/41，新debug6.66s与实际两轮WebView通过；完整1564项/1563通过/1失败，136681.167542ms/exit1，Fish共享目标spawn ENOENT，本批未验收实现检查点。随后独立处理Fish构建/子进程归属，原因无时间线不猜测。完整T0–T4/B1–B8范围保留：参考视觉、焦点穿透、多屏/DPI、Spaces睡眠生命周期；生产单消费者、真实加密配置历史迁移、备份回滚；真实唤醒连续对话声音字幕右Ctrl听写、安全跨应用写入与权限；历史设置、Codex原聊天交接、默认Beam、受限浏览器、微信付款手机实收；历史失败因果、总资源永久阻塞断电；完整许可证持久源码分发、产物来源、签名公证更新信任、macOS安装与Windows独立验收。audio: false、codex: false、bundled runtime not available仍存在。T1未整体验收，完整新版未交付、未安装。 见[设置校验证据](docs/verification/2026-12-04-chat-form-validation.md)。

历史管道观察（SC-20261204-072）：106成功专项/构建/WebView复用，失败不覆盖。新增真实管道父端分阶段诊断，默认并发1558项/1557通过/1失败，watchdog时仅收到13893632字节，回调墙钟2116.601ms，未finished。改测试计数为Buffer.indexOf，精确字节/行数及3s/4s/5s/32MiB不变；相关11/11通过；修改后完整默认并发1560/1560、164237.047875ms/exit0，管道3301.229083ms自然退出、精确33507292字节/511行，回调墙钟14.646ms。保留修改前诊断失败与106失败，不宣称历史因果闭环。生产代码未改，不是产品资源验收；106因果无旧阶段证据仍未闭环。远端82f49b6普通补推成功，独立查询超时待确认。完整T0–T4/B1–B8与audio/Codex/release/迁移/签名/Windows缺口保留，不宣称完整交付。见[管道观察证据](docs/verification/2026-12-04-real-pipe-observer.md)。

历史导航检查点（SC-20261204-071）：复用105成功记录并实时核对远端5e394d1，最终文档耗时555.45375ms。补新壳历史返回较新页，保留当前页/最多64个返回游标，失败不推进、重复事件不重复入栈、恢复清空；相关36/36及最终专项7/7，debug6.03s及实际WebView两轮分页返回/恢复清空通过。首次完整1558项中3失败（两项旧结构断言、真实管道4s watchdog SIGKILL），保留未闭环；导航改为滚动64游标、不限制更早浏览，相关12/12，最终版本debug6.57s及两轮WebView通过；第二次完整1558项/1557通过/1失败（174706.020167ms/exit1），仍为真实管道4s watchdog SIGKILL。完整回归未通过，当前批次是未验收实现检查点；下一步先诊断该失败分阶段时间，不放宽预算或重跑刷绿。不等于整个历史产品验收。完整T0–T4/B1–B8范围保留：桌面视觉焦点多屏/Spaces睡眠、生产单消费者/真实迁移备份回滚、真实语音唤醒连续对话声音字幕右Ctrl安全听写、历史设置/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机、长期可靠性总资源永久阻塞断电、许可持久源码来源签名公证更新信任、macOS安装与Windows独立构建封装真机。audio: false、codex: false及bundled runtime not available仍在源码中；T1未整体验收，完整新版未交付、未安装。 见[历史导航证据](docs/verification/2026-12-04-tauri-history-navigation.md)。

历史新壳关闭（SC-20261204-070）：已核对104原始16/1541/166，补推与独立远端确认6c2e9f3成功。新壳适配器关闭先登记Promise再取消，取消throw仍等待启动/操作实际settlement并关闭DB，保留第一错误和关闭身份；旧实现6/6失败，相关38/38及追加关闭8/8通过。调试构建5.23s/exit0，实际WebView两轮及恢复源未变检查PASS；完整默认并发1550/1550（84741.096791ms/exit0）、文档167/167。不是新壳音频/Codex接入或整项验收。完整T0–T4/B1–B8范围保留：桌面视觉焦点多屏/Spaces睡眠、生产单消费者/真实迁移备份回滚、真实语音唤醒连续对话声音字幕右Ctrl安全听写、历史设置/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机、长期可靠性总资源永久阻塞断电、许可持久源码来源签名公证更新信任、macOS安装与Windows独立构建封装真机。audio: false、codex: false及bundled runtime not available仍在源码中；T1未整体验收，完整新版未交付、未安装。 见[新壳关闭异常证据](docs/verification/2026-12-04-tauri-close-failure.md)。

历史真实管道（SC-20261204-069）：复用103原始23/1539/165；初始实时远端与补推均128，未记线上更新。新增生产默认32MiB writer的真实未读管道测试：无_write替换、无IPC，两个未读检查点后恢复读取，计数字节/行及自然退出；相关16/16。文档166/166、完整默认并发1541/1541（87544.262333ms/exit0）。独立writer专项不是完整host或整壳验收，永久阻塞/总资源/历史97/74/76未闭环。完整T0–T4/B1–B8范围保留：桌面视觉焦点多屏/Spaces睡眠、生产单消费者/真实迁移备份回滚、真实语音唤醒连续对话声音字幕右Ctrl安全听写、历史设置/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机、长期可靠性总资源永久阻塞断电、许可持久源码来源签名公证更新信任、macOS安装与Windows独立构建封装真机。audio: false、codex: false及bundled runtime not available仍在源码中；T1未整体验收，完整新版未交付、未安装。见[真实管道证据](docs/verification/2026-12-04-assistant-real-pipe.md)。

历史输出终止（SC-20261204-068）：102轮25/1534/164成功复用；实时远端原df3d9b6，补推8f9b31c成功0，随后独立远端仍超时待确认。host监听实际stdout finish/close，非主动最终结束则停止准入/取消/drain并exit1；记录terminal避免重复finished/end。原实现4/4失败、初版诊断4/4看门狗失败保留，修复相关23/23。合成ASR/IPC/受控stdout终止非自然管道或整壳验收。文档165/165、完整默认并发1539/1539（88630.679625ms/exit0）；永久阻塞/外部截止/总资源/历史97与74/76未闭环。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。见[输出终止证据](docs/verification/2026-12-04-assistant-output-terminal.md)。

历史输出容量（SC-20261204-067）：101轮原始23/1526/163与push0复用；首次实时远端低速超时未计通过。host输出默认32MiB未完成写入上限，UTF8+newline预约、callback释放，超限停止writer/准入并取消drain后exit1。修正夹具的旧实现2/2失败、最终相关25/25，三次夹具失败保留；2048测试预算/合成ASR/IPC不是真实管道拥堵或模型验收。文档164/164、完整默认并发1534/1534（110372.277792ms/exit0）；总heap/永久阻塞/外部截止及历史97/74/76未闭环。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。见[输出容量证据](docs/verification/2026-12-04-assistant-output-capacity.md)。

历史在途容量（SC-20261204-066）：100轮23/1519/162与实时远端75ed59b核对复用。host未settle操作上限64，调用前预约、实际settlement释放、溢出不执行新操作并停止准入/取消/drain后exit1，正常并发不串行化。旧实现2/2超时失败保留，修复相关23/23；合成ASR/IPC仅证明数量/生命周期边界，密集合法突发亦可能触发关闭。文档163/163、完整默认并发1526/1526（102358.78375ms/exit0）；总字节/永不settle/外部截止及历史97/74/76未闭环。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。见[准入容量证据](docs/verification/2026-12-04-assistant-pending-capacity.md)。

历史输入故障（SC-20261204-065）：99轮29/5/1510/161与实时远端979b68f核对复用。生产输入error或提前close丢弃未完成命令、单次failure/close，host停止准入并沿用取消/drain/释放，最后exit1；正常EOF保留最后fragment。旧实现4/4失败（提前exit或cancel不足），修复相关23/23，无重试/预算放宽/并发改变。合成故障+ASR门控/IPC不是真实硬件或整壳验收。文档162/162、完整默认并发1519/1519（110197.440041ms/exit0）；永不settle、外部截止及历史97/74/76未闭环。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。见[输入故障证据](docs/verification/2026-12-04-assistant-input-failure.md)。

历史测试子进程清理（SC-20261204-064）：98轮28/4/1504/160与实时远端65e9158核对复用；生命周期harness在listen前登记清理，ready等待spawn，错误可观察，close等实际stdio结束后才关闭server/删fixture。相关29/29、失败路径5/5；旧harness受控ENOENT负向实验3s超时保留，finally恢复。嵌套NODE_TEST_CONTEXT首轮失败保留并修正，无增加重试/预算/降低并发。文档161/161，完整默认并发1510/1510（141644.904667ms/exit0）；97轮ENOENT发生原因及74/76未闭环。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。见[子进程清理证据](docs/verification/2026-12-04-rust-child-settlement.md)。

历史Rust构建所有权（SC-20261204-063）：97轮7/27/159成功与完整1499项1失败原始记录核对保留；实时远端首次低速超时，不重复既有成功push。Rust生命周期suite改为独占临时Cargo target、原300s预算/默认并发/业务断言不变，避免共享路径被其他suite替换；不增加启动重试。受控删除实验确认exists检查不能保护spawn，非97轮实际relink时序证明。实际Rust相关28/28、追加所有权4/4、文档160/160；完整默认并发1504/1504（148698.671791ms/exit0），无失败取消跳过。其他suite仍共享target，历史97/74/76因果未闭环。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。见[构建所有权证据](docs/verification/2026-12-04-rust-suite-build-ownership.md)。

历史输入分帧（SC-20261204-062）：96轮25/1491/158与实时远端精确d57234a核对复用。host改用有界输入分帧，原3Mi UTF16单位上限在无换行时生效，超限丢弃到下一分隔符，退出stop立即清保留片段。旧readline探针0完整行/保留3211264>3145728；首轮26项1个UTF8 EOF兼容失败保留并修正，最终相关27/27，实际无hook/noIPC host超长恢复/分块emoji/无换行EOF通过。文档159/159；完整默认并发1499项/1498通过/1失败（Rust生命周期spawn ENOENT，78006.167167ms/exit1），本批未验收检查点，不重跑覆盖失败。二进制事后存在但缺少relink时序证据，根因待独立调查；分帧保留界限非总堆/全部pending上限，历史74/76及外部截止未闭环。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。见[输入界限证据](docs/verification/2026-12-04-assistant-input-bounds.md)。

历史取消异常退出（SC-20261204-061）：95轮22/1487/157原始成功及实时远端精确9e889cd核对复用，无重复push。shutdown三项同步取消各自尝试，任一抛错保留exit1但不跳过其他取消或实际pending/drain/释放。真实host受控throw undefined三场景旧实现3/3提前退出失败，修复相关25/25，IPC/合成ASR非真实模型整壳验收。文档158/158，完整默认并发1491/1491（60354.373042ms/0）；取消尝试不等于取消成功，stuck/外部截止/原生残留及历史74/76仍未闭环。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。见[取消异常退出证据](docs/verification/2026-12-04-assistant-cancel-failure.md)。

历史输出断连退休（SC-20261204-060）：94轮19/2/1484/156原始成功及实时远端精确732fb529核对复用，不重复push。stdout error与EOF共享幂等shutdown，已断输出即取消/停准入，等待实际pending/听写/ASR/存储/输出后exit1。真实关闭父端stdout产生EPIPE、stdin仍开、合成ASR门控成功/失败两场景，旧实现2/2失败（cancel1≠2），修复相关22/22；IPC保活，非真实模型/整壳验收。文档157/157，完整默认并发1487/1487（61017.769166ms/0），stuck/总量/外部截止/stderr及历史74/76根因仍未闭环。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。见[输出断连退休证据](docs/verification/2026-12-04-assistant-broken-output.md)。

历史stdout完成（SC-20261204-059）：93轮28/1/1477/155原始成功复用，SC058普通补推成功且独立远端精确06df025。host资源清理后等待stdout writable结束，保留keepalive；输出error记录失败，最终exit1，finish不是ACK/绘制/已读。旧host延迟输出1/1失败（exit0但缺消息），修复相关19/19，补充后host成功/失败2/2，无IPC但人为延迟，不是自然管道拥堵/整壳验收。文档156/156，完整默认并发1484/1484（58047.201542ms/0），外部截止/stuck与历史74/76仍未闭环。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。见[stdout完成证据](docs/verification/2026-12-04-assistant-output-finish.md)。

历史已发布ASR清理（SC-20261204-058）：核对92轮64/2/1470/154原始成功及实时远端精确1eb6693复用，无重复push。修复已发布ASR pair清理时session抛错跳过model且留下缓存：先撤销缓存，分别尝试清理，保留首错包括undefined，不自动重试。旧实现5/5失败，修复相关28/28；实际host+LocalASR+合成binding+真实SQLite1/1，session抛undefined后仍model→memory关闭并预期child1。非真实原生free/有效模型/麦克风验收；文档155/155，完整默认并发1477/1477（59643.373917ms/0），不关闭历史74/76根因。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。见[已发布ASR清理证据](docs/verification/2026-12-04-asr-published-disposal.md)。

历史听写容量准入（SC-20261204-057）：91轮65/1463/153原始成功复用，SC056普通补推成功且独立远端精确a9e2bcf。限制每服务最多一个未settle润色，包括取消/超时后的旧work；满时本地听写照常交付原文/一次notice，不排队不发新网络，实际settle才恢复。旧实现4/4失败（calls2≠1），修复相关64/64，真实host合成ASR+loopback2/2通过；仅操作数量上限，不是总内存或永不settle/外部强杀解决。文档154/154，完整默认并发1470/1470（56389.064875ms/0），不关闭历史74/76根因。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。见[润色准入证据](docs/verification/2026-12-04-dictation-polish-capacity.md)。

历史听写传输drain（SC-20261204-056）：90轮9/1456/152原日志与实时远端5023fd3核实复用；修复听写取消race后底层润色未settle就释放host资源，保留UI即时取消/超时fallback，单独跟踪完整传输，host先drain再ASR dispose/存储close。缺接口4红测；移除host等待的2个实际HTTP场景均提前释放失败；修复相关65/65（1300.501917ms/0）。合成ASR+loopback不是供应商/原生释放/整壳验收，永不settle和资源上限未解决；文档153/153，完整默认并发1463/1463（59563.629166ms/0），不关闭历史74/76根因。T0–T4/B1–B8完整桌面与视觉/真实唤醒连续对话听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false；release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。见[听写传输退出](docs/verification/2026-12-04-dictation-transport-drain.md)。

历史活动HTTP退出（SC-20261204-055）：核对89轮43/1453/151、debug/WebView原始成功并复用；实时远端精确180ef1d，不重复push。实际host+loopback HTTP两场景验证等待headers/读取partial body时EOF取消，真实AbortError及server close后暂停包装层返回，未settle不得dispose/关闭存储；释放后关闭并exit0、独立加密历史仅user。相关9/9（1126.136084ms/0）。仅测试变化，非供应商TLS/整壳drain/native free/真实语音验收；文档152/152，完整默认并发1456/1456（79910.942208ms/0），不关闭历史74/76根因。T0–T4/B1–B8/历史74与76轮失败/保留断电/真实迁移备份回滚生产单消费者/许可持久源码最终来源签名release/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留，新壳audio/Codex仍关闭。T1未整体验收，完整新版未交付、未安装。见[实际HTTP退出证据](docs/verification/2026-12-04-assistant-host-http-drain.md)。

历史host EOF等待（SC-20261204-054）：核对88轮20/1447/150及exit0复用；SC053普通补推成功、API精确9fcb5d9。修复host EOF过早关闭存储/退出，取消后等待已接收操作与提醒settlement，再await ASR dispose/关闭存储，dispose失败退出1。原实现真实host3/3失败，最终相关43/43（1137.450208ms/0）。ASR受控替身，非真实模型麦克风/native free完成；永不settle会一直等待，外部强杀/HTTP/Codex真实drain待验收。新debug5.97s/两次WebView与source-unchanged/PASS/exit0，文档151/151，完整默认并发1453/1453（80761.21625ms/0），不关闭历史74/76失败根因。T0–T4/B1–B8/历史74与76轮失败/保留断电/真实迁移备份回滚生产单消费者/许可持久源码最终来源签名release/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留，新壳audio/Codex仍关闭。T1未整体验收，完整新版未交付、未安装。见[host EOF证据](docs/verification/2026-12-04-assistant-host-drain.md)。

历史host监听协议（SC-20261204-053）：87轮96/1442/149及debug/WebView原始记录核对复用。普通补推aab73bf..7369a5e成功exit0，独立ls-remote精确7369a5e80d3b47bdd735ea335f3d1bc3b3aee1e4，SC051/052已上线，不等于安装。实际host stdin/stdout监听4场景，仅替换ASR；相关20/20（715.149834ms/exit0）。两次文档脚本失败及不必要重复full保留；修正文档后150/150，完整默认并发1447/1447（84385.65175ms/exit0），不关闭历史稳定性缺口。host EOF仍process.exit(0)，非活动排空或真实推理/麦克风验收。T0–T4/B1–B8/历史74与76轮失败/保留断电/真实迁移备份回滚生产单消费者/许可持久源码最终来源签名release/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留，新壳audio/Codex仍关闭。T1未整体验收，完整新版未交付、未安装。见[真实host监听检查](docs/verification/2026-12-04-assistant-host-listening.md)。

历史ASR就绪归属（SC-20261204-052）：86轮原始11/1432/148及exit0已核对复用。SC051补推128，API远端仍aab73bf，本地9967509，不冒充已发布。修复旧ASR加载跨configure/cancel后错误发布ready，监听owner/generation隔离旧成功/失败，防止旧请求开启capture或关闭新请求。实际服务受控加载原3项全失败；相关96/96、593.169333ms/exit0，新debug4.86s/两次实际WebView循环及source-unchanged/PASS/exit0，非真实采集或新壳语音验收。文档149/149、完整默认并发1442/1442（76384.671708ms/exit0），未关闭历史稳定性问题。T0–T4/B1–B8/历史74与76轮失败/保留断电/真实迁移备份回滚生产单消费者/许可持久源码最终来源签名release/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留，新壳audio/Codex仍关闭。T1未整体验收，完整新版未交付、未安装。见[就绪归属](docs/verification/2026-12-04-asr-readiness-generation.md)。

历史原生ASR错误路径（SC-20261204-051）：实时远端精确aab73bf与本地一致。新测试实际加载已安装macOS ARM64 transcribe-cpp 0.4.0，在独立子进程拒绝不存在/无效合成GGUF，状态空且自然exit0，专项11/11（9781.511667ms/exit0）。无生产修改/无模型下载/无麦克风，未创建可用session，非真实识别或新壳语音接线验收；文档148/148、完整默认并发1432/1432（55667.412583ms/exit0），真实native用例581.681916ms通过，无历史根因/性能结论。T0–T4/B1–B8/历史74与76轮失败/保留断电/真实迁移备份回滚生产单消费者/许可持久源码最终来源签名release/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留，新壳audio/Codex仍关闭。T1未整体验收，完整新版未交付、未安装。见[真实ASR错误路径](docs/verification/2026-12-04-asr-native-failure.md)。

历史ASR初始化（SC-20261204-050）：实时远端精确7430eb8，与本地一致。LocalASR初始化改为局部持有，session/backend成功才发布；失败分别尝试session/model清理且原错误优先（包括undefined），不缓存半成品。原5项4失败，专项86/86；文档147/147、完整默认并发1430/1430（64547.528333ms/exit0）。依赖自身已有native延迟释放，SC049不证明底层提前free；本批也不将dispose调用当native free完成。新壳audio/Codex仍关闭，T0–T4/B1–B8/历史74与76轮失败/保留断电/真实迁移备份回滚生产单消费者/许可持久源码最终来源签名release/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留。T1未整体验收，完整新版未交付、未安装。见[ASR初始化失败](docs/verification/2026-12-04-asr-load-failure.md)。

历史ASR释放（SC-20261204-049）：第81–83轮普通push已成功，独立ls-remote精确6a7c94547a844bc14ea70854f5ccbb075331781b。语音迁移前补LocalASR释放串行：外部dispose等待既有load/transcribe实际settlement，load内私有同步释放避免递归排队死锁。原4项3失败，修正及真实load测试/现有服务听写专项28/28；首次完整1423/1424因新日志字段失败，修正后文档146/146及完整默认并发1424/1424（58539.75075ms/exit0），保留首次失败。新壳音频/Codex仍关闭，非真实推理/麦克风验收；T0–T4/B1–B8/历史74与76轮失败/保留断电/真实迁移备份回滚生产单消费者/许可持久源码最终来源签名release/唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留。T1未整体验收，完整新版未交付、未安装。见[ASR释放队列](docs/verification/2026-12-04-asr-disposal-queue.md)。

历史HTTP结果（SC-20261204-048）：追加真实回环HTTP→fetch reader→旧服务→新适配→请求ACK→加密历史五种结果验证：401/非法JSON/socket终止/短Content-Length均failed，分块中文emoji成功且内容精确。专项18/18、537.632917ms/exit0，未改生产/原生/renderer，复用第82轮debug/WebView成功不重跑；完整默认并发1418/1418（61279.235042ms/exit0）、文档145/145。补推低速25秒失败exit128，后续API仍精确f0e2371，第81/82轮本地提交尚未同步。T0–T4/B1–B8/第74与76轮历史失败/保留断电/真实迁移备份回滚生产单消费者/完整许可持久源码最终来源签名release/唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留。T1未整体验收，完整新版未交付、未安装。见[真实回环HTTP结果](docs/verification/2026-12-04-tauri-chat-http-outcomes.md)。

历史聊天结果（SC-20261204-047）：新适配层将本次text的state:error转换为实际settlement后的固定拒绝，不再将旧服务已处理的HTTP/响应错误误报completed。原实现11项7失败，修正专项48/48、debug嵌入4.52s/exit0；实际两轮WKWebView源不变PASS、完整默认并发1412/1412（59151.875375ms/exit0）、文档144/144。取消仍优先且等待实际结束，非致命error notice不误报失败，旧生产服务不改。6953c31补推低速失败exit128/API仍f0e2371，尚未线上同步。T0–T4/B1–B8/历史74与76轮失败/保留断电/真实迁移备份回滚生产单消费者/许可持久源码最终来源签名release/唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留。T1未整体验收，完整新版未交付、未安装。见[聊天失败结果](docs/verification/2026-12-04-tauri-chat-outcomes.md)。

历史聊天清理（SC-20261204-046）：聊天响应reader清理仍await实际settlement，读/上限/UTF8/JSON主错误不再被cancel/release错误覆盖，无主错误的清理失败仍拒绝。原生产helper6项失败复现，修正专项30/30、debug嵌入3.95s通过，实际两轮WKWebView源不变PASS、完整默认并发1400/1400（52540.459416ms/exit0）、文档143/143。第74/76轮历史失败未闭环；保留断电/许可持久源码最终来源签名release/真实迁移回滚生产单消费者/B1–B8唤醒听写默认Beam受限浏览器原Codex微信付款手机桌面macOSWindows全目标保留。T1未整体验收，完整新版未交付、未安装。见[聊天清理错误](docs/verification/2026-12-04-tauri-chat-cleanup-errors.md)。

历史协议完整行（SC-20261204-045）：协议测试夹具只从完整换行响应解析session/sequence，StringDecoder保留跨块UTF8；等价旧行为三项失败，新专项含真实bundle字节观察20/20，3秒响应/5秒看门狗及默认并发不变。不是第74/76轮历史失败根因闭环。完整默认并发1391/1391、55891.005ms、exit0，文档142/142；84fcdea补推并API精确核对成功。保留/断电恢复、许可持久源码最终来源签名release、真实迁移回滚生产单消费者、B1–B8唤醒听写默认Beam受限浏览器原Codex微信付款手机桌面/macOSWindows全目标仍未验收。T1未整体验收，完整新版未交付、未安装。见[完整协议行](docs/verification/2026-12-04-tauri-protocol-lines.md)。

历史framework声明（SC-20261204-044）：七个锁定framework 0.3.2归档与Cargo.lock/VCS/固定上游tree逐项核对，关联现有objc2许可声明，保留所有OR选项及SDK警告，仍缺全文不授予分发许可。专项23/23与七包实际源collector通过；旧全量临时材料不可用，20全文422审查为历史结果不冒充重生成。完整默认并发1386/1386、55577.106666ms、exit0，文档141/141。稳定性/保留断电、许可持久分发最终来源签名release、真实迁移回滚生产单消费者、B1–B8唤醒听写默认Beam受限浏览器原Codex微信付款手机桌面macOSWindows全目标保留，第74/76轮失败未闭环，T1未整体验收，完整新版未交付、未安装。见[framework声明](docs/verification/2026-12-04-tauri-framework-declarations.md)。

历史异步清理（SC-20261204-043）：恢复finally改异步rm并逐个await实际清理，取消不能提前返回/释放操作槽，清理失败不覆盖原始认证/取消错误或已发布编号。旧实现pending注入复现exit1，新专项29/29；新debug5.99s/两轮WKWebView源不变/exit0，完整默认并发1384/1384、56383.123208ms、exit0；6915d63/b419b2b补推并精确核对远端成功，不冒充历史超时根因闭环、硬取消或断电保证。保留第74轮11失败1取消、第76轮3超时及全目标：保留/完整许可持久分发最终来源签名release/真实迁移回滚生产单消费者语音听写B1–B8原Codex微信默认Beam受限浏览器桌面付款手机/macOSWindows。T1未整体验收，完整新版未交付、未安装。见[异步恢复清理](docs/verification/2026-12-04-tauri-recovery-async-cleanup.md)。

历史异步同步（SC-20261204-042）：恢复fsync改为异步句柄open/sync/close且逐步await实际settlement，发布前取消不提前清理，发布后取消不回滚。专项初26/26、异步拒绝修订后含文档165/165，新嵌入4.24s/两轮WKWebView源不变/exit0，完整默认并发1380/1380、46966.686625ms、exit0；不是历史超时根因闭环或断电保证。保留第74轮11失败1取消、第76轮3超时与全目标：保留/完整许可持久分发最终来源签名release/真实迁移回滚生产单消费者语音听写B1–B8原Codex微信默认Beam受限浏览器桌面付款手机/macOSWindows。T1未整体验收，完整新版未交付、未安装。见[异步同步与收尾](docs/verification/2026-12-04-tauri-recovery-async-sync.md)。

历史恢复同步（SC-20261204-041）：隔离恢复在worker退出/认证后同步副本数据库密钥及目录，rename后同步目标/源父目录/root才返回，发布后失败保留副本不冒充回滚；六阶段故障与取消专项23/23、debug13.23s通过，新两轮WKWebView源不变/exit0；完整1376项1373通过3超时取消、221807.744791ms、exit1（request3秒/最大行15秒/WAL5秒），本批未整体验收，不重跑覆盖。普通fsync不是F_FULLFSYNC或断电保证，阻塞I/O与残留/保留策略及历史超时未闭环。完整许可持久分发最终来源签名release/真实迁移回滚生产单消费者语音听写B1–B8原Codex微信默认Beam受限浏览器桌面付款手机/macOSWindows目标保留；T1未整体验收，完整新版未交付、未安装。见[恢复同步边界](docs/verification/2026-12-04-tauri-recovery-sync.md)。

历史精确成员（SC-20261204-040）：修正清单逗号文件名碰撞及继承属性误分类，四种布局按数组长度/成员逐项比较；22候选旧实现复现失败，修正专项29/29及debug重嵌入6.23s通过，新两轮WKWebView源不变/exit0、完整默认并发1365/1365、79405.518625ms、exit0；本批受控修正通过，非整体验收。不将此修正作为第74轮1349通过11失败1取消的根因闭环，保留原期限/默认并发。继续历史稳定性保留fsync/20全文422审查持久分发最终来源签名release/真实迁移回滚生产单消费者语音听写B1–B8原Codex微信默认Beam受限浏览器桌面付款手机/macOSWindows完整目标；T1未整体验收，完整新版未交付、未安装。见[精确成员分类](docs/verification/2026-12-04-tauri-inventory-membership.md)。

历史候选接线（SC-20261204-039）：显式候选清单接Node请求/Rust类型/React查询选择，默认不扫描不选latest，authenticated:false、非认证快照，原请求/取消/settlement/ACK与恢复预算不变。初专项25/25、真实bundle等44/44、Rust69/69，第74轮复核续作debug构建1m20s/两轮WKWebView源不变/mac无安装构建通过；完整1361项1349通过11失败1取消、exit1（子进程/恢复/源码检查超时），本批未整体验收，不重跑刷PASS。UI仅隔离探针，未生产安装或物理验收。第72轮dedafee普通push成功且本轮远端精确核对，037/038均线上同步。继续保留fsync历史稳定性与完整许可持久分发/最终来源签名release/迁移回滚生产单消费者/真实语音听写B1–B8原Codex微信默认Beam受限浏览器桌面付款手机/macOSWindows全目标；T1未整体验收，完整新版未交付、未安装。见[候选选择接线](docs/verification/2026-12-04-tauri-inventory-wiring.md)。

历史候选模块（SC-20261204-038）：新增显式隔离候选清单，只读有界流式目录/元数据，输出ID/布局/authenticated:false，不读聊天密钥，不自动latest、不恢复删除；未接UI/IPC/启动，必须由租约持有者调用并等待settlement，无硬I/O期限或原子快照承诺。初专项6/6、含文档及真实合成服务141/141、完整1353/1353通过（最大行11.98s/worker7877ms退出）；历史稳定性未关闭。第71轮提交普通push再次网络失败。继续恢复选择接线/保留fsync/历史稳定性，以及完整许可持久分发最终来源签名release迁移回滚生产单消费者真实语音听写B1–B8原Codex微信浏览器桌面付款手机/macOSWindows；T1未整体验收，完整新版未交付、未安装。见[候选清单](docs/verification/2026-12-04-tauri-retained-inventory.md)。

历史明文清理（SC-20261204-037）：补恢复临时明文字节清理，update/tail/joined在成功、坏tag、解析/shape失败与取消时finally清零，保留认证先于解析、无新增空tail拷贝、全部预算及源保护。初相关36/36、明文9/9、含文档142/142、Rust真实子进程68/68、debug重嵌入/WebView源不变通过；第71轮检查中断后原完整1345/1345、exit0，最大行12.59s/worker7451ms退出，不重复成功验证。不宣称安全堆擦除或历史稳定性已修复。继续完整许可持久分发/最终来源签名release/历史稳定性迁移回滚生产单消费者/真实语音听写B1–B8原Codex微信浏览器桌面付款手机/macOSWindows完整目标；T1未整体验收，完整新版未交付、未安装。见[临时明文清理](docs/verification/2026-12-04-tauri-plaintext-cleanup.md)。

历史父线程观察（SC-20261204-036）：恢复整项稳定性仍阻塞，新增测试专用父线程相邻阶段墙钟/线程CPU/ELU观察，原15秒与默认并发及全部认证断言不变；专项18/18、含文档141/141，首完整1337通过/1静态旧钩子字串失败，修正精确等待断言并增加真实超时closed顺序后相关25/25、完整1338/1338通过；最大行13.04s/worker8444ms退出，父线程准备wall3487/CPU543ms仍不可归因，历史超时未关闭。第68轮普通push且API精确核对7266d5e。不是修复完成，不混淆worker相对时间与整项期限。继续完整许可持久分发/最终来源签名release/历史稳定性迁移回滚生产单消费者/真实语音听写B1–B8原Codex微信浏览器桌面付款手机/macOSWindows完整目标；T1未整体验收，完整新版未交付、未安装。见[父线程分段观察](docs/verification/2026-12-04-tauri-parent-phase.md)。

历史恢复AAD（SC-20261204-035）：优先恢复稳定性，AAD每次验证单独33字节缓冲/16固定视图替代逐行完整Buffer，原ID字节/GCM认证/预算/取消/实际exit保持。相关31/31、AAD文档135/135、Rust68/68/debug构建/WebView源不变通过；完整1331通过/1取消、exit1，原15秒整项再次超时，准备5207ms/worker已8723ms退出/坏过限开始14811ms无complete，AAD优化未解决稳定性，本批未整体验收；构造微基准不等于历史超时根因或整体验收，原第67轮整项15秒超时保留。继续完整许可持久分发/最终来源签名release/历史稳定性/迁移回滚生产单消费者/真实语音听写B1–B8原Codex微信浏览器桌面付款手机/macOSWindows完整目标；T1未整体验收，完整新版未交付、未安装。见[恢复AAD局部缓冲](docs/verification/2026-12-04-tauri-restore-aad.md)。

历史离线审查包（SC-20261204-034）：新增离线源码审查包，将442原归档/240许可文本/锁/两清单组合并独立核验687文件、76367147字节；765引用、20缺全文/422待审查/complete:false/published:false不变。第66轮已普通push且远端9410546精确核对，不是部署或审查包发布。专项含文档143/143通过；完整1326通过/1取消、exit1，最大行15秒整项超时再次出现，worker已9771ms退出但后续未complete；本批未整体验收，不重跑刷PASS。继续完整许可持久分发/最终来源签名release/历史稳定性/迁移回滚生产单消费者/真实语音听写B1–B8原Codex微信浏览器桌面付款手机/macOSWindows完整目标；T1未整体验收，完整新版未交付、未安装。见[离线源码审查包](docs/verification/2026-12-04-tauri-source-review-packet.md)。

历史全锁许可入口（SC-20261204-033）：全锁许可离线入口验证metadata/lock完整成员后复用collector；实际442包765引用240文本与旧库存完全一致、20缺全文/complete:false，已正常卸载只读镜像。第63–65轮普通push成功且远端737da0a精确核对；不是部署。专项含文档156/156、完整1321/1321通过。继续完整许可持久分发/最终来源签名release/历史稳定性/迁移回滚生产单消费者/真实语音听写B1–B8原Codex微信浏览器桌面付款手机/macOSWindows完整目标；T1未整体验收，完整新版未交付、未安装。见[全锁许可入口](docs/verification/2026-12-04-tauri-locked-license-entry.md)。

历史打包指纹（SC-20261204-032）：两条packager共用限定desktop/src/package manifests指纹，消除旧sourceStamp读取无关.local/风险，保留稳定断言及运行时摘要格式；真实三个入口结果相同，专项含文档145/145、完整1316/1316通过。未重新构建/安装或读取真实私人目录。block2精确树仅有许可声明，20缺全文不变。继续完整许可持久分发/最终来源签名release/历史稳定性/迁移回滚生产单消费者/真实语音听写B1–B8原Codex微信浏览器桌面付款手机/macOSWindows完整目标；T1未整体验收，完整新版未交付、未安装。见[打包指纹范围](docs/verification/2026-12-04-tauri-scoped-packaging.md)。

历史应用许可资源（SC-20261204-031）：将前端许可映射到独立应用资源并在两条当前源码打包路径签名后逐字节核验。实际隔离runtime包25331字节附件与第63轮一致、严格签名通过；专项20/20、文档127/127、完整1312/1312、非安装mac构建APP_BUILT通过；未安装或启动，无真机验收。仍需20native全文/完整许可与持久源码分发/最终来源签名release/历史稳定性/迁移回滚生产单消费者/真实语音听写B1–B8原Codex微信浏览器桌面付款手机/macOSWindows完整目标；T1未整体验收，完整新版未交付、未安装。见[应用许可资源](docs/verification/2026-12-04-tauri-bundle-notices.md)。

历史前端许可（SC-20261204-030）：前端按实际esbuild图收集包根许可，补framer-motion/motion-dom/motion-utils原文并保留Tauri全部根许可声明；新隔离产物25331字节附件/494图输入31辅助，复用12归档472npm输入字节匹配，旧记录不改。专项24/24、文档126/126、完整1308/1308通过。不等于全产品许可/原子构建/SDK/native来源或发行批准，complete:false。继续20全文/持久分发/签名release/历史稳定性/迁移回滚生产单消费者/真实语音听写B1–B8原Codex微信桌面付款手机/macOSWindows完整目标；T1未整体验收，完整新版未交付、未安装。见[前端许可随产物携带](docs/verification/2026-12-04-tauri-frontend-notices.md)。

历史npm归档输入（SC-20261204-029）：复用既有JS构建证据；新增离线npm归档/选定输入核验，实际12精确包5465422压缩字节与原锁SHA512一致、464npm输入及manifest字节匹配；专项含文档127/127、完整1304/1304通过。首次镜像域名不符准备失败保留，官方registry下载后锁hash未改变。不等于全node_modules/不可变构建/工具SDK/native最终应用证明，complete:false。继续20许可全文及持久源码分发、完整来源签名release/历史稳定性/迁移回滚生产单消费者/真实语音听写B1–B8原Codex微信桌面付款手机/macOSWindows完整目标；T1未整体验收，完整新版未交付、未安装。见[npm归档输入核验](docs/verification/2026-12-04-tauri-npm-inputs.md)。

历史JS输入观察（SC-20261204-028）：新增显式隔离JS构建输入观察，保留frontend/worker/sidecar各图与实际输入/输出hash、npm包版本锁信息；实际494图输入+22辅助输入+6产物逐字核对通过；完整1301/1301、文档124/124通过。post-build观察不能排除并发变化，不证明npm归档/工具二进制/完整SDK/native最终链接及应用封装对应；complete:false。继续20许可全文/持久源码分发、完整产物来源及签名release、历史稳定性/迁移回滚生产单消费者、真实语音听写B1–B8原Codex微信桌面付款手机/macOSWindows完整范围；T1未整体验收，完整新版未交付、未安装。见[JS输入证据](docs/verification/2026-12-04-tauri-javascript-inputs.md)。

历史来源绑定（SC-20261204-027）：第59轮独立1293/1293成功复用，历史稳定性未根治。libappindicator-sys 0.9.0缺失repository以锁定归档VCS与上游sys/Cargo.toml精确字节绑定，补MIT/Apache原文、不猜填metadata或选分支；专项含文档146/146、完整1296/1296通过；442包/765材料引用通过，全文缺项21降20，complete:false。剩余20全文及版权/源代码持久分发/完整构建产物对应/签名release、迁移回滚生产单消费者、真实语音听写B1–B8原工作流/桌面付款手机/macOSWindows完整范围均保持；T1未整体验收，完整新版未交付、未安装。见[精确来源绑定](docs/verification/2026-12-04-tauri-repository-binding.md)。

历史固定列序（SC-20261204-026）：第58轮中断后第59轮检查续作，恢复固定SQL采用statement-local setReturnArrays(true)，保留逐行全部认证/界限/yield/原10秒supervisor/15秒用例/默认并发。专项34/34复用、原生68/68、Tauri debug及不安装Mac构建/WebView两轮通过；完整默认并发1293/1293，最大行13.34秒/worker7890ms，未标根因闭环。数组与对象真实SQLite结果一致及错位/类型/长度/密文偏移拒绝测试补齐。第57轮独立完整1290通过/1取消、用例15109ms且worker9762ms退出，明确为整用例超时，历史失败不撤销；生产稳定性未根治。SC025远端仍d5249a6，本批需一并普通推送核对。继续21许可全文、完整来源分发/构建产物/签名release、迁移稳定性/真实语音听写B1–B8原工作流桌面付款手机/macOSWindows完整范围；release关闭，T1未整体验收，完整新版未交付、未安装。见[固定列序验证](docs/verification/2026-12-04-tauri-array-rows.md)。

历史诊断（SC-20261204-025）：上轮独立完整1286/1287、restore validation deadline exceeded、worker实际10018ms退出已核实并保留；旧实现PASS不覆盖失败。本批仅减少测试诊断分配：同步measure直接累计、测试worker共享crypto原型包装，全部调用计数/异常/真实GCM认证/原期限行数默认并发资源限制保持。27/27专项通过；生产/诊断合成配对修改前1239.8/1445.2ms、后1404.3/1476.6ms，差值变化不证明绝对提速或历史根因。无生产恢复代码改动，不标超时修复；本轮完整1290/1290，新增文档用例另121/121；最大行14.80秒/worker9778ms，仍接近原期限。继续21许可全文及完整来源/分发/构建输入产物、release签名迁移稳定性真实语音听写B1–B8桌面付款手机/macOSWindows完整交付范围；T1未整体验收、完整新版未交付、未安装。见[诊断分配与恢复失败](docs/verification/2026-12-04-tauri-phase-overhead.md)。

历史精确声明（SC-20261204-024）：远端52ff9ba已精确核对，SC019–023上线，无需重推。selectors0.41.0独立归档/VCS/声明绑定及r-efi5.3.0/6.0.0 AUTHORS原文补充通过，442包732本地条目/31上游引用/240文本，全文缺项24降21，complete:false；原OR选项不选择，Apache/LGPL声明不当全文。JNI Apache上游EOF字节保留，精确Git属性+负例验证保持其他空白错误检查；上轮已提交差异exit2保留。首次误断言selectors两版本源码hash应不同失败，按实际相同字节独立revision修正后专项22/22、含文档142/142、完整1287/1287；最大行14.3秒/worker exit9599ms接近原期限，不证明稳定性根治。新库存763引用hash/长度/权限通过，只读镜像正常卸载。继续21全文/完整许可持久源码分发/最终产物输入对应/信任签名release、迁移回滚长期稳定真实语音听写B1–B8桌面付款手机/macOS正式交付Windows完整范围；release关闭、T1未整体验收、完整新版未交付、未安装。见[精确声明与原字节](docs/verification/2026-12-04-tauri-license-declarations.md)。

历史扩展全文（SC-20261204-023）：九个精确版本补入上游许可全文，442包库存732本地条目/28上游引用/238文本，缺全文33降为24，版权/Apple SDK/完整许可源码分发仍待审查，complete:false。NDK无具体署名原样保留，不编造版权。上轮独立审计313份.d在build/.../out，其中311引用隔离vendor，之前只查deps不足以判断来源，旧断言失败保留；最终npm/前端/系统及产物对应仍未验收。专项18/18、含文档137/137、完整1282/1282通过，新库存760引用独立hash/长度/权限核对通过，只读镜像正常卸载；不重复源码全比较/构建/WebView。本轮远端实查014cf46，SC019–022待普通补推。下一步24项全文与完整分发、最终产物对应、信任签名release、迁移回滚长期稳定真实语音听写B1–B8桌面付款双平台交付；release关闭，T1未整体验收、完整新版未交付、未安装。见[扩展许可全文](docs/verification/2026-12-04-tauri-expanded-license-texts.md)。

历史完整目录源（SC-20261204-022）：完整锁集合流式目录源442包23964文件631274235字节、31执行成员已核对；独立2GiB大小写敏感镜像，旧限额/旧树不变。首次GNU长名头拒绝失败保留，补有界支持后通过。全量Cargo离线解析通过，442注册表manifest路径均指向新vendor；扩展许可盘点442包732本地文件/15上游引用/236文本/33缺全文，新增198已盘点但未审查通过。新target离线debug编译3m16s通过，但deps记录目录缺失导致来源断言失败，最终构建输入对应未通过；完整1279/1279、专项含文档130/130通过，镜像已正常卸载。下一步最终产物对应、全部许可源码分发/信任签名迁移稳定语音B1–B8桌面付款双平台交付；release关闭，T1未整体验收、完整新版未交付、未安装。远端本轮查询ETIMEDOUT，SC019–021发布未确认。见[完整目录源证据](docs/verification/2026-12-04-tauri-locked-vendor.md)。

历史恢复优化（SC-20261204-021）：优先处理恢复稳定性。上轮独立audit完整1271通过/1失败（restore validation deadline exceeded，worker exit10050ms），不能被此前1272/1272覆盖。消除GCM空tail时额外明文整段复制，final认证后才解析、非空tail按字节拼接；原10秒/15秒、并发、所有行认证与退出drain不变。专项26/26、完整1276/1276（90966.165542ms）、Rust68/68、Tauri debug构建及两轮WebView通过；不将优化认定为超时根因或长期修复。远端查询ETIMEDOUT，019/020上线仍待核对。完整源码受限还原/许可/隔离构建分发及信任签名迁移稳定语音B1–B8桌面付款双平台范围不变；release关闭，T1未整体验收、完整新版未交付、未安装。见[恢复明文证据](docs/verification/2026-12-04-tauri-restore-plaintext.md)。

历史完整锁归档（SC-20261204-020）：完整锁注册表442包归档74811554字节已收齐，20缺项从固定HTTPS下载后与锁hash一致，原244归档字节保持。缓存本轮缺20与上轮audit缺16分别留证不推断变化原因。新scope=cargo-lock-registry-packages-not-resolve-or-link-map，全部licenseReview pending，built:false/complete:false/published:false。只读容量预检631274235字节/windows单包114212919字节超旧还原限额，未放宽限额或重复旧还原/解析。下一步受限流式处理、容量预算、完整许可清单/执行权限/隔离解析构建产物对应及分发。11旧许可缺项、完整信任签名迁移稳定语音B1–B8桌面付款双平台范围不变；release关闭，T1未整体验收、完整新版未交付、未安装。远端实查014cf46，SC019待本批一起普通补推；完整1272/1272（95406.739625ms）、专项含文档126/126通过。见[完整锁归档证据](docs/verification/2026-12-04-tauri-lock-archives.md)。

历史Cargo目录源（SC-20261204-019）：新增Cargo隔离目录源准备，既有源码树严格比较前后不变，新副本增加完整逐文件/归档checksum及显式offline配置。实际244包9854文件104835507字节及锁hash/权限匹配，合成Cargo离线编译与篡改拒绝通过；产品metadata因缺objc2-ui-kit返回101，全平台离线解析因缺bit-set0.11.1返回101。锁定442注册表包中缓存缺20归档，需补齐完整解析集合的来源/许可/hash，再做隔离解析/干净构建/权限与产物对应；不删依赖或回退绕过。新vendor和旧树保留在已卸载镜像，built:false/complete:false/published:false。完整许可信任签名迁移稳定语音B1–B8桌面付款双平台范围不变，release关闭、T1未整体验收、完整新版未交付、未安装。远端本次查询超时；完整1267/1267（88381.949541ms）、专项含文档127/127通过，产品解析失败仍保留。见[Cargo目录源证据](docs/verification/2026-12-04-tauri-native-vendor.md)。

历史隔离还原（SC-20261204-018）：新增隔离源码还原工具，普通成员受限校验、O_EXCL私有写入并复用严格比较器；大小写敏感临时卷实际244包9854文件104835507字节全量匹配，README.md/Readme.md独立inode保留。旧共享缓存碰撞失败不改写；镜像已卸载保留，built:false/complete:false/published:false，不是Cargo vendor目录或最终构建对应证明。下一步需受控构建源配置/权限策略/实际输入及最终分发；11许可缺全文和完整许可信任签名迁移稳定语音B1–B8桌面付款双平台范围不变。起点154c80c本地远端一致，015–017已上线，不重复推送；新批验证后提交。专项含文档124/124、完整1264/1264（92973.418292ms）通过。release关闭，T1未整体验收、完整新版未交付、未安装。见[隔离还原证据](docs/verification/2026-12-04-tauri-source-materialization.md)。

历史缓存核对（SC-20261204-017）：新增只读归档/缓存逐文件核对，普通成员字节及集合严格相等，拒绝不安全路径/链接/重复/超限。实际243包9842文件匹配；static_vcruntime@3.0.0归档README.md/Readme.md各2498字节相同但macOS缓存大小写碰撞只保留一个目录项，全量核对失败保留，不修补共享缓存、不放宽断言。需隔离且保留双文件名的后续构建输入验收或明确差异处理方案；源码最终对应/分发仍未完成。11许可缺全文与完整许可信任签名迁移稳定语音B1–B8桌面付款双平台范围不变，release关闭、T1未整体验收、完整新版未交付、未安装。专项8/8、含文档121/121、完整1261/1261（94419.980292ms）通过；实际全量对应性未通过；015/016远端只读查询再次超时未知。见[缓存核对证据](docs/verification/2026-12-04-tauri-source-comparison.md)。

历史源码归档（SC-20261204-016）：新增离线原生源码归档准备工具，按清单+Cargo.lock固定版本hash保存244份完整crate/20271341字节；当前解析成员及许可、全部输出hash/权限/源不变实际核对通过，含5个MPL声明依赖。complete:false/published:false，不代表构建缓存/patch/最终链接对应或收件人源码提供完成；11许可全文缺项仍在。首次6/6专项通过，完整1258/1258（96708.4275ms）及专项含文档134/134通过。015远端只读查询超时仍未确认；release关闭，完整许可信任签名公证迁移稳定语音B1–B8桌面付款双平台交付继续，T1未整体验收、完整新版未交付、未安装。见[源码材料证据](docs/verification/2026-12-04-tauri-source-archives.md)。

历史官方MPL全文（SC-20261204-015）：按selectors@0.38.0源码明确声明接入Mozilla官方MPL2.0全文，固定authority/全文hash/声明及源文件hash，源码归档与锁文件只读取证一致。244依赖/419本地成员/15上游引用/170去重文本，缺项12降11（objc2）；源码提供通知最终分发等义务仍pending，complete:false。16/16专项及新产物核验通过，完整1251/1251（93871.184917ms）、专项含文档127/127通过。release关闭，正式许可信任签名公证及全部迁移稳定语音B1–B8桌面付款双平台交付继续；T1未整体验收、完整新版未交付、未安装。见[官方MPL证据](docs/verification/2026-12-04-tauri-mpl-authority.md)。

历史上游许可补充（SC-20261204-014）：接入13包精确版本上游许可材料，244依赖/419本地文件/14上游引用/169去重文本；alloc-stdlib、tauri-plugin补齐全文，11个objc2仅说明仍缺全文，selectors仍缺，缺项14降12，complete:false。固定上游tree/blob及新产物hash/权限/锁文件核对通过；完整1245/1245（92878.388834ms）、专项含文档121/121通过。正式发行许可/发布者信任及全部迁移稳定语音业务桌面付款双平台实际交付继续，T1未整体验收、完整新版未交付、未安装；release关闭。见[上游补充证据](docs/verification/2026-12-04-tauri-license-supplements.md)。

历史离线许可盘点（SC-20261204-013）：离线macOS ARM64 Cargo许可盘点工具生成244依赖/419文件/168原始文本，14项缺文本，complete:false；只本地缓存hash不是注册表认证或发行许可完成。5/5专项及真实产物hash/权限/锁文件核对通过，完整1238/1238（84917.406709ms）及相关含文档114/114通过。本地/远端987c537已核对一致。未改原生运行路径，不重复旧构建/GUI/安装；正式产品许可/信任和全部迁移稳定语音业务物理双平台范围继续，T1未整体验收、完整新版未交付、未安装。见[许可盘点证据](docs/verification/2026-12-04-tauri-native-licenses.md)。

历史原生封印检查点（SC-20261204-012）：包内debug启动增加macOS Security原生整包strict/nested/all-architectures封印校验和固定代码及Info.plist身份，默认关闭不开放release。本批相关15/15、Rust68/68、新包两轮WebView/三类实际封印异常拒绝通过，Mac构建通过仅dist。完整1232/1232通过（86857.256333ms），相关含文档123/123；本地ad-hoc封印不是发布者信任/公证，正式产品策略许可仍缺。已只读确认远端ae4383e，010/011未上线，后续普通push并核对。T1未整体验收、完整新版未交付、未安装，全部迁移稳定语音业务物理双平台范围不变。见[原生封印证据](docs/verification/2026-12-04-tauri-native-seal.md)。

历史原生清单检查点（SC-20261204-011）：包内原生启动增加有界manifest校验，4096字节严格JSON/UTF-8及固定字段，重复/未知/缺失拒绝；原生接受重排/空白而离线仍要求字段顺序。相关14/14、Rust65/65，新包无外部Node两轮WebView/六类清单篡改拒绝通过，Mac构建通过仅dist。完整1230/1230通过（68527.286ms），相关含文档121/121；仍未启动时整包签名/产品发行信任，release关闭，不安装。上轮010远端查询仍超时未确认，不盲补推。T1未整体验收、完整新版未交付、未安装，全部迁移稳定语音业务物理双平台范围不变。见[原生清单证据](docs/verification/2026-12-04-tauri-native-manifest.md)。

历史原生包内选择检查点（SC-20261204-010）：debug显式MOSS_T1_BUNDLED=1原生current_exe包内定位，每次有界SHA256校验Node/LICENSE，冲突不回退；settings授权/release关闭不变。初次hash10917ms导致新包start后失败，保留；仅sha2优化后548ms，原期限不变，变化后Rust62/62、新包无外部Node两轮WebView及篡改拒绝实际通过。完整1228/1228通过（67211.63625ms），相关含文档127/127；不验证启动时整包签名/manifest，不是release信任或安装交付。T1未整体验收、完整新版未交付、未安装，全部业务语音迁移稳定物理双平台范围不变。见[原生包内选择证据](docs/verification/2026-12-04-tauri-native-runtime.md)。

历史当前源码构建检查点（SC-20261204-009）：当前源码debug构建→新副本封印→固定内嵌Node封装链路，限定构建输入前后摘要/签名前主程序匹配/两次签名后hash记录，不枚举.local/。相关27/27；实际新包两轮WebView/Rust/包内Node启动服务ping停止及恢复源不变通过，原30秒守卫；成品签名hash不变。完整1225/1225通过（65097.29025ms），最大行complete11030ms、worker receipt7663/exit7690ms，不等于历史问题已解决；dirty=true不是最终提交或依赖供应链证明；只debug显式MOSS_T1_NODE，release仍关闭，不安装。008精确线上4d3c638。仍需可信内置路径选择/产品签名公证完整许可及全部迁移稳定语音业务物理双平台交付，T1未整体验收、完整新版未交付、未安装。见[当前源码封装证据](docs/verification/2026-12-04-tauri-runtime-build.md)。

历史副本封装检查点（SC-20261204-008）：新增只复制的内嵌Node封装工具，旧隔离探针严格签名/身份验证后复制到新临时目录，内嵌固定官方Node及完整LICENSE，外包ad-hoc封印；源树不变和内嵌运行时hash/签名保持。初次签名后主程序hash比较失败已记录，修正为签名前核对/签名后记录新hash，相关23/23；新包空环境Node SQLite、篡改副本拒绝通过；完整1220/1220通过（63414.532625ms），最大行complete11239ms、worker receipt7254/exit7266ms，不等于历史问题已解决。不重建或安装，源旧探针不是当前提交构建证明，release仍关闭。006/007已精确确认线上971ee98。仍需release可信路径接线/产品签名公证完整许可及全部稳定性迁移语音业务物理双平台交付，T1未整体验收、完整新版未交付、未安装。见[内嵌封装证据](docs/verification/2026-12-04-tauri-runtime-package.md)。

历史清单边界检查点（SC-20261204-007）：修复离线候选manifest普通读取缺口，所有成员共用打开描述符有界读取；manifest限4096字节/末级链接与非普通文件拒绝/严格UTF-8。修改前两失败复现，相关18/18，既有候选临时副本链接及超限拒绝、4096边界通过且源三文件不变；完整1214/1214通过（66849.083167ms），最大行complete12512ms、worker receipt7717/exit7759ms，不等于旧间歇根因解决。不重做候选准备/构建/WebView/安装。006仍待确认上线，本次只读查询超时；上轮独立完整1208/1208保留但不代表完整交付。下一步仍为可信release接线签名许可及全部稳定性迁移语音业务物理双平台交付，T1未整体验收、完整新版未交付、未安装。见[清单边界证据](docs/verification/2026-12-04-tauri-runtime-manifest.md)。

历史候选运行时检查点（SC-20261204-006）：离线Node24.15.0 macOS ARM64候选准备工具已实现，官方HTTPS校验和核实缓存归档，固定成员提取node/完整LICENSE/hash清单到新临时私有目录；不安装不签名不开启release。相关13/13，候选Node真实Rust58/58、复用已有调试产物唯一两轮WebView及源不变通过，篡改副本均拒绝；完整1208/1208通过（62772.16175ms），最大行complete10797ms、worker receipt7108/exit7144ms；不代表旧间歇问题已修复。远端只读确认f84777c，无需重推旧提交。仍需可信内置运行时路径/签名封装/完整许可以及全部稳定性迁移语音业务物理双平台交付；T1未整体验收、完整新版未交付、未安装。见[候选运行时证据](docs/verification/2026-12-04-tauri-node-runtime.md)。

历史让出次数检查点（SC-20261204-005）：纠正旧诊断yield单数字正则，使用原真实预算验证129行可合法产生10次让出，校验次数范围3..130而不限制一位数；真实认证645次密码调用/源不变/原期限并发保持。相关13/13、含文档105/105；完整1201/1201通过（69868.369042ms），最大行complete13564ms、worker receipt9041/exit9084ms；原Rust启动测试本次通过但实现未改不等于根因解决。004已普通推送并精确核对cf159a3eddb89054f5fcb1875096cae567367179，原完整1197通过/2失败保留，Rust启动ENOENT原因待查不重试掩盖。T1未整体验收、完整新版未交付、未安装；继续全部稳定性迁移语音业务物理分发范围。见[让出计数边界](docs/verification/2026-12-04-tauri-yield-count.md)。

历史配置排空检查点（SC-20261204-004）：**未验收检查点：完整1197通过/2失败，旧诊断yield单数字正则误拒10次、Rust启动ENOENT，配置6项与最大行本次通过。** 聊天configureChat先占用pending再派发，固定参数与代际，成功后启用网络；cancel/失败清凭据、close等待实际配置完成后关DB。修改前5项失败复现、最终相关32/32、Rust58/58、变化构建唯一WebView两轮通过，完整回归失败分别记录，不以分项通过代替。远端只读确认b585b26，无需重推旧提交；上轮独立1192/1192不抹去历史间歇失败。Buffer视图本身可写，前轮认证代码未写而非不可写类型。T1未整体验收、完整新版未交付、未安装，继续全范围稳定性迁移语音业务物理分发。见[配置排空](docs/verification/2026-12-04-tauri-config-drain.md)。

历史有界密文检查点（SC-20261204-003）：恢复认证使用SQLite Uint8Array精确byteOffset/byteLength的有界Buffer视图，避免逐行再次整块复制；逐行GCM与全部原预算保持。真实129行及非零偏移测试、相关35/35、Rust58/58、变化Tauri构建/唯一两轮WebView源不变通过，完整1192/1192通过（68466.347667ms），最大行complete12405ms、worker receipt7927/exit7955ms，WAL与播放归属本次通过；不宣称性能提升或历史间歇超时修复。上轮独立1186通过/1失败/2取消保留（最大行15秒、WAL5秒、播放初始化configured超时）。002与001此前已普通上线；本轮只读远端超时不盲目重推旧操作。T1未整体验收、完整新版未交付、未安装，继续全部迁移语音业务物理分发范围。见[有界密文视图](docs/verification/2026-12-04-tauri-ciphertext-view.md)。

历史WAL清理检查点（SC-20261204-002）：**未验收检查点：完整1188通过/1失败/0取消，最大行触发10秒监督器错误，worker exit10058ms无receipt，不重跑求PASS。** WAL测试所有恢复任务转入测试取消作用域，after等待实际worker退出及服务关闭再删目录，原3秒写入/5秒测试/默认并发和全部断言保持。最终相关含文档111/111，原损坏WAL与新增实际exit检查通过；不代表超时根因修复。上轮独立1132通过/52工具链失败/2取消与工具链专项补验54/54分别保留。只读确认远端仍6ff1b99，001未上线；T1未整体验收、完整新版未交付、未安装，全部迁移语音业务物理分发范围继续。见[WAL测试排空](docs/verification/2026-12-04-tauri-wal-test-drain.md)。

历史真实HTTP检查点（SC-20261204-001）：**未验收检查点：完整1185通过/1取消，最大行15041.926542ms触发原15秒外层期限，worker exit8740ms无receipt；不重跑求PASS。** 本机真实HTTP部分响应的聊天cancel/close排空、信号中止、服务端断连、DB关闭与迟到消息抑制相关16/16通过；仅本机合成数据，不是提供商/语音/原生停止或全目标验收。033/034/035已普通补推并精确核对远端6ff1b99979b07692abef380741506cf2c6cd625b。保留恢复监督超时历史失败，继续稳定性/迁移/真实语音听写业务/物理与分发完整范围，T1未整体验收、完整新版未交付、未安装。见[真实HTTP排空](docs/verification/2026-12-04-tauri-chat-drain.md)。

历史分段观测检查点（SC-20261203-035）：测试worker内计时SQLite/crypto/yield原调用，原入口协议/预算/默认并发不变；低负载22/22及完整1183/1183通过，默认并发样本sqlite1062/crypto1584/yield3059ms，最大行累计13674ms；诊断存在开销且未覆盖全部阶段，不推断历史失败根因。上轮独立1178通过/1监督期限失败与原1179通过分别保留；不将诊断当作根因修复。033/034仍待补推；完整T1/迁移语音业务分发范围不变，T1未整体验收、完整新版未交付、未安装。见[分段观测](docs/verification/2026-12-03-tauri-phase-observation.md)。

历史密钥对象检查点（SC-20261203-034）：完整回归1179/1179通过，最大行累计13236ms，worker receipt8632/exit8663ms；仍不证明历史间歇超时已修复。恢复认证单次复用一个KeyObject，逐行独立GCM/IV/AAD/tag及全部预算保持；真实SQLite相关33/33、Rust58/58、变化Tauri构建及唯一两轮WebView恢复历史ACK排空/源不变通过。不证明端到端提速或历史超时根因修复。033本轮补推工具超时后查询也超时，待最终核对；原1174通过/1取消不被独立1175通过撤销。继续完整诊断迁移语音业务分发范围，T1未整体验收、完整新版未交付、未安装。见[密钥对象复用](docs/verification/2026-12-03-tauri-restore-key.md)。

历史测试排空检查点（SC-20261203-033）：**未验收检查点：完整回归1174通过/1取消，最大行15009.964167ms触发原15秒期限，worker取消后记录exit9858ms；不重跑不变代码求PASS。** 最大行测试取消接入现有监督器，清理须等真实worker退出；原15秒/10秒期限及默认并发不变。真实Node超时失败夹具确认after先排空后删除，相关19/19通过；不等于历史偶发超时根因修复。032远端已确认e6ea581，独立1168/1168不撤销原1167通过/1取消。继续诊断及迁移/真实语音业务/跨平台完整目标，T1未整体验收、完整新版未交付、未安装。见[测试排空证据](docs/verification/2026-12-03-tauri-test-drain.md)。

历史按需读取检查点（SC-20261203-032）：**未验收检查点：完整回归1167通过/1取消，最大行测试15020.905166ms触发15秒外层期限；不重跑不变代码求PASS，不放宽预算。** 共享加密历史非搜索分页按实际请求量读取密文，4/16条不再预读200条；保留搜索/排序/游标/上下文预算及全部记录。真实SQLite相关25/25、Rust58/58、变化构建两轮恢复4行历史ACK排空/源不变与Tauri/mac非安装构建通过。只是读取量改进，未证明端到端性能/历史10秒认证超时修复。031/030已确认线上c0bbc41；继续异常I/O残留/后台功耗与迁移语音业务正式分发完整范围，T1未整体验收、完整新版未交付、未安装。见[按需读取证据](docs/verification/2026-12-03-tauri-history-read-bounds.md)。

历史四行回执检查点（SC-20261203-031）：原生固定WAL/热journal崩溃夹具均覆盖4行历史/1000与1001码点/Unicode转义边界；真实变化WebView两轮完整文本、截断提示、ACK排空和源文件不变PASS，Rust58/58及Tauri/mac非安装构建通过。只完成本地回执分项，不撤销历史超时；仍待长期后台/异常I/O/残留治理及全产品迁移语音业务分发验收，T1未整体验收、完整新版未交付、未安装。修正上一轮对macOS fetch-channel的说明（该平台原本直接eval）；远端补推网络过慢受阻。见[四行历史回执证据](docs/verification/2026-12-03-tauri-history-payload.md)。

历史原生消息路径检查点（SC-20261203-030）：macOS普通窗口与自检经公开invoke_system使用带原Tauri调用密钥的原生postMessage，禁止重试，不改ACL/ACK/预算；大回执不退回fetch-channel。专项26/26、Rust58/58、Tauri构建及mac非安装构建通过；变化构建唯一普通WebView两轮WAL/热journal恢复历史ACK排空/停止和七源文件不变PASS，T0序列及独立退出场景PASS。不是历史根因/长期稳定验收，不撤销029超时、027 resend及10秒/15秒失败。继续最大行负载与异常I/O残留治理/后台功耗、旧配置加密历史迁移回滚生产单消费者，再推进完整语音听写业务付款体验/macOS正式分发/Windows范围。T1未整体验收、完整新版未交付、未安装。见[原生消息路径证据](docs/verification/2026-12-03-tauri-native-message.md)。

历史诊断单在途检查点（SC-20261203-029）：页面自检诊断限制一条在途、最近16待发、512有效事实预算，拒绝停止不重试；业务ACK/取消/时限及普通默认关闭保持。专项30/30、Rust58/58、Tauri变化构建通过，但唯一WebView原生TIMEOUT，末尾Poll返回1110无后续ACK记录，无恢复源不变标记；不是停滞修复，本批未验收。不重复同构建求PASS，继续定位native→JS交付、最大行负载等待及异常I/O/残留治理/旧配置加密历史迁移回滚生产单消费者，再推进完整语音听写业务付款体验/macOS分发/Windows范围。T1未整体验收、完整新版未交付、未安装。见[诊断单在途证据](docs/verification/2026-12-03-tauri-diagnostic-flight.md)。

历史worker观测检查点（SC-20261203-028）：最大行测试新增测试侧worker生命周期/一次8秒ELU与CPU观测，产品及10秒监督/15秒测试/默认并发不变。完整1152/1152通过，worker退出8759ms、8秒CPU约758ms/ELU active7922ms，最大行总计13793ms，不能只用CPU计算解释wall time但无法区分调度/同步I/O，不代表超时修复。第25轮1147/1148的10秒失败及唯一WebView resend deadline/ACK returned1010后无JS接收证据仍保留；本批产品未变、不重跑同构建求PASS。继续定位负载等待与native→JS停滞，再推进残留治理、旧数据迁移回滚生产单消费者及完整语音听写业务付款体验macOS分发Windows范围。T1未整体验收、完整新版未交付、未安装。见[worker观测证据](docs/verification/2026-12-03-tauri-worker-observation.md)。

历史清理检查点（SC-20261203-027）：恢复清理失败不再覆盖已发布新ID或原始验证/取消错误；仅各一次尝试清理本次stage/未发布空目录，不扫残留/不删源和已发布副本。真实热journal/worker注入清理错误测试通过，残留仍可能保留；最终完整1147/1148，50000条认证触发原10秒supervisor预算（不是15秒外层取消），未重跑求PASS，本批未验收。改变构建唯一WebView第一轮resend deadline失败，无源不变标记，最后ACK validated/returned 1010后未记录页面接收或下一Poll，未到恢复步骤；原生返回不等于JS交付，不认定清理改动或页面调度为根因。继续定位停滞、异常I/O负载/残留治理/旧数据迁移回滚生产单消费者及完整语音听写业务付款体验macOS分发Windows范围。T1未整体验收、完整新版未交付、未安装。见[清理异常与当前失败证据](docs/verification/2026-12-03-tauri-recovery-cleanup.md)。

单次扫描检查点（SC-20261203-026）：恢复认证用SQLite惰性CASE有界投影单次扫描替代50000次额外主键查找，所有行/逐条GCM/预算/取消/期限保持，非法密文不进入JS，合规单行最多提前分配256KiB。实际专项40/40、Rust58/58、最终完整1145/1145；变化构建唯一WebView两轮WAL+热journal及七源文件不变PASS。只证明减少查询调用及当前路径通过，不声称端到端加速或历史15秒超时/authority/无ACK停滞修复。继续自然失败定位、稳定性负载/崩溃残留/旧数据迁移回滚生产单消费者及下述完整语音听写业务付款体验macOS分发Windows范围。T1未整体验收、完整新版未交付、未安装。见[有界扫描证据](docs/verification/2026-12-03-tauri-restore-scan.md)。

等待分段检查点（SC-20261203-025）：第22轮独立回归1140通过/1超时取消保持失败；本批增加原生paced/locked/written/received/validated/retiring/retired和最大行测试六阶段毫秒诊断，不改超时/ACK/业务实现/默认并发。当前唯一WebView两轮WAL+热journal成功DOM恢复、唯一已提交历史、排空停止及七源文件不变PASS，取得热journal按钮程序驱动分项证据（非物理输入/全矩阵）。Rust58/58，本批最终完整1142/1142，但无当前失败的细分边界，历史authority及返回后无ACK和15秒超时仍未解释，不能宣布稳定性修复。继续定位自然失败、稳定数据兼容迁移回滚与下述完整语音听写业务付款体验macOS分发Windows范围，T1未整体验收、完整新版未交付、未安装。见[等待边界与恢复证据](docs/verification/2026-12-03-tauri-wait-boundaries.md)。

热journal失败检查点（SC-20261203-024）：补入真实SIGKILL热journal合成夹具、七源文件不变检查及实际恢复按钮/唯一已提交历史接线，Rust57/57、完整1141/1141。但当前构建唯一WebView第二轮authority deadline失败，最后poll worker未见返回；第一轮到stop不能替代整体验收与结束源不变。热journal按钮仍未验收，不重试求PASS；先定位50ms pacing/Bridge/Node写读边界，保留历史返回后无ACK的不同失败。继续下述完整稳定数据迁移回滚语音听写业务付款体验macOS分发Windows范围，T1未整体验收、完整新版未交付、未安装。见[热journal按钮失败证据](docs/verification/2026-12-03-tauri-journal-button.md)。

WAL按钮检查点（SC-20261203-023）：成功WAL恢复按钮程序驱动DOM→Rust→Node→worker→历史ACK→stop/reap→源DB/WAL/SHM/key字节不变两轮通过，真实SIGKILL合成源不含真实数据；Rust56/56、完整1139/1139。首版恢复清空输入导致cancel-text unavailable，移至文本检查后再测，原失败保留。不是物理点击、热journal按钮、完整恢复矩阵或长期稳定验收；第20轮history等待链路停滞仍未解决。继续残留保留清理/异常I/O全负载、旧设置加密历史迁移回滚生产单消费者，以及下述全部真实聊天语音听写业务付款体验macOS分发Windows范围。T1未整体验收、完整新版未交付、未安装。见[WAL按钮证据](docs/verification/2026-12-03-tauri-wal-button.md)。

页面边界检查点（SC-20261203-022）：独立第20轮history poll returned 1110后仍无ACK并TIMEOUT，后台调度改动不能认定修复。新增仅显式自检页面闭合received/publishing/published/layout/commit/fault边界、最多512次发送/原生16项环形，不含payload；当前唯一WebView两轮PASS但诊断会扰动时序且未捕获当前失败，停滞未解决。Rust55/55、完整1136/1136；继续等待边界定位及成功WAL按钮和下述全部交付范围，T1未整体验收、完整新版未交付、未安装。见[页面边界证据](docs/verification/2026-12-03-tauri-renderer-boundary.md)。

后台调度检查点（SC-20261203-021）：settings持有隐藏请求控制器，已通过公开Tauri API仅对此页禁用后台暂停，其他页保持Suspend；当前构建唯一实际WebView两轮PASS、Rust54/54、完整1132/1132。不是长期稳定/功耗/历史失败根因验收；继续成功WAL恢复按钮、崩溃残留保留清理/异常I/O全负载、旧设置加密历史迁移回滚生产单消费者，随后真实聊天语音听写、项目Codex微信Beam浏览器/付款、参考体验与macOS分发Windows。T1未整体验收、完整新版未交付、未安装。见[后台调度证据](docs/verification/2026-12-03-tauri-background-scheduling.md)。

边界检查点（SC-20261203-020）：仅自检的16条固定原生边界记录已在本轮失败时生效；唯一WebView首轮ping后TIMEOUT，最后poll returned 1110（完成/事件/队列非空/无活动），无后续ACK进入。继续定位原生返回之后renderer接收/DOM提交/ACK链路，不声称根因或稳定性已解决；成功WAL按钮及完整迁移回滚聊天语音听写业务付款体验macOS分发Windows范围保留。T1未整体验收、完整新版未交付、未安装。b2a373f已补推且精确核对。见[原生边界证据](docs/verification/2026-12-03-tauri-native-boundary.md)。

配置检查点（SC-20261203-019）：配置自检新增新request身份/实际排空要求与闭合deadline诊断，本批当前构建唯一一次WebView在首轮ping后原生TIMEOUT，未得到细分配置诊断；不重复至通过，不声称disable或全部间歇问题已修复。继续定位等待边界、补成功WAL恢复按钮，完整迁移回滚语音听写业务付款体验macOS分发Windows范围保留；T1未整体验收、完整新版未交付、未安装。见[配置自检证据](docs/verification/2026-12-03-tauri-configuration-check.md)。

恢复测试检查点（SC-20261203-018）：核对第18轮独立WebView第二轮disable deadline及WAL recovered=undefined；两项均保留失败，当前UI未通过。本批仅修复恢复测试固定64次poll的确定性假阴性，既有3秒总预算内观察原session/request终态和精确ACK，不重试恢复操作；真实源不变/新编号/历史/退出断言保留。下一步定位disable及成功WAL恢复按钮，完整迁移回滚语音听写业务付款体验macOS分发Windows范围不缩减，T1未整体验收、完整新版未交付、未安装。见[恢复drain测试](docs/verification/2026-12-03-tauri-recovery-drain-check.md)。

串行IPC检查点（SC-20261203-017）：第17轮独立WebView首轮ping后FAIL仍有效。本轮受限枚举诊断先定位resend deadline，确定性测试确认排队cancel IPC仍在途但业务按钮提前可用；新增transportPending全快照，串行cancel/ACK真实返回后才允许新业务，原ACK/drain和期限不变。修改实现后一次当前WebView两轮PASS，不撤销历史FAIL/TIMEOUT或认定完整稳定性；成功WAL恢复按钮/物理与全负载验收、保留清理迁移回滚生产单消费者、真实聊天语音听写业务/付款/完整体验/macOS正式分发Windows均仍需完成。T1未整体验收、完整新版未交付、未安装，不恢复已移除面板。见[IPC就绪证据](docs/verification/2026-12-03-tauri-transport-readiness.md)。

请求身份检查点（SC-20261203-016）：修复自检等待取消按钮瞬态enabled的确定性竞争，用新request完成ID与排空核验两次重发，观察到active才尝试取消，不把完成冒充取消；原ACK/4秒/20秒/30秒期限保持。当前构建一次实际WebView两轮PASS，不解释或撤销全部历史TIMEOUT；成功WAL恢复按钮物理验收/全负载稳定性仍未完成。上轮97f34b3已补推并精确核对。继续保留清理迁移回滚生产单消费者、真实聊天语音全局听写业务/付款/完整体验/macOS正式分发Windows；不恢复已移除面板，完整新版未交付、未安装，T1未整体验收。见[请求完成身份证据](docs/verification/2026-12-03-tauri-request-completion.md)。

WAL恢复检查点（SC-20261203-015）：当前最终构建WebView首轮ping标记后TIMEOUT，未重试，UI仍受阻且不得整体验收；需定位粗粒度标记之后的停滞，保留原期限和既有断言。显式recover增加完整WAL副本恢复，逐帧checksum/salt/完整尾部/页上限、数据库header匹配与精确checkpoint帧数验证，SHM只在副本重建；真实SIGKILL已提交加密记录恢复且源文件不变，打包子进程DELETE/WAL通过。损坏/截断WAL仍安全拒绝，成功按钮物理验收/全崩溃负载矩阵、残留清理保留导出、旧数据迁移回滚生产单消费者仍待完成；继续完整真实聊天语音听写业务/付款/体验/macOS正式分发Windows，不恢复已移除面板。T1未整体验收、完整新版未交付、未安装。见[WAL证据](docs/verification/2026-12-03-tauri-wal-recovery.md)。

回滚日志检查点（SC-20261203-014）：显式离线非当前编号rollback journal副本恢复已贯通UI/严格Rust/Node单飞ACK，真实SIGKILL热日志及打包子进程恢复已提交合成历史且原文件不变；当前WebView两轮含失败恢复保持旧权威检查通过。仍需热日志成功UI/物理验收、WAL与崩溃残留清理/超限导出/旧配置加密历史迁移回滚生产单消费者，及完整真实聊天语音听写业务/体验/macOS正式分发Windows范围；不恢复已移除面板。T1未整体验收、完整新版未交付、未安装。上轮95e5082已补推且远端精确核对。见[副本恢复证据](docs/verification/2026-12-03-tauri-recovery-copy.md)。

线程认证检查点（SC-20261203-013）：全库只读认证进入固定嵌入worker，主线程取消/10秒监控请求terminate后等实际exit，不提前drain或切换；真实50000条库通过/50001条拒绝及同步停住worker取消退出通过，当前构建WebView两轮PASS。系统I/O终止延迟、认证后服务构造配置和历史读取同步边界仍待解决，继续保留清理崩溃恢复/旧设置加密库迁移回滚生产单消费者、真实在线语音听写业务工作流及完整体验/macOS正式分发Windows；不恢复已移除面板，不缩减完整目标。T1未整体验收、完整新版未交付、未安装。上轮7e349b1已普通补推且远端精确核对。见[线程认证证据](docs/verification/2026-12-03-tauri-restore-worker.md)。

恢复支持边界检查点（SC-20261203-012）：显式恢复增加64 MiB文件/50000条/256 KiB单条/64 MiB累计密文/10秒协作预算，精确SQLite结构认证并拒绝额外trigger/view/index，超限不截断修复。4096条真实加密合成库只读认证与当前构建WebView两轮PASS；同步文件SQLite操作仍不可强制打断，硬阻塞边界及保留清理/崩溃journal恢复仍待完成。历史FAIL/TIMEOUT保留，完整目标及下列剩余范围不缩减；T1未整体验收、完整新版未交付、未安装。见[恢复支持边界](docs/verification/2026-12-03-tauri-restore-bounds.md)。

查询提交检查点（SC-20261203-011）：修复恢复后查询把既有编号误当本次完成的确定性自检缺陷，要求新storageRevision及按钮恢复可用；保持原期限和业务步骤。本次构建后实际WebView两轮包含恢复历史PASS，历史FAIL/TIMEOUT保留，不认定稳定性根治。继续稳定性/保留清理崩溃恢复大库边界、旧配置加密历史迁移回滚生产单消费者、真实在线语音听写、项目Codex原聊天交接微信（不恢复已移除Codex项目面板）/Beam弹框浏览器、完整体验矩阵/macOS正式分发Windows。T1未整体验收、完整新版未交付、未安装。见[本次查询提交证据](docs/verification/2026-12-03-tauri-storage-commit.md)。

显式恢复入口检查点（SC-20261203-010）：显式隔离编号查询/恢复已接页面、Rust及Node异步业务槽，校验失败保留当前库、联网开启拒绝恢复、取消保持drain与切换后非回滚语义；相关真实加密库/子进程/Rust测试通过。但实际WebView第二轮ping后TIMEOUT，入口未端到端验收，稳定性仍阻塞。下一步稳定验收、保留清理/崩溃恢复/旧配置加密历史迁移回滚/生产单消费者、真实在线语音听写、项目Codex微信/Beam弹框浏览器、完整体验矩阵/macOS分发Windows。完整目标不缩减，T1未整体验收、完整新版未交付、未安装。见[恢复入口证据](docs/verification/2026-12-03-tauri-restore-entry.md)。

恢复drain检查点（SC-20261203-009）：恢复校验改为每64行让出并接受取消，close等待starting和业务pending实际完成，取消不提前释放租约或复活ready。恢复仍仅适配器API，未接协议/UI；同步单行/SQLite打开仍不可中断，无大库期限验收。最终实际WebView第二轮ping后TIMEOUT，稳定性仍阻塞。继续稳定性、恢复选择/协议/保留清理/崩溃恢复、旧设置加密数据迁移回滚/生产单消费者、真实在线/语音听写/项目Codex微信/Beam弹框浏览器/完整矩阵/macOS分发Windows，范围不缩减，T1未整体验收、完整新版未交付、未安装。见[恢复取消与drain证据](docs/verification/2026-12-03-tauri-restore-drain.md)。

恢复基础检查点（SC-20261203-008）：适配器增加显式隔离ID恢复与只读完整密文校验，默认仍新会话、联网关闭；真实数据库关闭重开与独立Node进程恢复测试已执行；最终相关101/101、完整1052/1052、Rust49/49及Tauri构建通过，但最终实际WebView第二轮service后TIMEOUT，稳定性仍阻塞，详见[恢复基础证据](docs/verification/2026-12-03-tauri-retained-session.md)。尚未接Rust/Node恢复协议与UI，不是会话功能验收；全库同步校验需要大库/可取消阶段设计，不能直接挂入3秒IPC。下一步恢复选择/保留清理/崩溃恢复及旧设置加密库兼容迁移回滚、生产单消费者，再真实服务商聊天/唤醒连续语音右Ctrl听写/项目Codex微信/Beam完成弹框浏览器/完整矩阵/macOS正式分发与Windows。T1未整体验收、完整新版未交付、未安装，完整范围不缩减。

请求调度检查点（SC-20261203-007）：去除业务轮询对隐藏WebView定时器依赖，50ms节流移至原生Poll工作线程、锁外等待；整快照flushSync提交，原始DOM匹配后ACK仍保留。确定性冻结定时器对照、最终相关含文档96/96、Rust49/49、完整1044/1044及Tauri/Mac非安装构建通过；组合实现两次实际两轮PASS（一次并行完整回归），但只迁轮询仍FAIL及诊断TIMEOUT保留，不宣称所有历史超时根治。继续稳定性、会话保留恢复/旧配置加密数据迁移回滚/生产单消费者/真实在线/唤醒连续语音与右Ctrl听写/项目Codex微信提醒/Beam完成弹框浏览器/完整矩阵/macOS正式分发与Windows，范围不缩减。T1未整体验收、完整新版未交付，未安装。见 [调度修复与失败证据](docs/verification/2026-12-03-tauri-request-scheduling.md)。

ACK重入检查点（SC-20261203-006）：修正同步publish期间原始DOM提交ACK因busy被拒并使waiting阻塞轮询的确定缺陷；至多一项ACK意图在当前IPC完成后发送，取消/销毁/失败使其失效。旧实现新增回归稳定失败、修复后通过；实际WebView仍有FAIL/TIMEOUT，不宣称根治，T1未整体验收、未安装、完整目标未交付。继续定位真实等待链路，再推进会话恢复/旧配置与加密数据迁移回滚/生产单消费者/真实在线/唤醒语音和右Ctrl听写/项目Codex微信提醒/Beam完成弹框和浏览器/完整矩阵/macOS正式分发及Windows，范围不缩减。5108c8c已补推送并精确核对。见 [ACK重入与失败证据](docs/verification/2026-12-03-tauri-ack-reentry.md)。

会话历史检查点（SC-20261203-005）：当前隔离会话加密历史接入有界分页/严格Rust与Node字段/页面提交后ACK；不读取旧库，不是会话恢复或迁移。最终相关含文档110/110、Rust48/48、完整1036/1036及Tauri/Mac非安装构建通过；最终实际WebView第二轮ping后TIMEOUT，本批实际验收未通过。先定位请求轮询/回执/DOM等待，保留期限，不以重跑成功替代根治；继续会话保留恢复/旧配置数据兼容迁移回滚/生产单消费者/真实在线/唤醒语音和右Ctrl听写/项目Codex提醒浏览器/完整矩阵/正式macOS及Windows，目标不缩减。T1已启动、未整体验收，未安装。见 [会话历史接线与失败证据](docs/verification/2026-12-03-tauri-session-history.md)。

联网设置检查点（SC-20261203-004）：显式会话联网设置已接通页面/Rust/Node/既有聊天服务，默认关闭、仅固定云桥网关、密钥不落盘且不读取旧配置；受控网络响应/取消drain、实际WebView启用合成密钥后关闭再离线提交通过，未做真实服务商/付费请求。相关47/47、完整1028/1028、Rust46/46、Tauri/Mac非安装构建通过。下一步会话保留恢复与生产配置数据兼容、真实凭据显式启用后的在线验收；同时保留间歇WebView超时阻塞。后续唤醒语音/右Ctrl听写/迁移回滚/项目Codex提醒浏览器/完整矩阵/macOS正式分发/Windows均不缩减；T1已启动、未验收，未安装。见 [联网设置证据](docs/verification/2026-12-03-tauri-chat-opt-in.md)。

取消竞争检查点（SC-20261203-003）：隔离页面取消完成竞争已修复，真实Node及两轮WebView取消后再提交通过；完整1022/1022、Rust45/45。仍复现start后间歇TIMEOUT，确认无探针残留后同期限通过，不认定根治。先定位等待/生命周期并推进会话保留恢复、真实配置网络聊天，再唤醒语音/右Ctrl听写/旧数据设置迁移回滚/项目Codex提醒浏览器/完整矩阵/macOS正式分发/Windows，完整目标不缩减。T1已启动、未验收，未安装。见 [取消竞争证据](docs/verification/2026-12-03-tauri-cancel-race.md)。

文本页面检查点（SC-20261203-002）：设置页显式隔离文本入口接通真实Node，React实际DOM提交后精确ACK；实际WebView两轮合成文本、用户/助手展示、队列清空及回收通过，非物理/在线聊天验收。下一步业务取消完成竞争/会话生命周期，再真实配置网络聊天、唤醒语音、右Ctrl听写、旧数据设置迁移回滚、项目/Codex/提醒/浏览器及macOS正式分发/Windows，完整目标不缩减。T1已启动、未验收，未安装。见 [页面请求证据](docs/verification/2026-12-03-tauri-request-ui.md)。

WebView等待检查点（SC-20261203-001）：本轮复现隐藏WebView第二轮超时，提交等待从25ms轮询改为DOM观察，原4/20/30秒期限不变，五次两轮与ACTIVE_EXIT通过；不唯一归责全部历史失败。下一步页面文本提交/实际commit后ACK，再继续真实配置聊天、唤醒语音、右Ctrl听写、旧数据设置/迁移、提醒、macOS正式分发/Windows。T1已启动、未验收，完整目标不缩减，未安装。见 [提交等待证据](docs/verification/2026-12-03-tauri-webview-commit.md)。

原生请求检查点（SC-20261202-003）：新增settings-only原生会话打开/请求命令，身份从调用者校验到Node，严格类型/有界读取/事件投影及真实文本-ACK-重启隔离Rust验证通过；页面尚未接线。下一步做默认关闭隔离文本UI与页面commit后ACK/失效，再推进真实配置聊天、唤醒语音、右Ctrl听写、历史设置迁移、提醒及macOS正式交付/Windows，完整目标不缩减。T1已启动、未验收，本批未安装；首次原WebView失败根因未明，后续相同期限两模式通过不撤销失败。见 [原生请求证据](docs/verification/2026-12-02-tauri-t1-native-requests.md)。

Node请求检查点（SC-20261202-002）：实际Node入口新增显式SESSION_OPEN隔离文本/请求身份/事件poll-ACK/取消与关闭等待；真实加密服务及子进程协议验证通过，Rust/UI尚未接线，不是用户可用聊天。下一批完成受限原生命令与页面commit后ACK，再接真实配置聊天、唤醒语音、右Ctrl听写、历史设置兼容迁移、提醒与macOS正式交付、Windows；完整目标不缩减。T1已启动、未验收，T0/T2～T4未整阶段验收，本批未安装。见 [请求协议证据](docs/verification/2026-12-02-tauri-t1-requests.md)。

spawn修复检查点（SC-20261202-001）：完整目标不缩减：稳定性→真实聊天→唤醒语音→右Ctrl听写→历史设置/数据兼容/提醒→macOS正式交付→Windows。当前实现macOS受管posix_spawn显式fd映射与租约取得/close对spawn短窗口的读写边界，spawn之间仍并发；仅替换spawn仍失败的记录保留，组合方案原并发Rust连续10轮42/42及实际WebView两轮/空闲存活Node整壳退出通过。生产受管创建路径已修正，不声称外部任意fork或所有历史失败均解决。下一步按T1依赖继续请求身份/取消/事件ACK及在途任务关闭，真实用户库/配置接入前补数据策略；整GUI SIGKILL、分发/迁移/Windows等仍未验收。T1已启动、未验收，T0/T2～T4未整阶段验收；本批未安装。见 [spawn修复证据](docs/verification/2026-12-02-tauri-t1-spawn.md)。

fork诊断检查点（SC-20261130-005）：10轮原Rust并发复测4轮锁重取失败；独立受控pre_exec夹具证明O_CLOEXEC不能阻止fork到exec窗口的锁及stdin写端继承，可导致Node强制回收后锁仍短暂占用。机制已复现但未修复，不唯一归责所有历史失败；新增诊断后三轮40/40、40/40、39/40，稳定性阻碍保留。下一批评估无用户态pre_exec的原子spawn/fd映射，同时验证管道EOF与消费锁，不加重试/解锁/删除锁/降低并发。T1已启动、未验收，本批未安装。见 [fork窗口诊断](docs/verification/2026-11-30-tauri-t1-fork-window.md)。

## 当前目标与边界

当前最新决策：采用 **Tauri 2 + Rust**，macOS 先迁移，未来适配 Windows；新界面在跨平台壳上实现，不再新增整套 Mac 专用 Swift 界面。原有听写/语音等保持回归要求，页面与 Codex 界面范围按下方最新用户确认执行。详见 [架构迁移决策](docs/superpowers/specs/2026-11-12-tauri2-rust-migration.md) 与 [界面重制设计](docs/superpowers/specs/2026-11-12-voice-first-ui-redesign.md)。

目前仍为 Swift/AppKit + Node.js 默认运行链路，Rust 宿主仅部分对齐；SC-20261112-006 已引入独立 Tauri 2 验证壳，仍未切换产品架构；Windows 客户端尚不可打包验收。SC-20261112-005 已引入 React 与四个上游参考组件的隔离离线预览，尚未接入运行中的助理。本轮不改变已安装应用或运行配置；历史版本/验收记录保留，不作为当前安装版本的新核实结论。原听写设计见 [全局语音输入设计](docs/superpowers/specs/2026-11-01-global-dictation-design.md)。

SC-20261115-006 回归恢复检查点：已修正 stop 测试命令隔离，Node/Rust 均沿用 MOSS_LAUNCHCTL，生产默认仍为 /bin/launchctl；本轮最终完整回归 756/756，Mac 非安装构建通过。旧 stop 测试仅换 HOME，不能隔离当前用户 launchd 域，撤回其必然安全空操作的判断；历史是否产生真实影响未核实。此次全绿不证明设备延迟已修复，不重启/停进程/改设备。下一批可继续离线语义展示与执行器等待组合，但 SC021 整批仍未验收、T0 未验收、T1 未启动，真实服务接线继续受门槛约束。证据见 [stop 隔离修正](docs/verification/2026-11-15-control-stop-isolation.md)。

SC-20261115-007 组合采样检查点：新增默认关闭的[复制结果与执行器等待组合采样](docs/verification/2026-11-15-dictation-copy-composition.md)，当前原结果优先，新轮候选等待旧执行器但不借用旧成功；等待不排队、不自动复制，采样不可commit且会替换原业务pending frame。专项111/111、完整784/784、文档与组合53/53通过（仅离线验证）。后续先补组合展示原子投递/失效协议，不直接接UI或服务；SC021整批、T0、T1、G1～G6仍未验收。

SC-20261115-008 组合帧投递检查点：新增默认关闭的[组合帧离线投递实验](docs/verification/2026-11-15-dictation-copy-frames.md)，私有原owner、最新原帧一次commit，全部写入口（含拒绝/抛错）预先失效pending/shown，不借业务revision推断结果/stop新鲜度。离线专项151/151、含文档178/178、完整825/825通过。仅可信同步调用一致性，不是DOM/IPC事务；下一步先验证主动消费者投递/失效，暂不接真实UI或服务。SC021整批、T0、T1、G1～G6仍未验收。

SC-20261115-010 消费者边界审查检查点：新增[组合帧主动消费者投递边界与生产差距审查](docs/verification/2026-11-15-dictation-consumer-boundary.md)，只做离线审查文档：复用 SC-20261115-008（[组合帧投递](docs/verification/2026-11-15-dictation-copy-frames.md)）与 SC-20261115-009（[离线主动投递与子进程测试](docs/verification/2026-11-15-dictation-parent-child.md)）模型证据，主动消费者投递/失效的已验证边界、与生产接线的差距清单（DOM/IPC 事务、真实输入/clipboard、单消费者认证、真实 timer/监听等）与不可推断事实及反例。不接真实 UI、输入或剪贴板，不改默认关闭模型行为。下一步可按差距清单推进生产接线准备，但 SC021 整批、T0、T1、G1～G6 仍未验收，真实接线仍受门槛约束。

SC-20261115-011 审查文档守护检查点：扩充 project-docs 对 SC-20261115-010 审查文档的守护断言：四份证据文档相对链接检查、隐私检查（禁凭据样式）、未验收措辞检查（“未实现、未验收”及 SC021 整批/T0/T1/G1～G6）与禁止预填通过结论；文档专项 29/29、完整 878/878 通过。不改任何源码、模型或默认关闭行为；生产差距仍未实现、未验收。详见 operatelog SC-20261115-011（该条日志“遇到的难题/处理方式”字段已在 SC-20261115-012 批次按日志口径补齐）。

SC-20261115-012 renderer 回执协议检查点：任务指定的 Change-ID SC-20261115-011 已被前一批文档守护测试占用，本批改用 SC-20261115-012。按消费者边界审查差距第 1/3 条，新增默认关闭的[renderer/IPC 回执协议与单消费者认证设计](docs/verification/2026-11-15-renderer-ack-protocol.md)与模型 `test-helpers/dictation-renderer-ack-protocol.mjs`、专项测试 `test/dictation-renderer-ack-protocol.test.mjs`：prepare→展示更新→确认回执（回执类型/字段/id 白名单校验），迟到/重复/陌生/畸形回执 fail-closed 锁存；单消费者唯一身份绑定、退役不可逆、第二消费者/冒充拒绝。不接真实 UI、输入、剪贴板或服务，不改默认关闭行为；生产接线未实现、未验收，SC021 整批、T0、T1、G1～G6 仍未验收。

SC-20261115-013 接线准备评估检查点：任务指定的 Change-ID SC-20261115-012 已被 renderer 回执协议批次占用，本批改用 SC-20261115-013。按消费者边界审查差距第 2/4/5 条，新增两份接线准备评估文档：[真实输入/clipboard 执行器与 TOCTOU 复查接线准备](docs/verification/2026-11-15-wiring-input-clipboard-readiness.md)与[真实 timer/锁屏/设置监听与真实 fork 时机权限崩溃策略](docs/verification/2026-11-15-wiring-timer-fork-readiness.md)。逐条写明已验证边界（只读引用 008/009/004 系与 renderer 回执协议证据）、生产差距（未实现、未验收）与解除条件（T0/T1、G1～G6、用户正常授权流程，不自动授予）。不做任何真实接线、不申请权限、不改默认关闭行为。

SC-20261115-019 接线准备模型检查点：任务指定的 Change-ID SC-20261115-014 已被汇总核对批次占用，本批改用 SC-20261115-019。按消费者边界审查差距第 2/4/5 条，新增两个默认关闭的离线接线准备模型：[执行器边界 TOCTOU 复查与 timer/锁屏/fork 时机约束模型](docs/verification/2026-11-15-wiring-recheck-timing-models.md)，含 `test-helpers/dictation-executor-recheck-model.mjs`（handoff 后执行器边界同刻显式证据复查、拒绝即确定 not-written、mid-flight 失败保持 unknown 不可升级、一槽等待不排队）与 `test-helpers/dictation-timing-fork-constraint-model.mjs`（单调逻辑时钟回退永久锁存、期限先于工作的入口检查、显式挂起/恢复不自动复活、fork 默认关闭单槽不排队、watchdog term→grace→kill→显式 close 升级序列与配置边界校验）。专项 15/15 通过（含三类开发期失败与修复记录）；不接真实 UI/输入/剪贴板/监听/权限，不改生产源码与默认关闭行为；生产接线未实现、未验收，SC021 整批、T0、T1、G1～G6 仍未验收。

SC-20261115-020 单实例与数据安全离线检查点：按 T1 差距新增默认关闭的离线模型 [docs/verification/2026-11-15-single-instance-model.md](docs/verification/2026-11-15-single-instance-model.md)，含 `test-helpers/dictation-single-instance-model.mjs`（单实例互斥认领/自愿释放、重复启动 duplicate-startup fail-closed 永久锁存置 contended、实例退役不可逆无 unretire、本地写请求仅 (path,kind) 对且 API 无内容参数、仅 kind='encrypted-record' 且路径精确匹配既有加密记录白名单才接受、明文/未知路径/新文件一律拒绝、退役与锁存后写拒绝 verdict 可区分）。专项 7/7 通过（含一次测试预期计数漏算修正）；模型不覆盖真实文件锁、崩溃恢复与磁盘加密实现，生产接线未实现、未验收，SC021 整批、T0、T1、G1～G6 仍未验收。

SC-20261115-021 接线准备链路组合检查点：按 SC-20261115-010 差距清单，新增 test/dictation-wiring-chain.test.mjs 与[链路验证记录](docs/verification/2026-11-15-wiring-chain.md)，把既有默认关闭组件组合为一条完整离线链路（presentation-controller/worker 主控+子进程 → renderer-ack-protocol 回执 → executor-recheck 边界复查 → timing-fork-constraint 期限门控），共享单一逻辑时钟并经期限门控驱动每个业务入口；验证跨组件身份/回执/截止传递一致（ack id 即控制器 prepare id 且协议展示与控制器快照一致、复查证据 observedAt 与门控同刻）、任一环失效即整链 fail-closed（期限到期关门控、复查拒绝定 not-written、迟到回执锁死协议、mid-flight 失效锁 unknown）、旧帧/旧回执不能穿越新一代（suspend→resume 不复活、rebuild 新一代旧 token 死亡、旧 epoch envelope 不能同步新一代）。复用现有模型不改其行为；专项 4/4 通过（4 次开发期失败均为测试自身排序/断言错误，模型零改动）。生产接线未实现、未验收，SC021 整批、T0、T1、G1～G6 仍未验收。

SC-20261115-022 文档汇总同步检查点：新增[单实例数据安全与接线链路组合汇总](docs/verification/2026-11-15-single-instance-wiring-chain.md)，汇总 SC-20261115-020/021 已验证边界（单实例互斥/重复启动 fail-closed/退役不可逆/数据白名单、跨组件身份回执截止一致、任一环失效整链 fail-closed、旧帧旧回执不穿越新一代）、生产差距（真实文件锁/IPC/期限源/执行边界复查未实现）与不可推断事实及反例（7 条，含不能从 claim 推断系统级单实例、不能从专项/回归全绿推断验收完成）；扩充 project-docs 守护断言（相对链接、隐私、未验收措辞含 SC021 整批/T0/T1/G1～G6、禁止预填通过结论）；同时更正 SC-20261115-021 operatelog 条目时间字段的超前虚记（16:28:40 → 该批真实提交前时刻 15:52:10 附近，以提交时间为准）。纯文档批次，不改任何模型、测试或生产源码。

上轮（SC-20261122-001）：[SC-20261117-003 修复后复测](docs/verification/2026-11-22-tauri-t0-retest.md)受阻。安装副本无法核实签名、哈希及构建来源，当前没有能确认目标及焦点的受保护桌面输入工具；D01～D02、P01～P08 和参考动效均未测。先取得可追溯的隔离探针、具备受保护输入且安全空闲的会话，优先补托盘 P01/D01（锚定、两按钮、宽限期后外点收起），再补其他行为、环境和精确视觉；按[打包版／开发版手测单](docs/verification/2026-11-12-tauri-t0-manual.md)分别记录。不替换或删除沐言，不启动 T1；SC021 整批、T0、T1、G1～G6 仍未验收，Windows 和公证状态不变。

历史预检（SC-20261123-001）：[第 3 轮制品及环境预检](docs/verification/2026-11-23-tauri-t0-round3-preflight.md)已读到安装副本的独立身份与哈希，但整包签名校验失败且构建来源未核实，不启动该副本；替代的隔离 arm64 临时包已从修复提交离线构建，本机 ad-hoc 整包严格签名通过（未安装、未启动）。当前处于 Aqua，但安全空闲及状态项、窗口和焦点保护未确认；待确认桌面安全空闲且具备受保护工具后，重新核验隔离包，启动后核对 PID/路径，并先测 P01/D01（含 350 ms 宽限之后外点收起）。开发版单列。D01～D02、P01～P08、参考动效未测；T0 仍未验收，T1 未启动。

第 3 轮交付（SC-20261123-003）：[真实桌面缺口矩阵](docs/verification/2026-11-12-tauri-t0-manual.md)将隔离打包/开发版、诊断/默认分列；交付复核隔离包严格签名通过、安装副本严格签名失败。安全空闲与目标/焦点保护仍未确认，开发版未准备，未启动探针；34 个适用单元格均未测。完整合成回归已恢复执行，不替代真实交互。T0 仍未验收，T1 未启动；解除条件和 P01/D01 优先级同上。

第 4 轮交付（SC-20261123-004）：[开发制品与真机差距](docs/verification/2026-11-12-tauri-t0-manual.md#第-4-轮开发制品与真机差距sc-20261123-004)补齐同源隔离 arm64 dev 配置编译制品（构建及裸文件严格验签退出 0），但未启动 CLI dev、未核对实际运行身份。继续复用验签通过的隔离包并排除验签失败的安装副本。安全空闲专用会话及可绑定状态项、窗口、外部专用测试目标和焦点并在变化时取消的工具仍是解除条件；34 个适用单元格均未测，先补 P01/D01 再逐项验收。T0 仍未验收，T1 未启动。

第 6 轮交付（SC-20261124-001）记录第 4 轮提交已补推并回查 GitHub。真机 34 格未测，仍待同时确认安全空闲的专用 Aqua 会话与可逐次保护并取消操作的工具。恢复后优先 P01/D01。T0 仍未验收，T1 未启动。[第 6 轮现场复查](docs/verification/2026-11-12-tauri-t0-manual.md#第-6-轮补推与真机门槛复查sc-20261124-001)

SC-20261117-001 T0 探针打包安装检查点：T0 探针应用已正式打包并安装为 `/Applications/MOSS T0 Probe.app`（bundle targets 仅 app、ad-hoc 本机签名、未签名公证），与旧沐言（~/Applications/MuYan.app）并存，旧应用及 launchd 未动。守卫测试更新为受控打包形态，其余隔离身份/隐藏窗口/ACL/无服务插件不变。请用户按手测清单验收托盘/入口条/Esc/透明/双屏/焦点；通过后再评估删除沐言。SC021整批、T0、T1、G1～G6仍未验收。

## Tauri 2 + Rust 迁移（隔离 T0 壳已建立，关键行为待验收）

Node.js 可作为受管 sidecar 过渡，Rust 能力补齐并验收后才移除；不以切换桌面壳代表后端迁移完成。现有 P3/P4 未完成状态保持；各平台系统适配、加密数据兼容、单消费者与回滚独立验证。

参考组件预备证据：SC-20261112-005，`npm run build:desktop:preview` 离线构建；上游 MIT 原组件及许可证打包、隔离 Chromium 状态/中文/Esc/零外部请求检查通过。`voice-glow@0.3.0` 无参考页示例中的 `processing` 属性，Pro 扫动处理态未引入；文字分词淡入为本地补充，不能视作逐像素还原。T0～T4、B1～B8 仍未验收。详见 [预览与许可说明](desktop/README.md)。

- [ ] T0 最小 Tauri 2 壳，验证透明置顶/非激活浮层、托盘与热键等跨平台关键能力。 SC-20261112-006 已有 macOS debug 构建、受限合成 IPC 与默认关闭的临时热键；桌面区域观察到按钮组。SC-20261112-007 只读确认默认 chooser 为浮动层在屏窗口，新增显式普通控制窗口诊断模式，工具可列出/单窗截图并观察 Tab 焦点；后续输入仍因焦点保护停止。SC-20261112-008 新增显式原生合成自检，实际 WKWebView→Rust 命令/非法参数拒绝、窗口显隐、四种效果事件→DOM/Canvas 与隐藏卸载、Esc 注册表释放通过；不注入输入，也不等于真实点击、物理热键/外部焦点验收。托盘点击、焦点、Esc、全屏/多屏仍待受控实测，解除条件为稳定窗口/焦点环境或按验证记录手工验收；诊断窗口不替代默认透明置顶页验收。SC-20261113-001 将全部窗口（含诊断）改为无边框透明置顶，托盘左键在图标正下方弹出“历史记录 / 设置”入口条（物理像素锚定+屏幕钳制），点击后入口条隐藏再开页、失焦自动收起，页面控件换为本地适配的 beUI motion 组件（MIT 归档）；构建/模拟验证通过，真实弹层位置与失焦行为仍待手工验收。SC-20261113-003～005 部署复测确认：托盘图标保活修复后真实存在、诊断自动显示按设计回退居中可见、失焦自动收起在真机验证通过；托盘点击重开等仍待手工。详见 [T0 验证记录](docs/verification/2026-11-12-tauri-t0.md)。
历史视觉推进记录（截至 SC-20261115-005）：用户再次明确重构重点是 libraries.dev 主语音视觉，不是继续扩展托盘/设置诊断。优先推进独立视觉层（不依赖真实服务）：voice-ring 原版圆环 → beam/voice 文字 → processing → speaking → 隐藏，以及听写 orbs。已修正环形容器宽高、beam/voice 圆角嵌套、长文本限高与增量分词节点，新增显式完整合成流程播放；282/282 回归、隔离 Chromium 冒烟、Tauri 与旧 Mac 构建检查通过，详见 [主视觉验证](docs/verification/2026-11-13-reference-scene.md)。用户反馈唤醒预览可见、按键模式不可见：SC-20261113-012 修复播放按钮强制切回唤醒模式与隐藏态切换无显示，新增按当前模式播放的听写收音→orbs→隐藏合成序列；隔离浏览器已验证两模式独立、切换可见与 Esc 清理，非物理右 Ctrl 或真实输入验收。用户随后确认“可以”，记录为按键合成预览可见，不扩展为物理键验收。SC-20261113-013 推进长文字跟随/上翻保位、听写 orbs 槽位与入场/减少动态效果；浏览器检查脚本已纳入仓库，证据见主视觉验证记录。SC-20261113-014 核对上游公开状态示例，预留字幕区修复首段文字/长回复导致居中圆环上下跳动，补空文字思考/回复提示，processing 显式零电平；隔离浏览器确认各状态圆环位置与 Canvas 保持。SC-20261113-015 已在隔离浏览器检查 620×440、390/320×440、1x/2x 文字的各状态/空文/无空格长文边界，未发现越界；预览新增桌面/窄屏画布选项、可见边界，未修改原生尺寸。SC-20261113-016 已读取旧服务事件与 Swift 宿主约束，新增默认隐藏的隔离视图 reducer、run/seq 水位和显式取消/迟到合成演练；取消后不重现、旧回合不覆盖新回合、忙时模式互斥通过浏览器验证，未接服务。SC-20261113-017 已拆分文字就绪/TTS/实际播放/静音/失败/完成语义，回复到达不再自动进入 speaking；新增四分支合成演练及文字保留/电平/新回合收音验证。SC-20261113-018 按用户要求移除预览画布深色底板及虚线，根节点/画布透明；浏览器检查透明 alpha，文字卡片保留上游深色表面。原生透明配置已存在但本批未做桌面透底验收。SC-20261113-019 已将主完整合成流程统一到同一 reducer/事件计时器，对话区分文字/TTS/播放确认/结束及新回合收音，听写无回复播放；保留返回手动外观检查，重播/切换清理旧定时器，透明检查继续通过。SC-20261113-020 按截图反馈隐藏对话/听写文字滚动条，保留限高、滚轮与自动跟随；Chromium 检查样式及滚动行为，原生待验收。SC-20261114-001 已补齐 27 组主流程阶段/退出方式浏览器矩阵：Esc、隐藏、返回手动后立即卸载，越过所有旧事件期限仍隐藏，后续手动文字/模式不被覆盖；reducer 对每个活动事件前缀检查取消及同回合迟到拒绝。首次浏览器运行 180 秒超时，矩阵等待改用 fastForward（非动画逐帧验收）后通过；用户确认不换框架，仅了解候选。SC-20261114-002 已核对 Node/Rust/Swift 播放差异，整理[适配器契约与 G1～G6 缺口](docs/verification/2026-11-14-voice-adapter-contract.md)：epoch/run/UUID/attempt 身份、统一 seq、真实播放确认、逐资源取消、最终 ASR 与插入边界；仅文档与离线测试，不是适配器实现。SC-20261114-003 新增[仅测试导入的离线协调器模型](docs/verification/2026-11-14-voice-coordinator-model.md)，验证默认关闭、epoch/UUID/attempt 身份、统一投递 seq、取消立即隐藏但需全部资源释放才放行，以及 24 种确认顺序；不是生产身份认证或资源管理器，G1～G6 仍未验收。SC-20261114-004 已补 112 条恢复轨迹与 10 个断连阶段，模型增加 disconnected 门闩：资源 drain 不代表重连，仅 drained 后新 epoch 重建才放行。SC-20261114-005 模型新增默认关闭的手工 meter 合并实验（不是生产队列），一槽采样不预占 seq、文字/生命周期优先且关闭直接清槽；交叉验证 2/3/4/7 缩小上限的 16 个 seq 位置与断连/drain/新 epoch，最后普通序号保留给非采样事件。SC-20261114-006 已逐帧对照六个实际夹具（即时/合并共 12 条轨迹），并用七组缺确认反例保留输入/停止/播放/写入缺口，详见[主流程协调器对照](docs/verification/2026-11-14-voice-reference-coordination.md)。SC-006 完整回归两次复现既有 Rust 第 252 行快照竞态；SC-20261114-007 已[修正测试相邻事件等待](docs/verification/2026-11-14-rust-relay-event-wait.md)，七项确定性测试及真实 Rust 目标连续五次通过，不跳过错误事件，不改产品协议。SC-20261114-008 已建立[最终识别独立投影契约](docs/verification/2026-11-14-final-asr-contract.md)与默认关闭的测试模型，processing 后 final 不冒充 transcript；16000 UTF-16 完整业务正文与 8000 UTF-16 grapheme 安全展示分离，原 ASR/receipt/writer 与取消/迟到均有离线验证；旧 reducer/真实展示未修改，G4/G5 仍未验收。SC-20261114-009 已新增[写入结果/显式复制契约](docs/verification/2026-11-14-dictation-outcomes.md)及默认关闭测试模型：issued 不等于接受，只有明确 not-issued 可显式复制，unknown 不补发；取消/end/断连清候选，不跨 session 保留，不以业务结果替代 stopped。SC-20261114-010 已新增[组合生命周期矩阵](docs/verification/2026-11-14-dictation-lifecycle.md)：144 条完整分支/关闭释放/下一模式轨迹与 720 条业务/停止/关闭全排列，保持原模型不变；明确 outcome dismiss/issued 后独立 final 投影仍保留，不冒称全局清理或统一展示。SC-20261114-011 已新增[单一只读展示选择提案](docs/verification/2026-11-14-dictation-presentation.md)：终局优先于 thinking/final，只选一个主状态，只有 thinking 显示 orbs；dismissedSession 区分展示关闭与 run close，canCopy 不携带权限。仅测试启用，不修改原模型或前端；同 session 旧快照新鲜度仍需后续一致帧机制。SC-20261114-012 已新增[一致帧采样/展示投递模型](docs/verification/2026-11-14-dictation-frames.md)：最新单槽原 record、采样 revision、commit/snapshot 复查可观察原状态，dismiss marker 按原 session 保留/新轮清除，计数耗尽隐藏且不回绕；不是主动订阅，ABA 与逐转换 revision 仍有明确反例。SC-20261114-013 已新增[唯一转换入口实验](docs/verification/2026-11-14-dictation-transitions.md)：私有持有原模型，每次接受操作递增 revision，同值 ABA/队列覆盖不借 seq；拒绝不分配，dismiss 同步本轮 marker，耗尽隐藏且保留清理入口。不是生产唯一消费者/IPC 认证。SC-20261114-014 已补[转换入口生命周期矩阵](docs/verification/2026-11-14-dictation-transition-lifecycle.md)：144 条完整/下一轮、720 条业务/停止/关闭重排、192 条每前缀耗尽/清理轨迹，原模型不改；模拟不替代硬件验收。SC-20261114-015 已新增默认关闭的[候选寿命/显式失效测试策略](docs/verification/2026-11-14-dictation-lifetime.md)：逻辑时钟绝对截止、copying 不续命、锁屏/设置关闭持久门闩、entry-replaced 原 session 失效，close 与 stop/drain 分离；不是生产 timer/系统监听或安全擦除。SC-20261114-016 已补[事件接收版本/截止优先提案](docs/verification/2026-11-14-dictation-event-order.md)：初始双状态未知阻止工作、每通道源版本高水位、96 条同刻回调/截止/全局事件排列、入口先截止检查；最大版本强制阻止工作，仍不能推断未到达事实。SC-20261114-017 已补[通知源失联/同步握手测试提案](docs/verification/2026-11-14-dictation-source-sync.md)：原 query token、offline/syncing/ready、两路新快照与原 stop/drain 独立门槛，48 条快照/停止排列，不把静默失联当可自动发现。SC-20261114-018 已补[通知源逻辑活性期限提案](docs/verification/2026-11-14-dictation-source-lease.md)：两路独立期限/可信 observedAt，读取与 update 不续期，96 条续期/复制/截止排列；无自动 timer，TOCTOU 仍未解决。SC-20261114-019 已补[显式复制复查/执行器边界提案](docs/verification/2026-11-14-dictation-copy-effect.md)：一次性 check、handoff 即 unknown、真实结果与原 executor stopped 分开，480 条五事件重排；仅测试显式复制，真实 TOCTOU 未解决。SC-20261114-020 已补[复制组合恢复矩阵](docs/verification/2026-11-14-dictation-copy-recovery.md)：4320 条源/资源/执行器排列与 288 条 epoch 重建，语音 readiness 与 executor stop 分离，原模型不改；SC-20261114-021 已补[原回合复制结果徽标提案](docs/verification/2026-11-14-dictation-copy-result.md)：原成功 prepare 归属、原 job 结果验证、新轮与新动作隔离、144 条排列；只读徽标不是全局 busy 或复制权限。该批此前完整回归受 Rust 工具链下载/DNS 阻碍（684 pass/52 fail）；SC-20261115-001 已经官方源站及 SHA-256 校验恢复独立 1.100.0 工具链，进程级指定后回归 729 pass/6 fail/1 cancelled，缩小复测 10 pass/3 fail，详见[工具链恢复与回归检查点](docs/verification/2026-11-15-rust-toolchain-recovery.md)。仍未验收完成，stable 别名中断状态未修复；SC-20261115-002 已增加[控制子进程失败诊断](docs/verification/2026-11-15-control-subprocess-diagnostics.md)，无业务 true 同步启动也观测到秒级延迟，原超时/业务不改；完整回归 739 pass/4 fail，start 仍超时且新增 rust-state status=null，未定位根因。先定位同步子进程延迟并保留独立 service 历史超时，再重跑完整回归，之后再离线组合徽标与语义展示的等待提示；暂不订阅服务，接线仍遵守 T0/T1 依赖。详见 [事件映射准备](docs/verification/2026-11-13-voice-view-events.md)。上述不是逐帧还原或真实语音验收。后续重点为参考动效逐状态对照与主语音服务接线准备；真实服务接线仍依赖 T0/T1，不能用视觉预览跳过门槛。[D01～D02/P01～P08 手测](docs/verification/2026-11-12-tauri-t0-manual.md)继续待反馈，但不阻塞隔离主视觉开发。T0 未验收，T1 未启动。

- [ ] T1 Rust/IPC 与平台适配接口、Node.js 受管 sidecar 过渡、单实例/单消费者及数据安全。SC-20261129-001已启动通信底座开发，未整阶段验收；证据见上方首批记录。
- [ ] T2 新壳实现 B1～B7，保留现有业务回归范围，不再围绕 Swift/AppKit 新建整套界面。
- [ ] T3 macOS 构建签名、隔离安装/真人语音验收、数据兼容和回滚。
- [ ] T4 Windows runner/CI 构建、WebView2 与原生依赖打包、真实 Windows 设备端到端验收。未有构建与真机证据前不标记支持；受阻时解除条件为可用 Windows 工具链和设备。

## 完成与证据规则

### SC-20261124-002 T0 托盘弹层边界修正

继续已确认的 Tauri 2 + Rust 方向。本批修正隔离 T0 壳的托盘定位：下方空间不足时向上展开，纵向位置限制在显示器工作区；覆盖底部托盘、负坐标副屏、2× 缩放、顶部保留区与小于窗口的工作区。实际窗口行为仍待桌面验收，T0 未验收、T1 未启动。

- Rust 定位回归11/11、T0前端专项5/5、完整Node回归931/931通过；定位反例在旧函数失败、修正函数通过，Tauri debug构建通过。测试使用`RUSTUP_TOOLCHAIN=1.100.0`与`TMPDIR=/private/tmp`，默认临时路径经过符号链接导致Rust会话库初始化拒绝的首轮失败保留记录。
- [ ] 真实托盘点击、焦点、跨屏和 Windows 行为分别验收。当前桌面工具 getState 连接超时，解除条件为工具恢复或用户按既有手测单反馈；计算与构建证据不替代桌面实测。

### SC-20261124-003 T0 单次托盘点击修正

桌面工具库存连接恢复，临时探针启动与运行路径已核对，但隐藏的Accessory进程仍无法绑定。用户实际点击后反馈没有反应。核查锁定的tray-icon 0.25.1 macOS实现发现mouseDown与mouseUp都会发送Click，现有回调两次切换使入口重新隐藏。改为只接受左键Up，右键和中键保持忽略；新增完整按下/松开序列的Rust回归。

- Rust12/12、Node完整931/931与Mac非安装构建通过；真实结果记录在[T0手测增量](docs/verification/2026-11-12-tauri-t0-manual.md#单次托盘点击修正sc-20261124-003)。
- [ ] 修正包的用户实际点击、页面、失焦和热键验收继续逐项记录；T0未验收，T1未启动。

### SC-20261124-004 诊断模式实际桌面操作

[桌面操作证据](docs/verification/2026-11-12-tauri-t0-manual.md#诊断模式桌面操作增量sc-20261124-004)记录独立临时bundle诊断模式的设置输入、收音浮层可见性、临时热键开关及界面退出。设置输入和界面退出已实际通过，收音画面可见；工具发送的Escape未隐藏浮层，Cmd+Shift+F8未显示浮层，原因尚未定位。默认模式托盘与其他来源不据此验收。

- [ ] 下一步定位全局按键投递，再验证默认托盘、外点收起及其余效果/跨屏；解除条件为可复核的真实按键和稳定窗口证据。T0未验收，T1未启动。

### SC-20261124-005 区分页面按键与原生热键回调

复查确认设置输入框收到普通`a`按键；从设置页点击收音外观后立即发送Escape，窗口列表仅剩设置页，页面Esc路径可关闭浮层。为进一步定位全局组合键，新增仅诊断模式输出的`T0_SHORTCUT`记录，字段限定为已注册快捷键的枚举与按下/松开状态。工具发送Cmd+Shift+F8后，原生回调记录为0，尚不能据此判断物理按键行为。

- [ ] 等待真实键盘对照，按原生回调与在屏浮层同时核对，再处理已定位的问题。当前临时诊断探针及测试热键保持开启供对照；T0未验收、T1未启动。细节见[按键分流复查](docs/verification/2026-11-12-tauri-t0-manual.md#全局按键分流复查sc-20261124-005)。

### SC-20261124-006 关闭浮层时释放临时热键

本轮复查时SC005临时探针已不在运行，日志无新回调，物理键对照仍待完成。源码发现原生CloseRequested仅隐藏窗口，遗漏业务状态和Esc清理；现已复用hide_overlay。新增有限的自检关闭命令，仅在self-check且调用窗口为chooser时可用。

同一原生关闭回归在修正前完成前八个检查点后超时，修正后九个检查点及T0_SELF_CHECK PASS全部通过，证明关闭后的状态、Esc注销和DOM卸载一致。证据见[关闭清理验证](docs/verification/2026-11-12-tauri-t0-manual.md#原生关闭清理修正sc-20261124-006)。

- [ ] 继续真实全局按键及默认托盘/失焦验收，T0未验收，T1未启动。原生自检成功不代替物理按键结果。

### SC-20261124-007 物理按键与默认模式核心交互

[当前来源现场反馈](docs/verification/2026-11-12-tauri-t0-manual.md#物理按键与默认模式核心交互sc-20261124-007)已确认诊断模式物理F8组合键与Esc正常，原生回调记录与最后隐藏窗口状态相符；此前工具在专用外部空白文稿投递仍未进入回调。默认模式的托盘入口、设置/历史打开、页面外点收起、四种效果显示与Esc关闭均获用户确认。

- 用户随后反馈应用已退出、重新点击无反应，但记不清退出前步骤，最后一组保持未验收。本批补齐macOS Reopen处理，恢复全隐藏时的入口并保留可见页；新构建多次观测到默认入口及历史页，后续工具点击仍受无frame阻碍。
- [ ] 默认组合键/界面退出及完整重开复测；全屏、多屏/缩放、Spaces、睡眠、焦点/穿透、参考动效性能及实际CLI dev继续待证据。最新本机全量935项934通过、1项控制器夹具编译超时，原音频夹具这次通过；未延长或跳过测试，整套回归尚未全绿。T0未验收、T1未启动，远端验证待实际结果。

### SC-20261124-008 恢复远端macOS检查环境

既有Actions任务在启动步骤前取消，注释macos-14-arm64-us-default配置不受支持；根据[GitHub运行环境文档](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)和[镜像公告](https://github.com/actions/runner-images/blob/main/README.md)，将test与mac-build两个任务固定为受支持的macos-15（arm64）。两处完整npm test、固定Rust工具链与Mac构建步骤保留，新增配置检查；本地专项52/52通过。

- [ ] 新任务已实际启动，但全量测试因4项资源失败及52项Rust跳过尚未通过，构建步骤未到达；后续修正见SC009。本机既有夹具超时与T0未完成状态不由运行环境更新消除，T1未启动。

### SC-20261124-009 补齐全新检出的测试前置资源

SC008的[新CI任务](https://github.com/xumuyan/starcore-assistant/actions/runs/45347372829)已真正启动，两项任务均执行936项检查：880通过、4项缺少生成脚本失败、52项因测试期望的Cargo入口缺失而跳过。运行环境阻碍已解除，完整验证尚未通过。

新增build:hud命令，复用build.py原三份界面脚本打包，在原生包装和安装之前退出；两项CI先生成资源再测试，并为测试提供固定工具链的Cargo兼容入口及PATH。资源模式47项专项通过，干净源码归档16项资源检查从12通过/4失败变为16通过，Cargo代理实际返回1.100.0。

- [ ] SC009新任务未分配到ARM运行器即结束，转SC010继续独立验证完整测试、零跳过及Mac构建。本机原有超时记录保留，T0未验收、T1未启动。

### SC-20261124-010 ARM运行器容量阻碍与Intel远端验证

SC009的[远端任务](https://github.com/xumuyan/starcore-assistant/actions/runs/45348885035)排队约18分钟后结束，没有分配运行器或执行步骤。GitHub注释明确说明macOS arm64容量受限、任务多次未被领取。因此临时将两项CI固定为同样受官方支持的macos-15-intel，并在作业名称标明Intel架构；全量测试、Cargo准备及构建步骤保持。

- [ ] 等待Intel远端完整结果，核对零跳过与构建；结果只证明对应Intel环境，本机Apple Silicon构建/真机结果继续独立记录，ARM远端仍待资源恢复。T0未验收、T1未启动。

### SC-20261124-011 默认模式快捷键与退出复测

- 现场通过：重新打开SC007同一临时制品后，设置页读回临时热键开启；用户逐项确认Cmd+Shift+F8显示/收起、Esc关闭、设置页按钮退出正常。退出后精确进程查询无匹配。证据：[分项复测记录](docs/verification/2026-11-12-tauri-t0-manual.md#默认模式分项复测sc-20261124-011)。本次补充最后一组，不覆盖此前不确定的退出过程。
- [ ] 全屏、多屏/缩放、Spaces、睡眠恢复、焦点/穿透、参考动效性能、实际CLI dev及完整重开生命周期仍需独立验收；T0未验收，T1未启动。下一步先测普通应用前台时的浮层焦点/穿透，再按设备条件推进其余项目。

### SC-20261124-012 外部焦点与全屏采样

已检查同一临时制品：已有浮层期间外部文稿可输入、覆盖区域坐标点击后原输入框有响应；全屏文稿可输入且列表仍有overlay。工具组合键未显示浮层，工具Esc退出文稿全屏后overlay仍在；不能据此推断物理按键行为。绑定再次超时后仅定向清理探针，没有修改产品代码。证据：[采样范围与限制](docs/verification/2026-11-12-tauri-t0-manual.md#外部输入与全屏采样sc-20261124-012)。

- [ ] P04/P05/P06/P08仍未完成：缺外部热键唤出时的真实焦点、鼠标穿透独立视觉及全屏物理键组合证据。双屏/缩放、独立Spaces、自然睡眠恢复未测；工具稳定且专用窗口物理按键对照后继续。不强制睡眠、不从元数据推导整项验收。T0未验收，T1未启动。

### SC-20261124-013 全屏物理按键与焦点对照

现场反馈补充SC012：在同一临时制品、已点击聚焦的全屏专用文稿内，用户物理热键唤出浮层后继续输入成功，截图同时显示数字与浮层；用户确认Esc仅隐藏浮层、文稿保持全屏且可继续输入。证据：[全屏焦点对照](docs/verification/2026-11-12-tauri-t0-manual.md#全屏物理按键与焦点对照sc-20261124-013)。首次未输入的原因未证实，未聚焦只作为可能原因；不改焦点代码，历史工具投递失败不删除。

本批文档专项48/48、固定Rust 1.100.0与并发1的完整回归939/939通过，0失败/取消/跳过。此前Swift超时和stable损坏的失败记录保留；单次全绿不证明环境根因已修复。仅文档和验收守护检查变动，未重新构建或安装应用。

- [ ] 副屏位置/缩放、鼠标穿透完整证据、独立Spaces、自然睡眠恢复、精确视觉/性能、实际CLI dev和完整重开仍待验收。T0未验收，T1未启动；下一步先验证副屏专用窗口的位置与缩放，不将本次结果外推至全部应用/显示器。

### SC-20261124-014 副屏定位修正

用户反馈副屏文稿唤出的浮层仍在主屏；源码仅初次center、后续show的路径已定位。现在每次显示前按鼠标所在屏幕的工作区与倍率重新居中，保持620×440逻辑尺寸，macOS处理主屏倍率与窗口旧屏倍率差异，不改焦点。证据：[副屏修正与验证](docs/verification/2026-11-12-tauri-t0-manual.md#副屏浮层定位修正sc-20261124-014)。专项7/7（几何夹具内部5项）、完整940/940、Tauri/Mac非安装构建及原生自检通过。

- [ ] 新临时包副屏实际定位、大小、跨屏往返及物理输入验收：设置页开关自动点击受无frame阻碍，需用户手动开启临时热键、鼠标留在目标屏后唤出反馈；目前未确认通过。T0未验收，T1未启动，其他平台场景继续独立验收。不把跟随鼠标所在屏幕写成跟随任意焦点窗口。

依赖顺序：阶段 0 → 阶段 1 → 阶段 2～6 → 阶段 7 → 阶段 8。阶段 2～6 内部按下列前置关系推进。

完成项使用 `- [x]` 并在同一行写明“证据：”及对应日志或验收记录。代码完成、模拟测试、原生构建和真人实际验收分别登记；缺任意必要证据，不勾选整个阶段。受阻项写明原因与解除条件。

## 已有基线

- 已知提交：`aa672e6` 为首次 GitHub 源码，`29c9d1e` 为 Changelog 补齐。
- 首次源码对应的 57 项检查及 GitHub 测试、Mac 构建已通过；证据：[已有 CI](https://github.com/xumuyan/starcore-assistant/actions/runs/41282920886)。这不是新听写功能的验收。
- 保留范围：唤醒/连续对话、云桥聊天、DeepSeek 原有校对、Fish/系统声音、全屏动态、项目选择/当前项目查询、加密记录、原 Codex 聊天交接、微信通知/续写。
- 既有能力的历史局限继续有效；不能因为本次文档建立而把旧的未验收项改写为通过。

## 阶段 0 仓库规则与可追踪记录

- [x] 建立根目录 AGENTS.md，写入五条规则与功能保持要求。证据：[本批日志](operatelog.md#sc-20261101-001-仓库规则与全局语音输入计划)，规则专项检查通过。
- [x] 建立根目录 operatelog.md，按北京时间记录本次批次与已知历史提交。证据：[本批日志](operatelog.md#sc-20261101-001-仓库规则与全局语音输入计划)，历史提交时间已读取 Git 元数据核对。
- [x] 建立本 PLAN.md 和独立设计文档，说明范围、依赖、测试、实际验收与解除条件。证据：[设计](docs/superpowers/specs/2026-11-01-global-dictation-design.md)与[本批日志](operatelog.md#sc-20261101-001-仓库规则与全局语音输入计划)，已人工核对范围与未实现状态。
- [x] 新增 `test/project-docs.test.mjs`，检查规则、日志字段、计划证据约束和文档链接。证据：[测试源码](test/project-docs.test.mjs)，4 项专项检查通过。
- [x] 执行文档检查、`git diff --check` 与 `npm test`，人工核对历史时间、版本和未实现状态。证据：[本批日志](operatelog.md#sc-20261101-001-仓库规则与全局语音输入计划)，61 项完整回归通过；本阶段实际验收对象是文档，不是尚未实现的听写功能。

本阶段改动以 `SC-20261101-001` 关联提交及推送；对应提交查询方式见 AGENTS.md。远端与 CI 在实际推送后核对，交付时报告结果，后续批次再将已知结果补入历史日志。

## 阶段 1 完整设计复核

前置：阶段 0 的文档与检查就绪。

- [x] 用户确认完整设计：右侧 Option 默认键、F8/F9 预设、默认关闭、120 秒上限、焦点变化后手动复制。证据：[SC-20261101-002 日志](operatelog.md#sc-20261101-002-独立听写服务与兼容配置)，用户明确选择按此方案继续开发。
- [x] 根据确认结果更新设计、PLAN 和日志，确定最小实现批次。证据：[SC-20261101-002 日志](operatelog.md#sc-20261101-002-独立听写服务与兼容配置)，服务、原生采集/热键、输入适配和集成验收分批处理。

用户已确认完整方案。当前没有已知实现阻塞；真实系统权限与人声验收保留在阶段 8，未经实际验证不勾选完成。

## 阶段 2 独立识别服务与兼容配置

前置：阶段 1。

涉及：新增 `src/assistant-dictation.mjs`、`test/dictation.test.mjs`；必要修改 `src/assistant-core.mjs`、`src/assistant-host.mjs`，复用 `src/assistant-asr.mjs` 和 `src/assistant-chat.mjs`。

- [x] 先添加测试：旧配置默认禁用听写、预设校验、独立润色默认关闭、缺少云端密钥仍可本地识别。证据：[服务验收](docs/verification/2026-11-01-dictation-service.md)及配置/听写专项测试。
- [x] 实现独立服务的准备、按序音频、完成与取消接口及带请求 ID 的事件，不经过普通聊天、TTS 和 Codex 路由。证据：[服务验收](docs/verification/2026-11-01-dictation-service.md)，本机 Qwen 合成样本识别通过。
- [x] 将新增协议接入 host，验证路由与原助理互斥及同批消息竞争。证据：[集成验证](docs/verification/2026-11-01-dictation-integration.md)，7 项宿主夹具通过；实际麦克风互斥留在阶段 8。
- [x] 测试空音频、非法 PCM、纯静音结果、乱序片段、取消后旧结果抑制及串行 ASR 复用。证据：[服务专项](test/dictation.test.mjs)与[验收](docs/verification/2026-11-01-dictation-service.md)。
- [x] 可选润色只接收本轮文本；失败、超时、截断或明显缩短时保留原文，不重试、不请求云桥和 Fish。证据：[服务专项](test/dictation.test.mjs)；真实付费润色未调用，不算真人付费验收。
- [x] 运行相关测试和完整 `npm test`，更新日志/计划。证据：[服务验收](docs/verification/2026-11-01-dictation-service.md)，66 项相关、107 项完整检查通过；提交由 SC-20261101-002 关联。

验收标准：模拟 fetch 断言本地模式零云调用；口述“让 Codex”不会触发投递；旧配置/消息回归全部通过。

## 阶段 3 手动录音与资源协调

前置：阶段 2 的消息协议稳定。

涉及：新增 `client/DictationAudio.swift`、`client/DictationRecorder.swift`、`client/DictationController.swift`；必要修改 `client/AssistantBridge.swift`。保留 `Microphone.swift` 原实现，通过独立采集器减少对旧功能的影响；新增原生状态/分段测试。

- [ ] 保留旧自动分句 API，为听写新增显式开始、结束、取消和尾段刷新。
- [x] 按静音边界切分不超过 18 秒的片段；测试长于 24 秒的口述不会触发现有单段限制。证据：[原生缓冲夹具](test/fixtures/dictation-native.swift)和[本批验收](docs/verification/2026-11-01-dictation-native.md)，合成 37 秒/120 秒及短尾段通过。
- [x] 单轮 120 秒封顶，达到上限提示并处理已有音频；不落盘原始录音。证据：test/dictation.test.mjs 封顶自动交付/静音封顶两用例，npm test 203 项全过（operatelog SC-20261110-009）；真机封顶场景待随听写整体验收。
- [ ] 原唤醒采集与听写互斥，结束/取消恢复原先监听状态；原先关闭时保持关闭。
- [ ] 原助理忙碌或播报时不启动听写；覆盖准备中取消、睡眠、锁屏、设备切换和退出清理。
- [x] 原生合成音频测试、Node 回归及 `npm run build:mac:check` 通过，更新记录。证据：[本批验收](docs/verification/2026-11-01-dictation-native.md)，109 项检查和 Mac 构建通过；真实录音互斥仍待接线验收。

验收标准：长音频按顺序交付、末尾不丢失、取消不出结果；旧唤醒与播报资源状态保持原行为。

已实现独立采集器 API 与原生纯状态基础；实际捕获、资源协调与设备变化验收保持未完成。

## 阶段 4 全局热键与权限

前置：阶段 3。

涉及：新增 `client/DictationHotkey.swift`、热键状态机测试；必要修改应用生命周期和设置桥接。

- [ ] 默认右侧 Option，提供 F8/F9 预设；启用前不注册新的全局监听。
- [ ] 按一下开始、再按结束；只在单独右 Option 动作时触发，正常组合键不误触。
- [ ] 忽略按键自动重复；处理中不堆积新录音；Esc 取消当前代次。
- [ ] 增加麦克风、输入监控、辅助功能状态检测与正常设置入口，不自动代授系统权限。
- [ ] 模型加载中不显示已录音；快捷键失效或权限不足有明确状态，保留已有助理功能。
- [ ] 在真实 Mac 验证全局触发和退出后释放；完成相关测试与构建，记录证据并提交/推送。

验收标准：不依赖星核窗口前台、不抢输入焦点；正常修饰键组合与原有快捷键仍可用。权限受阻时记录用户需开启的项目和恢复路径。

## 阶段 5 目标检查与文字写入

前置：阶段 3 的结果协议、阶段 4 的热键状态。

涉及：新增 `client/DictationPaste.swift` 与粘贴测试；必要时新增 SpeakMore 许可证文件并更新 `THIRD_PARTY_NOTICES.md`。

- [ ] 开始前记录前台应用和聚焦元素，不采集输入框正文；结束后核对相同目标。
- [ ] 覆盖目标变化、无编辑框、密码框、权限不足、终端目标和过期请求，采用手动复制路径。
- [ ] 粘贴只发一次，不按回车；区别“已发出粘贴”和“目标确认接收”。
- [ ] 备份多格式剪贴板；恢复前核对 changeCount，避免覆盖用户新复制的内容。
- [ ] 剪贴板操作串行化，测试连续请求、取消和恢复时机。
- [x] 核对上游采用范围与许可，完成测试/隔离输入验收后记录并提交/推送。证据：DictationPaste/DictationPanel/DictationController/DictationHotkey/DictationAudio/DictationRecorder 仅 import 系统框架（AppKit/ApplicationServices/CoreGraphics/AVFoundation），无第三方运行时依赖；参考实现 SpeakMore 已登记（licenses/SpeakMore-MIT.txt 与 THIRD_PARTY_NOTICES.md）；dictation-paste.test.mjs 隔离输入测试通过，npm test 203 项全过（operatelog SC-20261110-010）。跨应用真实输入验收仍属阶段 8。

验收标准：文本不进入错误窗口，不因输入模式调用 Codex/微信发送；剪贴板并发测试通过，无原始正文或录音日志。

基础证据：[输入策略/剪贴板夹具](test/fixtures/dictation-paste.swift)和[本批验收](docs/verification/2026-11-01-dictation-native.md)已通过；上列跨应用实际输入项目仍待控制器接线与真机验证。

## 阶段 6 悬浮条与设置接线

前置：阶段 2～5 的状态与接口稳定。

涉及：新增 `client/DictationPanel.swift`；必要修改 `client/hud/index.html`、`client/hud/app.js`、设置样式与桥接。

- [ ] 增加不抢焦点的原生悬浮条，显示真实电平、录音时间、处理中、取消与复制结果。
- [ ] 增加独立启用开关、热键预设、独立润色开关与权限状态；配置加密保存，旧设置保持。
- [ ] 输入结果不加入助理聊天记录，不触发朗读，不改变主场景布局和原有交互。
- [ ] 失败文本仅在当前会话内保留，取消/清除/退出后释放；不新增录音历史文件。
- [ ] 检查设置读写、重开、焦点、减少动态与原功能回归，更新记录并提交/推送。

集成代码与夹具现已覆盖阶段 3～6 的主要状态流；测试明细见 [SC-20261101-004 验证](docs/verification/2026-11-01-dictation-integration.md)。以上包含真实权限、全局事件或跨应用输入的整项任务仍待阶段 8，不因模拟成功勾选完成。

## 阶段 7 完整回归与构建

前置：阶段 2～6。

- [x] 运行所有新增专项测试和完整 `npm test`，保留结果摘要。证据：[集成验证](docs/verification/2026-11-01-dictation-integration.md)，121 项通过（含安装记录的版本一致性检查）。
- [x] 运行 `npm run build:scene`，确认既有场景可构建。证据：[集成验证](docs/verification/2026-11-01-dictation-integration.md)，独立场景实际构建成功。
- [x] 运行 `npm run build:mac:check`，检查架构、最低部署目标、版本/build 与严格签名。证据：[集成验证](docs/verification/2026-11-01-dictation-integration.md)，arm64 / macOS 13 / 0.7.0 build17，严格签名通过。
- [x] 人工核对无真实凭据、原始录音、聊天正文、验收截图泄漏到提交。证据：[安装记录](docs/verification/2026-11-01-dictation-integration.md)，仅公开源码/合成夹具/验证摘要；私有备份在忽略目录。
- [x] 准备旧应用与实际运行文件备份，安装前确认应用空闲；不使用安装器覆盖无关配置。证据：[集成验证](docs/verification/2026-11-01-dictation-integration.md)，旧 0.6.6 app 与 runtime/src 已备份；客户端实际显示语音监听关闭且空闲。
- [x] 更新 README、CHANGELOG、依赖许可、日志和计划，提交并推送；核对对应 CI。证据：集成提交 `0f8c3c5` 已推送；[测试及 Mac CI](https://github.com/xumuyan/starcore-assistant/actions/runs/41306056815) 成功；安装记录本批同步维护。

## 阶段 8 真机验收与交付

前置：阶段 7、用户按正常流程完成必要权限授权。

- [x] 更新实际 Node 运行副本与原生客户端，仅重开星核；未重装或重新绑定 Codex 和微信服务。证据：[安装记录](docs/verification/2026-11-01-dictation-integration.md)，app 版本/签名和 runtime/src 哈希一致、原配置保持；没有将这项安装核对当成真实通知链路回归。
- [ ] 在临时 TextEdit 文档测试真实快捷键和人声：开始/结束、标点、停顿、重复按键、Esc、短音频、较长口述。
- [ ] 在浏览器临时输入框复测单次写入与不自动发送，不使用真实业务聊天作为测试目标。
- [ ] 验证切换窗口或光标后走手动复制路径、密码框与终端不自动写入、剪贴板新内容不被恢复逻辑覆盖。
- [ ] 不启用润色时验证不调用聊天、DeepSeek 或 Fish；真人付费润色仅在用户选择启用后验收，未调用则单独标注。
- [ ] 重开后听写开关与热键保持；原目标、名字、唤醒词、声音、加密记录保持，旧唤醒对话与微信/Codex 工作流回归。
- [ ] 汇总测试、构建、安装、真实验收和未完成项，各自记录证据；满足全部本期必需项后再勾选整项完成并提交/推送。

当前受阻项：全局事件、真实录音和输入框写入尚未验收。原因是新版系统权限显示待授权，用户已选择自行开启，尚未确认完成。解除条件：输入监控、辅助功能、麦克风显示允许，再在临时文档按真实人声和快捷键完成上列项目；不自动代授、不把等待写成完成。

## 后续范围

## 单页语音助理界面重制（视觉层已推进，产品接线未开始）

完整设计、状态机与批次拆分见 [重制设计](docs/superpowers/specs/2026-11-12-voice-first-ui-redesign.md)。用户于 2026-11-12 再次确认方向并补充：语音指令可打开本机应用并进入网址（独立批次、默认关闭，本期仅浏览器）；Codex 项目面板砍掉但完成弹框保留且默认直接开启。

用户于 2026-11-12 批准的整体方向：删除现有全屏页面，改为纯语音单页流程，只在被触发时出现浮层，其余时间无界面。

- 待唤醒：常驻监听（沿用现有唤醒词"沐言"），无任何可见界面。
- 唤醒后：桌面最上层出现 voice-ring（https://libraries.dev/voice-ring）环形效果进行收音；识别到内容后其下方出现 beam 效果框（https://libraries.dev/beam），识别文字以 voice 逐词/成组浮现效果（https://libraries.dev/voice）填入；思考阶段 voice-ring 切换思考状态（同一效果多种状态）；回复播报时 beam 框内同步显示回复文字供查看。
- 结束：说"退下/退出"后全部浮层隐藏，回到待唤醒监听，下次唤醒重新开始整个流程。
- 按键说话（听写）：voice 效果的长条框，收音时下方闪动；提交后思考过程用 orbs 效果（https://libraries.dev/orbs），Esc 可取消。该听写流程保持现有功能不变，仅换呈现。
- 视觉：完全照参考站的配色、形状、动效节奏与状态，不混用现有 MOSS 风格；具体状态观察、许可核查与视觉对照尚未执行。
- 历史记录与设置：点击 macOS 菜单栏图标先出现「历史记录 / 设置」按钮组，再由对应按钮打开 beam 效果的置顶窗口；保留现有加密历史记录及设置保存链路。
- 语音操作：第一期仅打开浏览器与明确口述的 HTTP/HTTPS 网址，未指定时使用系统默认浏览器；不支持其他应用，默认关闭。
- Codex 项目面板砍掉（后续以语音操作方向另行处理）；Codex 完成顶部弹框保留，改为默认直接开启（去掉是否开启的选择），样式与设置框一致（beam、最上层）。
- 状态：方向已批准，批次拆分见 [重制设计](docs/superpowers/specs/2026-11-12-voice-first-ui-redesign.md)，未写代码、未验收。旧场景资源保留。
- [ ] B1 Tauri 2 浮层基建（跨平台置顶非激活容器、动画驱动、隐藏接口；依赖 T0/T1）。
- [ ] B2 唤醒后 voice-ring 收音浮层，唤醒链路与资源互斥不变。
- [ ] B3 beam 框 + voice 文字动画、思考态、"退下/退出"隐藏，旧全屏页面下线。
- [ ] B4 听写浮窗换为 voice 长条框 + orbs 思考，Esc 取消，链路不变。
- [ ] B5 菜单栏图标 →「历史记录 / 设置」按钮组 → 对应 beam 置顶窗口，保留加密历史记录与原设置。
- [ ] B6 砍掉 Codex 项目面板，完成弹框默认开启并改 beam 样式置顶。
- [ ] B7 语音打开浏览器/网址指令（仅浏览器，默认关闭，白名单与安全边界先行）。
- [ ] B8 完整回归、Tauri 构建安装与用户真机验收，macOS 和 Windows 分别记录（对应 T3/T4）。

任意快捷键组合录制、翻译/划词翻译、词典、录音历史、多云端 ASR、iPhone 和小爱音箱单独立项，不作为本期完成条件，也不自动开始实施。

## Codex 完成语音提醒 · SC-20261104-001

状态：用户已批准实施，计划于 2026-11-04 登记（提交 `e70650c`）。在现有 Codex 完成提醒到达后，由 MOSS 自动语音播报并在屏幕顶部显示悬浮横幅，不需要手动点播放；小爱音箱不纳入本步。微信提醒、全局听写与原语音对话行为保持不变，本轮结束不等于代码或测试已通过。

- [x] 复用现有 Codex 完成监听与提醒事件：只读轮询完成事件目录，按事件 ID 去重避免重复播报，启动基线不补播历史，开关关闭到达的事件永不补播；忙碌时等待空闲（上限 120 秒）后放弃并提示，期间只播报最新一轮；全局听写回合进行中同样等待，播报不会混入听写转写，等待期间关闭开关则静默丢弃；不修改事件状态，不影响微信发送。证据：[提醒服务测试](test/reminder.test.mjs) 与 [验收记录](docs/verification/2026-11-09-reminder.md)。
- [x] 复用现有语音服务与音色，新增独立开关 `codexVoiceReminder`（默认关闭，与朗读助理回复/听写/微信互不影响）；Fish 失败回退系统声音并提示，不重试；不进入聊天记录，不触发 Codex 投递或微信发送。证据：[提醒服务测试](test/reminder.test.mjs) 与 [验收记录](docs/verification/2026-11-09-reminder.md)。
- [x] 设置界面接线：复选框「Codex 完成后语音提醒（默认关闭）」及说明文案。证据：[HUD 界面测试](test/moss-ui.test.mjs)。
- [x] 屏幕顶部系统级悬浮横幅（非激活面板、置顶于其他应用、不抢焦点、自动隐藏、点击回 MOSS）：原生夹具真实编译并在真实 GUI 会话运行通过（真实显示、置顶、点击、无焦点、自动隐藏路径），应用构建二进制含横幅文案且签名校验通过。证据：[横幅夹具](test/fixtures/reminder-banner.swift)、[横幅测试](test/reminder-banner.test.mjs) 与 [验收记录](docs/verification/2026-11-09-reminder.md)。
- [x] 完整回归与签名构建安装：`npm test` 171 项全部通过（含全部原生夹具），`npm run build:mac` 构建并安装 0.9.6 / build 27 至 `~/Applications/MOSS.app`，ad-hoc 签名 deep/strict 校验通过，install.py 自动备份 Codex 通知配置。证据：[验收记录](docs/verification/2026-11-09-reminder.md) 与日志 SC-20261109-006。
- [x] 真实 Codex 任务结束后的自动播报验收：用户于 2026-11-09 真机确认「可以了」——开启开关后真实完成事件到达时自动语音播报项目名并显示顶部横幅，旧链路表现正常；语音提醒的听写互斥亦经用户确认。证据：本文件与日志 SC-20261109-008（用户口头确认，无截图附件）。至此本项功能整体完成。
- 变更（2026-11-09 晚，SC-20261109-008）：用户要求不再在微信显示，微信显示管道自 0.9.7 起默认停用；原「微信提醒保持不变」的范围条目由用户指示覆盖，恢复方式见下方「微信显示停用与事件目录清理」一节。

## 顶部系统级通知横幅 · SC-20261109-003

用户明确：界面 toast 不只在 MOSS 窗口内显示，要在屏幕顶部、所有应用之上可见。复用 Codex 完成横幅：host 的 notice 与 error 消息同时显示系统级横幅并保留窗口内 toast；空消息不显示，超长截断 80 字，点击回 MOSS，不抢焦点。

- [x] 横幅泛化（通用标题/摘要/无障碍标签，清空语义修正）与桥接路由：源码接线检查通过，原生夹具真实编译并在真实 GUI 会话运行通过（真实显示/点击/无焦点/置顶定位）。证据：[横幅测试](test/reminder-banner.test.mjs)。
- [x] 真机后台场景确认：用户于 2026-11-09 真机确认通知横幅在 MOSS 后台时可见、行为正常（原生夹具已在真实 GUI 会话验证真实显示/点击/无焦点/置顶定位）。证据：本文件与日志 SC-20261109-008（用户口头确认）。

## 微信显示停用与事件目录清理 · SC-20261109-008（2026-11-09）

用户明确要求：不再让提醒在微信显示，历史积压清掉，以后不再存储。

- [x] `wechatDelivery` 开关（默认关闭）：install.py 写入 `runtime-settings.json` 并保留显式 true；关闭时微信 bot 与桌面监视代理仍注册但 `Disabled: true`，并立即卸载已加载实例。证据：[安装设置测试](test/install-settings.test.mjs)、构建日志输出「微信提醒已停用」与安装后 plist `Disabled=true`、设置文件 `wechatDelivery:false` 核对（本文件）。
- [x] 语音提醒成为事件唯一消费方：播报/丢弃/跳过后事件文件即删除，目录不再堆积；删除失败不影响播报、也不会重复播报。证据：[提醒测试](test/reminder.test.mjs) 18 项通过。
- [x] 历史积压清理：实删 946 条（其中 pending 913 条），目录仅剩当时正在到达的新事件，新版安装重启后作为历史自动清理。证据：操作日志 SC-20261109-008。
- [x] 版本 0.9.7 / build 28：`npm test` 174 项全部通过；`npm run build:mac` 构建安装签名校验通过，安装后核对 plist 版本与 runtime 版本一致。证据：操作日志与验收记录（本文件）。
- 恢复方式：将 `~/.codex-weixin-notifier/runtime-settings.json` 的 `wechatDelivery` 改为 `true` 后重新构建安装，微信 bot/桌面监视代理恢复随登录启动。
- 未验证：微信显示恢复路径未真机演练（当前无此需求，如实标注）。

## 卡死排查与全局事件监听加固 · SC-20261109-009/010（2026-11-09）

用户报告页面卡死（监听停不了、页面与全局点击无反应、只能强退）。

- [x] 根因定位：运行中的 0.9.6 实例被 0.9.7 覆盖安装后，WKWebView 网络子进程崩溃（系统日志实锤），页面交互链路全死。证据：操作日志 SC-20261109-009 的 log show 时间线。全局点击不可用的完整因果链未能完全定位（应用已强退无法采样），如实标注。
- [x] 防复发保护：构建脚本检测到 MOSS 运行即拒绝覆盖安装。证据：[安装设置测试](test/install-settings.test.mjs) 源级断言，另实测应用未运行时正常放行（本文件）。
- [x] 全局事件监听加固：听写快捷键的鼠标/滚轮事件由可拦截 `.defaultTap` 拆到纯观察 `.listenOnly` tap，本应用不再拥有任何全局指针拦截面。证据：`npm test` 176 项全部通过（含原生夹具实编译）；重装 0.9.7/build 29 签名校验通过。
- [x] 页面自愈看门狗（SC-20261109-011，build 30）：心跳监测页面响应，页面挂起或 Web 进程退出时自动停监听、复位、刷新页面并弹横幅；带冷却与次数上限。证据：[看门狗测试](test/watchdog-native.test.mjs) 原生夹具实编译运行通过，`npm test` 178 项全部通过；重装 0.9.7/build 30 签名校验与二进制 grep 实证。
- [x] 「无法读取后台服务」弹窗修复（SC-20261109-012，build 31）：根因为微信代理停用后 `client-control start` 引导 Disabled plist 必然失败且未捕获。现在跳过用户停用的代理（不复活微信代理）、引导失败不中断、面板如实显示停用态与恢复方式、控制命令 3 次重试并携带真实错误。证据：[client-control 测试](test/client-control.test.mjs) 全链路验证（临时 HOME + 假 launchctl），`npm test` 181 项全部通过；真实环境手动执行 start 返回 exit 0 且 delivery:false；重装 build 31 签名校验通过。
- 未验收：build 31 真机行为（首屏无弹窗、监听启停、面板停用态文案、页面自愈、全局点击）待用户重启验证。

## 沐言图标与暖色主题 · SC-20261110-002（并入 build 34）

范围：应用图标替换 + HUD 配色从冷青蓝系转向图标同源暖玫粉橙系；3D 场景材质暂不动。

- [x] 图标替换：用户生成的声波气泡图标经透明化/规范构图后入库（AppIcon-v5），iconset 与 actool 资产目录全尺寸同步，build.py 引用更新。证据：npm test 193 项全过（含资产齐全、构建引用断言）；成品四角 alpha=0 目视检查；构建产物 Resources 内 icns/Assets.car 已更新。
- [x] 主题色系统转换：全部 HUD CSS 冷青蓝灰→暖玫粉（色相带映射，保明度层级），提醒横幅光泽暖化；绿色语义与红色透镜保留。证据：新增测试断言旧冷色清零、accent 暖色主导、图标采样色相与界面同域；旧青色 grep 复检归零。
- [x] 3D 场景暖化（SC-20261110-003）：运行时四张纹理像素级转暖，场景源码共享常量 cyan→rose 及冷色字面量同规则映射，bundle 重打包。证据：npm test 194 项全过（含六源文件与 bundle 旧冷色清零断言）；纹理转暖比例与目视拼图手工核验。
- 未验收：真机验收待用户确认——Dock 图标观感、界面暖色协调性、3D 形象暖色观感、文字对比度。

### SC-20261110-005 雾灰玫瑰 C 方案（build 35）

- [x] 图标重制为候选 C 雾灰玫瑰：AppIcon-v6 入库，icns 与资产目录 10 尺寸同步。证据：图标角透明/色相域校验与目视拼图（operatelog SC-20261110-005）。
- [x] 全套 UI 色板降饱和至莫兰迪灰玫（暖带 ×0.42 + 8 位 hex 二次清洗，主 accent #A07882，功能语义色保留）+ 3D 场景同步灰玫化（rose=0xcc9ba6，四纹理降饱和，bundle 5.9MB）+ 应用名中文/版本 0.9.9·build 35。证据：npm test 195 项全过（含 accent 统一、艳玫/冷青清零断言）；Plist 读回沐言/0.9.9/35（operatelog SC-20261110-005）。
- 未验收：build 35 真机待用户退出沐言后安装——菜单栏中文名、新图标、灰玫观感、文字对比度、液态玻璃开关配合观感。

### SC-20261110-006 图标规范重制与应用名中文化（build 36）

- [x] 图标按 HIG/Play 规范重制为矢量简洁版：单一主体声波气泡、无文字、渐变底、小尺寸可辨。证据：48px 小尺寸模拟与 256px 目视、角透明校验（operatelog SC-20261110-006）。
- [x] 用户可见文案全面中文（「在 Finder 中显示沐言」），技术标识按必须保留英文；版本 0.9.10·build 36。证据：npm test 195 项全过；Plist 读回沐言/0.9.10/36（operatelog SC-20261110-006）。
- 未验收：build 36 真机待用户退出沐言后安装——Dock 新矢量图标、全面中文名、整体观感。

### SC-20261110-007 接入 Thinking Orbs 思考光球（build 37）

- [x] 依赖接入（MIT 许可登记、纯几何引擎层、本地打包无远程引用）。证据：test/thinking-orb.test.mjs 六项 + npm test 201 项全过（operatelog SC-20261110-007）。
- [x] HUD 光球：主球随思考/合成/执行/识别切换动画，迷你球常驻状态行，灰玫配色，「减少动态效果」静置，设置开关默认开。证据：同上测试与构建 Plist 读回 0.9.11/37（operatelog SC-20261110-007）。
- build 37 已实装（PID 46573）；用户真机反馈光球不明显后，SC-20261110-008 修复增强已构建为 build 38（测试 201 项全过、签名通过），用户决定暂缓安装——dist 内 build 38 就绪，随时可装。点阵风格批次 A 按用户指示暂停。

## 苹果液态玻璃折射效果 · SC-20261110-001（用户发起，默认关闭）

范围：HUD 页面玻璃表面升级为 WebGL2 真实折射；原生面板（提醒横幅、听写浮条）不含在内。

- [x] 集成与接线：安装 apple-liquid-glass-webgl（MIT，零依赖，2.8MB 源码打包后 120KB 本地脚本）；设置页新增「液态玻璃折射效果」开关（liquidGlass，默认关闭）；开启后设置面板/控制条/右侧辅助卡片由库真实折射背后画面；减少动态效果或无 WebGL2 时保持原 glass.css 外观；折射激活时原 CSS 材质退场避免叠加。证据：npm test 190 项全部通过（含默认关闭断言、CSP 本地脚本断言、降级销毁断言、CSS 覆盖断言、构建产物断言）。
- [x] 构建集成：build.py 新增 esbuild 打包步骤（safari16 目标，与 scene-3d 同模式）；CFBundleVersion 32→33。证据：`--no-install` 构建成功，产物 client/hud/liquid-glass.js 已生成并入库。
- 未验收：真机视觉验收待用户确认——开启开关后三类玻璃表面的折射效果、文字可读性、开关关闭后的回退、性能与发热（长开聊天页观察）。

## 产品定名沐言（MuYan）· SC-20261109-015

范围：应用更名（中文名沐言、包名 MuYan），不影响内部标识与用户数据。

- [x] 产品与身份更名：CFBundleName=MuYan、CFBundleDisplayName=沐言；内置助理名字与唤醒词默认 MOSS→沐言（贾维斯→MOSS→沐言迁移链，自定义名不动）；窗口/菜单/横幅/听写浮条/桌面宠物/权限指引/设置页全部用户可见文案同步；HUD 品牌标识改沐言。证据：npm test 185 项全部通过（含迁移链与自定义名保护断言、夹具标题断言同步更新）；`grep` 确认 index.html 与 Swift 用户可见字符串无 MOSS 残留。
- [x] 安装链路适配：构建产物 dist/MuYan.app，安装到 ~/Applications/MuYan.app；运行守卫同时覆盖新名与旧名 MOSS.app（任一在运行即拒装）；安装成功后自动移除未运行的旧版 MOSS.app（在运行则提示手动清理）。证据：[安装设置测试](test/install-settings.test.mjs) 双模式守卫与清理标记断言；实际构建安装后 OLD_APP_REMOVED 与 APP_READY 输出核对，签名校验通过。
- [x] 内部标识保持不变：bundle ID（local.codex-weixin.client）、可执行名、LaunchAgent 标签、状态目录、runtime 引擎均未改，用户配置与权限数据保留。证据：build.py/install.py 源码核对，客户端控制与 rust-host 一致性测试不受影响全部通过。
- 未验收：build 32 真机验收（新名应用启动、菜单栏/横幅/听写浮条显示沐言、唤醒词沐言实测、麦克风与输入监授权限读回、旧 MOSS.app 已移除）待用户确认；提示：ad-hoc 签名随构建变化，若输入监控权限失效需在系统设置重新添加 MuYan。

## Rust 宿主引擎 · 阶段一（2026-11-09 用户批准立项）

目标：用 Rust 替换 node 宿主层，降低安装体积（当前 node_modules 104MB）与常驻内存（node 宿主约 46MB）；Swift 壳与全部原生功能（唤醒对话、聊天、声音、项目选择、加密数据、Codex 交接、语音提醒、听写、横幅）不重写、不改变行为；用户配置与真实数据不重置。灰度共存：`runtime-engine` 开关默认 `node`，rust 宿主全对齐前不切换。微信 bot（早已停用）不在移植范围；若用户未来要恢复微信显示另立范围。

- [x] P0 工具链与只读状态对齐（SC-20261109-013）：rustup stable 工具链安装；`rust-host` 工程实现 `moss-host status` 只读快照，与 node 版 client-control 逐字段对齐（delivery/serviceRunning/watching/bound/ready/paused/sent/pending/uncertain/remoteEnabled/remoteProject/remoteThreadId/remoteStatus/latest），输出字节级一致。证据：[rust-host 测试](test/rust-host.test.mjs) 同沙箱下两个二进制 stdout 字符串全等 + `cargo test` 单元测试；`npm test` 全量通过。工具链 cargo 1.99.1 安装完成。
- [x] P1 控制命令对齐（SC-20261109-014，build 32）：`moss-host start/stop` 与 node 版逐调用对齐（Disabled 跳过、已注册跳过、bootstrap/bootout 失败吞掉、start/stop 同样输出快照、stop 硬编码 launchctl 与 node 一致）；build.py 编译 Rust 宿主（cargo 缺失跳过不阻塞、失败中止）但二进制不入包、不接线，默认引擎仍 node。证据：cargo test 13 项通过；[rust-host 测试](test/rust-host.test.mjs) start 场景双二进制 stdout 与 launchctl 调用日志字节级一致；npm test 185 项通过；build.py 两分支实测（有 cargo 出 RUST_HOST_READY、无 cargo 警告跳过）且 --no-install 构建签名通过。
- [x] P2 宿主 stdio 协议最小子集：tasks/configure/listen 转发与现有 JSON 行协议对齐；Swift 端新增 `runtime-engine` 开关（默认 node，兼容旧配置）。证据：rust-host.test.mjs serve 协议六事件断言 + 开关/白名单源码断言，npm test 205 项全过，npm run build:mac:check 通过（Rust release + Swift 编译）（operatelog SC-20261110-011）；以 rust 引擎真机运行留 P4 灰度。
- [ ] P3 宿主能力逐模块对齐：聊天、本地 ASR、听写、语音提醒、加密金库读取；每模块独立测试与真机验收后才允许在开关下启用。SC-20261111-001/002/003 仅为初版实现与有限自动验证，不代表完整对齐或模块验收完成。SC-20261111-004 修正实际状态路径与金库安全边界；SC-20261111-005 补聊天请求归属与取消屏障；SC-20261111-006 补播放归属与听写未实现时的明确拒绝；SC-20261111-007 接入完成提醒轮询与系统声音协议，细项如下。
- [ ] P4 灰度切换与回滚演练：默认仍 node，用户显式试开 rust 并验证回滚；全部真机验收记录后才讨论默认值变更。
- [ ] P5 清理：确认无回退需求后移除 node_modules 分发。前置条件：P4 完成且用户明确确认。

### P3 当前分项与验收缺口（SC-20261111-004/005/006/007）

页面与样式冻结，功能优先；默认引擎仍为 `node`，不替换当前已安装应用，不自动迁移早期 Rust 错位存储。

- [ ] 数据路径与密钥安全：使用 `(CODEX_WEIXIN_STATE_DIR || HOME/.codex-weixin-notifier)/assistant`，与 Node AssistantService 一致；已有密文缺密钥时拒绝启动，排他原子发布密钥、先验证描述符再读取，异常以协议 error 退出。自动测试见 [金库边界](rust-host/tests/vault_safety.rs) 和 [真实服务路径沙箱互读](test/rust-state.test.mjs)；用户真实数据切换与回滚仍未验收，故不勾选。
- [ ] 会话完整对齐：双向沙箱互操作覆盖 Node 写→Rust 请求上下文→Rust 写→重开→Node 读；启动逐行认证已有密文，损坏库/错密钥不被当作空会话。历史分页/搜索、最新优先预算、模型输入重复问题、运行中读库错误处理仍待补齐；旧明文表/文件要求先由 Node 迁移。早期 Rust 在状态根目录写出的文件不移动、不合并、不删除，必要时另行备份后人工迁移。
- [ ] 聊天与取消协议：SC-20261111-005 在 stdin 收到 text 时同步取得请求归属，以同一锁保护配置、失效与回复提交；cancel→立即重入、clear/sleep/configure 在途抑制、完整响应体后的再次校验、旧成功/失败/超时不得释放新 busy、stopAudio 与清空成功后空 history 已有 [生命周期沙箱测试](test/rust-chat-lifecycle.test.mjs) 和 [并发归属单元测试](rust-host/src/chat.rs)。这是逻辑取消，不会立即中断阻塞 HTTP 连接；旧连接仍等响应或超时，连续取消下的资源上限尚待补齐。缺 Key 记录、输入校验、history/targets、configure 默认合并、HTTP 重定向/真正网络取消仍待独立批次；真机打断和系统声音停止未验收，不以模拟事件代替。
- [ ] 播放与听写边界：SC-20261111-006 为 Rust speak 添加 playbackId，以同一 Session 锁维护独立播放占用；只接受当前编号的 playbackEnded，重复/过期/无编号回调不改新聊天或播放状态。Swift 按播放对象核验回调、在排队至结束间阻止听写，停止/失败释放对应资源；无编号 Node 协议保持兼容。自动证据：[Rust 生命周期沙箱](test/rust-chat-lifecycle.test.mjs)、[原生播放归属](test/playback-native.test.mjs)、[听写控制器夹具](test/fixtures/dictation-controller.swift)。Rust 听写未实现，prepare/chunk/finish 只返回带请求 ID 的 dictationError，不返回 Ready、不录音；这不是完整听写互斥或 ASR 已完成。真实系统声音/Fish 回调、麦克风恢复与快捷键互斥仍未验收；提醒监听由 SC-20261111-007 接入，实际提醒/听写共存仍待后续 ASR 与真机验收。
- [ ] 完成提醒：SC-20261111-007 复用现有 events 单消费者目录，启动历史不重播、轮询观察为关闭时跳过并删除、按 ID 去重、批内最新及等待中替换、聊天/播放占用时等待、持续忙碌超过 120 秒提示放弃；关闭开关立即清空待播项。仅显式 codexVoiceReminder=true 时播报，独立于 speak，发送既有 codexReminder 横幅事件及带唯一 playbackId 的系统声音，不记入聊天、不调用模型/Codex/微信、不改目标。安全边界：不跟随 events/事件文件符号链接，不阻塞 FIFO，单文件限 64 KiB，不递归删除目录。证据：[提醒沙箱](test/rust-reminder.test.mjs)、[120 秒逻辑时钟与队列单测](rust-host/src/reminder.rs)。生产周期为 1 秒，等待上限未做真人 120 秒验收；Fish 仍明确降级，Rust ASR/听写未实现，无录音回合可验收互斥；真实 Codex 事件→Rust 声音/横幅、真实忙时打断与重启未验收，不能套用 Node 的既有验收结论。枚举/本地读取仍在 Session 锁内，超大目录与长运行 seen 集合资源上限待压测；同一账号恶意进程隔离、多宿主同时消费与微信恢复不在本批保证范围。
- [ ] Fish 合成：SC-20261111-008 对齐 Node speak 协议（端点/请求体/45 秒超时/20 MiB 上限/精确降级文案），合成与降级占用同一播放 gate，取消/打断使在途结果静默丢弃，完成提醒等待 Fish 播报后播报；缺 Key 不请求并诚实降级。证据：[Fish 沙箱](test/rust-fish.test.mjs)、[base64/默认值/归属单测](rust-host/src/fish.rs)。真实 Fish 音频播放、付费接口与网络超时未验收，传输级取消未实现，不勾选。
- [ ] 剩余模块：本地 ASR/听写方案确认及提醒共存验收；任务读取、项目/目标与 Codex 派发按依赖补齐；各模块分别测试、构建及真机验收。
- [ ] 分发许可：补录 rusqlite/libsqlite3-sys/SQLite 声明；完整依赖许可证随产物分发核对尚未完成，cargo 缓存不等于 app 已携带许可。

解除条件：修复上列协议缺口、相关测试与完整回归/原生构建通过，再由用户显式选择 Rust，在备份保护下完成 P4 往返与回滚；本轮沙箱自动测试不替代真机验收。

## 实施接口与执行约定

采用 writing-plans 的任务拆分方式，在本会话按服务 → 原生组件 → 接线 → 回归/真机推进；复用当前 checkout，不额外创建 worktree。每批独立 commit/push，原应用继续使用旧运行副本直到验证后安装。

Node 独立服务接口为 `DictationService({emit, asr, getSettings, getKeys, isBlocked, prepareASR, fetchRequest})`：`begin(id)` 准备，`append({id,index,audio})` 按序输入不超过 18 秒的 PCM，`finish({id,count})` 完成本轮，`cancel(id)` 使旧结果失效。通过 `active` 协调资源。

宿主新增消息 `dictationPrepare`、`dictationChunk`、`dictationFinish`、`dictationCancel`；返回 `dictationReady`、`dictationState`、`dictationResult`、`dictationError` 和 `dictationNotice`，全部携带请求 ID。旧消息类型保留。

新设置为 `dictationEnabled=false`、`dictationHotkey=right-option`、`dictationPolish=false`，与现有 autoListen/polishEnabled 分开。设置校验只接受 right-option/f8/f9；不会因启用听写而自动开启付费润色。

每批验证命令：`node --test test/dictation.test.mjs`（服务）、原生纯状态与音频分段夹具、`npm test`（全量）；涉及 Swift 或桥接时再运行 `npm run build:mac:check`。UI 验证使用临时文档与输入框，所有系统 UI 操作通过电脑操作工具，禁止用自动化输入向真实业务聊天发送测试文字。

## MOSS 改版 · 2026-11-02

用户已批准实施，详见 [MOSS 设计](docs/superpowers/specs/2026-11-02-moss-design.md)。本节取代旧默认全屏入口的界面要求；旧听写未完成的真实权限/人声验收仍有效。

执行方式：按已有 subagent-driven-development 工作流逐模块实现，复用当前功能分支，根协调者提交推送；不重新请求已批准方案。顺序：计划 → 状态与执行路由 → 玻璃工作台 → 桌面宠物与名称 → 构建/安装。

- [x] M1 归档确认设计、边界与测试计划；同步规则对新界面范围的口径。证据：SC-20261102-001 日志、设计链接/隐私检查及 121 项回归通过。
- [x] M2 新增 src/codex-task-status.mjs，只读 SQLite/JSONL 汇总主聊天状态；test/codex-task-status.test.mjs 覆盖运行/结束/异常/未知/子代理排除、部分行与读取失败；host 新增 tasks 协议，禁止写 Codex 数据。证据：[MOSS 验证](docs/verification/2026-11-02-moss.md)，状态夹具和真实只读来源核对通过。
- [x] M3 固定当前目标与明确语音执行表达式，复用上下文投递；测试普通聊天不执行、缺少目标不自动跟随、明确执行只投递一次、听写不投递。证据：[MOSS 验证](docs/verification/2026-11-02-moss.md)，路由模拟/原听写回归通过；真人语音留在 M8。
- [x] M4 改造 client/hud 的任务/聊天/设置布局及玻璃 CSS；保留原桥接 ID 和设置，新增任务纯文本渲染，覆盖导航/聊天/权限设置及无脚本注入测试。证据：[MOSS 验证](docs/verification/2026-11-02-moss.md)，原生安装后三页实际窗口和自动化检查通过。
- [ ] M5 AppKit 桌面宠物及轻量聊天入口，默认关闭可启用，不抢焦点、状态共源；原生夹具覆盖关闭、更新、轻量聊天/展开行为。
- [x] M6 当前产品名/默认名迁移 MOSS，保留自定义值、bundle ID、数据路径；测试旧默认迁移、自定义保持、版本一致。证据：[MOSS 验证](docs/verification/2026-11-02-moss.md)，测试与安装前后偏好/密钥核对通过。
- [ ] M7 全量 npm test、scene/native build、签名与架构核对；更新文档日志，各批 commit/push 并核对远端 CI。
- [ ] M8 备份安装、真实任务状态与玻璃界面/宠物检查；真实语音/权限/微信送达单独登记，缺少证据不勾选完成。

每个模块先补相关失败测试，再实现并复核；实际验收证据写入 operatelog 与专用 verification 文档，不仅凭代码完成勾选。


MOSS 当前交付状态（SC-20261102-003）：代码已实现、135 项检查通过、构建签名通过、应用已安装；轻量聊天菜单/键盘、展开、名称迁移、配置保持和真实只读任务变化已核对。M5/M8 的桌面鼠标/多屏体验、真实语音与微信端到端保留未完成，原因与解除条件见验证记录。原界面已替换，旧场景独立预览保留，未继续增加功能范围。


## 聊天首页与玻璃材质调整 · SC-20261102-004

用户要求首页以聊天为主、玻璃质感更明显。只改导航初始页、聊天顶部任务入口和材质层，不增加功能范围或更换后端。

- [x] 默认聊天与菜单顺序、顶部任务入口完成；专项检查覆盖首次聊天可见、任务状态/离线更新和切换。证据：[MOSS 材质验收](docs/verification/2026-11-02-moss.md)，专项测试与安装后窗口切换通过。
- [x] 玻璃侧栏、聊天输入框、卡片有透明/模糊/高光/阴影层次，减少透明度系统偏好有不透明回退；实际原生窗口核对正文可读性。证据：[MOSS 材质验收](docs/verification/2026-11-02-moss.md)，原生 behindWindow 和实际截图已核对，不替代用户审美反馈。
- [ ] 135 项完整回归、原生构建/签名通过，备份安装 0.8.1/build19；记录实际验收并 commit/push，核对 CI。


## 页面与操作体验修正 · SC-20261102-005

范围依据用户“页面样式和功能再处理”：保留已有功能边界，修正聊天、历史、任务列表与发送反馈，不增加后端模块。

- [x] 聊天气泡/输入与发送操作清晰，历史搜索可展开/关闭并回到最近；旧记录阅读不被新回复拉走。证据：[交互验证](docs/verification/2026-11-02-moss.md)，实际窗口及模拟滚动/历史回归通过。
- [x] 草稿在拒绝、超时及缺少目标时保持，接收记录后仅清空未继续编辑的原稿，不自动重试，拦截重复点击；新增模拟回归覆盖。证据：[交互验证](docs/verification/2026-11-02-moss.md)，明确使用模拟接收/错误而非真实远端投递。
- [x] 任务支持项目/标题搜索、状态筛选和空结果，轮询内容未变时不重建卡片；实际窗口核对。证据：[交互验证](docs/verification/2026-11-02-moss.md)，实际搜索/运行中筛选及卡片复用测试通过。
- [ ] 完整测试、原生构建/签名与安装核对，保留原设置和数据，记录证据后提交推送并核对远端。


## 助理形象与语音字幕主界面 · SC-20261102-006

用户再次明确：主要是 MOSS 聊天，恢复中间形象、下方语音和字幕，玻璃风格保留；任务与其他能力为旁边小卡片，不再采用工作台结构。此口径取代 M1/M4 的导航布局，已有功能边界保持。

- [x] 移除工作台侧栏和常驻聊天列表，中心形象/真实字幕/语音与文字输入优先。证据：[单页助理验证](docs/verification/2026-11-02-moss.md)，原生安装后截图和回归通过。
- [x] 侧面任务、Codex、听写/微信/宠物卡片共享原状态，任务详情/记录/设置按需展开并可关闭。证据：[单页助理验证](docs/verification/2026-11-02-moss.md)，事件回归及实际详情关闭通过。
- [ ] 更新导航/字幕/卡片回归，完整测试及构建通过，备份安装后核对实际窗口，再 commit/push。


## 右 Ctrl 听写、面板与滚动条 · SC-20261102-007

用户已明确：右 Ctrl 用于全局听写，MOSS 聊天继续通过名字唤醒；不增加新的聊天热键模式。

- [x] 右 Ctrl 预设贯通设置/校验/原生匹配，覆盖左右区分、单按松开、组合键、旧预设兼容；保留原监听偏好。证据：[右 Ctrl 验证](docs/verification/2026-11-02-moss.md)，模拟夹具通过，实际设置保存读回；物理录音留在待授权项。
- [x] 统一任务/记录/设置的遮罩、居中面板、固定头部/关闭、Esc 和焦点循环，关闭不误取消对话。证据：[面板验证](docs/verification/2026-11-02-moss.md)，面板回归与真实截图/Esc 返回通过。
- [x] 应用内 WebKit 与原生轻量聊天滚动条一致、轻量且不改系统设置；构建安装后核对。证据：[滚动条验证](docs/verification/2026-11-02-moss.md)，原生构建与设置页实际滚动区域核对。
- [ ] 完整回归、构建/签名、日志与提交推送，权限与实际人声单独记录。

SC-20261102-008 补充证据：[Ctrl 鼠标组合验证](docs/verification/2026-11-02-moss.md)。Ctrl＋点击/滚轮不触发的原生夹具和 144 项全量检查通过，最终修正已安装；实际录音仍保持未验收，等待授权和开启。


## 听写可见反馈与权限引导 · SC-20261102-009

范围：复用独立听写，不增加新识别服务或改变名字唤醒聊天。三权限竖排，授权绿、未允许红；录音浮条真实电平、时长、结束/取消；缺少应用可定位当前安装手动添加。

- [x] 权限行独立红/绿与文字、回到应用刷新，输入监控缺项提供系统添加和当前应用定位。证据：[听写权限验证](docs/verification/2026-11-02-moss.md)，DOM 检查与真实截图、输入监控由红转绿和 Finder 选中当前应用通过。
- [x] 安全查看浮条不录音、不启用、不申请权限；录音使用原控制器真实电平与结束动作。证据：[浮条验证](docs/verification/2026-11-02-moss.md)，原生夹具通过，用户明确确认看到“等待授权·未录音”浮窗；实际人声独立列下项。
- [x] 145 项完整检查、原生构建、签名/arm64/版本核对、备份安装及配置保留。证据：[构建安装验证](docs/verification/2026-11-02-moss.md)，实际0.9.2/build23核对通过，未改后台提醒配置。
- [ ] 真实右 Ctrl 录音/人声波形、结束、识别写入、焦点变化与旧唤醒恢复。原因：辅助功能仍未允许；解除条件为用户正常授予权限后完成普通文本框受控口述，不自动发送。
- [ ] 提交推送并核对远端 CI。本批提交以日志 Change-ID 关联；远端结果独立报告，不预先记录成功。


## 系统开关已开启但权限未生效 · SC-20261102-010

- [x] 只读核对当前安装、运行进程、系统授权和签名要求，确认辅助功能旧签名不匹配；当前安装重开后仍未允许，排除仅当前进程缓存的解释。证据：[权限恢复说明](docs/troubleshooting/macos-permissions.md)，现场只读条目与 `codesign` 要求验证；输入监控要求匹配，辅助功能要求不匹配。
- [x] 用户通过系统正常移除旧 MOSS 项、重新添加当前安装并开启；实际读回三项允许、全局按键就绪，两个系统授权的代码要求均匹配当前安装。证据：[权限恢复说明](docs/troubleshooting/macos-permissions.md)，用户操作回复与现场原生状态核对通过。
- [x] 当前安装右 Ctrl 开始/结束、浮条显示和口述识别写入普通输入框。证据：[权限恢复说明](docs/troubleshooting/macos-permissions.md)，用户完成受控口述并明确反馈“浮条出现，文字也写入了”。
- [ ] 焦点变化保护、不同应用兼容及旧名字唤醒恢复的扩展真机回归仍待验证；不以本次普通输入框成功替代。

本批不改应用二进制或重新签名，保持0.9.2/build23身份，避免重授权期间再次失配。补充排查说明并扩展文档检查，诊断证据及后续状态按实际记录。

SC-20261102-010 的实际读回与用户口述反馈补充了 SC-20261102-009 待授权项：当前安装权限及基本听写已恢复；旧阶段的焦点/跨应用/唤醒扩展项仍未全部完成。


## 全局听写小胶囊与直接显示 · SC-20261102-011

用户指定 SpeakMore 风格小浮条，并再次明确只调整全局语音输入，对话语音不改。右 Ctrl（及已支持的其他听写键）触发后直接显示；首页对话、名字唤醒和聊天按钮保持原行为。

- [x] 紧凑胶囊：主体208×44、含顶部提示总208×78，左取消/橙色真实电平/右完成；只有安全复制回退展开文字。证据：[小胶囊验证](docs/verification/2026-11-02-moss.md)，原生夹具/组件渲染通过，安装后用户确认右 Ctrl直接弹出小浮条。
- [x] 先显示准备状态并刷新窗口，再读输入框和准备模型；就绪自动切波形，不依赖预览按钮。证据：[直接显示验证](docs/verification/2026-11-02-moss.md)，控制器回归覆盖显示早于AX捕获，用户在重授权后确认直接弹出。
- [x] 完整145项回归、0.9.3/build24构建/arm64/签名、备份安装和偏好保持。证据：[构建安装验证](docs/verification/2026-11-02-moss.md)，真实当前安装与备份字节核对、最终夹具检查通过；提交以本批Change-ID关联。
- [ ] 新版本完成/取消点击与识别文字的扩展回归。用户已正常重授权并确认右 Ctrl直接显示、主界面显示快捷键已就绪；本批尚无新的完成/取消及识别写入反馈，不套用上一版本口述验收。


## 选定方案3的全局听写玻璃浮窗 · SC-20261102-012

用户已从三张概念图明确选择第3张。只替换DictationPanel外观，不改MOSS对话语音、名字唤醒或全局按键/识别/粘贴流程；继续右Ctrl直接显示。

- [x] 浅色双行232×68：状态、计时、SF取消、蓝绿色波形与完成按钮的布局和外观。证据：[方案3真机反馈](docs/verification/2026-11-02-moss.md)，原生夹具/同尺度对照通过，用户对0.9.4明确反馈“新外观和直接弹出正常”。
- [x] 同一个生产组件导出视觉证据、记录首轮差异和修正结果，design-qa.md完成。证据：[设计核对](design-qa.md)，同尺度图像与原生夹具通过，文档检查包含设计资产链接与隐私扫描。
- [x] 完整145项测试、0.9.4/build25原生构建/签名/arm64核对、备份安装与配置保持。证据：[本批验证](docs/verification/2026-11-02-moss.md)，测试/构建及当前安装读回通过；提交以本批Change-ID关联。
- [x] 本版实际系统授权与右Ctrl直接显示。证据：[方案3真机反馈](docs/verification/2026-11-02-moss.md)，用户确认已授权且新外观/直接弹出正常，当前安装0.9.4/build25与主界面“快捷键已就绪”只读核对通过。
- [ ] 新版完成/取消点击、识别写入、复制回退和跨应用/焦点保护的扩展现场验收。现有原生回归通过，本次反馈仅覆盖授权、外观和直接显示，不据此补全其他操作。


SC-20261102-013仅补录用户实际反馈，未重新构建或替换0.9.4/build25应用包；本轮外观及直接弹出验收完成，扩展项保留真实边界。


## 设置玻璃下拉与滚动时显示滚动条 · SC-20261102-014

用户要求设置下拉样式与当前项目统一、滚动条仅滚动时出现。范围为设置中的语音服务/语音模型/听写键三个选单，以及WebKit各滚动区；复用原设置字段、change与显式保存流程，不改语音或任务后端。

- [x] 三个选单使用玻璃触发器和浮层，当前项/活动项/禁用项明确，菜单在视口边缘定位，方向键/Enter/Esc/Tab与焦点恢复正确。证据：[控件验证](docs/verification/2026-11-02-moss.md)，新增5项专项检查及真实客户端展开/Esc通过；独立预览键盘选择与原值联动通过。
- [x] 原生select保留，脚本加载后才增强；选择不自动保存，不连接新服务，配置事件后同步新当前值。证据：[控件验证](docs/verification/2026-11-02-moss.md)，原设置回归及延迟同步/纯文本/无重复change检查通过，安装后偏好内容核对相同。
- [x] 滚动时激活细圆角滑块，停止800ms后隐藏，稳定占位不跳动；各区域独立，菜单不被无关滚动打断。证据：[滚动验证](docs/verification/2026-11-02-moss.md)，独立页面实际滚动active/idle及计算样式、客户端静止隐藏截图和计时夹具通过。
- [x] 150项完整回归、0.9.5/build26构建/arm64/签名、备份安装和配置保留核对。证据：[构建验证](docs/verification/2026-11-02-moss.md)，全部本机检查及安装版本通过；提交以本批Change-ID关联。
- [ ] 新签名下的三项语音权限与真实语音回归，当前读回未允许，待用户正常重授权；解除条件是当前安装授权生效并按需实测。样式验收不冒充语音验收。


SC-20261115-003：[设备描述符路径诊断](docs/verification/2026-11-15-devnull-descriptor-probe.md)在自建 Node 进程采样中定位到循环关闭/open 路径，Python 直接 /dev/null open 复现 23.723s，普通 fd 对照明显更短；保存显式手动探针，不替换原测试/产品 stdio。根因仍未定位；初次原完整回归 740 pass/4 fail；加入本批测试后749项743 pass/5 fail/1 cancelled，SC021 整批未验收，下一步获取可归责的设备延迟证据，不改设备/权限/停未知进程。


SC-20261115-004 环境阻塞检查点：同一Python进程中 /dev/null 独立open再次15.503/22.517秒，而dup与/dev/fd原描述符操作亚毫秒；[独立打开对照证据](docs/verification/2026-11-15-devnull-descriptor-probe.md#sc-20261115-004-独立打开与已有描述符对照环境阻塞检查点)。目标复测18项13 pass/5 fail，不能归责未知进程或改设备/stdio。暂停继续堆叠诊断代码；解除条件是在设备操作正常的环境复核完整回归，或维护者经同意定位并恢复环境。重启/停未知进程不自动执行，重启也不是已验证修复。SC021整批与T0/T1状态不变。

SC004 最终完整回归750项747 pass/3 fail，控制start/stop仍超时，相关文档/诊断33/33；历史Rust状态与service本次通过不算修复。保留环境阻塞结论，不推进新功能验收。


SC-20261115-005 只读资源检查：8核环境load约571，/dev/null本轮open/close 863.45/6387.724ms，/dev/zero 0.049/0.002ms；top/ps无法在工具时限完成，未取得进程归责证据。[环境证据](docs/verification/2026-11-15-devnull-descriptor-probe.md#sc-20261115-005-只读资源环境检查未归责)。不终止进程、不重启、不改权限或设备；暂停项目内诊断，待正常环境复核原完整回归。

SC005 最终完整回归751项747 pass/4 fail；文档检查24/24。环境恢复前暂停重复诊断，不能把单次退出码0同时携带ETIMEDOUT判作通过。下一步由用户/执行环境维护者决定是否安排环境维护，正常后再复核原测试；不自动重启或停进程。


SC-20261115-006 独立安全修正：静态审查发现旧 Node/Rust stop CLI 绕过测试注入，临时 HOME 无法隔离 gui/UID 域。已统一命令注入并严格检查两次倒序 bootout、两次状态 print；bootout 失败仍继续。专项 Node/隔离7/7、Rust控制6/6、宿主对照8/8、首次完整755/755、最终完整756/756、build:mac:check通过。SC005环境暂停是历史检查点，本批安全修正后的全绿解除本轮回归失败阻塞，不推断设备或历史超时根因已修复；SC021/T0/T1/G1～G6均不据此验收。


SC-20261205-003验证追加：相关54/54、Rust73/73、mac构建及最终debug4.31s/两轮WebView合成通过，首轮恢复DOM断言失败已针对修正；初次完整1612中1610通过/1失败/1取消（178522.205958ms/1），两个失败文件独立7/7不能替代全量，原因未定，二次确认运行中。本批暂不记整项验收；详见正文证据，完整范围不变。


2026-12-05 01:04:29 +08:00 最终全量确认：默认并发npm test 1612/1612、155260.664417ms/exit0，0fail/cancelled/skipped/todo（/private/tmp/moss-r115-full-confirm.log/.exit）。没有产品代码/测试修改，仅追加真实日志；首次全量两个失败仍保留、根因未证明，二次通过不构成长稳验收。本批代码/相关/Rust/mac/debug/实际合成WebView和完整回归已取得成功结果，完整新版仍未交付，T1未整体验收。提交前最终文档检查与普通push/独立remote另据实际输出，不预填成功。

构造失败所有权检查点（SC-20261205-004）：数据库初始化/服务context或迁移失败后，由尚未返回的构造器负责一次清理；聚合保留清理失败并使隔离adapter close拒绝，不误报成功、不重试。相关59/59，构建/WebView/完整回归最终结果见[构造清理证据](docs/verification/2026-12-05-construction-cleanup.md)。T1未整体验收；T0–T4/B1–B8范围不缩减，生产语音/Codex/迁移/签名发行与Windows真机缺口不因该修复消失。

缺钥历史保护检查点（SC-20261205-005）：LocalVault新增固定历史DB与SQLite残留的缺钥预检，已加密/未知/损坏库不再生成替代钥匙，已知明文schema仍兼容迁移。相关76/76；恢复原临时key读回已验证，不是生产迁移/备份恢复或同账户并发安全验收。剩余完整范围不变，详见[缺钥保护证据](docs/verification/2026-12-05-missing-history-key.md)。

缺钥备份保护（SC-20261205-006）：固定legacy密文/临时密文及backups元数据预检，1024总项/16嵌套层，不跟链接、不读内容；超限/异常保守拒绝，目录清理失败聚合传播。相关100/100，仍非生产备份恢复/并发锁验收，完整范围与未交付状态不变；见[备份缺钥证据](docs/verification/2026-12-05-backup-key-preflight.md)。

显式取消归属（SC-20261205-007）：adapter显式取消预留Promise/立即观察失败，业务入口及request终态等到取消与原工作结算；close复用未结束取消，失败保留并拒绝关闭结果。相关68/68，真实服务cancel仍同步，非全资源drain/真实语音验收；完整范围不变。见[显式取消证据](docs/verification/2026-12-05-explicit-cancel-drain.md)。
