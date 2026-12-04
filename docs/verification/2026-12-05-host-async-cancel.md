# SC-20261205-022：host退出等待异步取消

起点63dacdb9a5c722b0cfb436f6f00d525843dad36f，跟踪工作区干净，原.local/未读。本轮实时remote-before status0精确同哈希，旧推送不重复。上一批125/1904/195、debug6.72s/两轮合成WebView/push/精确remote成功记录复用；原始退出码和日志读取，没有重新运行。用户附审查为历史材料，不冒充本轮成功goal_verdict登记。读取src/dictation-service.mjs不存在，实际模块为src/assistant-dictation.mjs，不计为产品失败。

## 实现

assistant-host退出时独立尝试dictation.cancel、taskStatus.close、assistant.cancel，每个返回值立即Promise.resolve并注册拒绝处理，成功或失败均保留到实际settlement。先等待原有pending与dictation工作drain，再等待全部已接管取消，随后才dispose ASR、关闭memory、结束stdout并退出。同步throw、then getter throw、异步reject含undefined均记录exit1，不跳过其他取消，不自动重试。普通同步取消行为不变。

## 实际测试

新增9项真实Node host子进程测试，临时HOME/加密SQLite、真实LocalASR队列，load与取消为IPC控制的合成Promise。没有有效模型/麦克风/网络/真实Codex。测试poll3秒、watchdog4秒、test5秒和65536字节输出界限均不放宽，实际close后才删临时目录。

旧首批6/6失败、742.289083ms/1（提前释放或异步未接管）；修复相关24/24、1451.772625ms/0；补充各取消then getter及独立取消抛错后，最终相关46/46、2086.02325ms/0。原始/private/tmp/moss-r136-{red,related,related-final}.log/.exit。

场景：所有取消resolve；三类取消各自先reject(undefined)，在原load仍未settle时确认拒绝不触发提前退出；dictation/assistant同步throw(undefined)仍接管其余；三类then getter throw(undefined)均仍等待其余。逐个释放门控，检查每个尚未结束的取消均阻止ASR/存储关闭；最终自然close0或预期1、一次dispose、一次memory.close、所有取消settled早于dispose。

## 边界与完整范围

这是host取消调用点的实际子进程验收。当前AssistantService.cancel仍同步，本批不把它改为全服务异步取消，也不证明物理资源释放。未settle Promise会持续保活等待，永久阻塞/外部终止策略、总资源上限仍未解决；取消不等于完成、不撤回Codex投递、不回滚历史。dictation.drain本身抛错的独立清理及整壳lease/供应商/硬件验收仍未完成。

仅assistant-host执行入口变更；desktop/build-sidecar.mjs入口为service-bootstrap和restore-worker-entry，不包含assistant-host。未改嵌入服务/React/原生源码，复用上批debug/WebView及115原生成功证据，不无故重建。完整回归及文档检查按实际结果追加。

完整T0–T4/B1–B8范围不变：参考视觉焦点穿透、多屏/DPI、Spaces睡眠/键盘VoiceOver、生产运行时/单消费者、真实唤醒连续对话声音字幕右Ctrl跨应用安全写入、完整历史设置与生产配置加密历史迁移备份回滚、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源长稳断电恢复、许可持久源码分发签名公证更新信任、macOS安装回滚与Windows独立构建真机仍未验收。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在；T1未整体验收，完整新版未交付/未安装。原.local/未读未改，不安装生产应用。

## 完整回归结果

npm test一次/default并发：1914/1914、183258.511458ms/0，零失败/取消/跳过/todo。原始/private/tmp/moss-r136-full.log/.exit。随后只回填文档结果。

最终文档检查196/196、525.463417ms/0，git diff --check通过；本条所在提交 fix: [SC-20261205-022] drain asynchronous host cancellation。提交后普通push和独立精确remote结果以本轮实际输出报告，不预写成功。
