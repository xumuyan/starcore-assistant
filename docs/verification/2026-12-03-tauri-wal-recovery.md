# SC-20261203-015 WAL 副本恢复与严格日志验证

## 实现范围

沿用显式recover(id)、离线、非当前隔离编号、native租约/业务槽/原事件ACK、等待worker实际exit。新增支持数据库+key+WAL，允许同时存在安全SHM；仍拒绝journal/WAL混合和额外文件。所有源文件先验证owner/mode/canonical/single-link/size并前后检查stat，源数据库/key/WAL/SHM不写入、不删除。SHM是索引/锁缓存，不复制，在私有副本上由SQLite重建。不是同OS用户恶意竞争防护，来源必须无外部writer。

新增逐帧WAL校验，使用固定一个page+24字节缓冲而非整文件载入；64 MiB文件上限、512..65536二次幂页长、格式3007000、双端序magic/header校验和、帧盐值及累计校验和、完整帧尾部、正页编号/页数所代表数据库不超64 MiB、至少一个commit。完整但未提交的尾帧允许；截断/损坏/空WAL、旧salt尾帧等保守拒绝，不承诺覆盖所有SQLite可自行容忍的文件。校验源副本数据库header为SQLite format 3、WAL读写版本2及相同页长，避免SQLite静默忽略WAL。该校验不是WAL与数据库密码学绑定，最终依赖原key/AAD/完整schema与全行认证，不能抵御同key/相同schema的恶意旧库组合。

只在副本打开SQLite，trusted_schema=OFF，FULL checkpoint要求busy=0且log/checkpointed精确等于已验证最后commit帧数，随后TRUNCATE要求零残留，再切换DELETE模式、integrity_check(1)、原完整只读schema/AES-GCM认证。这防止有效WAL被忽略却把旧库误报成功。新编号发布、候选晋升与取消非回滚语义不变。主线程原10秒监控覆盖worker整个复制/校验/checkpoint/认证，系统I/O终止不保证即时；worker内部预算不替代该总期限。没有fsync原子发布或崩溃临时目录清理承诺。

上轮独立审计指出CJS import.meta警告仍存在，本轮承认并纠正：仅在sidecar的CJS打包定义import.meta.url为undefined，固定worker源码仍嵌入，源码测试模块URL不变；禁止worker/sidecar任意esbuild warning，保留node-only依赖和100000字节总eval预算。不是通过关闭日志隐藏警告，实际打包无该warning。

## 实际证据

- 真实独立Node进程WAL模式禁自动checkpoint，提交合成加密记录，随后cache_size=1写出大量未提交页，对自身SIGKILL。恢复副本含基库及WAL已提交记录、不含未提交无效密文，最终仅数据库/key；原四文件逐字节不变。无SHM来源也恢复成功。
- header/page/salt/checksum/truncation/empty/version七种损坏均拒绝，不发布，不改源。混合journal、unsafe SHM、SHM链接拒绝；取消等待实际worker退出后清理自有stage。
- 合成双端序checksum均通过；无commit、超大页编号、数据库DELETE模式/页长不匹配拒绝。
- 实际打包子进程分别运行DELETE和WAL崩溃来源，recover→storage新ID→history→ACK→EOF/exit [0,null]，原文件不变。WAL已提交加密新增记录的证据来自上述真实worker测试；打包测试验证已提交metadata及基库消息。
- 第一组相关30/30；wire/WAL追加覆盖后19/19。最终相关/full/Rust/WebView结果见operatelog。所有测试只用合成隔离数据，不读真实聊天密钥或联系服务商。
- 初次脚本因const变量重赋值在写入recovery-copy后失败；先查diff确认副作用，仅补执行未执行的其余编辑，未重复复制或恢复真实数据。
- 首次当前构建1m17s通过；随后加强header/精确checkpoint断言导致源码变化，必须重建后才验收，不以旧制品通过代替最终实现。

## 未完成

成功恢复的WebView按钮/物理路径、全部WAL崩溃形态/异常I/O/大文件性能矩阵未验收；损坏或部分尾帧仍安全拒绝，源保留供未来显式恢复/导出。保留策略/崩溃残留清理/超限导出、旧设置和加密历史迁移回滚生产单消费者、真实聊天唤醒连续语音ASR播报右Ctrl听写插入复制、项目/Codex原聊天交接微信/默认Beam完成弹框/默认关闭HTTP/HTTPS浏览器语音、参考动效焦点穿透多屏DPI睡眠性能生命周期、付款页面触发手机实收焦点保持、可信运行时macOS正式分发授权安装回滚Windows构建打包真机均待完成。不恢复已批准移除面板，不缩减完整目标。

T1未整体验收、完整新版未交付、未安装。原.local/、权限配置真实数据不改，历史FAIL/TIMEOUT不撤销。本轮首次远端只读查询25秒超时，不重复上轮已确认成功推送；本批提交推送另报告。

## 最终检查结果

最终相关138/138（/tmp/moss-r16-final-related.log）、完整npm test1103/1103（full.log），零失败取消跳过；Rust50/50及T1_SIDECAR_TRANSPORT_PASS（rust.log），5.42s。加强header/精确checkpoint后的最终Tauri构建7.12s（final-build.log）通过，无打包warning。本批无原生源码改动，未重复Mac构建，不以旧成功代替新验收。

实际WebView（/tmp/moss-r16-webview.log）首轮start/service/ping后TIMEOUT，status1，T1_WEBVIEW_CHECK_FAILED，未重试；原30秒runner/20秒native期限不变，不能从粗粒度ping标记断定具体恢复步骤。后续成功ps未见本任务残留（after-webview.txt/final-processes.txt）。本批UI未验收，旧通过证据不能覆盖本次失败。
