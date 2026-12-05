# SC-20261205-031 Node 私有音频分帧协议

北京时间：2026-12-05 08:28:04 +08:00（记录时间，非真人验收时间）。完整T0–T4/B1–B8范围不变，T1未整体验收，完整新版未交付/未安装。

新增configureaudio、audiobegin、audiochunk、audiocommit。默认关闭：真实bootstrap不注入ASR，configureaudio返回失败，audiobegin要求adapter.status().audio严格为true。没有新增Rust命令/页面权限/模型发现/麦克风授权，不能通过新壳页面收音。配置只接受enabled/modelPath闭合字段，模型路径沿用绝对路径校验；路径不投影回事件。

单段声明3200至1536000字节且4字节对齐，开始时预分配一个Buffer并预约请求身份；单片32768字节，末片精确余量，无片段数组。偏移必须等于已接收字节数，请求ID必须精确，base64必须规范，Float32 LE每样本有限且绝对值不超过2。以16kHz mono约定解释；协议本身不检测真实采样率。最大47片，JSON命令仍小于原65536字节界限。发送方等待逐片回执；提交前不会推理，未收齐/重复提交/重放/额外字段/越界拒绝。

开始上传占用原请求槽，禁止交错聊天、恢复、配置等。提交后沿用原事件队列/显式ACK与terminal归属。取消丢弃未提交Buffer并resolve上传gate，不把取消当完成；等待adapter.cancel实际settlement。已提交推理仍等实际Promise，迟到事件不转发。close释放未完成上传，等待现有关闭和operation；发生清理错误仍失败。Buffer引用释放不是安全擦除/立即GC；转换base64和服务解码存在额外副本，固定单段界限不是总RSS上限。未发下一片且不取消/关闭会继续占槽，没有新增超时；永久阻塞策略仍未解决。

验证结果：

- 新增初始9项在旧实现全部失败：145.427875ms/exit1，均因命令缺失或能力拒绝预期不符。保留原始红灯。
- 相关首轮66/66、3799.169542ms/0；追加真实管道和默认bundle拒绝后68/68、4349.073542ms/0；最终71/71、4385.270167ms/0，无失败/取消/跳过。
- 实际Node子进程pipe：47片最大PCM，经生产request-session/dispatchRequest的严格JSON边界，回执逐片读取，最终SHA256精确一致，事件ACK并排空后自然close0/null。每响应3s、5ms轮询、watchdog4s/测试5s、stderr65536界限；未增加原有测试截止或修改并发。该子进程使用合成接收器，不是实际模型推理。
- 真实临时加密SQLite+生产service-adapter+显式合成ASR：配置、PCM分帧、推理调用、终态排空、关闭dispose一次；22字节无效GGUF仅作exists占位，不加载有效模型，不读取真实模型/音频。另有实际生产bundle在无工厂时失败且不发capture的检查。
- 受影响Tauri debug构建6.44s/0；两轮实际合成WebView检查PASS/T1_RECOVERY_SOURCE_UNCHANGED/0，证明原有页面链路回归，不证明新增音频经过Rust/WebView。旧Swift源码未变，复用143非安装mac构建。
- 145完整npm test中断，日志已记录18项失败且未产生最终exit文件，不能记完整通过；原失败详情未完整输出，根因未定位。146续接定向诊断6个文件66/66、9549.887ms/0（原截止/默认并发不变），只说明当前定向未复现，不解释历史失败。文档初检205/205、461.400958ms/0；146完整npm test默认并发/原截止2061/2061、245557.560292ms/exit0，零失败/取消/跳过；不抹除145失败/中断，也不证明长期稳定。原始记录/private/tmp/moss-r145-*；未读原.local/或真实配置，未安装、未付费请求、未打开浏览器、未启用微信。

144提交35498c1002af3e902c79c67231b696443fa82e25起始跟踪干净；87/2046/204、debug/WebView原日志exit0一致，未重跑。144最终文档耗时521.478292ms，567.638416ms为初检。145起始实时remote查询45000ms超时，随后实时查询确认远端3c512834c9950bc2df5c7d233618e51b9455034d，普通补推exit0，独立remote精确35498c1002af3e902c79c67231b696443fa82e25/exit0；144现已确认发布。

后续：Rust严格命令枚举/投影与发送方分帧、受信ASR模块打包/模型路径选择、正常系统权限/采集、声音字幕与听写、Codex/浏览器执行器；真实加密配置历史迁移/备份回滚/生产单消费者；视觉焦点穿透/多屏DPI/Spaces睡眠/可访问性；真实供应商/Codex原聊天/默认Beam/浏览器/微信付款手机；长期稳定、永久阻塞/总资源/断电；许可持久源码分发/来源签名公证更新信任/macOS安装回滚/Windows独立构建与真机验收均未整体验收。audio: false、codex: false、bundled runtime not available、platform isolation not implemented的默认边界未解除。

对应Git提交：本条所在提交，feat: [SC-20261205-031] add bounded audio upload protocol。普通push与独立远端状态按实际结果报告。
