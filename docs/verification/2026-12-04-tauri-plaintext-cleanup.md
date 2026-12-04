# SC-20261204-037 恢复临时明文字节清理

北京时间2026-12-04 11:58:06 +08:00记录，第70轮起点06fcbf5056c5e87bcc26a77d7eda48fe7cf950ce；跟踪干净/原.local/不动，无相关进程残留，规则/PLAN/log已读，无嵌套规则。核对第69轮独立155/155、1505.410083ms、完整1338/1338 exit0；历史首完整1337通过/1静态失败与第67/68轮15秒超时不覆盖。本轮不重复成功审查包、下载、挂载。初始ls-remote低速10秒失败，不能推断远端改变。

## 具体安全缺口

恢复逐行GCM update产生未经认证临时明文；此前坏tag导致final抛错时，返回的明文Buffer只等待GC，并未显式清零。成功JSON解析/无效JSON/角色或content不合法也存在相同驻留问题。此次在retained-session每行添加try/finally，跟踪update返回plaintext、final返回tail及非空tail才产生的joined，在成功或异常退出时fill(0)，发生在下一次yield之前。只触碰Node crypto返回的自有明文Buffer，绝不改SQLite返回的密文视图、IV、tag、AAD或原数据库/主密钥文件。

保持原GCM final先于JSON.parse，不认证就不解析；空tail仍解析原Buffer，不新增整段拷贝；非空tail先字节连接以保留split UTF8。独立GCM上下文/一验证一KeyObject/AAD、CASE有界数组投影、所有ID/类型/尺寸/计数限制、默认并发、10秒supervisor/15秒最大行预算、实际worker exit所有权不变。LocalVault/普通读写/旧加密格式不改。

## 边界与限制

这是减少可访问临时明文字节驻留，不是安全堆擦除：JSON.parse已生成的字符串/对象、隐式UTF8字符串、Node/OpenSSL内部副本不可由Buffer.fill保证擦除；worker强杀/进程崩溃也不保证finally执行。cipher.update内部在抛错前分配但未返回的内存不可访问，不作清理承诺。不会把本批称为恢复稳定性修复、全局零拷贝或安全内存方案；fill本身也有成本，必须保留完整期限回归。

## 验证

- 初始相关36/36、5093.172375ms（/tmp/moss-r70-related.log）；增加中途abort后明文专项9/9、262.423375ms（related2.log）。
- 扩展原成功/空tail/拆分UTF8与坏GCM tag测试：解析时原字节与认证顺序不变，返回/拒绝后所持明文视图及joined全零；新增无效JSON、非法role、非字符串content、null、concat异常、认证后parse触发abort等6项。真实SQLite/LocalVault密文，失败不覆盖源文件/密钥，观察用mock仅持有合成明文，不提交用户数据。
- 原生重嵌入/实际WebView与完整回归另记，不能以专项替代。无正式安装/真实业务验收。

## 完整目标

历史恢复超时/WAL/playback configured/ENOENT/ACK及迁移回滚生产单消费者仍待闭环；20许可全文/422法律审查/SDK版权NOTICE/MPL持久源码分发、最终构建来源/签名公证更新信任release、真实唤醒ASR播放右Ctrl听写B1–B8/Codex原聊天微信默认Beam受限浏览器语音、视觉桌面矩阵/真实付款手机实收、macOS正式安装回滚和Windows构建封装真机仍未完成。T1未整体验收，完整新版未交付、未安装，release关闭。

原生实际子进程68/68、5.02s、exit0（/tmp/moss-r70-native.log/exit）；新Tauri debug重嵌入1m01s成功exit0（build.log/exit）；实际WKWebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED及T1_WEBVIEW_CHECK PASS、exit0（webview.log/exit）。动作后无相关probe/cargo/rustc/git-remote残留，未安装或替换生产应用。明文含文档142/142、2623.429084ms（related3.log）；无原生源码变更，未重复Swift非安装构建；完整回归进行中。

第71轮续作：北京时间2026-12-04 12:14:34 +08:00重新核实中断副作用，HEAD仍06fcbf5056c5e87bcc26a77d7eda48fe7cf950ce，本批6文件待提交，原.local/未动；无相关cargo/rustc/probe/git-remote残留。第70轮两次等待/读取工具20秒、10秒超时不等于测试失败或取消：实际完整默认并发npm test已完成1345/1345、96101.609125ms、exit0（/tmp/moss-r70-full.log/exit）。最大行12587.181458ms，populate29/authenticate3750/over-limit11344/corrupt-over-limit11873/complete12583ms、closed可见；worker receipt7420/exit7451ms，250000crypto。父线程准备wall3719/CPU510+33ms，只是该次观测，不能据此关闭历史15秒故障或宣称提速。逐项复核原专项/原生68/debug构建/WebView日志后复用成功结果，不重复执行，不伪称第71轮重新构建。仍无生产替换/真实业务验收，release关闭。
