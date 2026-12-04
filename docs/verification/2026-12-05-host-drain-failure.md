# SC-20261205-024：host工作排空失败后的独立清理

北京时间2026-12-05 06:10:34 +08:00。起点6254accb82dc143317625665e446f8d753ee574b，跟踪工作区干净；原.local/未读取未改。上轮相关96/完整1933/文档197原始成功复用，无重复测试。实时remote-before status0精确ed53b58ec2ff4843cf042b9e25046d9a693b564d，确认137推送未生效；本轮普通补推exit0 ed53b58..6254acc，最终独立远端另核。不把用户附历史审计当成本轮仅做审计的指令。

## 修改与边界

assistant-host在pending.drain结束后独立捕获dictation.drain同步抛错、返回then getter异常和异步拒绝（包括undefined），保留退出码1，随后等待已经登记的全部取消settlement，再各自尝试ASR dispose、memory close与输出结束。未重试任何取消或清理，正常关闭仍为0。pending.drain内部只等待它自己创建且只resolve的settlement Promise，本批不变更其契约或吞掉准入错误。

旧实现未处理该异步闭包的拒绝，host提前exit1，取消仍在途、ASR和存储清理被跳过。新增7项真实Node host子进程测试，通过临时HOME/真实加密SQLite/实际LocalASR串行队列加合成门控控制工作与取消。drain同步throw、then getter throw、立即reject、延迟reject、延迟resolve对照、reject叠加dispose实际完成后throw、reject叠加DB实际关闭后throw。验证所有取消尝试、每个未结束gate保留资源、drain单次调用、dispose/close各一次及顺序、最终自然close0/1。3秒poll、4秒watchdog、5秒test及65536输出上限保持，实际close后才删除临时目录。

失败drain不等于全部资源释放，继续独立清理也不是成功关闭。取消Promise仍必须实际结束；永不结束仍等待。测试中的dispose/close先真实完成再注入throw，不证明不确定的原生句柄已释放。合成ASR不是有效模型推理、物理麦克风/播放或供应商验收；IPC保活测试不等于noIPC/整壳退出验收。AssistantService.cancel仍同步。本批未实现全服务异步drain、永久阻塞策略、错误聚合、stderr完成或生产单消费者协调。

## 验证

旧首批5项：4失败/1通过、773.9005ms/1，无取消跳过；失败为提前退出/缺失dispose。修复后相关51/51、2681.1115ms/0；追加清理失败矩阵后最终相关53/53、2756.849333ms/0。原始/private/tmp/moss-r138-{red,related,related-final}.log/.exit。完整回归结果待实际运行后记录。

本批只改assistant-host入口，不在desktop/build-sidecar.mjs的service-bootstrap/restore-worker-entry依赖中；没有原生、React或嵌入服务改动，复用133 debug6.72s/两轮合成WebView和115原生成功记录，未重建未安装。

完整T0–T4/B1–B8范围不变：参考视觉焦点穿透/多屏DPI/Spaces睡眠性能键盘VoiceOver；生产单消费者/真实配置加密历史迁移备份回滚；真实唤醒连续对话声音字幕右Ctrl安全跨应用听写；完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收；总资源长期稳定性断电恢复；许可持久源码分发来源签名公证更新信任、macOS安装和Windows独立构建真机。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍存在。T1未整体验收；完整新版未交付/未安装。没有可用goal_verdict工具，不声称正式登记成功。

最终结果：完整npm test一次/default并发和原截止，1941/1941、190276.176083ms/0，零失败/取消/跳过/todo；原始/private/tmp/moss-r138-full.log/.exit。上轮补推后独立recovery-remote status0精确6254accb82dc143317625665e446f8d753ee574b，137发布已恢复。git diff --check及本批3个JS语法检查通过。全量后仅回填文档结果，不重跑未变实现。

文档198/198、684.000667ms/0，差异检查通过；本条所在提交 fix: [SC-20261205-024] retain host cleanup after dictation drain failure。最终文档复核、普通push及独立remote按实际结果报告，不预写线上成功。
