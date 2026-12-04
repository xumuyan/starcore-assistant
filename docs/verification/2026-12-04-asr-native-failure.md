# SC-20261204-051 真实原生ASR错误路径

北京时间2026-12-04 17:30:27 +08:00记录。第86轮起点aab73bf2724a19e901a48b95f2754719d961ea52，跟踪干净/原.local/；规则PLAN日志及相关嵌套规则、选定进程检查完成。直接核对85轮原始专项86/完整1430/最终文档147及exit0，未重跑这些成功操作；实时ls-remote精确aab73bf2724a19e901a48b95f2754719d961ea52，不重复成功推送。用户只读验收与登记拒绝是历史报告，本轮无goal_verdict调用。

## 为什么新增此证据

前两批ASR检查仅用合成transcribe-cpp替身；本批不改生产实现，增加真实已安装原生绑定的独立子进程测试。检查当前依赖loader：以安装的@transcribe-cpp/darwin-arm64-metal提供库，契约/ABI检查由依赖执行；不使用TRANSCRIBE_LIBRARY覆盖或开发目录回退。libraryPath真实调用加载库并要求realpath位于安装provider目录内，version真实读取原生版本。没有下载或运行新安装脚本。

## 边界与资源所有权

父进程新建0700临时HOME，0600合成无效GGUF文件。子进程仅接收HOME/TMPDIR与固定PATH=/usr/bin:/bin，不继承NODE_OPTIONS/TRANSCRIBE_LIBRARY/GGML路径、凭据或用户HOME；这不是OS网络沙箱或恶意本机包防护。实际调用LocalASR.load两次：不存在的missing.gguf和22字节synthetic invalid GGUF；无mock、module hook或真实模型。两次均拒绝，实例model/session/path保持null，dispose后队列可再用，文件字节不变。

父进程等待child close并核对code0/signalnull；子进程没有process.exit，自然退出而非只取成功打印。输出总量上限65536字节，stderr只计数不转发模型路径；父级15000ms看门狗、测试20000ms，超时/溢出只终止自己子进程，退出后才删除临时目录。watchdog固定，不增加既有任何测试预算；成功路径未触发kill。native依赖可以初始化后端，但本检查没有麦克风/捕获、实际session.run、有效模型或私有音频。Windows/其他架构明确skip而不是通过。

## 实际专项

新真实原生测试与既有ASR初始化/释放测试11/11、9781.511667ms/exit0，无跳过。native测试9692.618875ms，code0/signalnull、未超时/溢出，输出唯一固定结构报告：

- platform: darwin；arch: arm64；version: 0.4.0。
- 实际已加载主库SHA256：63daf91b5fb76f8658e53a6cf49c1aebffc63e259ecdc1356ec85787bd886468。
- cases: missing/invalid；state: empty。

哈希只描述本机这份主库，不等于官方来源验证/签名/完整依赖清单，也未覆盖koffi或其他ggml库。两种模型解析失败不会创建可用session，不能证明SC050的createSession/backend/清理抛错路径在原生库上发生；那些分支仍只有替身证据。自然退出不证明所有native free在打印前完成、内存已清零或长时间推理可靠。本批不是历史74/76超时根因闭环。

完整回归/文档后记。无生产/原生/Tauri嵌入源修改，复用已有debug/WebView/Rust/mac成功，不重复构建。原始日志/private/tmp/moss-r86-related.log及.exit。

## 全目标保持未完成

T0–T4/B1–B8、真实唤醒连续语音听写视觉桌面业务、新壳audio/Codex仍关闭、历史74轮11失败1取消/76轮3超时、长期保留断电、真实配置加密历史迁移备份回滚生产单消费者、默认Beam原Codex微信受限浏览器付款手机、SDK版权NOTICE/MPL完整许可及持久源码历史20全文422审查、最终来源签名公证更新信任、macOS正式安装Windows独立构建封装真机仍缺证据。T1未整体验收，完整新版未交付、未安装，release关闭。旧产品/真实配置/.local/不动；不是全功能语音或整个产品验收。

### 第86轮实际完整结果

北京时间2026-12-04 17:32:50 +08:00记录。文档148/148、385.724292ms/exit0；完整默认并发npm test 1432/1432、55667.412583ms/exit0，无失败取消跳过。真实native用例在完整回归581.681916ms通过，报告版本/hash/cases相同，未触发timeout/kill；与首次专项9692.618875ms差异仅如实记录，没有性能/缓存因果结论，不放宽时间预算或将历史74/76失败记已解决。

原始证据/private/tmp/moss-r86-related.log/exit、docs.log/exit、full.log/exit。新提交普通push/精确远端另报。无新构建或安装；旧产品/真实配置/.local/不动。T1未整体验收，完整新版未交付、未安装，release关闭。
