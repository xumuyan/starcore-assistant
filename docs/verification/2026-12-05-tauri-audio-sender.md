# SC-20261205-033 页面音频分帧发送协调器

北京时间：2026-12-05 09:58:02 +08:00（记录时间）。完整T0–T4/B1–B8范围不变，T1未整体验收，完整新版未交付/未安装。

现有createRequestController新增audio(Float32Array)。惯例为16kHz单声道，800–384000样本，有限且abs≤2；输入没有可验证的采样率元数据，不能证明真实16kHz。同步保留一份样本快照后显式DataView Float32LE转码。32768字节分片，最大1536000字节/47片；每片等待原有sidecar_request回复后才能发送下一片，最后一次audiocommit。这里的传输回复不是事件绘制ACK，也不是ASR完成。audio返回true仅表示提交请求收到回复；完成/错误/字幕仍通过原请求事件和精确commit(event)机制。

上传拥有独立owner，保留现有单IPC busy/请求槽/事件ACK；上传期间拒绝text/history/configure/restore等新工作，暂停自动poll与上传竞争。开始请求未返回ID时cancel只登记意图，返回ID后发送一次cancel，不传PCM；已获得ID的在途分片由原有cancelIntent串接，取消后不发送其余片或commit。publish重入cancel不会重复提交cancel。dispose使后续IPC失效，不擅自宣称原生工作已取消，真实清理由宿主停止/关闭负责。传输错误不重试、不继续commit；永久不返回的IPC仍持有容量，未新增超时。

默认关闭保持不变：没有UI启用按钮或麦克风入口，没有renderer音频配置接口、ASR工厂、模型包、权限或真实收音。audio方法目前是可调用的控制器接线点；未通过实际WebView调用该新增audio方法。Node真实会话测试为显式注入的合成adapter，不是有效本地模型/音频设备/真人语音验收。快照、LE字节、每片字符串及base64有复制成本；有界单帧不等于总RSS、GC及时回收或安全擦除。

验证：
- 旧实现6项均因audio方法不存在而失败；实现后6/6、319.275125ms/0。
- 补充开始publish重入取消与实际createRequestSession/原事件ACK测试后8/8、326.879334ms/0；完整相关66/66、1072.831041ms/0。最大PCM快照/47片/offset/行界限、非法样本、开始/分片取消、dispose、并发与publish重入、传输失败无重试、Node会话40000字节精确样本/2片/1次commit/1次ACK均覆盖。
- debug构建8.67s/0；两轮实际合成WebView回归PASS/源未变/0；完整npm test默认并发/原截止2071/2071、316459.593917ms/0，零失败/取消/跳过；文档初检207/207、907.587958ms/0，最终diff另核对。原生代码未变，复用032原生77/77、mac非安装构建与此前两轮合成WebView证据，不重复构建旧Swift。
- 032恢复发布：独立查询远端为1db1a4f后普通push成功；独立remote精确b8c42a6569e6bdc67600064d6ad578b9152dd862。历史推送与查询超时不抹除。

遗留完整语音链：采集/降采样/VAD/帧排队策略、音频配置UI/受信工厂与原生模型包、正常系统权限、唤醒/连续对话/声音/字幕/右Ctrl跨应用听写/取消/退出真实设备验收。audio: false、codex: false、bundled runtime not available及platform isolation not implemented继续保留。全目标其余视觉焦点多屏DPI/Spaces睡眠/可访问性、真实配置/加密历史迁移/备份回滚/生产单消费者、供应商/Codex原聊天/默认Beam/受限浏览器/微信付款手机、永久阻塞/总资源/断电、许可持久源码分发/来源签名公证更新信任/macOS安装回滚/Windows独立构建真机均未整体验收。145回归18项失败/中断根因未定位，后续通过不抹除历史或证明长期稳定。

未读取原.local/、真实配置/模型/音频；未安装或替换现用沐言，未启用微信，未付费调用或启动真实浏览器。

对应Git提交：本条所在提交，feat: [SC-20261205-033] coordinate bounded renderer audio uploads。推送及独立远端状态按实际核对。
