# SC-20261205-040 Rust及页面控制器接入旧听写

## 实际改动

继续037两功能目标，现有UI视觉不改。Rust Request闭合变体新增configuredictation/dictationprepare/dictationbegin/dictationfinish/dictationstop，验证UUID、块序号0–7、总块1–8、3200–1536000byte及未知字段；原audiochunk/commit静态校验保持。Rust Reply明确接收旧dictationReady/State/Result/Error/Notice，业务ID/状态/text限8000UTF16与24000byte、固定错误码及字段互斥，非dictation事件禁止混入text。Trace仅固定命令名及四位状态，不记录ID/音频/文本。

request-controller新增configureDictation/prepareDictation/dictationAudio/finishDictation/stopDictation接口，复用单IPC/上传前预约/PCM快照/47块/commit/ACK/取消身份机制。对外audio仍只有samples入口，内部uploadAudio复用不能被调用者插入begin字段。空闲听写stop发独立请求，在途upload stop走既有cancel且不发送后续PCM。所有功能默认关闭，无隐式模型/配置读取。

## 验证与区分

- Rust新增闭合请求/事件校验测试及实际Rust→Node子进程默认关闭拒绝测试，原3s/poll5ms与实际退出/隔离锁释放保持。最终native79/79，4.97s/0；此前代码阶段77/77，5.05s，不混写新增测试已在此前运行。
- JS相关最初18/18，343.7775ms/0；新增控制器→真实request-session→旧adapter→加密memory→假ASR→旧听写结果/ACK测试后19/19，4081.10875ms/0。最大PCM快照47块/单IPC、严格入参和开始时stop不传PCM均测试。合成GGUF无效、ASR为假，未用模型/系统音频/网络。
- 实际既有WebView两轮start/service/ping/stop与T1_RECOVERY_SOURCE_UNCHANGED/PASS通过；这不是新增dictationResult经Rust/WebView到页面呈现的证据。debug/mac非安装构建及完整回归最终结果见operatelog，不能借旧可执行文件运行替代本轮重建验收。

## 仍未完成

当前只是Rust边界和页面控制器API，尚未绑定当前页面可操作按钮/字幕或dictationResult输出效果；不宣称已经可用。最小受管Swift采集/播放/右Ctrl/Esc/跨应用粘贴及复制回退、真实ASR factory/model启用、关键词沐言→回答播放字幕继续/停止闭环、正常授权和真实设备验收仍需完成。未替换MuYan.app，不读.local/、私人配置/音频/模型，微信停用保持。T1未整体验收、完整新版未交付/未安装，完整目标不缩小。

039远端上轮独立查询确认为529b2f6，本轮查询最初超时，恢复后先确认仍落后，再普通push并ls-remote核实943ea056a67629ac4b6f9a3c1ed16cfc59e32986已上线。独立round2完整2097/2097和相关33/33来自用户提供记录，未冒充本轮重跑；更早55项失败仍保留且未定位。

对应Git提交：本条所在提交，feat: [SC-20261205-040] bridge dictation through Rust and page controller。

本批首次完整回归2100/2098pass/1fail/1cancel，263104.943167ms/1：restore最大行测试15021.222792ms触发原15s截止，dictation-native总51750.666917ms且fixture执行原30s ETIMEDOUT/SIGTERM（非编译失败）。运行未改截止/默认并发；debug和mac检查同时执行是已知调度事实，不足以证明故障根因。debug最终4m18s/0、mac --ui-only --no-install exit0；重建后现有WebView PASS/0。仍非真实设备/新增听写页面验收。

构建结束后最终完整回归2102/2102、196831.657458ms/0，无fail/cancel/skip；与首次失败分别保留，未改截止/并发，不证明超时根因已修复。文档214/214、4057.238292ms/0；git diff --check通过。
