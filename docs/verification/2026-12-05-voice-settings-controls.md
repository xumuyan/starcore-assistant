# SC-20261205-048 设置页原生生命周期控制

设置页SidecarControls接入独立VoiceControls：默认关闭、用户点击voice_open/status/close，不依赖Node启动；显示辅助就绪而非收音，权限状态只展示不申请。单个in-flight动作、严格状态回执/关闭回执，失败uncertain保留关闭按钮，不把超时/拒绝当已关闭。unmount只抑制迟到publication，Rust仍持有进程直到显式close/app exit，不冒充取消/回收。无自动启用、隐藏重试或录音播放/热键。三个既有构建生成ACL与本批纳入跟踪，包含allow/deny闭合命令。

专项5/5、110.050541ms/0，覆盖默认关闭、串行/拒绝伪造状态、关闭失败不报成功及卸载迟到。新增实际nonPersistent WKWebView合成transport组件检查：启用就绪尚未收音、拒绝转uncertain、关闭确认及精确命令序列；首次/二次失败源于evaluateJavaScript返回Promise及未等React提交，改void异步表达式并等待提交，未延长30s检查时限或删断言。最终VOICE_CONTROLS_WEBVIEW PASS/0。不是真正Tauri invoke，未启动native/模型/音频/权限；真实invoke和设备验收仍未完成。

debug15.66s/0（初版），最终构建与完整回归另记。本批无原生代码修改。新控件仅隔离debug设置，不是两功能主页面完整交付。后续继续采集/播放/热键命令和事件泵、ASR模型与Node音频、沐言唤醒识别回答播放字幕继续停止、独立听写跨应用安全插入和完整复制回退。真实设备未验收，T1未整体验收。生产MuYan.app/.local/私人配置模型未读未改，微信停用保持。

最终验证：完整npm test 2128/2128、243998.032291ms/0，无fail/cancel/skip（在新增文档断言前启动）；新增文档断言另由相关/文档227/227、3162.706ms/0覆盖。最终debug1m09s/0。git diff --check通过。未改原生代码，本批未重复原生/mac非安装构建（上一轮证据不冒充本批新结果）。最终WKWebView VOICE_CONTROLS_WEBVIEW PASS；前两次失败保留，不作为实际设备通过。
