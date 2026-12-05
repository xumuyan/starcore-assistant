# SC-20261205-055 显式听写事件泵

隔离设置新增显式“连续接收并识别片段”：仅已手动start、已准备且Node idle、无手动传输计数时启用，不自动录音。单消费者串行voice_next→nativeAudio，Node active/queued/transportPending期间等待，最多8段；实际recordingEnded后额外null读取且无pending音频、Node idle才提交finish(count)。提交不是识别完成，以既有页面DOM提交/ACK为准。保留手动工具。自动运行时可以写入finish；暂停只停止事件泵，不代表停止录音或取消Node任务。错误不自动重试，请显式关闭辅助并停止Node请求/会话。

身份不匹配、error/cancelled、零段结束、上传失败均不finalize。dispose不释放未settle的invoke/transfer，只抑制后续操作/发布。缺少事件的等待可显式暂停，无虚假的超时停止确认。现有Swift/Rust队列和Node ACK仍由各层持有，未新增PCM进入renderer。相关3个模拟transport测试通过；完整2151/2151、303516.644625ms/0；frontend probe构建通过。无原生变更，未重跑mac/Debug。日志/private/tmp/moss-r172-*。

该批是代码接线，不是实际Tauri/麦克风/多段设备验收。下一步仍需实际打包应用运行、有效模型识别到DOM/ACK、取消失败恢复。正式主页面沐言闭环、右Ctrl/Esc安全跨应用插入及完整复制回退、正常权限真机及原功能回归不缩小；两功能未交付/T1未整体验收。此前恢复超时不因本次绿色回归而证明已修复。

## SC-20261205-056 暂停/恢复与不确定终态

暂停现在保留同一UUID、累计成功传输数和已消费的recordingEnded。暂停发生在voice_next等待中时，返回的事件先归入当前owner，避免消费后丢失；若有pending音频仍完成当前transfer后才暂停。dispose则不发起新transfer，已有transfer仍等settle。提交成功或异常是terminal，不能重跑/重传；暂停可同UUID恢复。组件保留pump实例，禁止手动消费者混用；view.id/transport变化dispose旧pump，防止旧结果转给新会话。暂停不是取消或停止录音，原有说明保留。

新增暂停中读取结束事件/恢复计数、不确定传输不重试、Node busy不消费、dispose等待transfer、8/9段边界测试。专项7/7，完整2155/2155、295214.576167ms/0，frontend构建/0，diff检查通过。日志/private/tmp/moss-r173-*。纯逻辑/模拟transport，无启动应用、真实invoke、音频模型读取、麦克风、播放、热键或权限操作；无原生变更，未重复mac/Debug构建。用户明确代码先行→测试→代码阶段完成后再接入启动真实验收。当前全范围代码未完成，不提前做设备测试。

## SC-20261205-057 原生事件身份与排空校验

recording/segment/recordingEnded/silence必须携带当前UUID；只接受literal null作为无事件，拒绝false/0/空字符串/数组，避免缺ID结束或假空值触发finalize。专项8/8、frontend构建通过。首完整2156/2154pass/1fail/1cancel、310075.9675ms：最大行恢复15050.029375ms超15秒；Rust chat current timeout重试HTTP请求等待超时8056.958125ms。原断言/截止未改，两个文件复核34/34、152771.63ms/0，非根因证明。第二完整在与复核合计外层600秒预算中被中断，无最终结果，不记通过。日志/private/tmp/moss-r174-*。当前完整回归未通过，发布验收受阻。未启动应用或做设备测试。

用户要求每一步展示本步结果与下一步提醒；执行顺序仍代码→测试→代码阶段全部完成后才应用接入/真实测试。下一步先取得完整回归终态并定位复发失败，再补统一结束/停止/取消协调；主页面闭环、安全输出及设备验收不减少。

## SC-20261205-058 静音终态与结束计数

收到当前UUID的silence且无成功上传/待传音频时进入silent终态，不提交空结果、不无限等待，不自动重跑；静音与已有音频矛盾进入uncertain。recordingEnded.count必须整数1–8且只出现一次，排空时必须等于实际成功上传数才能finish。更新原协议fixture携带真实count，新增静音/矛盾/缺失/越界/不一致测试，专项10/10通过。计数校验仍不能代替Node最终结果和DOM/ACK。

改前完整2156/2156、187658.331959ms/0。改后首完整2158/2143pass/14fail/1cancel、249608.674416ms，多个子进程时限/status null/握手等失败，日志/private/tmp/moss-r175-full.log；未定位原因，未修改旧截止/并发/断言。原设置复核完整2158/2158、217794.583375ms/0，frontend构建/0，diff检查通过，绿色复核不证明历史失败已修复。未改原生/未重复mac、Debug；未启应用/录音/播放/权限/模型读取，仍逻辑阶段。下一步统一结束、停止原生收音和取消Node请求的协调/互斥测试，再继续主页面及安全输出；所有代码阶段完成后才真实接入验收，两功能未交付/T1未整体验收。

## SC-20261205-059 结束与取消控制协调

新增dictation-actions纯逻辑控制器并接隔离设置：finish单飞、写入不确定不重试；取消先retire事件泵，然后allSettled等待voice_close与Node stop两边结果，一边失败不跳过另一边。结束写入期间取消排队等实际receipt后执行，不把finish结果冒充cancel结果。取消终态不重复，dispose抑制发布不取消清理。voice_close确认原生reap；stopNode true仅表示停止请求接受，不表示ASR已settle或允许立即新会话。没有“全已停止”的虚假提示。

专项14/14（actions4+pump10）、完整2162/2162、190049.914125ms/0、frontend构建/0、diff检查通过。日志/private/tmp/moss-r176-*。未改原生、未重跑mac/Debug；未启动应用/读取模型/录音播放/改权限或热键。下一步新会话重新准备及异常恢复准入，旧会话必须实际收尾；主页面/安全输出及设备验收范围不变，两功能未交付/T1未整体验收。历史回归失败原因仍未证明已修复。

## SC-20261206-060 取消等待消费者实际收尾

pump显式保留run任务并提供settled()；取消在退役消费者后同时等待消费者实际read/transfer返回、native close和Node stop全部结果。原先只等close/stop收据可能早于已退役pump在途操作完成。retire抛错亦不跳过close/stop。新增3例：消费者未结束不释放控制busy、retire失败两侧仍清理、dispose后settled保持在途读取生命周期。专项17/17、完整2165/2165、174836.423625ms/0、frontend构建/0、diff检查通过。日志/private/tmp/moss-r177-*。

只确认消费者生命周期，不证明Node ASR已settle或新会话可准备；统一新会话准入仍未完成。未改原生/未重跑mac、Debug，无应用启动/录音播放/模型读取/权限操作。下一步继续Node停止实际完成与新会话准入，主页面及安全输出未完成。历史失败原因未定位，两功能未交付/T1未整体验收。

## SC-20261206-061 Node实际请求排空与显式host停止

request controller新增stopDictationAndDrain，单飞覆盖取消、实际请求/上传/ACK队列排空，再显式dictationstop及其完成；最终要求completed outcome。停止期间prepareDictation拒绝，dispose/error解除等待但返回false。原stopDictation接受语义不改，隔离原生协调改用新等待方法。排空采用已有状态发布通知，不添加轮询时限或绕过ACK，不把取消接受当实际停止。新增实际cancel drain→host stop→完成，以及dispose不确认测试。专项request controller19/19、完整2167/2167、209123.0215ms/0、frontend构建/0、diff检查通过。日志/private/tmp/moss-r178-*。

未改原生/未重跑mac或Debug，无应用启动/模型读取/录音播放/权限操作。仅模拟transport/代码验证，不代表真实ASR/进程现场验收。下一步统一停止完成的页面状态与新会话入口；主页面/安全输出仍未完成，两功能未交付/T1未整体验收，历史失败根因未定位。
