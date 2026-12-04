# SC-20261204-039 隔离候选清单请求与选择接线

北京时间2026-12-04 12:33:14 +08:00记录。第73轮起点dedafee530f923f3387acdd7f6c110cdce3b34ef，跟踪干净/原.local/未读未动，无相关残留；已读规则计划日志，无嵌套规则。第72轮独立141/141、2660.487959ms及原完整1353/1353/exit0已核实复用，不重复成功构建/包生成。实时ls-remote精确匹配dedafee，037/038线上同步已确认；保留之前push128历史，不改写为首次成功。

## 本批接线

Node请求新增无参数inventory，root由已有隔离native所有者指定，不接受renderer路径、limit或scan函数。注入inventory仅模块测试，wire严格拒绝未知字段；默认启动不扫描，必须打开隔离通信与会话后手动查询，联网开启时后端和按钮均拒绝。原active槽覆盖异步扫描，cancel/close/overflow传播AbortSignal；取消不是完成，close等实际Promise settlement，阻塞I/O无硬期限保证，native进程退出才释放根租约。

输出唯一inventory事件，显式投影最多64个按ID升序且无重复的{id,layout,authenticated:false}，整体authenticated:false。layout只能database/journal/wal/unsupported/unavailable；JS和Rust分别校验，未知字段/混合事件/认证true/过量/非法ID拒绝。不读密钥、SQLite或聊天，额外内部字段不跨边界。源目录过滤补精确14字符条件，避免JS正则$允许末尾换行导致不透明ID不一致；未扩大普通restore支持范围。

Rust带类型Inventory请求/Event字段与排他校验；原session/request/revision/sequence及单事件32KiB/整帧64KiB/队列限制不变。清单重复poll返回原事件，必须精确ACK才允许下一请求；失败不是空清单。只读清单不是认证、迁移、快照或权限令牌，选择后仍走原完整restore/recover边界，历史15秒/10秒预算不变。

React侧卡片显式查询和原生select，默认空选择、不选latest；未支持/不可检查项禁选，仅选择填入原编号，不自动触发恢复。清单有未查询/查询中/未完成提示；刷新先清旧结果，取消/失败/通信错误不展示为空成功。DOM清单revision与原事件revision均提交后才ACK；commit不是绘制/读屏/用户阅读。新查询保留单IPC、排队cancel/ACK和原关闭流程。原手填、恢复/日志副本、历史/聊天/网络功能保留；没有恢复旧工作台导航。

## 验证与限制

初Node专项25/25、832.244666ms；协议/控制器/真实bundled子进程44/44、4635.73875ms。覆盖显式启用、路径拒绝、额外字段投影、重复poll/一次ACK、预取消与在途取消、close等待真实settlement、迟到压制、联网拒绝、错误不伪装空清单、认证/顺序/重复/上限守卫、真实bundle退出0。随后精确ID换行边界、Rust/WebView、完整回归结果另记，不提前宣称成功。

真实WKWebView自检扩展：手动DOM查询等待新清单revision及控件恢复，要求当前ID/合成Wal123/Jrn123均存在且标未认证、初始无选择；DOM选择只改原输入不改变完成request或当前authority。仍保留两轮原恢复/历史/网络配置/文本/取消/重发及源不变断言；原30秒WebView/4秒DOM/3秒IPC/500msstop均未增加。只是自有DOM合成选择，不是物理键盘/VoiceOver/实际视觉验收。新sidecar/native/frontend需重新debug重嵌入，旧构建不能代替。

本批不安装/替换生产，不读取真实聊天、.local/或凭据。无保留删除/fsync/任意崩溃修复，清单不是同账户恶意TOCTOU防御；本批不关闭第67/68轮恢复超时/WAL/playback configured/ENOENT/ACK历史问题。20许可全文/422审查、SDK版权NOTICE/MPL持久源码分发、最终来源签名公证更新信任release、真实迁移回滚生产单消费者/语音听写B1–B8原Codex微信默认Beam受限浏览器语音/桌面矩阵真实付款手机实收/macOS安装回滚/Windows构建封装真机完整目标未完成。T1未整体验收，完整新版未交付、未安装，release关闭。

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
