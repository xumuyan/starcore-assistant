# SC-20261205-039 旧听写请求与事件运输

## 实施与范围

继续037新文档目标，复用038隔离adapter，不重做UI、不引入另一套识别引擎。request-session/dispatchRequest闭合命令新增configuredictation、dictationprepare、dictationbegin、dictationfinish、dictationstop；默认bootstrap仍无ASR factory，不暗中读取模型/凭据/真实配置。configuredictation必须boolean，prepare/finish/chunk必须UUID及原计数范围，未知字段/无效序号不消费命令身份。输入在异步执行前快照。

独立听写块复用原audiobegin的createAudioUpload机制；dictationbegin明确id/index/bytes，再原audiochunk按精确request/offset上传，每块至多32768byte；原audiocommit后才调用adapter.dictation(dictationChunk)。保持64KiB命令、3200–1536000byte、有限Float32、单槽、显式提交、取消实际settle后清槽、单帧/队列预算不变。这里只是Node请求通道，尚未扩展Rust验证器/renderer，不能宣称已跨新页面端到端。

Prepare/Finish建立当前业务UUID投影，Chunk沿用业务UUID；dictationReady/State/Result只投影类型/业务id与允许的name/text，dictationError/Notice去掉原始message并给固定code。外层session/request/revision身份与ACK不变。无匹配业务ID的事件不传递；超限结果或未知状态失败关闭，不静默截断听写。实际旧状态loading/recording/transcribing/polishing被允许，独立听写不会变成聊天message。

原cancel只取消在途请求；录音活跃但无请求时用独立dictationstop调用已有adapter.cancel，默认不自动重开音频。这是全局停，不声称是单ID精确取消；旧停止/禁用listening行为不改。下一步仍需Rust/前端命令与事件校验，再最小受管macOS采集/播放/快捷键/输出复制回退及真实验收，完整目标不缩小。

## 验证边界

7项新增测试：真实dispatchRequest字节帧→request-session→旧隔离adapter/加密memory→假ASR→旧DictationService结果/ACK；严格输入；空闲录音停止；取消推理持槽与迟到抑制；异常隐私投影；异ID/重复poll/错误ACK/超限fail-closed；异步输入快照。测试使用合成无效模型与假ASR，无真实音频、网络或私人文件。

相关4文件40/40、865.060417ms/0；debug构建与现有实际WebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED/PASS均exit0。它们是旧受管链路回归，不是新增听写穿过Rust/WebView的证据。完整npm test2096/2096、205742.614667ms/0；后新增文档检查初212pass/1fail（缺精确Rust/renderer字样），补描述后213/213、1824.700333ms/0，分开记录。debug构建9.00s/0。无原生源码修改，无需把旧mac构建重新记为新证据。

独立验收上轮完整日志已核对：/private/tmp/moss-independent-full.log，总2089/pass2034/fail55/cancel0、82724.607625ms；可见spawnSync rustc ENOENT、stable missing manifest、SQLite实验性stderr问题。保留失败，不将本批环境显式Node24.15.0/Rust1.100.0通过当作55项根因已修复或验收通过。

## 未完成

Rust/renderer白名单、wire验证、页面事件呈现、正常授权收音、关键词唤醒→回答播放字幕继续/停止、右Ctrl/Esc/粘贴/复制回退、真实模型和跨应用验收均未完成。T1未整体验收，完整新版未交付/未安装。未读未动.local/、生产MuYan.app、真实配置/模型，微信停用不变。

对应Git提交：本条所在提交，feat: [SC-20261205-039] transport legacy dictation requests and events。
