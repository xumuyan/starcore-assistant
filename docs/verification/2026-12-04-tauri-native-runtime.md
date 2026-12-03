# SC-20261204-010 原生包内运行时选择

## 起点与实现

起点ae4383e39d0997fb1207679eabd64a6a53971e41，跟踪干净仅原.local/，已读规则计划日志无嵌套规则。核实audit1225/1225、70477.765291ms；本轮首次远端20秒ETIMEDOUT，未重复推送旧提交。

新增runtime.rs：只有debug启用，原MOSS_T1_NODE外部路径保留；新增MOSS_T1_BUNDLED=1且必须不含外部变量，空值/其他值/双变量冲突均拒绝，不回退PATH。macOS ARM64从current_exe固定.app/Contents/MacOS布局选择node，检查包内目录不是链接；Node/完整LICENSE与离线工具相同固定SHA256，O_NOFOLLOW|O_NONBLOCK|O_CLOEXEC打开、普通非空/最大128MiB与1MiB、Node可执行位、64KiB栈块流式读取、截短增长/摘要拒绝。每次启动重验，无缓存。复用已有sha2=0.10.9，无新下载库。

sidecar_start仍settings授权及release拒绝；runtime选择和读取在spawn_blocking内、Bridge启动前。恢复自检使用同一选择器，在创建临时root前验证，拒绝不留新root。IPC3秒/stop500ms/DOM4秒/WebView30秒/fixture3秒原样。

这是debug内容完整性路径，**不验证启动时整包签名、Info.plist身份或manifest**，依赖封装阶段核对；不构成release信任链，包外祖先目录/恶意同账户验证后替换仍未防护，阻塞I/O非硬截止。新模式默认关闭，不自动服务/网络/读生产数据，不恢复取消面板。

## 失败、测量与修正

- 初始Rust61/61、5.03s；相关21/21、654.512417ms。
- 首次当前构建包/private/tmp/moss-runtime-package-Mk4hsp自检失败，/tmp/moss-r42-bundled-webview.log记录start后FAIL/status1；进程检查无probe残留，不盲重跑。
- 新增仅测试可选MOSS_RUNTIME_PIN_TEST测真实固定Node文件全量hash，/tmp/moss-r42-hash-observe.log10917ms；超过原4秒控件等待，是本轮延迟阻碍证据，不解释历史native→JS间歇故障。
- 仅[profile.dev.package.sha2] opt-level=3优化SHA压缩，debug assertions/校验字节/原期限不变。不跳过hash或改控制等待。变化后同测量548ms，/tmp/moss-r42-hash-observe2.log；非正式性能/功耗基准。
- 变化后Rust62/62、5.05s，包括显式选择/无回退、hash/tamper/权限/链接/FIFO非阻塞/布局单测。可选测量未设变量时返回，不把全套中的这项计为真实候选再测。
- 原生相关要求的Mac检查首次漏设RUSTUP_TOOLCHAIN，/tmp/moss-r42-mac.log missing manifest stable导致101失败；保留日志，按已有1.100.0进程级覆盖后/tmp/moss-r42-mac2.log APP_BUILT通过，只dist不安装，无工具链重装或全局修改。

## 新成品实际验收

变化后新构建封装/private/tmp/moss-runtime-package-uqFIVW，日志/tmp/moss-r42-build2.log。旧失败包保留不替换证据。

/tmp/moss-r42-bundled-webview2.log：环境删除MOSS_T1_NODE，仅MOSS_T1_BUNDLED=1，实际新包两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS，status0/no signal；运行前后成品固定hash/签名不变。包内原生自动选择已实际执行，不再依赖绝对Node环境路径。仅隔离debug链路，无真实语音/物理/安装验收。

/tmp/moss-r42-native-reject.log：成品临时副本分别双变量冲突、LICENSE修改、node末级链接、node坏字节，均实际主程序启动阶段非零退出、无T1_WEBVIEW_STEP；无新自检root，源hash不变，拥有的副本删除。此类测试是拒绝路径，不是成功GUI会话重复。

## 完整目标

T1未整体验收、完整新版未交付、未安装。release仍bundled runtime not available，产品签名公证/完整依赖许可/启动时信任策略、旧配置加密历史迁移回滚生产单消费者、后台稳定功耗异常I/O退出残留历史ENOENT恢复/WAL/播放、真实聊天唤醒连续ASR播报恢复监听右Ctrl听写写入复制Esc焦点权限互斥、历史设置既有项目Codex原聊天交接微信默认Beam受限浏览器语音、参考动效托盘穿透多DPI/Spaces睡眠、付款页面手机实收焦点macOS正式授权安装回滚Windows构建打包真机全部保留。完整回归另记，先前失败不因后续PASS抹去。

- 文档合并检查首次失败：生产环境变量静态断言误包含新增cfg(test)测量变量MOSS_RUNTIME_PIN_TEST；修正扫描限定生产段，不改运行时行为，失败日志/tmp/moss-r42-docs.log保留。

- 最终回归：完整/tmp/moss-r42-full.log1228/1228通过、0失败/取消/跳过、67211.63625ms；相关含文档127/127、973.857084ms。最大行authenticate3137/complete11638ms、worker online117/receipt7926/exit7952ms，sqlite50012/1083ms、crypto250000/1610ms、yield906/3206ms；不代表历史间歇问题根因已修复。
