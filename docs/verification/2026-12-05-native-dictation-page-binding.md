# SC-20261205-052 隔离听写页面原生命令接线

RequestControls新增原生听写显式控制：voice_send start/finish/stop、voice_next一次读取，完整audioPending后用voice_transfer，再显式dictationfinish(count)。默认关闭，无自动poll/start/hotkeys/speak/权限请求。仅隔离settings，未改正式主页面/原视觉。准备、Node空闲/无未ACK才允许start/transfer；辅助须先显式开启、麦克风正常授权、音频模型有效，否则既有错误保持可见。不假定written accepted代表已收音/停止。UI卸载仅抑制晚到publication，不冒充停止或取消。停止原生收音不同于取消Node识别，界面要求另用取消与停止听写会话。

RequestController.nativeAudio复用同一个command发布/DOM identity commit/ACK/取消调度，IPC只携session/id/dictation，不传PCM。一次native transfer占有uploading/busy，其他请求不可插队；开始时取消无outer身份则保留intent，回执后取消真实request并抑制结果。不以取消或卸载释放原生进程。显式上传成功后计数用于finish，最多8，仍需真实multi-segment/记录结束顺序验证；按钮手动逐事件读取并非自动语音闭环。

专项25/25、743.530708ms/0，新增4测试覆盖真实controller配合成invoke的原始对象DOM-before-ACK/拒绝拷贝ACK、取消等outer身份与抑制结果、dispose晚到结果及无自动capture/hotkey源码契约。未执行实际Tauri invoke/麦克风/跨应用/设备或新WKWebView，此证据不代表真实ASR。

第16轮独立验收/tmp/moss-r16-audit.W1qO1A/完整2135/2134pass/1fail/exit1：最大PCM子进程stderr含Node SQLite ExperimentalWarning，与恢复超时是两种失败；保留原stderr断言/警告，不屏蔽、不在本批宣称修复。上一批native93/93不当本批结果；当前批仅frontend，无native代码改动。

完整目标仍未完成、T1未整体验收：真实createASR工厂/显式有效模型/native依赖包装、PCM到真实Node及识别实测、正式单页“沐言”唤醒识别回答播放字幕继续停止、右Ctrl/Esc焦点安全插入/完整复制回退、整体取消时延与正常权限设备和原功能现场回归仍未验收。不得以隔离设置手动控制替代完整目标。未读.local/私人配置模型、不替换现用MuYan.app、不启用录音播放热键/变更权限、微信停用保持。

最终补录：匹配view.id的recordingEnded收到且audioPending清空才允许finalize；同一view.id只允许一次start，防止index从0重开而累计count错乱。实际顺序/多段仍未验收。相关/文档251/251、964.530416ms/0；此结束保护后专项/文档230/230、3178.394375ms/0，probe前端构建/0。完整2140/2140、220522.596958ms/0（本次未复现SQLite stderr，不能证明其根因已修复）。Debug3m17s/0；结束保护的JSX在Debug启动后另行probe build覆盖。git diff --check通过。日志/private/tmp/moss-r169-*。无native源码改动，本批未重复native/mac非安装；未执行实际Tauri invoke/新WebView/设备验收，不沿用历史充数。
