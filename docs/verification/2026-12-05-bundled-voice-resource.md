# SC-20261205-046 包内原生语音资源

macOS cargo build.rs明确编译旧模块组成的Swift helper到dist/desktop-probe/voice-helper，mac专属Tauri配置映射Resources/voice/voice-helper，不污染非mac打包资源。编译helper不启动，不收音不播放不申请权限。Rust start_bundled从当前app的Contents/MacOS反推固定资源，拒绝非app、缺失、符号链接、非当前UID、组/其他可写、不可执行、非普通文件/超16MiB资源。不扫描PATH/HOME/.local/私人配置。校验不是签名验证，不是同用户替换防护或发行许可。

初版原生cargo失败：Tauri资源尚未生成；原安排在frontend构建不能覆盖直接cargo test。修正为build.rs编译、追踪5个client Swift源码及helper/build脚本变更，cargo和Tauri共用，不要求先手工构建。实际带临时helper全native87/87、5.06s/0（新增资源路径合成测试，既有helper惰性进程测试），测试只status/禁用hotkeys/退出，无录音播放/权限/真实模型。

新增固定资源路径、模式/UID/符号链接/执行位和异常路径测试。包内资源编译与解析仍未Tauri命令/正式页面启动，不声称语音闭环。后续继续受管worker命令、显式ASR模型和Node音频、正式两模式及跨应用安全插入/完整复制回退。沐言唤醒识别回答播放字幕继续停止、真实收音/播放/右Ctrl/Esc/跨应用未设备验收，T1未整体验收。生产MuYan.app/.local/私人模型配置不读不改，微信停用保持。

最终：相关含文档225/225、2426.094208ms/0；完整2122/2122、228642.062333ms/0，无fail/cancel/skip（完整启动早于新增文档断言，该断言单独覆盖）；debug最终--no-bundle/0（3m23s），mac非安装/0且RUST_HOST_READY/APP_BUILT，无新增工具链异常；git diff --check通过。实际tauri bundle --debug --bundles app/0，包内Resources/voice/voice-helper 290304bytes与构建源逐字节相同；直接运行该包内helper，仅status+EOF，BUNDLED_VOICE_INERT PASS，未打开整个app/不录音播放/无权限改变。包内helper SHA256记于临时日志/private/tmp/moss-r163-bundle-inert.log。该本地debug资源检查不是签名/公证/安装/分发或实际设备验收。

045上线恢复：远端查询成功确认仍2384896后普通补推，ls-remote精确28a48837bdfd3af3871809be763d23d2e552a3e8，未强推。
