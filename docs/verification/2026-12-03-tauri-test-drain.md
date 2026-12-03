# SC-20261203-033 最大行测试取消后的真实排空

## 起点

第31轮起点e6ea581a3117e9d92120791e35ba74453d89e133，跟踪干净仅原.local/；读取AGENTS/PLAN/operatelog，无适用嵌套规则。只读远端精确一致，不重推历史提交。读取上轮独立/tmp/moss-r30-audit-full2.log：1168/1168、73502.0795ms；原/tmp/moss-r30-full.log仍是1167通过/1取消，15秒外层超时，无worker receipt/exit。后续PASS不撤销旧失败，也不证明根因修复。

## 发现与修改

最大行测试原t.after直接rmSync临时根，且认证/两次超限验证未接t.signal。外层超时取消测试不等于停止内部Promise或实际worker退出，直接清理可能与读取重叠。不能据此声称旧失败确实发生了该重叠；此次修复使测试明确拥有其启动的工作至排空。

新增test-helpers/restore-test-scope.mjs，仅测试使用：
- run先登记Promise，启动前检查取消，将单一AbortController.signal传给现有superviseRestore/validateInWorker；覆盖同步抛出与重入close，不重写监督器或worker。
- t.signal取消转发给控制器，保持原错误/结果对象。close幂等、阻止后续启动、取消并allSettled等待所有已登记工作后才执行清理；清理异常可见且不重试，移除外部abort listener。
- 这些监督器本来只有实际exit后才settle；终止Promise解决/拒绝或成功receipt不能提前释放目录。scope本身依赖此契约，不是适用于任意异步任务的退出证明。
- 最大行的认证、50001行拒绝与损坏超限拒绝全部接线，原15000ms测试/10000ms监督器、50000行、字节不变、父线程响应断言、默认并发不变。

## 检查

相关测试含真实监督器与SQLite最大行共19/19、2777.877792ms（/tmp/moss-r31-related2.log）。先前新增真实超时子进程之前18/18、2490.94625ms（related.log），不是产品重试。新增6项覆盖：
1. 成功receipt后取消且terminate拒绝，真实exit之前清理次数0，exit后1；重复close相同Promise，不能晚启动。
2. 同步失败与成功结果身份不变，清理错误原样可见且只调用一次。
3. 排队启动前取消不启动工作，重入close等待已登记工作。
4. 真实阻塞worker收到取消后实际exit/threadId=-1才删除临时目录。
5. 最大行原期限/断言/接线源码守卫，helper没有自设期限、terminate、postMessage或日志。
6. 独立Node子进程真实node:test500ms超时，仍code=1且含test timed out after 500ms；after等待真实exit后才输出一次FIXTURE_REMOVED_AFTER_EXIT。此500ms是专用失败夹具，不改变产品或最大行预算；子进程8秒监督，主测试10秒上限，不以超时被吞没判通过。

本次低负载最大行累计setup0/populate25/authenticate910/over-limit2276/corrupt2339/complete2404ms，worker online53/receipt1315/exit1320ms，未到8秒采样。不是默认全并发性能结论。

一次编辑工具参数包含NUL在执行前被拒绝（args不得含null bytes），只读确认文件未变，再用普通临时文本追加；无产品副作用、无测试失败因此被掩盖。

## 边界与完整目标

本批只修改测试，不改变产品/数据/配置/权限，不重复已经成功的产品构建、WebView、安装和push。没有原生代码变化，不重复Mac构建。此修复不解释历史10秒监督失败/15秒外层取消/WebView停滞；异常系统I/O仍可能延迟真实exit，清理不得因此越权删除，整个进程SIGKILL仍可能留临时目录。

T1未整体验收、完整新版未交付、未安装。完整目标仍包括长期后台稳定功耗、负载取消退出延迟/异常I/O/崩溃残留治理；旧配置与加密历史迁移回滚、生产单消费者/可信运行时许可；真实聊天、唤醒连续ASR播报恢复监听；右Ctrl实际听写/安全写入复制回退/Esc/跨应用焦点权限互斥；统一历史设置项目/Codex原聊天交接/微信/默认Beam完成弹框/默认关闭受限浏览器语音；参考动效托盘穿透多屏DPI/Spaces睡眠；付款真实页面手机实收焦点；macOS签名公证授权安装回滚及Windows构建打包真机。不恢复移除的工作台面板。

## 最终回归：未验收检查点

文档94/94、635.258791ms（/tmp/moss-r31-docs.log）。完整回归未通过：/tmp/moss-r31-full.log共1175项，1174通过/0失败/1取消，79171.540333ms。最大行15009.964167ms触发原15秒外层期限。累计setup0/populate81/authenticate5085ms；worker online153/sample8001/loop8009ms（active7890/idle0ms），CPU8018ms（user685/system38ms），exit9858ms，无receipt/over-limit/complete。本轮取消已记录真实exit，不把退出当作认证成功；不是10秒监督器明确失败回执，不以ELU active与CPU差异断言I/O或调度原因。真实Node超时清理子进程检查在全并发中通过（1246.048292ms），保留子进程预期code1并验证删除在exit后。

没有重跑不变完整回归求PASS。/tmp/moss-r31-after-full.txt成功进程快照未见本任务探针/编译器/测试Node，已有服务及Codex/ChatGPT不终止。不修改产品，因此没有重复产品构建/原生验收。测试清理边界有分项证据，完整新版仍不得标为验收通过。
