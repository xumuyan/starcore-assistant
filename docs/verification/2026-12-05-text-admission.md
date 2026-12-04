# SC-20261205-013：文本入口回调前预约请求身份

起点6dee07165dd2399111f9b7a4c19d6a135dee3c8b，跟踪工作区干净，原.local/未读。124原118/1748/186、debug6.73s/两轮实际合成WebView成功记录已读取复用，未重复；其push128/最终query128失败保留。用户附独立验收为历史证据，不是本轮执行。本轮remote-before status128，RPC curl28低速10秒/expected flush after ref listing，没有实时哈希；123/124本地提交保留，未确认上线。

## 实现与兼容

text通过内容长度和busy校验后、stopAudio回调前预约generation。stopAudio、selectedProject元数据回调、user message和record后均检查本次generation；若取消或新请求替代则立即返回。project/chat沿用入口generation，不再在消息回调之后新建身份导致旧请求复活。正常聊天、项目答复、无key提示、显式Codex与休眠路径保留。无效或busy拒绝发生在预约前，不使活动请求失效；不修改云端60秒、Fish45秒、20MiB与读取调度预算。

## 验证

新增19项各3000ms，临时真实加密SQLite和合成fetch/Codex计数器，不发送真实供应商请求或Codex投递。首批16项旧实现15失败/1通过、235.484875ms/1；正常Codex计数原本通过，不冒充红测试。修复后相关134/134、1662.776625ms/0，最终137/137、1518.199792ms/0。原始/private/tmp/moss-r125-{red,related,related-final}.log/.exit。

覆盖stopAudio取消chat/project/missing-key/codex/sleep入口，user回调sleep/clear停止三种答复与持久化，stopAudio/user回调直接发起新请求而旧流程不覆盖controller/busy/history，metadata回调取消、record后取消保留既有写入但不联网，正常Codex单次dispatch，空/8001字/busy拒绝不使活动请求失效。所有临时DB关闭后清理；Codex仅受控入口计数，不是外部投递验收。

## 范围与限制

取消不是回滚；已发消息或已完成写入不会撤回。cancel仍同步，未建立全服务async drain；异常回调、configure内部取消、Codex已开始投递后的归属、ASR回调和永久不结算资源仍有待处理。本批不把generation检查当作真实资源释放或全局并发上限。

完整T0–T4/B1–B8范围不变：真实参考视觉焦点穿透、多屏/DPI、Spaces睡眠/键盘VoiceOver、生产运行时和单消费者、真实唤醒连续对话声音字幕右Ctrl跨应用安全写入、完整历史设置与生产配置加密历史迁移备份回滚、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源长稳断电恢复、许可持久源码分发签名公证更新信任、macOS安装回滚与Windows独立构建真机仍未验收。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在；T1未整体验收，完整新版未交付/未安装。未读生产配置音频模型聊天与.local/，未替换生产应用，没有成功goal_verdict登记。

无Swift/Rust源码修改，复用115原生成功记录；受影响嵌入JS本轮重建/实际WebView和完整回归结果另记实际输出。

## 最终实际结果

- debug6.91s/0；两轮实际合成WebView start/service/ping/stop，T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r125-build/webview）。未安装，不是物理语音/供应商验收。
- 默认并发npm test1768/1768、193400.607834ms/0，0失败/取消/跳过/todo，本轮一次全量，预算未放宽（r125-full）。全量后仅文档/当前计划结果文字更新。
- 再读service-adapter/runtime/isolation确认audio:false、codex:false、bundled runtime not available、platform isolation not implemented仍在；不因局部全绿勾选整项验收。
- 提交后普通push及独立查询按实际输出核对，不预填发布成功。
