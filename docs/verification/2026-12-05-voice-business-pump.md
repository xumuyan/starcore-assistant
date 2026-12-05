# SC-20261205-049 原生业务命令与有界事件泵

VoiceBridge新增debug/settings ACL voice_send(action)/voice_next。动作只允许start/finish/stop/speak/hotkeys，复用VoiceHelper闭合字段/UUID/mode/text验证；输入拒绝不写pipe，不允许任意进程路径。默认仍关闭，不自动录音播放或热键。worker每5ms检查ready，用poll(0)避免闲置静默触发3s读超时，实际帧仍原3s截止；read_event严格Stream身份及PCM校验，错误退出回收。最多32事件，完整音频保留单槽时暂停读取，不调用take_audio、不丢弃PCM。不将accepted:true当执行完成，需消费后续事件。事件队列不投影audioChunk（Base64 PCM只保留在helper完整段槽），voice_next返回单个其余event/null和audioPending，不返回原始音频；真正Node消费者尚待接，单槽会背压而非伪造识别。stop显式丢弃pending PCM，继承旧取消语义，未证明安全擦除。

生命周期status只用于业务动作前；首次成功send后拒绝同步status，避免把业务事件误作status或插队丢失；应poll事件或显式关闭重开恢复status。close/exit仍实际join/reap。状态轮询不发业务命令；无事件返回null；32事件队列读满会暂停native读取，未证明持续采集消费性能。主页面未绑定这些新命令、原生完整音频到Node/真实ASR模型/权限未接，此为接线基础不是完整功能。

原生带真实临时helper90/90、4.91s/0：新增显式hotkeys:false（不启用热键）→accepted→实际事件轮询、未知动作拒绝、业务status拒绝/空poll/close。相关初5/5、102.157167ms/0。未启动录音/播放/权限/真实快捷键。没有真正Tauri WebView invoke，本批真实native测试不等于完整页面设备验收。完整回归及构建另记。

后续继续完整PCM Node运输及settlement、显式ASR工厂/有效模型、正式“沐言”识别回答播放字幕继续停止、独立右Ctrl/Esc跨应用安全插入和完整复制回退；T1未整体验收、真实设备未验收，范围不缩小。生产MuYan.app/.local/私人模型配置未读未改，微信停用不变。

最终验证：排除audioChunk投影后真实helper原生90/90、5.15s/0；相关与文档229/229、962.178042ms/0。首次最终native调用等待build lock时工具120s超时，检查无存活编译进程后才重新执行，未将等待日志当成功。首次完整2131/2129pass/1fail/1cancel/296744.000459ms/1（最大行恢复15s及许可证空白子进程status null），根因未闭环，不调整截止/并发/断言。最终完整2131/2131、191132.12ms/0，无fail/cancel/skip。Debug3m52s/0；mac非安装0有RUST_HOST_READY/APP_BUILT，无指定实际工具链异常。未真正WebView invoke或设备采集播放；git diff --check通过。历史失败不因重跑通过自动闭环。
