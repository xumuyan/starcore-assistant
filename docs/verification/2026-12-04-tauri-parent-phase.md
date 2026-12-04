# SC-20261204-036 恢复父线程分段观察

北京时间2026-12-04 11:27:46 +08:00记录，第69轮起点7266d5ec20ac7139ec939aa12c4fa7c208378177；跟踪干净，仅原.local/，未读取私人目录，无相关残留。规则/PLAN/log已读，无嵌套规则。复核第68轮独立153/153、2170.68775ms及原完整1331通过/1取消exit1；复用原生68/debug构建/WebView源不变证据，不重复成功构建、启动或审查包生成。

## 问题与实现

原上轮整项15135.376709ms超15秒，authenticate5207ms、worker receipt8705/exit8723ms、over-limit14039/corrupt-over-limit14811ms，无complete；局部AAD优化没有解决整项超时。不能用worker相对时间混作整项时间，不能称worker未退出。为区分准备阶段与后续拒绝/清理耗时，增加测试专用observeRestoreParent，每个既有边界同步读取performance.now、process.threadCpuUsage和performance.eventLoopUtilization，报告相邻边界差值。线程CPU不包括恢复worker；ELU active不是CPU，包含阻塞及调度影响，差值不是确定的磁盘/调度诊断。

固定setup/populate/authenticate/over-limit/corrupt-over-limit/complete/closed白名单顺序，至多6条定长数值行。closed允许取消后提前记录，在scope.close实际settle后的finally中；不伪造complete，不把清理意图当exit。没有新增timer/轮询/超时/重试/worker hook，读数和report异常不影响测试结果，非法/逆向/过大读数只报告unavailable，不序列化输入或异常。计时本身有开销，采样非原子且舍入，缺失行不证明阶段未运行；不保证硬I/O期限或完整故障归因。

生产代码、固定预算3s IPC/500ms stop/4s DOM/20s native/30s WebView/10s restore supervisor/15s整项、默认并发、50,000行准备仍位于计时内、逐行认证、50001/坏首行超限拒绝与三次源字节比较、实际worker exit所有权全部不变。只补事实，不是稳定性修复。

## 验证

- 相关18/18、3238.126542ms（/tmp/moss-r69-related.log），5项新增覆盖阶段差值/线程CPU与ELU独立、提前closed不产生complete、次数封顶、非法输入不采样、不泄露异常、倒退/无穷/NaN/超大读数及report失败隔离、原最大行断言和期限保留。
- 第68轮普通push成功（6923212→7266d5e、exit0，/tmp/moss-r69-push-existing.log/exit）；后续ls-remote低速10秒失败，不能把push成功替代独立远端哈希核对，后续核对另记。
- 新完整回归与文档检查另记。无原生源码改动/构建/安装/真实数据迁移/真机业务验收。

## 完整目标未缩小

20许可全文/422法律审查/SDK版权NOTICE/MPL持久源码分发、最终构建来源/正式签名公证/更新信任/release、恢复与历史WAL/playback configured/ENOENT/ACK稳定性/迁移回滚生产单消费者、真实唤醒ASR播报右Ctrl听写B1–B8/Codex原聊天微信默认Beam受限浏览器语音、桌面矩阵/真实付款手机实收、macOS正式安装回滚和Windows构建封装真机仍未完成。T1未整体验收，完整新版未交付、未安装，release关闭。

首轮完整回归1338总/1337通过/1fail/0cancel、91031.314083ms、exit1（/tmp/moss-r69-full.log/exit）：旧静态test/restore-test-scope.test.mjs仍要求t.after(()=>scope.close())精确字串，漏更新为await close后finally观察。已更新为新精确顺序，同时扩展已有真实Node500ms超时测试，确认worker实际exit→目录删除→closed，原超时仍exit1且没有complete；不是删除安全断言。修正后相关25/25、3505.197208ms（related3.log），修正后的完整回归另记；本次重验基于实际改动，不重跑刷PASS。首轮最大行13737.335458ms通过，准备阶段wall4063/threadCPU545+36ms/ELU4063+0ms，认证等待段wall8759/CPU72+19/ELU4334+4425ms，后续425/318ms，closed3ms；worker receipt8597/exit8680ms，250000 crypto。只说明本次墙钟不能仅用父线程CPU解释，不确诊I/O或调度，不关闭历史稳定性。独立GitHub API已精确核对第68轮远端7266d5ec20ac7139ec939aa12c4fa7c208378177（/tmp/moss-r69-remote-existing-api.json）；第68轮上线阻塞解除，不是应用部署。

修正后完整默认并发npm test 1338/1338、101234.038458ms、exit0（/tmp/moss-r69-full2.log/exit）。最大行13043.647625ms，本次complete与closed均观察到；准备wall3487/线程CPU510+33ms，认证等待wall8523/CPU71+21ms，后续501/452ms，closed31ms；worker receipt8380/exit8444ms、250000crypto。采样非原子/诊断报告也耗时，边界相邻差值不应要求精确相加等于旧marker或用例总时长。一次通过不关闭第67/68轮15秒失败与历史10秒supervisor/WAL/ACK等稳定性；本批为诊断验证，不是功能整体验收。专项含文档141/141、776.990375ms（related2.log），修正后的相关25/25已记录，git diff --check通过。无新原生构建/启动/安装，未改变生产代码或真实配置。
