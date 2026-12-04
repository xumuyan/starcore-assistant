# SC-20261204-042 异步恢复同步与实际收尾

北京时间2026-12-04 15:26:29 +08:00记录。第77轮起点6915d63f1efa14da11ed270625aceea156d0655e；跟踪干净，原.local/未读未动。读取根规则、计划、日志，desktop/test/docs无嵌套规则。进程快照未见git-remote/cargo/rustc/探针，不代表全系统无孤儿。

## 已有证据与中断副作用

用户附带8213c70的5/5验收为历史记录，不是本轮调用。上一轮已提交6915d63，其完整1376项1373通过3超时取消仍保留；本轮/private/tmp/moss-r76*原日志已不可用，不能宣称重新独立核查原始结果。没有重跑成功构建以补造历史证据。第76轮推送连接重置为会话记录；本轮重新普通push实际低速25秒失败exit128，记录moss-r77-push-existing.log/exit。不冒充线上同步或goal_verdict登记。

## 修改及问题边界

第76轮在父线程调用同步fsync，会在系统调用返回前阻塞事件循环。本批使用node:fs/promises.open、FileHandle.sync/close，逐步await实际收尾；O_RDONLY|O_NOFOLLOW不变。打开失败无句柄关闭；sync错误优先于close错误，单独close失败仍拒绝。注入仅模块测试，不向IPC开放路径/函数。

恢复副本六步同步顺序不变；三个发布前步骤之间检查取消。取消不抢先返回或移除仍有I/O的路径；异步操作槽/租约由原operation promise持续持有。rename后不检查取消来撤销发布，三个父目录同步继续等待；失败保留发布副本但不切换服务authority。源文件不变，只有自有staging/未发布目标可清理。

异步fsync不是硬取消：libuv线程池或系统I/O可能等待，关闭也必须实际settle。mkdtemp/rename/清理及其他同步元数据仍可阻塞；不宣称整个恢复无阻塞或解决三个历史超时。普通POSIX fsync不是F_FULLFSYNC或断电持久保证，未验证任意崩溃/残留修复、恶意同账户竞态、旧平台/Windows目录同步。10秒worker预算仍不覆盖后续fsync，不添加假硬期限。3秒IPC/500msstop/4秒DOM/20秒native/30秒WebView/15秒最大行及默认并发不变。

## 测试

新增受控pending sync及pending close各阶段事件循环可推进而结果未settle；真实私有文件/目录异步同步、末级符号链接拒绝。恢复在第1或第4步悬挂期间取消，检查staging仍在、未提前完成，释放后分别清理或保留发布；发布副本再完整认证。六步异步拒绝逐项验证源字节不变及发布前后语义。既有journal/WAL范围保留。受控等待不等于真实慢磁盘或断电测试。

最初专项26/26、1366.773167ms、exit0；六步失败改为异步拒绝后专项和新嵌入/WebView/完整回归另记。本批没有原生源码变化，复用此前Rust69与mac非安装构建，不重复；sidecar改变才需新debug嵌入。

## 全目标仍保留

历史第74轮11失败1取消及第76轮3超时、保留策略/fsync断电恢复、20全文422审查SDK版权NOTICE/MPL持久源码分发、最终来源签名公证更新信任release、真实配置加密历史迁移回滚生产单消费者、语音听写B1–B8/Codex原聊天微信默认Beam受限浏览器、桌面交互付款手机实收/macOS安装回滚Windows构建封装真机均未整体验收。T1未整体验收，完整新版未交付、未安装，release关闭；不以异步I/O局部修改替代全目标。

### 第77轮完成的检查（非完整产品验收）

北京时间2026-12-04 15:29:20 +08:00记录。六步改成异步拒绝后的专项+文档165/165、1679.209583ms、exit0；新debug嵌入4.24s/exit0；两轮实际WKWebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0。非物理输入/慢磁盘/断电或真实业务验收。

本次新代码完整默认并发npm test 1380/1380、46966.686625ms、exit0，无失败取消跳过；最大行setup1/populate15/authenticate1059/over-limit3399/corrupt-over-limit3529/complete3650ms，worker online34/receipt2185/exit2200ms。未重试刷PASS、未调大期限、未降低并发。此通过不能证明第74/76轮超时由同步fsync导致，尤其最大行认证不经过本批恢复fsync；历史失败仍未闭环。新功能/构建/受控测试不等于全目标完成。

本地证据/private/tmp/moss-r77-related.log/exit、related2.log/exit、build.log/exit、webview.log/exit、full.log/exit，原始载荷日志不提交。本批无生产安装和真实数据使用。提交后普通push及远端精确核对另报；T1未整体验收，完整新版未交付、未安装，release关闭。
