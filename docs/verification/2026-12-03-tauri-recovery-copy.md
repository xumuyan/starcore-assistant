# SC-20261203-014 显式回滚日志副本恢复

## 边界与实现

新增默认不执行的recover(id)，仅接受service-[A-Za-z0-9]{6}隔离编号。Node要求联网关闭、来源不是当前打开会话；Rust严格类型、前端单飞/原事件ACK、设置页显式按钮接入。没有扫描、latest猜测、旧产品目录或任意路径入口。原restore保持遇到journal拒绝，不暗中修复。

主线程在现有native根租约/请求槽内创建0700 recovery-* staging，固定嵌入worker仅允许来源assistant目录恰有conversations.sqlite、conversations.sqlite-journal、master.key。检查canonical/uid/0700目录/0600单链接普通文件、32字节key、数据库及journal各最多64 MiB；拒绝WAL/SHM/额外文件/链接/权限异常。COPYFILE_EXCL复制三文件到独占staging；源文件stat身份/大小/纳秒mtime/ctime前后复核（不是恶意同OS用户防护或跨进程快照）。外部写入者不在支持范围，调用方必须持native租约并排除来源写入。

SQLite只打开副本，trusted_schema=OFF，执行integrity_check(1)触发热日志回滚并验证结构完整性；成功关闭后仅副本可移除冷日志。随后原精确schema、所有行AES-GCM认证、5万/256KiB/累计64MiB及协作预算全部执行。worker受原主线程10秒监督，收到实际exit后才继续。成功副本的assistant目录rename到新service-*；源库/密钥/journal从不写入或删除。之后通过原restore验证与candidate晋升，返回storage新编号；网络保持关闭。

取消请求terminate但仍等实际exit，staging清理在exit之后；业务槽/租约不提前释放。副本发布或权威切换之后的取消不是回滚，可能留下有效新副本；失败前旧权威仍可用，用户可重新查询当前编号。进程直接崩溃可能留下recovery-*或已发布副本；无自动清理/目录扫描。没有fsync持久性事务承诺，也不是WAL恢复、备份保留策略或旧生产迁移。

## 实际验证

- 真实独立Node子进程：DELETE journal模式、cache_size=1、BEGIN IMMEDIATE，大量未提交页面写出后对自身SIGKILL；确认确实留下conversations.sqlite-journal。原restore拒绝该库；新recover在副本恢复仅已提交的合成历史，未提交的无效密文不进入结果；再次完整认证通过。原库/key/journal逐字节不变。
- 拒绝WAL、unsafe mode、链接、错误key；无发布副本、原文件不变。预取消不创建staging，活动取消在worker实际退出后只清理自有staging。
- 真实request-session覆盖offline/current-ID限制、异步poll/exact ACK、历史读取、取消期间拒绝重叠、cancelled完成/旧权威保持/源文件不变。
- 打包后的实际子进程也执行热日志恢复→新storage ID→原已提交历史→ACK→EOF，实际exit [0,null]，源文件字节不变。
- controller新增recover显式ID/单飞/dispose测试，Rust恢复类型与额外字段拒绝断言。UI提示副本保留/非回滚/WAL不支持/异常残留；不改变普通控件和键盘样式。
- 当前Tauri debug构建1m06s通过；实际WKWebView两轮PASS，无重试，新增按钮→Rust→Node在故意不存在的候选上失败并重新查询确认旧权威不变，同时保留原第二轮restore/history步骤。该WebView检查不是热日志成功恢复按钮验收，真实热日志成功证据来自上述打包进程；无物理输入/视觉验收。
- 相关53/53通过。首次Rust检查外层90秒命令中断、日志为空，不能算通过；中断后成功ps未见任务进程，再以runner原180秒内部预算执行，50/50及T1_SIDECAR_TRANSPORT_PASS。原3秒IPC/500ms stop/4秒页面/20秒native/30秒WebView期限不变。
- npm run build:mac:check成功，RUST_HOST_READY/APP_BUILT；这是dist构建，未安装。最终完整回归/文档检查结果见operatelog。

## 完整目标与远端

先只读查询确认远端7e349b1，普通补推上轮95e5082c8bad1ef91595e4d00942cb9a11d7f610，独立ls-remote精确核对95e5082；未重复已确认成功操作。当前批次推送结果另行报告。

完整新版未交付、未安装，T1未整体验收。保留历史FAIL/TIMEOUT；系统I/O即时终止、服务构造和历史同步边界、崩溃残留清理、WAL恢复/超限导出、旧配置加密历史迁移回滚/生产单消费者、真实服务商聊天、唤醒连续语音ASR播报右Ctrl听写插入复制、项目/Codex原聊天交接/微信/默认Beam完成弹框、默认关闭且仅HTTP/HTTPS浏览器语音、参考动效焦点穿透多屏DPI睡眠性能及完整生命周期、可信运行时macOS正式分发授权安装回滚Windows构建打包真机均待完成。不恢复已批准移除面板，不修改真实权限配置运行数据或原.local/。
