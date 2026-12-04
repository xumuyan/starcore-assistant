# SC-20261204-064 测试子进程实际close后清理

北京时间2026-12-04 20:05:18 +08:00读取专项结果。起点65e915843e6e879008a4126525e93f79d593a560跟踪干净/原.local/，规则PLAN/log及嵌套规则、选定cargo/rustc/moss-host/git-remote进程核对。98轮28/4/1504/160原始exit0/push0复用，实时远端精确65e9158；最终文档1144.508417ms区别较早663.463917ms。不重复既有成功操作，不读.local/。

旧生命周期harness在server.listen后才注册清理，spawn未监听error；清理只在exitCode/signalCode空时等待exit，而失败spawn不一定发exit。进程exit也不等于stdio close。新增test-helpers/owned-test-child.mjs立即登记spawn/error/close与stdin error；ready真实spawn才成功，异常保留给check，close单次kill owned活进程并等待实际close，不把error/exit当作完成，不kill无PID的失败spawn。生命周期suite在listen/spawn前登记after，await ready后才send，等待event/request时检查错误；清理严格child close→server close→rm home。保留原5s业务等待和300s构建预算，无新重试/并发改变，未改生产Rust/Swift。

四项初始helper验证：受控EventEmitter的error/exit不解除close等待、重复close单次kill；已close/stream错误；实际ENOENT ready拒绝并close后删fixture；真实Node存活子进程SIGTERM后stdout/stderr关闭（test5s、保护3s SIGKILL仅owned child）。相关29/29、81128.999042ms/exit0（真实独占target Rust25生命周期+4helper），原始/private/tmp/moss-r99-related.log/.exit。

新增第五项使用MOSS_LIFECYCLE_TEST_HOST指向本任务临时目录中的缺失路径，独立node --test只选一项真实生命周期测试，3s child预算/test5s/65536byte输出上限；要求runner退出1、ENOENT、无hook失败/超时、临时目录已空。首轮误继承NODE_TEST_CONTEXT导致nested runner未按独立测试运行，状态0与预期1不符；/private/tmp/moss-r99-failure.log/.exit保留（5项4通过1失败）。删除该继承变量仅限nested子进程，保持原断言；修正后5/5、345.647459ms/exit0（内层预期1），/private/tmp/moss-r99-failure-final.log/.exit。单独诊断pattern原始moss-r99-pattern.log为实际ENOENT/exit1，不是成功业务。

随后仅将生命周期文件临时恢复HEAD旧harness，运行新增第五项；原始moss-r99-repro.log/.exit为1项失败，内层spawnSync ETIMEDOUT（3000ms），外层exit1。finally逐字节恢复修正文件，未调整预算，不将负向实验失败冒充自然历史重演；旧失败spawn无活子进程，runner超时由spawnSync终止，fixture只属本任务。证明原失败清理挂住；不能认定97轮ENOENT的实际发生原因或74/76根因。首次编辑命令被工具拒绝null byte参数，未执行写入/测试；改用独立编辑脚本成功，没有误触后续成功操作。

边界：此helper仅测试所有权，不是生产外部强杀策略；若kill失败/stdio不close仍可等待，close自身throw不声称资源已回收。未界定stderr/协议缓冲总量、所有suite/descendants/SIGKILL残留，其他suite仍有旧逻辑。现有测试使用合成HTTP和隔离SQLite，不是供应商/有效ASR/整壳业务验收。完整回归/文档后记；无原生生产源码或T1嵌入变化，复用89轮debug/WebView与既有native检查，不重复应用构建/安装。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。

### 第99轮最终实际结果

北京时间2026-12-04 20:09:21 +08:00读取完整回归结果。相关29/29（81128.999042ms/0），失败路径5/5（345.647459ms/0），文档161/161（723.508667ms/0）。完整默认并发npm test 1510/1510、141644.904667ms/exit0，无失败取消跳过；/private/tmp/moss-r99-full.log/.exit保留。未增加业务/构建预算或降低并发。旧harness3s ETIMEDOUT负向结果及nested上下文首轮失败均保留；不能用本轮绿色确证97轮ENOENT来源或74/76根因。

无生产Rust/Swift/T1嵌入变化，实际Rust冷构建包含在相关/完整检查，未重复macOS应用构建/安装。未读.local/或真实配置，完整目标未验收、release关闭。diff check通过，最终文档检查及本批普通push/独立远端另报；用户历史goal_verdict非本轮工具调用，不编造验收登记。
