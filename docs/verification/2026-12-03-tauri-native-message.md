# SC-20261203-030 macOS 原生消息 IPC 路径

## 起点与调查

第28轮起点790fb2f551aa48a1c285351174e43faacc874559，跟踪文件干净，仅原.local/；只读远端精确一致。读取规则、计划、日志、上轮独立完整1156/1156日志以及原始WebView TIMEOUT。没有重推旧提交/重跑原构建或安装。

已核对锁定Tauri2.12.5的scripts/ipc-protocol.js、process-ipc-message-fn.js及src/ipc/protocol.rs：默认invoke通过自定义协议fetch等待headers/body后runCallback；备用postMessage由同一原生权限/调用密钥校验处理，回执可eval回JS，但大回执默认可能转fetch-channel。既有native returned只证明业务函数返回，不能证明fetch回执已到JS；并未证明历史失败确因fetch。

## 改动

macOS Builder通过公开invoke_system(include_str!("ipc-postmessage.js"))选择原生window.ipc.postMessage通路，普通四个窗口与自检一致，不是自检旁路。非macOS仍保持Tauri默认通路；Windows尚未验收。

- 保留cmd/callback/error/payload/options及Tauri动态替换的__INVOKE_KEY__。密钥只在闭包，不放到全局/日志/安装函数源码，不提供页面指定密钥覆盖入口。原生invoke-key校验、settings ACL/业务authorize保持不变；不是新的授权机制，也不保证防同页恶意脚本。
- options.customProtocolIpcBlocked=true用于保持大回执也不回到fetch-channel。采用原生回执eval是Tauri内建路径，不自行拼接执行payload，不调用自定义eval或修改依赖源码。
- 只发送一次，绝不超时重发/备用重试，避免不确定结果重复执行操作；没有新计时器/更大期限/早ACK/认证跳过。业务单在途、原事件DOM layout ACK、取消/排空和原3s IPC/4s DOM/20s原生/30s runner期限保持。
- JSON序列化适配Tauri2.12.5的Map、Uint8Array、ArrayBuffer及__TAURI_TO_IPC_KEY__钩子；不是任意未来插件/协议兼容承诺。来源版权/SPDX和MIT全文保留；正式原生包完整license汇总仍待分发验收。

## 验证

新增VM执行真实脚本测试：原命令回调ID/ACK身份/payload/header保留、输入不能覆盖闭包密钥、只读postMessage属性、序列化Unicode/二进制/Map/channel、同步发送/循环结构失败不重发，以及公开Builder接线、权限和原时限守卫。模拟不替代WKWebView。

- /tmp/moss-r28-related.log：26/26，304.794042ms。
- /tmp/moss-r28-rust.log：58/58，5.37s，真实Node IPC与所有权测试通过。
- /tmp/moss-r28-build.log：变化Tauri构建54.82s通过，非安装。
- /tmp/moss-r28-webview.log：该变化构建唯一普通T1检查PASS；两轮start/service/ping/stop，真实DOM配置关闭→文本/历史/取消/重发→WAL及hot journal恢复→ACK/排空→graceful stop，最终T1_RECOVERY_SOURCE_UNCHANGED和PASS，七源文件不变。没有重复原构建求PASS。
- /tmp/moss-r28-native.log：T0 Boot/Bounded/History/Settings/Listening/Processing/Speaking/Dictation/Hidden序列及PASS，包含事件订阅/普通命令通路；Listening等是合成场景，不是真实音频。
- /tmp/moss-r28-exit.log：独立退出场景start/service/ping/ARMED/PASS，真实空闲服务退出/锁释放；不是活动网络音频排空。
- /tmp/moss-r28-mac.log：npm run build:mac:check非安装RUST_HOST_READY/APP_BUILT通过，只生成dist/MuYan.app，不替换~/Applications/MuYan.app。

## 边界与下一步

当前变化构建的本地端到端分项通过，不是历史停滞根因已确证、长期后台可靠性/功耗/真实视觉物理输入通过。新的原生消息回执仍需WebView主线程调度；Tauri eval调用失败并不自动提供业务回滚。其他平台保持原实现，旧macOS版本/大回执边界/异常调度矩阵待验收。不增加重试规避未知执行状态。

第27轮TIMEOUT、25轮resend deadline/ACK1010和更早authority/无ACK/disable/恢复/13失败继续保留；最大行10秒监督失败和15秒外层取消仍未解释。本批不改恢复认证worker，不能以本次回归通过推断性能修复。

T1未整体验收、完整新版未交付、未安装。继续最大行负载等待/异常I/O取消/崩溃残留治理/长期后台功耗，旧配置与加密历史迁移回滚/生产单消费者/可信运行时；真实服务商聊天、唤醒连续对话ASR播报与退出恢复监听；右Ctrl实录插入/复制回退/Esc/权限/跨应用焦点/资源互斥；统一历史设置、项目/Codex原聊天交接/微信/默认Beam完成弹框/默认关闭受限HTTP/HTTPS浏览器语音；付款真实页面触发手机实收焦点保持；参考动效托盘穿透多DPI/Spaces睡眠性能；macOS正式签名公证授权安装回滚及Windows构建打包真机。保留中央MOSS/下方字幕/侧面玻璃卡片，不恢复已移除面板。真实数据、配置、权限及.local/不动。

## 最终回归

/tmp/moss-r28-final-related.log117/117、929.4655ms；/tmp/moss-r28-full.log完整1161/1161、88266.819375ms，0失败/取消/跳过。最大行累计authenticate4893/over-limit12852/corrupt-over-limit13160/complete13665ms，worker online395/receipt7899/exit7938ms，在8秒采样前退出，无本次CPU样本，不猜测数值。仍接近原15秒外层期限，不代表历史10秒监督失败解决。产品源码在实际构建检查后没有再改；后续仅文档/许可/文档测试更新，未重复成功构建或WebView。

### SC-20261203-031 后续源码纠正

上文关于大JSON可能回到fetch-channel不是macOS的实际行为：Tauri2.12.5 protocol.rs明确在macOS/iOS排除JSON channel，并对raw也直接eval。因此不能将customProtocolIpcBlocked解释为本轮macOS上的大回执修复或历史根因。见[四行实测与说明](2026-12-03-tauri-history-payload.md)。原始验收结果保留。
