# SC-20261205-030 新壳音频适配器

北京时间：2026-12-05 08:08:29 +08:00（记录时间，非真机验收时间）。

本批为T0–T4/B1–B8完整目标中的服务接线准备，完整新版未交付/未安装。旧客户端与真实配置、原.local/、微信停用状态不变。143的普通补推exit0，独立实时远端精确3c512834c9950bc2df5c7d233618e51b9455034d；不重跑143成功检查。

createServiceAdapter接受可选同步createASR工厂，在显式start时获取能力，构造不调用工厂。默认无工厂、音频默认关闭；现有sidecar bootstrap没有提供工厂，生产新壳仍audio: false。没有开放新的IPC/权限/麦克风，没有打包或自动发现原生模型。

configureAudio只接受enabled布尔与显式绝对modelPath；关闭时路径必须空。先占在途槽再调用服务，await prepareASR，校验代际/关闭状态后发布就绪。配置只保留会话内，configure沿用现有speak:false等限制，不发capture。audio先检查槽/启用及严格base64、16kHz Float32 mono样本、800至384000个采样、有限且绝对值不超过2，再交给原AssistantService的唤醒链路。受理事件报error状态时请求拒绝，不把处理失败当成功。

cancel关闭监听/使准备结果失效，但保持在途槽直到实际推理settlement；close等待启动、操作与取消后，再await ASR.dispose并独立关闭加密SQLite。ASR引用先退休，不重试不确定释放；首错含undefined不被后续错误替换。启动失败同样等ASR释放，close可在释放期间加入而不提前关闭DB。停止监听不主动卸载缓存，完整close才释放；永久阻塞仍可能永久等待，不是物理原生free证明。

验证：

- 新增17项实现测试。红灯11/11失败，188.912416ms/1，缺接口/工厂未调用/未释放。初次相关64项63通过1失败：测试用replace(/==$/)没有改变单padding的样本，故误把合法PCM当非法；改为截去一字符，未放宽产品校验。
- 最终相关87/87、3826.141ms/0，零失败/取消/跳过；包括服务、关闭、配置排空、协议、音频配置/PCM/合成ASR受控load、推理和dispose、取消重入、启动失败释放与首个falsy错误。
- 使用真实临时加密SQLite、合成ASR和22字节无效GGUF占位，仅作exists检查，不作为有效模型；另有实际LocalASR实例的缺失路径拒绝和空缓存关闭检查。未调用有效模型推理、麦克风、付费网络、设备播放或真实浏览器。不是人声/原生推理/物理释放验收。
- 首次受影响Tauri debug构建5.54s/0，实际合成WebView两轮T1_RECOVERY_SOURCE_UNCHANGED与T1_WEBVIEW_CHECK PASS/0；后因启动失败释放改动重跑受影响构建与WebView，最终debug5.53s/0、两轮实际合成WebView同样PASS/source unchanged/0。旧Swift/mac构建未受影响，复用143非安装构建。
- 完整npm test一次2046/2046、174962.99475ms/0，零失败/取消/跳过/todo；文档204/204、567.638416ms/0，三个JS语法与git diff --check通过。原始记录/private/tmp/moss-r144-*，默认并发/原截止不变。

后续仍须接通受限PCM分帧IPC、可信原生模块和模型包、权限正常授权与真实采集、声效播放与语音UI、Codex和浏览器执行器。单帧字节上限不是总RSS或IPC队列上限。arbitrary getter重入与不可信注入不是本接口支持边界，工厂属于宿主受信代码；前端不能传入工厂。

完整目标保留：视觉/焦点/多屏DPI/Spaces睡眠、单消费者/真实加密迁移备份回滚、真实唤醒连续对话声音字幕右Ctrl跨应用听写、完整历史设置、供应商/Codex原聊天/默认Beam/浏览器/微信付款手机实收、永久阻塞/长期稳定/断电恢复、许可持久源码分发/来源签名公证更新信任/macOS安装及Windows真机交付均未整体验收。codex: false、bundled runtime not available、platform isolation not implemented仍未解除。T1未整体验收。当前无可用goal_verdict，不声称正式登记通过。

对应提交：本条所在提交，feat: [SC-20261205-030] add opt-in isolated audio adapter lifecycle。普通push及独立远端按实际结果核对，不预填成功。
