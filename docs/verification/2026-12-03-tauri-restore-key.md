# SC-20261203-034 单次恢复认证复用密钥对象

## 起点

第32轮起点80e8d57c0b5cf1a2c9c1445fa577fd515be181fa，跟踪干净仅原.local/；读取AGENTS、PLAN、operatelog，无嵌套适用规则。读取上轮独立/tmp/moss-r31-audit-full.log1175/1175、67596.505417ms；不撤销原1174通过/1取消及exit9858ms。首次只读远端仍e6ea581，补推40秒工具超时，随后ps无Git残留；只读远端又20秒ETIMEDOUT，不能声称已上线，也不盲目重复推送。最终推送状态另核对。

## 修改与证据边界

认证循环原先逐行将32字节Buffer传给createDecipheriv。只读现有Node24.15.0内置internal/crypto/cipher与keys源码：createCipherWithIV调用prepareSecretKey，KeyObject分支返回已有原生handle，Buffer分支返回getArrayBufferOrView。此JS源码不足以证明Buffer路径的原生分配次数、锁等待或历史超时根因。

改为每次validateRetainedSession完成schema/count预检后createSecretKey一次，循环使用这个只读secret。每行仍独立createDecipheriv、独立IV、message/id AAD、tag、final、JSON和role/content验证；所有行/大小/数量/总量/期限/让出批次保持。原key Buffer转换后立即fill(0)，finally仍清零；KeyObject自有拷贝不可显式销毁，函数结束仅释放可达引用，不保证堆安全擦除。无跨验证缓存/磁盘密钥变更/新设置/联网，也不改变LocalVault普通读写。

这只是把重复传入原始密钥改为原生对象复用，尚未证明耗时/RSS/功耗改善；不以局部重构作为历史10秒监督或15秒外层超时的根因结论。没有改预算、默认并发、重试、ACK或数据上限。

## 分项验证

新增test/desktop-restore-key.test.mjs使用真实SQLite129条随机IV加密记录。测试进程内临时包装Node crypto函数并syncBuiltinESMExports，finally恢复；所有加解密仍调用真实实现，不触碰产品运行中的模块：
- 每次验证恰好1次createSecretKey，129次独立GCM对象均使用同一KeyObject；第二次验证新建不同对象，再129次上下文；DB及master.key字节不变，原始输入缓冲为零。
- 末行错误AAD/错误tag均在129次上下文后拒绝，源字节不修复。
- 注入密钥转换失败保留原错误并清零输入；预取消不导入密钥。

/tmp/moss-r32-related.log相关33/33、3570.255667ms，包括原restore bounds/retained/worker。低负载最大行累计authenticate1342/complete3066ms；worker online57/receipt1509/exit1514ms，无8秒样本。不是对照性能基准。

/tmp/moss-r32-rust.log58/58、5.10s；/tmp/moss-r32-build.log变化Tauri构建49.57s。/tmp/moss-r32-webview.log变化构建唯一普通检查两轮start/service/ping/stop、WAL/热journal恢复四行Unicode历史精确DOM/ACK/排空、T1_RECOVERY_SOURCE_UNCHANGED和PASS。不是真实物理输入/语音/长期稳定验收。本批只改sidecar JS，不改Swift/Rust原生源或生产Node模块，不重复旧Mac构建/安装/T0/exit验收。

## 完整范围与待验收

T1未整体验收、完整新版未交付、未安装。保留全部历史失败，不重复不变代码求PASS。继续认证wall/CPU差异与后台功耗稳定、异常I/O取消退出延迟及崩溃残留治理；旧配置加密历史迁移回滚/生产单消费者可信运行时与许可；真实聊天、唤醒连续ASR播报恢复监听；右Ctrl实际听写安全写入复制回退Esc跨应用焦点权限互斥；统一历史设置项目Codex原聊天交接微信默认Beam完成弹框及默认关闭受限浏览器语音；参考动效托盘穿透多屏DPI/Spaces睡眠性能；付款真实页面手机实收焦点；macOS正式签名公证授权安装回滚及Windows构建打包真机。真实数据配置权限及.local/不动，不恢复移除的工作台导航。

## 最终回归

相关含文档98/98、626.9905ms（/tmp/moss-r32-docs.log）。完整回归/tmp/moss-r32-full.log1179/1179通过，0失败/取消/跳过，75493.558583ms。最大行累计setup0/populate21/authenticate3436/over-limit12337/corrupt-over-limit12702/complete13236ms；worker online161/sample8001/loop8001ms（active7862/idle0ms）、CPU8007ms（user757/system41ms）、receipt8632/exit8663ms。仍有明显wall/CPU差异，不证明密钥复用解决间歇超时，不撤销历史10秒监督及15秒外层失败。

成功最终进程快照/tmp/moss-r32-final-processes.txt未见本任务探针/编译器/Git远程进程。不更改全局环境，测试仅进程设置既有Node24.15.0/Rust1.100.0。没有重跑不变完整回归求PASS。当前通过仅限这些验证，完整目标仍未通过。
