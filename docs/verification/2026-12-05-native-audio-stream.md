# SC-20261205-044 原生音频身份与有界消费

Rust VoiceHelper新增闭合serde事件与Stream单会话状态。start/speak先验证小写UUID、模式/文字与互斥，再发送并提交本地状态；stop立即废弃待消费分段并等待native取消确认。捕获失败拒绝/取消和播放对象身份分别处理，热键toggle仍只是通知。

PCM复用既有Request::Audiochunk的canonical base64、Float32LE有限值/abs≤2验证，拒绝跨UUID、错误模式、乱序/重复offset、越界、截断、不完整End。段3200–1536000bytes/最多47片；听写0–7顺序、总PCM≤7680000bytes，自动120s上限结束也可接受；recordingEnded须匹配实际段数。完整audioEnd才返回Audio{id,index,bytes,chunks}，单段待消费时拒绝继续读取，调用者take_audio后才继续。不是ASR调用或持久队列。

VoiceHelper读取错误/非法事件会关闭输入并实际回收子进程；不会在错误流上继续读取。关闭释放未消费PCM；不是内存安全擦除。泛JSON事件已替换为闭合事件语义，但真实采集回压下退出行为尚待设备验收。

## 实际验证

初版合成Rust5/5。带实际临时Swift helper全native86/86、4.85s/0，独立检查器VOICE_HELPER_OWNERSHIP PASS/0；相关JS12/12、581.544542ms/0。覆盖完整合成PCM结束前不发布、未知字段/类型、跨UUID、乱序、非有限float、错误offset、截断、取消后迟到及播放互斥。native合成事件不代表真实麦克风。真实helper只status/禁用热键/EOF退出，不申请权限不录音不播放。完整回归/构建另记。

## 完整目标仍待完成

未接Tauri命令/打包、ASR工厂与有效模型、音频送入Node和产品页面，未跨应用插入/完整复制回退，沐言唤醒识别回答播放字幕继续停止闭环未完成，真实右Ctrl/Esc/收音/播放/跨应用未验收。同步接口仍必须专用线程使用。两个功能范围不变，T1未整体验收。生产MuYan.app/.local/私人模型配置不读取不更改，微信停用保持。

最终结果：完整2116/2116、195477.055708ms/0，无fail/cancel/skip；文档218/218、2531.647708ms/0；debug --no-bundle/0（2m40s）及mac --ui-only --no-install/0，均未安装。完整回归启动早于新增文档断言，该断言另由文档218/218覆盖。git diff --check通过；绿回归不代表历史失败根因闭环。
