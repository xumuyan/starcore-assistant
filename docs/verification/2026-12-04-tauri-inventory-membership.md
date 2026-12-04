# SC-20261204-040 清单精确成员分类

北京时间2026-12-04 12:58:30 +08:00记录。第75轮起点cfd3029a7c2dd8189efe4f6433073eaef9efa652已提交，跟踪干净，原.local/未读未动，读取规则/计划/日志，无嵌套规则。原第74轮完整日志1361项1349通过11失败1取消、185085.406625ms、exit1与push128已复核；用户提供的独立4/4及goal_verdict拒绝是用户验收记录，本轮未重新调用或伪造审计ID。既有成功Rust69/69、147专项、debug/WebView/mac构建不重复作为相同代码检查。

## 可复现问题及修正

清单布局用files.join(',')作为普通对象键，存在两类真实错误：逗号是合法文件名字符，单个conversations.sqlite,master.key可与两个真实文件同键；constructor/toString/__proto__/hasOwnProperty可命中继承属性，返回不在固定layout枚举中的对象/函数，导致后续整个清单投影验证失败。没有读取密钥、SQLite或聊天，分类误报不等于绕过原restore/recover逐行认证；不能将此问题当作第74轮超时共同根因。

改为四个固定数组与长度、每个文件名逐项相等比较，不依赖分隔符、普通对象属性或任意名称映射。四种原布局及privateNode检查均保持；未知组合仍unsupported，权限/链接检查失败仍unavailable，不修复、不删除文件，不自动启动、选择latest或恢复。租约、实际settlement、取消/ACK、候选64/根256/子8限制、全部IPC与恢复期限保持。不是原子快照、认证或恶意同账户TOCTOU防御。

新增真实文件系统测试构造四种合法布局及所有相邻文件名合并分区、四种继承属性名，共22个候选，逐个检查分类及全部源文件集合/内容不变。旧实现先实际失败（repro.log/exit1），未跳过旧失败。修正后新增bundle测试证明两个坏布局只标unsupported、不阻塞另一真实数据库候选，事件经过原drain/ACK，子进程退出0。

## 验证

专项29/29、4456.768292ms、exit0（/private/tmp/moss-r75-related.log/exit）。生产sidecar已改变，重新嵌入debug成功6.23s/exit0（build.log/exit），不是重复旧构建。本批未改原生源码，因此复用既有Rust69及非安装mac构建；新WKWebView和完整默认并发回归另记，不提前填写通过。

原第74轮回归失败继续保留，不增加超时、不串行化测试、不为刷PASS重复运行；新完整回归仅针对本批代码及测试变化。未安装/替换生产应用，未读取真实聊天或凭据、未重新生成私有许可包。

## 剩余完整目标

历史恢复/子进程/WAL/playback/ENOENT/ACK稳定性、保留/fsync、20许可全文及422审查/SDK版权NOTICE/MPL持久源码分发、最终来源签名公证更新信任release、真实数据迁移回滚生产单消费者、真人语音听写B1–B8/Codex原聊天微信默认Beam受限浏览器语音、桌面矩阵及真实付款手机实收、macOS安装回滚和Windows构建封装真机均未整体验收。T1未整体验收，完整新版未交付、未安装，release关闭；开发提交/线上发布不等于产品交付。

### 第75轮最终验证记录

北京时间2026-12-04 13:10:44 +08:00记录。新debug嵌入后两轮WKWebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS、exit0；仍为合成隔离UI，非物理输入/视觉/业务验收。完整默认并发npm test 1365/1365、79405.518625ms、exit0；最大行10198.931625ms，complete10196/closed2ms，worker receipt6385/exit6413、250000crypto。本轮没有mac构建并行运行，但一次通过及时间差不证明上轮失败根因，不消除第74轮11失败1取消与更早稳定性失败。未添加重试、放宽期限或降低并发。文档137/137、614.442833ms及git diff --check通过。未重跑成功Rust/mac或重制私有源码包。最终进程检查未见cargo/rustc/探针/git-remote，不代表所有系统进程清理证明。

旧提交补推低速25秒超时exit128，GitHub API实际远端仍dedafee530f923f3387acdd7f6c110cdce3b34ef（remote-before.json）；不能把本地cfd3029及本批写成线上已同步。本批提交后普通push及精确核对另报。原始测试日志保留本机，不提交载荷。证据/private/tmp/moss-r75-webview.log/exit、full.log/exit、docs.log/exit、push-existing.log/exit、remote-before.json。

本批精确成员分类修正及受控检查通过；历史超时根因未解决，完整业务/分发/平台仍未验收。完整新版未交付、未安装，release关闭。
