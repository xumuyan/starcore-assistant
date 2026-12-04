# SC-20261204-043 异步恢复清理与实际收尾

北京时间2026-12-04 15:34:36 +08:00记录。第78轮从b419b2b9e86017dc089245ec71a93d6c905c0350开始，跟踪干净，原.local/未读未动；根规则/计划/日志已读，desktop/test/docs未发现嵌套规则。初始进程快照未见相关构建/探针/git-remote，不声称全系统无孤儿。

## 既有成果不重复

直接核对第77轮/private/tmp/moss-r77-related2.log/exit（165/165）、full.log/exit（1380/1380）、build.log/exit（4.24s）、webview.log/exit（两轮start/service/ping/stop、源不变、PASS），退出码均0；无需重复旧成功操作。用户6组审计/goal_verdict拒绝为历史提供记录，不伪造新调用。第74轮11失败1取消、第76轮3超时仍保留。补推旧提交已启动，实际结果另记，不预先声称同步。

## 问题与实现

第77轮将fsync异步化，但finally仍递归rmSync清理，父事件循环在清理I/O结束前会阻塞。其remove测试注入也不等待Promise：新增pending清理测试在旧实现实际失败（true !== false、exit1，moss-r78-repro.log/exit），不将这一模块注入缺陷说成原同步生产调用会提前完成。

本批仅把默认清理改为node:fs/promises.rm，并在原finally逐个await remove实际settlement。不改复制/认证/同步/rename发布顺序，不新增扫描、重试或删除策略；默认maxRetries为0。只删除自有staging与未发布目标，绝不删除源或已发布副本。每条清理独立尝试一次；同步throw或异步reject都不覆盖原始认证/取消错误，也不替换已发布编号。清理失败保留残留，不自动修复权限。

operation与根租约继续覆盖整个恢复Promise；清理尚未settle即使收到取消也不能提前完成、切换服务authority或释放操作槽。发布后的取消不是回滚；发布前取消等待worker退出、清理实际完成后才拒绝。清理结束返回不等于真实网络/音频drain。

## 测试与边界

真实hot-journal夹具；pending异步清理分别覆盖成功发布、认证失败、提前取消；受控阻塞期间事件循环可推进而结果未settle，staging仍存在，取消不提前释放；解除后正常删除或异步拒绝留下残留，检查源字节不变/原始错误身份/发布副本完整认证。既有同步清理错误和WAL/六阶段同步检查保留。专项29/29、4464.668666ms、exit0。

这不是硬取消或磁盘I/O时限，libuv线程池可能等待；mkdtemp/rename/privateNode等仍同步，不声称恢复全部无阻塞。删除完成不承诺目录删除断电持久性；SIGKILL残留、保留策略、F_FULLFSYNC、任意崩溃修复及恶意同账户竞态未解决。不是第74/76轮超时共同根因诊断。原3秒IPC/500msstop/4秒DOM/20秒native/30秒WebView/10秒worker/15秒最大行与默认并发不变。

sidecar改变后新debug嵌入/WebView与完整回归另记；没有原生源码更改，复用既有Rust69/mac非安装构建，不重复。合成隔离检查不替代慢磁盘、断电、物理交互或业务验收。

## 完整目标不缩小

历史稳定性及保留/断电恢复、20全文422审查SDK版权NOTICE/MPL持久源码分发、最终来源签名公证更新信任release、真实配置加密历史迁移备份回滚生产单消费者、B1–B8唤醒听写/Beam/默认受限浏览器/Codex原聊天微信/付款手机实收、完整桌面矩阵、macOS安装回滚和Windows构建封装真机均未整体验收。T1未整体验收，完整新版未交付、未安装，release关闭。源码提交/推送不是产品安装或分发验收。

### 第78轮实际结果

北京时间2026-12-04 15:37:19 +08:00记录。新debug嵌入5.99s/exit0；两轮实际WKWebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0；文档140/140、423.375292ms/exit0。完整默认并发npm test 1384/1384、56383.123208ms、exit0，无失败取消跳过。最大行setup0/populate20/authenticate2076/over-limit6174/corrupt-over-limit6308/complete6469ms，worker online60/receipt3998/exit4030ms；不是历史超时原因证明。保留原预算和并发，不重试刷PASS。

此前两提交6915d63/b419b2b补推普通push成功8213c70..b419b2b、exit0，git ls-remote精确b419b2b9e86017dc089245ec71a93d6c905c0350，旧同步阻碍已解除（moss-r78-push-existing.log/exit、remote-existing.txt）。本批提交之后的推送/精确核对另报，不预先写通过。

证据/private/tmp/moss-r78-repro.log/exit（旧实现失败）、related.log/exit、build.log/exit、docs.log/exit、webview.log/exit、full.log/exit。仅本地原始日志，不提交载荷。受控检查通过不等于真实磁盘阻塞/断电/物理交互/业务验收，第74/76轮失败保留。T1未整体验收，完整新版未交付、未安装，release关闭；全部迁移/许可分发/签名/业务/macOSWindows交付门槛不缩减。
