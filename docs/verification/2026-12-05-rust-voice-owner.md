# SC-20261205-043 Rust拥有原生语音子进程

新增VoiceHelper Rust所有者，显式绝对路径、无默认启动/路径发现；复用sidecar_process的posix_spawn、CLOEXEC_DEFAULT和描述符白名单，native无eval参数/无继承环境，原Node入口参数和lease保持。启动校验ready/version；闭合命令字段及65535bytes命令上限，Swift继续校验UUID/模式/权限，Rust事件仅检查JSON对象及type（完整事件语义及音频会话身份校验尚待接线）。读取64KiB有界/3s截止，写入3s截止；关闭stdin后3s内轮询实际waitpid，必要kill再wait，未回收时保留Child所有权。Drop兜底。等待退出不等于磁盘擦除/安全沙箱，空环境不等于隔离所有系统服务。

新增显式开发编译入口及check-voice-helper.mjs：临时编译Swift后给Rust测试指定MOSS_TEST_VOICE_HELPER，测试真实启动/握手/status/禁用hotkeys/EOF退出/重复close/关闭后拒绝send，绝不有效采集或播放、不开权限对话框。默认cargo未设置该变量时真实helper测试函数直接返回；不可把这种81项绿作为实际启动证据。本批执行带真实helper路径全native及独立检查器。

## 实际证据

- 初次cargo编译调用35s工具超时，中断后日志止于依赖编译、无cargo/rustc进程；续跑而不假定成功。
- 带实际Swift二进制路径全native81/81、4.81s/0；独立检查器VOICE_HELPER_OWNERSHIP PASS/0。
- JS相关11/11、543.792583ms/0。完整回归及非安装mac构建结束后另记。
- 旧installTap macOS27弃用警告保留。既有成功上轮回归不重复执行，本次仅验证新增批次。

## 尚未交付

这不是产品入口：尚未加入Tauri调用/包内helper资源，显式路径只受开发调用者指定；尚未音频事件业务UUID/完整语义校验、ASR工厂/模型、音频发送/主页面绑定。真实右Ctrl/Esc/麦克风/播放未验收；跨应用插入/复制回退、沐言唤醒回答字幕继续停止均需继续完成，完整目标未完成，T1未整体验收。当前read_event为同步3s有界API，后续必须在专用工作线程使用，不能置于UI线程；事件流错误后必须关闭而非继续接受截断帧。不得由本批测试宣称生产可用。生产MuYan.app/.local/私人配置模型不读取不更改，微信保持停用。

最终验证：完整npm test 2114/2114、172585.326333ms/0；debug Tauri build --debug --no-bundle/0，生成既有debug probe；mac --ui-only --no-install/0，仅dist构建未安装。以上均不替代设备验收。
