# SC-20261205-055 显式听写事件泵

隔离设置新增显式“连续接收并识别片段”：仅已手动start、已准备且Node idle、无手动传输计数时启用，不自动录音。单消费者串行voice_next→nativeAudio，Node active/queued/transportPending期间等待，最多8段；实际recordingEnded后额外null读取且无pending音频、Node idle才提交finish(count)。提交不是识别完成，以既有页面DOM提交/ACK为准。保留手动工具。自动运行时可以写入finish；暂停只停止事件泵，不代表停止录音或取消Node任务。错误不自动重试，请显式关闭辅助并停止Node请求/会话。

身份不匹配、error/cancelled、零段结束、上传失败均不finalize。dispose不释放未settle的invoke/transfer，只抑制后续操作/发布。缺少事件的等待可显式暂停，无虚假的超时停止确认。现有Swift/Rust队列和Node ACK仍由各层持有，未新增PCM进入renderer。相关3个模拟transport测试通过；完整2151/2151、303516.644625ms/0；frontend probe构建通过。无原生变更，未重跑mac/Debug。日志/private/tmp/moss-r172-*。

该批是代码接线，不是实际Tauri/麦克风/多段设备验收。下一步仍需实际打包应用运行、有效模型识别到DOM/ACK、取消失败恢复。正式主页面沐言闭环、右Ctrl/Esc安全跨应用插入及完整复制回退、正常权限真机及原功能回归不缩小；两功能未交付/T1未整体验收。此前恢复超时不因本次绿色回归而证明已修复。
