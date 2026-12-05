# SC-20261205-037 当前两功能范围与旧内核接线核对

北京时间：2026-12-05 13:02:31 +08:00（源码核对记录时间，不是设备验收时间）。用户连续明确：以现在对好的前端页面为准，内核逻辑沿用苹果版，只先完成监听关键词后对话、独立语音识别/听写两个大功能；不要求全部Rust重写，能完成功能即可。本记录优先于历史全面重建任务排序，但不删除历史失败/后续范围。

## 当前交付边界

- [ ] 唤醒对话：用户启用监听→关键词“沐言”→识别→旧聊天→播放与字幕→继续说话/取消/退下退出。新页面状态来自实际事件，不以合成动效或命令提交当作完成。
- [ ] 独立听写：沿用旧启动方式（保留用户旧快捷键选择/右Ctrl能力）→收音→识别→原有文字输出与失败复制回退；不进入聊天回答，Esc取消。跨应用写入涉及系统权限，必须正常授权，不能后台自动授予。
- [ ] 两链路共用旧ASR时互斥、取消归属/迟到事件/播放结束恢复监听/整壳退出先在隔离合成测试验证，再做真实麦克风验收。正常播放完成与取消都必须对应实际回合，不能用同一泛化成功ACK替代。

项目选择、Codex交接、加密数据改造/迁移、微信提醒、浏览器等暂不接入新页面，不重构或删除已有实现。旧聊天依赖的本地memory/加密存储仍保留基础依赖，不等于本期要做历史/加密管理页面。只接页面实际需要的功能与设置，不自动保存临时PCM，不迁移真实配置/密钥。现用MuYan.app不安装替换，.local/不读取不改，微信停用状态不动。

## 核对到的真实可复用入口（仅源码，不启动旧host）

|职责|既有入口|本期处理|
|---|---|---|
|唤醒采集与16k单声道转换/分段|client/Microphone.swift，onSegment|保留实现，提取必要宿主接线；用户启用后才请求/开始采集|
|识别/关键词/聊天|src/assistant-host.mjs → AssistantService、LocalASR、setAssistantListening|复用模块，不重写ASR与供应商；不直接spawn默认host读取用户目录|
|独立听写协议|src/assistant-dictation-host.mjs（AssistantDictationHost）|复用dictationPrepare/Chunk/Finish/Cancel与共享ASR归属|
|快捷键/录音/文字输出|client/DictationController.swift及DictationRecorder/Hotkey/Paste|保留行为，通过已有host协议抽接；面板必须映射新页面，不能只留下旧面板|
|播放/系统声音/结束回执|client/AssistantBridge.swift及AssistantPlayback|复用播放身份管理/暂停收音和结束回执；桥本体不能整块复制|
|新壳窗口与IPC|desktop/src-tauri、desktop/frontend|保留现在页面视觉，Rust管理受管进程与通信，新增必要接线，不要求算法全Rust|

AssistantBridge依赖AppDelegate、旧窗口、LocalAssistantVault、ReminderBanner、pet/task等，并且init读取旧preferences；startHost读取旧keys，默认host在模块顶层实例化CodexTaskStatus/AssistantService/提醒。**因此旧代码“可复用”不等于旧桥可直接装进Tauri**；直接调用旧host/旧桥会违反隔离和本期范围。AssistantService已有dir、getTargets/getThread等依赖注入与migrateRequests开关，但configure仍会targets()，需要明确无Codex依赖的注入。不得把临时HOME当完整隔离，也不自动导入旧凭据/模型路径。

旧rust-host/src/serve.rs注释与分支表明为分阶段实现，不能当作完整语音后端直接替换Node旧链路。desktop现有isolated adapter/PCM上传可保留历史检查点，但暂停继续扩展自建音频后端；bootstrap仍无受信ASR工厂，旧代码已存在不代表新页面已接通。

## 后续依赖顺序（未验收，不做完成勾选）

1. 先用可注入的旧业务模块构造隔离语音会话：显式临时root、假ASR/假网络、禁用目标发现/提醒/浏览器/Codex；验证两功能协议事件与取消，无真实目录/网络/模型访问。复用已有service adapter及其清理约束，避免另造平行服务。
2. 复用Swift采集/播放/听写controller做最小受管辅助程序；不依赖旧AppDelegate/旧配置库；与Rust进程通信关闭要等待实际资源释放，权限仅用户显式启用。先对helper做隔离构建和合成协议测试。
3. 新页面绑定真实事件；唤醒与听写互斥/停止/错误/字幕/播放身份与复制回退分支验证。实际WebView通过不等于物理设备通过。
4. 用户明确提供会话配置/模型后才做真实唤醒→回答播放字幕与独立听写验收；不自动探查私人模型或读取旧配置。只在两大功能真实验收后讨论安装替换，范围外功能不作为本期交付前置。

历史恢复15s/原生fixture30s超时不删除、不放宽截止、不降低并发/行数，也不再把单独排查最大行恢复当作两功能开发唯一前置；完整回归失败仍阻碍发布验收。原145中断失败等历史未解释，不因本次范围调整变成通过。T1未整体验收，完整新版未交付/未安装；本批只完成范围确认与源码入口核对，没有新增可用语音能力。

## 本批验证

文档检查首次遗漏类名1项失败，补正文后211/211、593.778916ms/0；最终完整npm test默认并发2081/2081、165662.854959ms/0，无fail/cancel/skip，git diff --check通过。本次未复现历史超时不代表根因闭环。本批未改产品/原生/前端，不重复构建/麦克风权限申请或WebView检查冒充接通。对应Git提交：本条所在提交，docs: [SC-20261205-037] prioritize two voice features using existing engine。
