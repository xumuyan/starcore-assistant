# SC-20261205-034 隔离会话音频配置入口

北京时间：2026-12-05 10:09:21 +08:00（记录时间）。完整T0–T4/B1–B8范围不变；T1未整体验收，完整新版未交付/未安装。

RequestControls侧卡新增本会话音频设置（默认关闭），仅手动输入绝对路径，提交即清空草稿，不保存、不扫描、不导入生产设置。renderer的macOS-first预校验拒绝相对/控制字符/超过4096 UTF16单位路径、关闭时非空路径、未知属性；Rust和Node再独立严格校验。未新增Windows路径支持或声称Windows验收。

controller.configureAudio沿用单IPC与上传owner/activeRequest/事件队列互斥。UI只在audio-enabled/audio-disabled事件确认状态；点击后显示等待服务确认。以本次请求ID关联failed/cancelled结果，失败显示“未启用或状态未确认，请停止通信”，不显示成功。传输错误同样未确认。默认bootstrap没有ASR工厂，启用与关闭配置都会failed；关闭入口存在不是释放成功证明，可通过停止通信结束隔离会话。既有取消会使adapter关闭audio，但本批未增加独立权威状态查询；UI成功标签不构成持续readiness或物理资源释放证明。

未申请麦克风权限、无getUserMedia、未加载真实模型或音频。配置UI不是采集入口，默认audio: false。尚未接受信ASR工厂、模型包、正常系统授权、真实捕获/降采样/VAD/播放；不冒充“说沐言→识别→回答→声音→字幕”可用。

验证：
- 新增3项在旧实现失败（configureAudio不存在、UI不存在），exit1；第一次相关31/31、558.205375ms/0。
- 补充macOS预校验与Node对照/实际WebView自检源码约束后相关40/40、538.598167ms/0，涵盖非法草稿零IPC/不消费会话、启用与关闭闭合参数、真实默认createRequestSession+临时加密SQLite配置失败/无成功事件/无路径回传、双重路径长度/控制字符/未知字段/Unicode校验。
- 自检脚本新增固定合成路径/synthetic/never-read.gguf，通过真实DOM按钮→Rust→Node→失败终态→新请求身份/空队列/无路径回显/非乐观音频状态，之后仍继续现有联网/历史/文本回归。debug构建10.58s/0、两轮实际合成WebView PASS/源未变/0；文档208/208、851.083458ms/0。首次完整2077项/2076pass/0fail/1cancel、300476.083708ms/exit1：50000行认证test/desktop-restore-worker.test.mjs:63超15000ms（实际15059.264375ms），不能记完整通过。定向原文件9/9、4258.94425ms/0未复现，不证明失败根因；未改代码/并发/截止，第二轮完整2077项/2076pass/0fail/1cancel、347524.794125ms/exit1，同一用例15025.509459ms超时。两轮均不通过，本批未验收。首次populate开始39ms、authenticate5291ms、over-limit14988ms；第二次authenticate5807ms，worker9061ms退出且未完成全认证。只能定位截止前阶段，不能由此证明调度/硬件/代码因果。停止叠加采集功能，下一步诊断恢复性能；不放宽原15s测试/10s监督截止，不降低行数或默认并发。
- 原生源码未变，复用032原生77/77、mac非安装构建，不重复构建旧Swift。033已普通push且独立remote精确e838efef4a56d3de85285f13e00384b6922afbfd；最终文档207/207、1714.219834ms/0。

全目标遗留：真实唤醒连续对话/声音字幕/右Ctrl跨应用听写/取消退出设备验收，供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机，真实配置与加密历史迁移/备份回滚/生产单消费者，视觉焦点穿透/多屏DPI/Spaces睡眠/可访问性，永久阻塞/总RSS/GC/安全擦除/断电，许可持久源码分发/来源签名公证更新信任/macOS安装回滚及Windows独立构建真机。codex: false、bundled runtime not available、platform isolation not implemented继续保留。145回归18项失败/中断根因未定位，后续通过不抹除历史失败或证明长期稳定。

未读取原.local/、真实配置/模型/音频；未替换安装现用沐言、未启用微信、无付费调用或实际浏览器启动。合成路径只经配置验证，默认服务缺工厂即拒绝，不读取该路径。

对应Git提交：本条所在提交，feat: [SC-20261205-034] expose session-only audio configuration。普通push和独立远端以实际核对为准。
