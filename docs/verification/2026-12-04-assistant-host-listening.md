# SC-20261204-053 实际host监听协议检查

北京时间2026-12-04 17:57:47 +08:00记录。第88轮起点7369a5e80d3b47bdd735ea335f3d1bc3b3aee1e4，跟踪干净/原.local/；已查规则PLAN日志、相关目录嵌套规则及选定进程。直接核对87轮原始96/1442/149、debug4.86s/两次WebView及exit0，不重复既有成功操作。一次只读head src/assistant-settings.mjs因不存在报错，不当作验证成功。

## 发布阻塞已解除

起始实时GitHub API为aab73bf2724a19e901a48b95f2754719d961ea52；无遗留git-remote后普通补推aab73bf..7369a5e成功exit0，独立ls-remote返回7369a5e80d3b47bdd735ea335f3d1bc3b3aee1e4、exit0。SC051/052均已上线，不再沿用未发布状态。该同步不是产品安装。用户附带独立验收/goal_verdict拒绝属历史报告，本轮无该工具调用。

## 从源码断言补到真实stdin/stdout

原SC052 host接线仅源码断言；本批不改生产源，启动实际src/assistant-host.mjs独立Node进程，通过真实stdin发送JSON configure/listen启用/停用。仅child --import preload的registerHooks替换host精确相对ASR模块，其余AssistantService、setAssistantListening、AssistantDictationHost、readline并发分发、SQLite加密存储和stdout序列化均为实际实现。模型路径是临时合成GGUF标记，仅作存在性检查，绝不传入native。没有模块生产注入开关或新增配置。

4个场景为restart/configure × old success/failure。先等fixture-load1，再停止/配置并确认协议响应，再启用并等fixture-load2。用独立IPC控制夹具Promise完成，old completion之后setImmediate在同一stdout发fixture-settled作为检查边界；在该检查点前旧请求没有asr/capture/error等额外输出。然后完成新请求，恰好一个asr ready backend synthetic-2和capture true；restart另有此前capture false。不是用任意sleep断言“永远没有事件”，仅断言明确post-completion检查点及EOF前已观察范围。ASR替身允许同时pending，未验证LocalASR实际串行队列或原生推理。

父进程严格白名单env HOME/TMPDIR/PATH/CODEX_WEIXIN_STATE_DIR；独立0700目录、0600合成文件，不继承真实HOME/凭据/Node preload或读取私有.local/。没有网络请求指令/keys；不是OS网络沙箱。输出总量65536bytes，stderr只计数不转发；StringDecoder完整行解析、response3s/poll5ms、child watchdog4s/test5s。没有更改既有预算/并发。失败清理只终止自己child，等待close后移除夹具。

所有加载settled后才stdin EOF；实际close code0/signalnull，未触发watchdog/溢出。这是host现有EOF process.exit(0)路径，不是自然无强制退出、活动语音drain、原生free完成或资源全部释放证明。原生模块和真实模型未加载，麦克风/权限/桌面输入未验收；不得与SC051真实原生无效模型证据混同。

## 实际结果

新host4场景+SC052就绪9场景+dictation-host7场景：20/20，715.149834ms，exit0，无失败取消跳过。没有声称旧版本复现新的生产缺陷；本批补接线证据，SC052原3失败仍保留。原始/private/tmp/moss-r88-related.log及.exit。

仅测试/文档变化，无生产/原生/Tauri嵌入源变化，复用87轮新debug/WebView和既有Rust/mac结果，不重复构建。完整回归/最终文档后记。

## 完整目标仍未交付

T0–T4/B1–B8、真实唤醒连续语音听写视觉桌面业务、新壳audio/Codex仍关闭、历史74轮11失败1取消/76轮3超时、长期保留断电、真实配置加密历史迁移备份回滚生产单消费者、默认Beam原Codex微信受限浏览器付款手机、SDK版权NOTICE/MPL完整许可及持久源码历史20全文422审查、最终来源签名公证更新信任、macOS正式安装Windows独立构建封装真机仍缺证据。T1未整体验收，完整新版未交付、未安装，release关闭。成功进程测试不关闭历史稳定性缺口；旧产品和真实配置不动。

## 执行失误保留

两次Python文档更新均报Non-UTF-8 SyntaxError，均未编辑PLAN/log/doc-test；shell仍启动旧149项文档及完整回归。首次旧文档149/149、557.769042ms/0，第二次149/149、427.319583ms/0；首次完整1446/1446、75163.699792ms/0。第二次完整为不必要的重复，是执行流程失误，不隐瞒或当新覆盖。检查无编辑副作用后改用Node落盘；新的文档检查和更新后结果另记。原日志不覆盖。

### 第88轮最终实际结果

北京时间2026-12-04 18:04:54 +08:00记录。第二次不必要重复full1446/1446、61084.598541ms/exit0，如实保留执行失误。文档成功更新后150/150、533.768083ms/exit0，包含新文档检查的完整默认并发npm test 1447/1447、84385.65175ms/exit0，无失败取消跳过。没有关闭历史74/76失败或把合成ASR写成真实语音验收。

原始证据/private/tmp/moss-r88-related.log/exit、docs.log/exit、docs2.log/exit、docs3.log/exit、full.log/exit、full2.log/exit、full3.log/exit。仅测试/文档变化，既有debug/WebView/Rust/mac成功复用。SC051/052普通补推和独立远端已确认；本条新提交推送另报。旧产品/真实配置/.local/未动；T1未整体验收，完整新版未交付、未安装，release关闭。
