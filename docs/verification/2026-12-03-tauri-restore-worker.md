# SC-20261203-013 恢复认证独立线程与退出后drain

## 实现与权限边界

显式恢复的全库只读认证移入Node worker_threads，主线程保留请求协议、取消、轮询及关闭。正常新会话不创建worker；每次候选恢复至多一个worker，仍由既有operation和native根租约拥有。worker只接收root/id，无网络凭据或聊天输入；只返回严格的ok或固定错误码，不返回路径、密钥、密文或历史。清空execArgv/env，stdout/stderr独立消费不转发，设置V8 old32 MiB/young8 MiB/stack2 MiB资源限制（不是进程总内存限制）。

构建先将固定restore-worker-entry及验证器打成CJS，再将固定字符串嵌入原sidecar bundle；双层metafile只允许node:外部模块，整体保持100000字节eval预算。源码测试走固定module URL，实际bundle不解析运行时脚本文件，无用户代码入口或动态路径查找。

主线程从worker启动后监控原10000毫秒预算；取消、超时、错误或非法/重复回执请求terminate。成功回执、terminate Promise完成或拒绝都不等于退出。只有worker exit事件后结束startup Promise；现有adapter.close等待startup，现有候选切换规则/业务槽/租约不提前释放。取消后迟到成功回执无效；缺回执/非零退出/非法字段失败关闭。worker正常返回会执行原只读DB关闭及临时key buffer清零；强制terminate不保证JS finally执行，依赖线程退出关闭SQLite原生资源，不承诺安全擦除。

## 验证与失败保留

新增9项测试涵盖成功回执先于exit、取消与timeout后迟到回执、重复终止抑制、非法/重复/缺失/错误回执、非零退出、原始错误不泄漏、预取消不创建worker、启动失败、terminate拒绝仍等待exit、固定构建和适配器接线。

真实worker用Atomics.wait同步停住30秒，主循环仍能运行；取消后观察实际exit=1、threadId=-1才完成。另一个真实停住worker由注入的计时器触发超时处理并实际退出；测试断言计时器参数为10000，未冒称实际等待10秒。生产无协议可调timeout。

实际建立50000条AES-GCM合成记录，worker认证成功，主线程5ms timer继续前进、数据库逐字节不变；加入第50001条后明确restore limits exceeded且原文件不变。该专项一次约4.26秒包含建库和两次验证，非单次验证时长或跨机器性能承诺；不是50k条页面渲染或生产导入验收。

中途相关检查52/53，原测试用100个setImmediate次数代替异步worker完成，出现did not drain；保留/tmp/moss-r14-final-related-pre-docs.log。改成通过既有makeAdapter测试注入观察真实start Promise，所有原业务断言保留，增加3000ms整体测试期限，无生产期限增加。首次调整漏等启动微任务，出现null.id，保留/tmp/moss-r14-related2.log；补上一个原turn后等真实Promise，相关53/53通过。未串行化全回归或重试原断言制造成功。

当前Tauri debug构建49.35秒通过；实际WKWebView两轮PASS，包含第二轮恢复合成历史，无重试。实现代码和UI此后未变，只有测试/文档更新。最终专项/完整回归/Rust IPC结果见operatelog。未改原生源码、不重复Mac构建；未安装产品或改动真实权限配置运行数据和原.local/。

## 远端与剩余完整范围

先只读确认远端仍b1f89329794bc291c221fdb363501b5fdbdb27cd，再普通补推7e349b16ef5ddc0974a7a040852cec2e4477214d，独立ls-remote精确确认7e349b1；不是重复已确认成功的推送。

系统I/O/native调用可能延迟线程terminate；没有承诺硬实时结束。如果worker不退出，仍保持startup/drain；外层Rust原500ms停止及进程回收规则不变。验证后的AssistantService构造/配置及历史读取仍在主线程，同步打开/读取边界尚未解决；同OS用户文件竞争仍非防护边界。原3秒IPC/4秒页面/20秒native/30秒runner不变。崩溃残留journal/WAL仍拒绝，不自动修复。

历史FAIL/TIMEOUT不撤销，稳定性未宣称根治。保留清理、崩溃恢复、超限可扩展恢复/导出、旧设置加密历史迁移回滚/生产单消费者、真实服务商真人聊天、唤醒连续语音ASR播报右Ctrl听写插入复制、项目/Codex原聊天交接微信（不恢复已移除面板）、默认Beam完成弹框与默认关闭HTTP/HTTPS浏览器语音、参考动效焦点穿透多屏DPI性能睡眠生命周期、可信运行时macOS正式分发授权安装回滚/Windows构建打包真机仍待完成。完整目标不缩减，T1未整体验收、完整新版未交付、未安装。

## 完整并发回归中的超时与后续修改

初次完整回归1087通过/1取消：50000/50001真库专项超过原15秒测试期限，/tmp/moss-r14-full.log保留。实现增加只读count(*)预检，明确超过50000条先拒绝，仍保留原逐行计数/认证/期限；避免对必拒绝候选再认证前50000条。新增在超限库第一条损坏时仍返回limits的断言证明拒绝先于解密。没有延长15秒测试或10000毫秒生产监控，不串行化回归。修改后完整1088/1088通过，/tmp/moss-r14-full2.log；不能证明所有负载下性能或取消上界。此实现变动后重新构建/实际检查的最终结果以日志为准。
