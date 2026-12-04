# SC-20261204-065 输入故障停止准入并等待实际工作结束

北京时间2026-12-04 20:20:21 +08:00读取专项结果。起点979b68f6d6a4a72dac9ea793663064350838db04，跟踪干净/原.local/，实时远端精确一致。根AGENTS/PLAN/log及src/test/test-helpers/desktop/docs嵌套规则检查；选定cargo/rustc/moss-host/git-remote进程无匹配，不泛化为所有进程清理。99轮29/5/1510/161原始exit0及push0复用，最终文档678.687958ms区别较早723.508667ms。不重复既有成功测试/推送，不读.local/或真实配置。

## 缺口与修改

SC062有界分帧只监听data/end，未监听输入error/close：真实host在流error未处理时提前退出，单独close不触发shutdown。新增单次finish路径：error或end之前close立即input.stop、清空保留片段与decoder suffix、移除data观察者，发failure然后close；重复terminal事件不重复通知。正常end先保留已完整解码的最后fragment，再正常finish，后续close不误报失败。故障不是EOF，不把未完成JSON命令当最终命令。保留错误观察者，防止drain期间迟到error成为未处理异常；第一终止事件决定状态，正常EOF后的错误不追溯改写EOF结论。stop本身不是终止通知，仍可观察后续故障。

host收到failure设置inputFailed并调用原幂等shutdown。停止准入→独立取消→等待pending/dictation drain→ASR dispose→memory close→stdout finish；最终输入或输出失败均exit1，不回显输入错误消息或载荷，不重试、不提前强杀。正常EOF成功exit0兼容检查保留。未调整原3Mi UTF16输入界限、4s watchdog/test5s/3s polling预算或默认并发。

## 实际负向及专项

新增assistant-input-failure测试复用broken-output的真实LocalASR exclusive队列/真实加密SQLite，ASR load为IPC门控合成工作；测试hook在fixtureBreakInput命令被host读取后setImmediate调用实际process.stdin.destroy(Error EIO)或destroy()，不是自然OS EIO，不伪称TCP-RST/硬件错误。IPC保持控制通道，不能当无IPC存活证据。两种输入故障×加载成功/失败，共4场景。

旧实现4/4失败、479.957917ms/exit1：两个error场景host在settlement前exit1；两个close场景cancel计数1而预期2。不是预算超时。/private/tmp/moss-r100-repro.log/.exit保留。修复后要求输入close被观察、cancel增加一次、未释放gate时进程仍活且无ASRdispose/memoryclose；release后settled→ASRdisposed→memoryclosed，child1/signalnull。输出总量65536byte上限、3s polling/4s watchdog/test5s，清理只kill owned child并等close后删fixture。未接触用户模型/音频/凭据或外网。

另增4项分帧测试：error/noerror premature close丢弃partial命令与UTF8尾、长度/片段归零、无data监听、重复error/end/close只发一次；正常end/close保留final且不报failure；stop后仍可感知故障。保留原Unicode/CRLF/超限/EOF兼容断言。相关23/23、1205.62225ms/exit0：input10、host-input1、新host故障4、broken-output2、cancel-failure3、host-drain3。原始/private/tmp/moss-r100-related.log/.exit保留。

## 验收边界

只是生产Node host输入故障收敛，不是Swift/Rust/Tauri整壳退出验收，不证明有效ASR/free或供应商在途传输。异常输入构造不是自然故障复现，受控ASR/IPC不代表真实语音。永不settle/drain异常/构造异常/输出拥堵/stderr finish/总pending与总内存/外部截止仍未闭环，输入已终止后保留error观察者不是流可复用接口。历史97/74/76原因未确证，不能用本轮绿色覆盖。无原生源或T1嵌入依赖变化，不重复macOS应用构建/安装，复用89轮debug/WebView与既有native检查；完整回归仍可执行Rust构建。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。

### 第100轮最终实际结果

北京时间2026-12-04 20:23:37 +08:00读取完整回归结果。相关23/23（1205.62225ms/0）、文档162/162（483.596833ms/0）。完整默认并发npm test 1519/1519、110197.440041ms/exit0，无失败取消跳过；/private/tmp/moss-r100-full.log/.exit保留。旧实现4/4失败、479.957917ms/1保留，未通过重试/增预算/串行化掩盖。完整回归包含Rust独占target构建，未单独重复应用构建/安装。

本批是Node host输入故障处理，不是整壳真实语音/业务验收。无原生/T1嵌入源变化，复用既有构建证据；历史97/74/76及全目标缺项继续保留。diff check通过，最终文档与普通push/独立远端另报；用户历史goal_verdict非本轮工具调用，不编造验收登记。
