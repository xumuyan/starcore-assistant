# SC-20261205-038 现有隔离adapter复用旧独立听写

本批是037新文档的第一项代码接线，不是两功能交付。复用src/assistant-dictation-host.mjs及其原DictationService，不另建ASR/听写实现，不启动默认assistant-host。现用应用/真实配置/模型/.local/未读未动，微信停用不变。

## 改动

- createServiceAdapter在显式start时以同一AssistantService/ASR创建AssistantDictationHost，保留原临时root/无目标发现/无Codex/无提醒与无网络默认。构造/import不启动服务。
- 宿主API configureDictation(boolean)显式启停；默认关闭，开启前必须已有可信factory与显式configureAudio模型准备，禁用听写润色网络。原配置/模型验证/加载逻辑仍属旧AssistantService，复用prepareASR避免另一套模型加载实现。
- dictation(event)仅接收闭合Prepare/Chunk/Finish字段、UUID、原8块上限/18秒片段、有限Float32/base64，先校验再预约唯一pending槽，快照后异步执行。原序号/总长/静音/结束检查继续由旧DictationService处理。当前固定校验不是新的IPC协议，不支持任意renderer命令。
- 听写活跃期间禁止audio/text/配置/历史等共享服务操作；pending准备或推理期间同样占有唯一槽。全局cancel取消旧听写并停监听，generation抑制迟到事件；既有cancel不等于推理实际结束，禁止重入直至pending实际settle。
- close先停止事件与新准入、取消会话、等待pending和旧dictation drain，再dispose ASR与关闭数据库。永久不settle继续持有资源，不伪称释放。旧cancel、cleanup首个falsy错误约束不变。
- 旧dictationError/Ready/State/Result保留，不转换成聊天消息；听写结果不写聊天memory，不播放、不自动润色。操作Promise完成≠dictationResult成功，具体业务结果必须消费事件；未知ID沿用旧行为无结果，不冒充成功交付。

## 当前限制

入口仅可信宿主/模块测试调用，未开放Rust/wire/前端按钮/麦克风/右Ctrl。bootstrap仍无ASR factory，现有audio配置失败回退不变；假ASR+无效合成模型不代表真实模型可用。后续先补两模式协同/事件运输，再最小Swift受管辅助能力与现有前端绑定，不将旧AssistantBridge/默认host的真实目录副作用带入新壳。

configureAudio仍是前批API，speak:false保持不变；本批不接声音，不能据此声明唤醒回答播放字幕闭环。当前configureDictation沿用已有可用audio能力作为启用前提，并非最终UI设计。取消会禁用audio，恢复需显式重新配置。dictationCancel单会话协议尚未开放，本批使用adapter.cancel全局停止；不得假称已接好Esc/右Ctrl或精确单会话取消。

## 验证

新增7项旧协议真实模块测试：默认关闭/显式启用、真实隔离memory无听写写入、无聊天/播放、无目标发现/网络、严格畸形输入、取消推理保持占用、close等实际settle再dispose、活跃录音关闭、错误ID不取消现有会话、旧序号失败事件及重配置互斥。所有数据为独立临时合成数据，未使用模型/网络/系统输入。

相关5文件71/71、504.873583ms/0。debug构建7.95s/0，实际两轮WebView start/service/ping/stop与T1_RECOVERY_SOURCE_UNCHANGED/PASS/0，证明既有受管链路未回归，不证明新dictation已走Rust/WebView。无原生源码修改，不重复旧mac构建作为新证据。完整npm test2088/2088、198407.755333ms/0，无fail/cancel/skip；后追加文档检查212/212、1501.549916ms/0，分开记录，不冒称新增文档检查计入该完整计数。git diff --check通过。

T1未整体验收，完整新版未交付/未安装。037文档两功能与后续范围不缩小，旧历史测试失败不删除、不放宽原截止/并发/行数。对应Git提交：本条所在提交，feat: [SC-20261205-038] reuse legacy dictation in isolated adapter。
