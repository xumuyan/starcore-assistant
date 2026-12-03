# SC-20261204-002 WAL测试取消与目录排空

## 起点与未通过记录

第35轮起点67d999e23f4b5531f6d1aa6a272fc53715619488，跟踪干净仅原.local/。读取AGENTS、PLAN、operatelog，查无适用嵌套规则。只读远端成功，仍6ff1b99979b07692abef380741506cf2c6cd625b，确认上轮001未上线，而不是未查副作用就重复推送。

核实/tmp/moss-r34-audit-full.log：1132通过/52失败/2取消，83861.64175ms。52项选中了缺manifest的stable工具链；/tmp/moss-r34-audit-rust-env.log仅指定既有RUSTUP_TOOLCHAIN后的54/54、22875.663083ms，不是完整回归通过。最大行15秒取消/worker exit9042ms无receipt，与损坏WAL5010.1505ms触发原5秒取消分别保留，不能归入工具链。原执行1185通过/1取消及历史10秒监督失败也不撤销。

## 本批修复（测试所有权，不是产品超时修复）

原WAL fixture注册t.after直接rmSync(root)，recoverSession没有接入t.signal，超时后可能删除仍由恢复worker访问的目录。该缺口由源码确定，不证明历史失败实际发生过同时删除或它就是超时根因。

使用现有createRestoreTestScope(t.signal,cleanup)。所有WAL recoverSession仅从scope.run调用；显式取消测试以AbortSignal.any合并测试取消和局部取消；after等待scope.close，直到superviseRestore的真实exit、recoverSession自身清理完成后才删除root。保留原3秒SIGKILL写入夹具和5秒WAL测试期限、默认并发、全部损坏/截断/空/版本/页/salt/checksum/混合文件/DELETE模式断言。每次拒绝断言后检查t.signal，避免把测试取消当成预期损坏拒绝继续下一轮写入。

恢复后的服务start/history/close也保留在scope中，作用域取消调用adapter.close，finally等待真实close并移除监听，不在后台启动尚未结束时删目录。SIGKILL写入使用同步spawnSync，返回时子进程已回收，原信号检查不变。

新实际WAL测试在scope保留的微任务完成worker启动后立即取消，包装原Worker.terminate只观测计数与真实exit事件，不改变终止实现；assert.rejects后确认terminate=1/exit=1、源文件不变、recovery阶段目录已清理，再scope.close删除root且拒绝新任务。不是假worker或固定sleep，也没有追加worker启动重试。

新增源码守卫确保只有1个recoverSession调用入口、t.after作用域关闭、合并信号、服务finally排空、原期限与七类错误矩阵。原真实Node500ms故意超时子进程仍保持失败并在实际worker退出后清理的通用scope测试继续运行。

局限：同步fixture初始化/同步SQLite调用被调度阻塞时测试取消不能在同一线程立即交付；系统I/O退出延迟与整进程SIGKILL仍可能留残余。scope不是任意Promise排空证明，依赖原监督器exit后settle及adapter.close契约。本批不改变产品认证/性能/安全策略。

## 验证

首次相关/tmp/moss-r35-related.log13/13、2602.47225ms，其中真实WAL取消143.923041ms、原损坏矩阵855.500792ms。随后补充服务start期间取消监听及预期拒绝后的测试取消检查，最终相关及完整回归另记。不重复成功产品构建/WebView/Mac/安装：本批只改测试与文档，产品/原生源码未改。检查进程显式使用已存在Node24.15.0/Rust1.100.0，不安装或修改全局工具链。

## 完整范围仍未验收

T1未整体验收、完整新版未交付、未安装。继续最大行及WAL全负载期限/后台长期稳定功耗异常I/O取消退出残留；旧配置加密历史迁移回滚生产单消费者可信运行时许可；真实聊天提供商、唤醒连续ASR播报恢复监听；右Ctrl实际听写安全写入复制回退Esc跨应用焦点权限互斥；统一历史设置项目Codex原聊天交接微信默认Beam完成弹框及默认关闭受限浏览器语音；参考动效托盘穿透多DPI/Spaces睡眠性能；付款真实页面手机实收焦点；macOS正式签名公证授权安装回滚及Windows构建打包真机。不改真实数据配置权限/.local/，不调用付费服务，不恢复移除工作台导航。

## 最终实测：完整回归未通过

最终相关含文档/tmp/moss-r35-related2.log111/111、3027.3685ms。完整回归/tmp/moss-r35-full.log1189项：1188通过、1失败、0取消，89486.949ms。最大行15006.158541ms报restore-worker.mjs:50的restore validation deadline exceeded（10秒监督器，不是外层取消）；累计authenticate4843ms，worker online257/sample8003/loop8003（active7785/idle0ms）、CPU8007（user628/system34ms）/exit10058ms，无receipt/over-limit/complete。唯一内部部分样本sqlite31982次/1004ms、crypto159860次/1623ms、yield627次/3433ms，不外推剩余记录或认定历史根因。原损坏WAL矩阵3502.368167ms通过，新增WAL实际exit清理390.606416ms通过，仍不代表完整回归通过。

保留所有原期限、默认并发、历史失败，不重跑求PASS。成功进程快照/tmp/moss-r35-final-processes.txt未见本任务probe/编译器/Git远程进程，既有服务未动。本批仅可记录WAL夹具所有权检查点，恢复稳定性阻塞仍未解除，不是完整验收。
