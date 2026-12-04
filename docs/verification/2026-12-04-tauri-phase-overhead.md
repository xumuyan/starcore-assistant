# SC-20261204-025 测试诊断分配与恢复失败核对

北京时间2026-12-04 08:13:59 +08:00。起点d5249a63fbc676415cf2232e2a3954836dbd4732，跟踪文件干净，仅原.local/；已读AGENTS/PLAN/operatelog，无嵌套规则，初始进程/源码镜像检查未发现相关残留。本轮先核对中断/失败，未重复成功构建、许可收集或旧提交推送。

## 上轮实际失败保留

/tmp/moss-r56-audit-summary.json与audit-full.log确认完整默认并发1286/1287，1失败、无取消/跳过；50,000行用例14337.224167ms，supervisor触发restore validation deadline exceeded，worker实际10018ms退出。8005ms采样ELU active7867/idle0；CPU user697/system37ms；sqlite37989/1237、crypto189895/1637、yield741/3146。这些wall与ELU含阻塞/失调度，不能视为CPU，更不能单凭它们断定历史根因。上轮实现1287通过与独立审计失败并存，不用新PASS覆盖旧失败。

上轮已核对材料763引用/21缺项/complete:false与既有debug哈希；远端GitHub API确认d5249a6。复用这些证据，本轮不重复材料镜像挂载、离线构建、安装或旧提交推送。

## 有界合成配对检查

/tmp/moss-r57-compare.mjs只建立随机临时私有根与50,000条合成加密记录，无真实数据/凭据/网络。每对顺序运行生产launchRestoreWorker及诊断launchPhaseWorker，经相同superviseRestore保持10秒和实际exit所有权；每次结束assert threadId=-1、数据库和master.key逐字不变，然后清理拥有的根。不是新增基准套件、无硬性能断言、未施加并发负载；前后两对各自新建合成库，不能当同一时刻同一数据/系统负载的严格性能试验。

修改前/tmp/moss-r57-before.json：生产1239.767083ms、诊断1445.170958ms；sqlite50012/234、crypto250000/328、yield782/466，均成功。修改后/tmp/moss-r57-after.json：生产1404.337375ms、诊断1476.623834ms；sqlite50012/262、crypto250000/338、yield783/465，均成功。差值205.4→72.3ms只是此次观察，绝对诊断耗时未下降，不能声称已证明速度提升、降低RSS/功耗或解决并发超时。

## 改动及边界

只修改test-helpers诊断路径，生产恢复实现/协议、原测试行数、认证、默认并发、10秒supervisor、15秒最大行用例和资源限制未改。

原诊断每行对新cipher实例的setAAD/setAuthTag/update/final创建四个包装函数，50,000行约200,000包装；每个同步SQLite/crypto操作还通过begin创建一次end闭包。新增measure(kind,method,receiver,args)，同步调用用try/finally直接累计，保留原this、参数对象、返回值和抛出对象；异步yield仍使用begin/end去重，固定输出格式不变。

新增test-helpers/restore-phase-crypto.mjs，仅在显式测试worker中为crypto.createDecipheriv和Decipheriv.prototype四方法安装共享包装，避免给每个实例加自有方法。保留属性描述符，返回可重复调用restore，部分安装失败还原已替换方法。不缓存key/args/results/cipher；计数仍包括抛错调用，无采样跳过；固定原产品entry、workerData/env/execArgv/resourceLimits、stdout/stderr有界过滤保持。修改限测试worker自己的内建对象，不改变生产运行时。

计时仍有开销、可能改变调度；一次调用开始即计数，异常在finally累计，进程终止可能丢失最终计数。measure只用于同步函数，异步yield单独测到settlement。shared wrapper仍分配rest参数数组；没有全局零分配、零复制或secure-erasure声明。

## 测试

/tmp/moss-r57-related.log：27/27，3900.904542ms。真实GCM成功和错误tag都逐次计入、10调用完整、两个cipher共享方法且没有自有方法；原描述符/函数完全还原、重复restore幂等、部分不支持安装失败还原；同步this/参数/return/throw对象身份保持；原129行成功与尾行错误仍crypto645；原最大行/50,001拒绝/源字节保持/父线程响应/超时实际退出/测试scope drain与观察器测试保持。

未改原生应用源，未运行新Rust/WebView/Swift构建或GUI验收。完整回归结果另记。

## 完整目标仍未验收

这是诊断开销改动，不能视为生产恢复超时修复。需继续查默认并发和长期运行下真实生产worker行为，历史WAL/播放configured/ENOENT/IPC ACK问题保留。所有原安全预算/无重试/不放宽断言保持。

21许可全文及NDK/Apple SDK/NOTICE/Unicode/MPL源码可得性与全部许可选项、持久收件方分发；完整前端npm/SDK/build-script到正式产物对应；release发布者签名公证更新信任；旧配置加密历史迁移回滚/生产单消费者/异常I/O与长期后台功耗；真实唤醒连续ASR/聊天播报监听恢复、右Ctrl写入复制Esc焦点权限、B1–B8与原Codex/微信工作流/default Beam/受限浏览器语音；视觉托盘多DPI穿透Spaces睡眠/付款触发手机实收；macOS正式安装回滚/Windows构建打包与真机仍未完成。release关闭，T1未整体验收，完整新版未交付、未安装。

完整默认并发回归1290/1290、123262.089875ms、exit0、无失败/取消/跳过（/tmp/moss-r57-full.log/exit）。该次启动时新增文档用例尚未写入，因此另外执行最终文档121/121、2413.118958ms（/tmp/moss-r57-docs.log），不把两者冒充同一次1291项完整执行。最大行14804.705959ms，worker receipt9744/exit9778ms，sqlite50012/1280、crypto250000/1843、yield927/4242；接近原期限，诊断优化未消除稳定性风险，r56失败不撤销。git diff --check通过。
