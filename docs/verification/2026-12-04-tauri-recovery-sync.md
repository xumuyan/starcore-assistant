# SC-20261204-041 恢复发布同步边界

北京时间2026-12-04 13:43:48 +08:00记录。第76轮起点8213c70082324718319b488379186df63906a525，跟踪干净，原.local/未读未动，无相关构建/探针/git-remote残留。读取规则计划日志，无嵌套规则。第75轮push.exit0与remote-final.txt精确8213c70已核对，不重复推送；用户5/5独立审计及goal_verdict拒绝仅作为提供记录，不伪造本轮调用。

## 缺口和实现

原recoverSession在worker实际退出、完整认证之后直接rename并返回新编号，没有显式fsync复制数据库/密钥与发布目录。本批增加仅隔离恢复路径的POSIX同步，不改变普通写入、源数据或生产应用：

1. supervisor确认worker已退出且SQLite关闭后，对复制出的conversations.sqlite与master.key逐个O_RDONLY|O_NOFOLLOW打开、fsync、关闭。
2. fsync复制assistant目录；检查取消；创建新service目录并rename assistant。
3. rename后立即从清理集合移除已发布目录，依次fsync目标service目录、源stage/id目录、隔离root，成功才返回编号。
4. 原finally仍仅清理自有stage和未发布空目标，不自动重试/扫描/删除源或发布结果。文件描述符关闭一次；fsync失败不被close失败覆盖，单独close失败会报错。

sync/remove仅模块测试注入，不向renderer/wire开放函数或路径。发布前失败或取消不发布，保留源并清理自有副本；发布后同步失败报告失败但保留副本，原请求不会promote该副本，用户以后可显式查询并重新完整认证。失败不是回滚，取消不是完成。晚取消不回滚已发布副本。

## 边界

这不是macOS F_FULLFSYNC、断电持久性、任意崩溃修复、不可变快照、恶意同账户TOCTOU防护或全产品保留策略。没有对清理删除再做持久化承诺，SIGKILL可遗留stage/未完整同步的service；无自动修复。同步系统I/O可能阻塞父线程，不能被JS AbortSignal硬抢占；10秒worker supervisor预算不包含随后父线程fsync，未添加虚假总时限。原3秒IPC/500ms停止/4秒DOM/20秒native/30秒WebView/10秒worker/15秒最大行及默认并发不变；持锁与operation槽仍等实际settlement。旧平台/不同文件系统的目录fsync支持未验收；不支持时失败关闭，不降级忽略。未声称修复第74轮超时根因。

## 测试与实际检查

真实私有文件和目录fsync、最终分量符号链接拒绝；受控fd失败注入确认close一次及错误优先级。真实hot-journal恢复记录六步路径顺序并实际fsync，验证新库与原字节不变；六个阶段逐项失败断言只有rename后留下已发布副本且仍可完整认证；发布前/后取消边界。原WAL复制认证测试仍运行。

专项23/23、7656.664667ms、exit0（/private/tmp/moss-r76-related.log/exit）。sidecar变化后重新嵌入debug13.23s、exit0（build.log/exit）；本批无原生源码更改，复用既有Rust69/mac非安装成功，不重复构建旧代码。新WebView与完整回归另记，未提前填写通过。未经物理输入/视觉/业务或断电故障验收。

## 完整目标不缩小

历史恢复/子进程/WAL/playback/ENOENT/ACK稳定性、完整保留/fsync断电验证、20许可全文及422审查/SDK版权NOTICE/MPL持久源码分发、最终来源签名公证更新信任release、真实迁移回滚生产单消费者、真人语音听写B1–B8/Codex原聊天微信默认Beam受限浏览器语音、桌面矩阵及真实付款手机实收、macOS安装回滚和Windows构建封装真机仍未整体验收。T1未整体验收，完整新版未交付、未安装，release关闭。第74轮11失败1取消与历史失败保留，不靠重复成功测试宣称根因闭环。

### 第76轮最终实际结果

北京时间2026-12-04 13:53:58 +08:00记录。新debug两轮实际WKWebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS、exit0；文档138/138、2881.93ms、exit0。只是合成隔离检查，不是物理输入或断电验收。

完整默认并发npm test：1376项，1373通过、0断言失败、3超时取消，221807.744791ms、exit1，未通过。三项为request-session explicit restoration原3秒（3017.819166ms）、restore-worker最大行原15秒（15056.516625ms）、damaged/truncated/mismatched WAL原5秒（5088.049916ms）。最大行setup0/populate47/authenticate8359ms，worker online617/exit6501ms，未见receipt/complete；closed诊断wall6706ms。子线程退出相对时间不是整项耗时，closed也不代表业务完成。新增同步测试在完整回归通过，不抵消这三项取消。开头一段时间仅启动日志，检查到实际子进程仍运行，未重启/杀无关进程；等原测试最终exit1才记录。最终快照未见cargo/rustc/探针/git-remote，不声称所有系统进程清理证明。

未调大预算、降低并发或重跑刷PASS；未证明共同根因是调度、I/O、父线程同步或新增fsync。原第74轮11失败1取消及历史故障继续保留。本批有受控检查但完整回归未通过，未整体验收；解除条件是保留现有认证/预算/并发定位修复并通过完整回归及实际断电/业务/平台验收。开发提交及普通推送另核对，不能当成产品交付。完整新版未交付、未安装，release关闭。

证据/private/tmp/moss-r76-webview.log/exit、docs.log/exit、full.log/exit；原始日志仅本地保留，不提交夹具载荷。旧成功Rust/mac非安装与第75轮推送核对复用。
