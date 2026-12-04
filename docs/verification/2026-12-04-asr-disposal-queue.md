# SC-20261204-049 ASR释放与推理串行

北京时间2026-12-04 17:05:46 +08:00记录。第84轮起点6a7c94547a844bc14ea70854f5ccbb075331781b，跟踪干净/原.local/，规则PLAN日志/相关嵌套规则及进程已查。直接核对第83轮原始18/1418/145及exit0，不重复成功构建或完整回归。用户八组审计、错误路径/匹配失败和登记拒绝为历史提供报告，不冒充新工具执行。

## 同步恢复

初始API仍f0e237179908cb26aa69941996c51a4d9ee08c1f。无HTTP/HTTPS/ALL代理环境或Git代理设置，仅记录是否存在，不打印配置秘密。普通push成功exit0：f0e2371..6a7c945；独立ls-remote成功exit0，精确6a7c94547a844bc14ea70854f5ccbb075331781b，第81–83轮已同步。HEAD请求git info/refs返回405/Allow GET，只是方法不支持，不当作Git数据交换成功证据。新提交推送另报；同步不是安装或部署。

## 生命周期缺口与修正

LocalASR.load/transcribe使用同一exclusive队列，但外部dispose原为同步直接释放，允许在session.run的Promise未settle时销毁原生对象；在排队加载结束前dispose也可能漏掉稍后发布的新对象。原真实LocalASR配受控native替身测试4项1通过3失败、70.681833ms/exit1。测试不是原生崩溃复现，也不是实际模型推理验收。

将外部dispose改为返回exclusive释放Promise。load本身已经占有队列，改用私有#disposeNow同步辅助函数，避免在队列内部再await同一队列而死锁。保留原session→model释放顺序、缓存模型行为、PCM/样本边界、语音业务及默认开关。不更改原生实现，不声称硬取消/立即释放；调用方若要确认资源已释放须await dispose。检索现有源码，唯一原内部调用是load；未新增host退出调用，不将现有process.exit(0)路径称为已drain。

成功/失败推理gate未释放前不得dispose，settle后按session/model各一次；实际失败仍传播原对象，第二次dispose无重复释放；排队发布后释放且字段清空。额外用Node模块resolve hook仅在测试进程将transcribe-cpp替为合成模块，直接调用真实load，验证旧释放→加载→createSession→新释放顺序及无递归队列死锁。hook/全局合成槽finally撤销，不加载原生库/模型/麦克风或私人音频。缓存load与队列复用覆盖。原dispose抛错时的后续清理语义未改，native释放本身失败/真实设备仍待验收。

## 检查结果

首次专项命令误写不存在的test/assistant-service.test.mjs，Node仅执行实际存在的生命周期文件，4/4、103.753792ms/exit0；随后ls明确不存在，不能记作服务回归通过。修正真实文件名并增加load测试后：生命周期/assistant.test/dictation-controller合计28/28、4747.153625ms/exit0。dictation-controller包含本地原生宿主受控检查，不是物理按键/真实麦克风。新增源码是JS，不改原生；完整回归/文档后记。Tauri未导入LocalASR，旧debug/WebView成功复用，不重建无变化的嵌入壳。

## 全目标保留

当前新壳仍未启用音频/Codex，release仍受限。本修正仅语音接线前生命周期安全条件，不是完成语音迁移。T0–T4/B1–B8、历史74轮11失败1取消/76轮3超时、长期保留断电、真实迁移备份回滚生产单消费者、许可SDK版权NOTICE/MPL持久源码历史20全文422审查、最终来源签名公证更新信任、唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOS安装Windows构建封装真机仍缺证据。T1未整体验收，完整新版未交付、未安装，release关闭。生产应用、真实配置/.local/未动，无新goal_verdict调用或成功登记。

### 首次完整检查与日志格式修正

首次文档146项145通过1失败（日志缺少规则要求的“遇到的难题”字段），随后已启动的完整回归1424项1423通过1失败、58899.729042ms/exit1，同一日志字段断言失败，无取消。此失败保留，不写成首次全绿；修正日志为独立“遇到的难题”“处理方式”字段，不改断言或产品代码。确认原回归实际结束后验证修订文件并运行修订后的完整回归，不以专项替代完整检查。

### 第84轮修订后实际结果

北京时间2026-12-04 17:10:09 +08:00记录。修订日志后的文档146/146、364.002334ms/exit0；完整默认并发npm test 1424/1424、58539.75075ms/exit0，无失败取消跳过。此前1423/1424失败保留，不将后次通过写成历史稳定性根因闭环。相关28/28与完整检查包含本机受控宿主测试，仍不是实际语音/物理桌面或跨平台验收。

原始证据/private/tmp/moss-r84-repro.log/exit、related.log/exit、related2.log/exit、docs.log/exit、docs2.log/exit、full.log/exit、full2.log/exit；普通补推与独立ls-remote记录push-existing.log/exit及remote-existing.txt/err。新提交普通push/远端精确核对另报。现有生产应用/真实配置/.local/未动，T1未整体验收，完整新版未交付、未安装，release关闭。
