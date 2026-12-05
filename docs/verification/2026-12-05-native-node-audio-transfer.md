# SC-20261205-051 原生完整PCM到Node上传接线

新增debug/settings voice_transfer(session,id,dictation)命令，不接收页面PCM/路径。VoiceBridge worker核对业务UUID后取出单槽完整Audio（原生Stream校验完成，携mode/index/bytes/chunks），同步消费者直接传给sidecar.upload_native。stale id只拒绝不取走/关闭新段；mode与dictation必须一致，不把对话音频冒充听写。一个sidecar锁覆盖begin/chunks/commit，复用已验证session/sequence及原3s每响应边界，避免页面请求插队。

上传前再次验证长度/连续offset/PCM/chunk预算/业务ID/mode，最多47chunk、1536000bytes，未通过不begin。Node分配outer request后每chunk绑定该request而非业务UUID，检查chunk回执owner无event；commit返回原Reply供既有poll/DOM提交/ACK，commit不是ASR完成。失败不自动重试：sidecar完整退役回收、native worker退役并reap，不以逻辑取消替代settlement。已take的PCM不会重新入槽/盲目重传；不证明磁盘安全擦除。执行期间worker及sidecar锁持有，后续stop须等当前上传响应settle；不是即时取消，最多49次原有3s响应边界，尚需改善整体取消延迟与产品验收。失败回执/上传不代表识别完成，主页面未调用voice_transfer。

本批native初93/93、5.02s/0，mode与stale行为检查后最终93/93、5.16s/0；显式实际临时helper，新增3个上传单测使用合成Node Reply（两模式begin/request身份、未完成拒绝/失败不重试、foreign owner不commit）。本批尚无真实native PCM→真实Node的端到端证据，无真实模型/麦克风/权限/播放测试。真实helper测试仍仅原有惰性能力，不能以93/93冒充识别验收。相关初2/2、116.849583ms/0，完整回归/构建另记。

完整目标不缩小：ASR工厂及显式有效模型、页面voice_send/next/transfer业务与ACK接线、沐言唤醒识别回答播放字幕继续停止、独立右Ctrl/Esc跨应用安全插入与完整复制回退及正常权限设备/原功能现场回归仍未完成。T1未整体验收，真实设备未验收。生产MuYan.app/.local/私人配置模型未读未改，微信停用不变。

本批结果：相关/文档228/228、735.614333ms/0；首次完整2135/2134pass/1fail/245329.857958ms/1，maximum-row恢复验证deadline exceeded（14767.180125ms），原因未定位。确认编译进程结束后保持所有deadline/并发/断言重跑完整2135/2135、176291.3825ms/0，不以绿重跑抹掉首败。Debug3m55s/0、mac非安装/0有READY/BUILT；git diff --check通过。日志/private/tmp/moss-r168-*。未执行WebView/实际Tauri invoke/真实设备，不复用历史结果。
