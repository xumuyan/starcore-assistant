# SC-20261205-008：语音润色后的聊天请求归属

## 范围与实现

真实AssistantService.text路径持有每次请求自己的AbortController，60秒timer只abort该controller，不再访问可被新请求替换的this.controller。DeepSeek润色失败先检查generation与本次signal，取消后不发notice、不继续发聊天；有效请求的润色失败仍保留原文、一次fallback、一次聊天，不增加付费重试。调用云桥前及同步state回调后复查，避免回调取消之后仍发网。收到聊天结果先验证归属再发usage；usage回调后再检查，不继续过期answer。原60秒/润色10秒预算不变；没有使cancel变成真实资源异步drain，没有开启新壳音频或Codex。

## 已执行证据

- 开始HEAD 09facdb0ea60cca323a7c86d075db3211b461830，跟踪干净/原.local/未读。读取119原始full1678/1678、debug/WebView成功exit0及push0、独立远端exact09facdb成功记录，未重复119成功操作。初读不存在test/assistant-service.test.mjs返回错误后定位实际test/assistant.test.mjs；未写文件/安装。
- 先行5项4失败/1通过、191.090333ms/exit1（r120-red）：取消润色后无新请求会发过期notice/thinking；有新请求会错误发网；旧timer误abort新请求；过期结果发usage。未取消fallback基线通过。
- 修复后相关38/38、853.450917ms/0（r120-related）。
- 最终相关80/80、1036.841041ms/0（r120-related-final）；新增9项generation测试与2项HTTP测试。分别覆盖无/有新请求的取消润色失败、旧timer与清理、过期usage、正常fallback、3个同步state回调边界与usage回调取消。
- 2项真实loopback HTTP测试使用真实fetch/JSON读取，在headers/body阶段abort后等待服务包装层显式release；同时开始新聊天，旧流程不能发新聊天/事件，也不能清掉新controller/busy。实际旧HTTP response close已等待，新聊天为受控响应；只发本机HTTP与合成凭据，不调用供应商。各5000ms，其他新增3000ms；临时SQLite加密历史，待工作结算、服务器关闭、DB close后删除临时目录。
- 原始文件 /private/tmp/moss-r120-{red,related,related-final}.log/.exit。构建、WebView、完整与文档结果后记，未执行不预填。

## 完整目标与边界

当前cancel仍同步，取消不等于完成、回滚或释放真实音频资源。controller归属修复不限制多个未结算旧请求的总资源，不升级Codex提交、Fish播放、提醒、ASR或所有事件回调的重入；服务级统一异步drain及永久阻塞策略仍待完成。本机HTTP不是供应商TLS/TCP-RST、真实模型/麦克风、物理播放、Windows或断电验收。已写入user历史不回滚。

完整T0–T4/B1–B8范围未缩减：真实唤醒连续对话声音字幕右Ctrl跨应用听写，完整历史设置与生产配置加密历史迁移备份回滚单消费者，真实供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收，参考视觉焦点穿透多屏DPI/Spaces睡眠/键盘VoiceOver，长稳永久阻塞总资源断电恢复，许可持久源码分发来源签名公证更新信任，macOS正式安装回滚与Windows独立真机验收仍未完成。audio: false、codex: false、bundled runtime not available仍在；T1未整体验收、完整新版未交付/未安装。未读原.local/与生产配置，未替换生产应用，未成功登记goal_verdict。

## 最终执行结果

- debug8.34s/exit0；两轮实际合成WebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r120-build、webview）；不是物理音频/键盘验收。
- 默认并发完整npm test1690/1690、185477.369625ms/0，0失败/取消/跳过/todo（r120-full），本轮一次完整回归，不改预算/并发；全量后仅文档与当前计划结果文字更新。
- 无Swift/Rust源码修改，原生证据复用115成功记录；本轮嵌入JS重建/实际WebView。未安装/未读生产数据。
- live remote-before status0，09facdb0ea60cca323a7c86d075db3211b461830，确认119已经上线，不重复旧推送。提交后普通push与独立查询按实际结果报告，不预填。
