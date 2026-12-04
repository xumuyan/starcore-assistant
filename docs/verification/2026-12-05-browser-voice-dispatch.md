# SC-20261205-025 浏览器语音网址执行入口

北京时间：2026-12-05 06:27:46 +08:00。起点366c4e7923cd4ccb7f67b87b7db3c29508447c4d，跟踪干净，原.local/未读未改。实时remote-before status0精确同HEAD，上轮53/1941/198及发布原始结果复用，没有重复推送或测试。

## 实现

新增browserVoiceEnabled严格布尔设置，默认关闭，旧配置兼容。AssistantService只在source.voice===true和显式启用时识别固定前缀“打开浏览器进入/访问/打开”加用户明确HTTP/HTTPS网址；Codex显式意图仍优先。用户普通文字、模型回复、润色结果不会触发操作。网址上限2048、拒绝凭据/控制或格式字符/反斜线/空authority/非HTTP协议；不猜域名，不将参数当Shell执行。运行时启动能力注入，隔离Tauri sidecar没有注入openBrowser，继续拒绝系统操作。

macOS host接入/usr/bin/open固定程序、单一已验证URL参数、shell:false/stdio:ignore，系统选择默认处理程序，不修改默认浏览器、不执行脚本/输入凭据。只在真实close后报告请求已交给系统；不宣称页面加载。错误包括同步spawn、异步error、非零或signal关闭均保留未确认语义，不重试。取消前不启动；启动后不声称撤销外部效果、不kill/retry，仍等close。browserPending独立于聊天generation直到实际settlement，防止取消后连续派发；陈旧结果不清新controller/busy。不保存原URL到聊天历史，不调用付费服务。启动器模块仅host导入，嵌入sidecar只含纯意图解析。

## 验证

首次相关87：86通过/1失败、619.448875ms/1，换行指令返回null而非明确错误；调整完整多行匹配后89/89、534.8615ms/0。新增真实Node子进程close/取消门控后最终90/90、528.57325ms/0。新模块共30项测试：默认与类型、危险网址、字面意图、固定启动参数、实际close、unsupported/取消、同步抛错无重试、语音与开关矩阵、回调取消、在途保留、陈旧owner、错误、未注入、合成唤醒ASR路径及回调抛错。固定3000ms；真实子进程2000ms watchdog、实际close后收尾，无打开真实网页。

受影响嵌入服务debug构建5.85s/0；实际WebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0。原始/private/tmp/moss-r139-{related,related-final,related-complete,build,webview}.log/.exit。未改原生代码，复用115原生检查，不安装应用。完整回归待结果。

## 未验收

本批仅显式网址语音路径：仅说“打开浏览器”目前提示补充网址，指定浏览器、口述URL规范化、新壳设置UI/收音均未接通；不能视为B7完成。旧Swift设置保存可能丢弃尚未支持的新字段，未改真实配置或开启。合成ASR/替身spawn/真实Node子进程不是实际麦克风/LaunchServices/浏览器真机验收。平台默认HTTP处理器可能由用户配置为非浏览器应用，本批不验证其应用身份。外部URL可重定向或页面自行请求协议，不证明浏览器内导航安全；只限制本进程传递给系统的初始URL。启动子进程永久不close仍等待，无假超时成功。任意getter重入、跨进程单消费者和完整服务drain仍待完成。

完整T0–T4/B1–B8范围保持：视觉焦点多屏/DPI/Spaces睡眠键盘VoiceOver、真实唤醒连续对话声音字幕右Ctrl安全插入、完整历史设置/生产配置加密历史迁移备份回滚、供应商/Codex原聊天交接/默认Beam/完整受限浏览器/微信付款手机实收、永久阻塞总资源长稳断电恢复、许可持久源码分发来源签名公证更新信任、macOS安装回滚与Windows独立构建真机仍未完成。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在；T1未整体验收，完整新版未交付/未安装。无可用goal_verdict工具，不声称已正式登记。

最终完整回归：npm test一次/default并发/原截止，1972/1972、196265.810875ms/0，零失败/取消/跳过/todo；原始/private/tmp/moss-r139-full.log/.exit。git diff --check、六个本批JS语法检查通过。无真实网页启动、生产数据/应用修改。全量后仅回填结果，不重跑未变实现。

文档199/199、632.549584ms/0；本条所在提交 feat: [SC-20261205-025] add opt-in browser voice URL dispatch。最终文档、普通推送和独立远端按实际输出核对，不预填成功。
