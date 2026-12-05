# SC-20261205-047 Tauri惰性原生生命周期

新增VoiceBridge受管worker，Tauri voice_open/voice_status/voice_close命令仅debug settings窗口ACL允许；固定包内路径，不接受renderer任意路径或命令。仅status通信，不开启采集/播放/热键。默认不启动。专用std线程拥有VoiceHelper，容量1同步队列，try_lock拒绝并发生命周期，Tauri spawn_blocking不阻塞UI。握手/读写/EOF退出仍用原3s边界，不延长。成功open后持续拥有到close；启动失败join后释放，close响应错误也join，应用退出及Drop丢弃sender后join实际回收，不以逻辑取消释放。未支持平台明确失败，不启动任何native能力。

真实helper路径原生89/89、5.97s/0；新增惰性worker真实启动/status/重复打开拒绝/关闭/幂等及合成启动失败可重开测试。初版JS扫描把cfg(test)中的测试环境变量也当生产发现路径而失败，修正检查范围为生产代码，保留禁止生产环境/任意路径扫描断言。未执行真正Tauri WebView invoke，测试不是页面设备验收。

生命周期命令已注册/ACL已接；正式页面调用、采集播放/热键操作、事件泵和Node音频/ASR模型仍未接。后续继续这些及跨应用安全插入/完整复制回退，不缩小两个功能范围。“沐言”唤醒识别回答播放字幕继续停止、独立右Ctrl/Esc及真实设备未验收，T1未整体验收。未安装/未替换MuYan.app，未读取.local/私人模型配置，微信停用不变。此为惰性生命周期基础，不是完整语音交付。

验证：首次相关JS扫描失败保留，生产范围修正后相关含文档227/227、758.075125ms/0；首次完整2124/2121pass/2fail/1cancel/271424.033208ms/exit1（host EOF取消、最大行15s、旧sidecar ACL精确集合断言）。语音拆独立capability，不扩原sidecar权限；不修改旧断言/截止/并发，前两项根因未闭环。最终完整2124/2124、222415.67ms/0，无fail/cancel/skip；修正后文档/专项222/222、1132.10975ms/0。debug初4m21s/0、最终19.80s/0；mac非安装/0有RUST_HOST_READY/APP_BUILT。git diff --check通过。没有真正WebView invoke/设备收音播放/权限请求，历史失败不会因绿闭环。
