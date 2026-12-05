# SC-20261205-042 macOS语音辅助程序基础

新增可独立编译的stdio Swift子程序，复用旧Microphone、DictationRecorder/AudioBuffer、DictationHotkey、AssistantPlayback；系统AVSpeechSynthesizer播放显式文字并按对象身份返回结束确认。不实例化旧应用启动器，不读设置/模型/密钥，不申请权限。start只接受已授权麦克风；hotkeys显式启用right-control且沿用已授权校验，Esc复用旧匹配。toggle只发事件，尚不自动录音。

## 边界

默认只握手；闭合status/start/finish/stop/hotkeys/speak/close字段，UUID/模式/文字上限校验。输入64KiB有界、main-thread同步消费无异步命令队列；PCM内存分片32768bytes、单段≤1536000，旧听写120s/8段预算未改。stdout非阻塞，部分写/背压即退役流，不允许event tap阻塞；父进程必须把截断视为失败。EOF停止原生对象和tap后退出，畸形/截断/超长输入exit2。旧Microphone迟到segment以退役对象去除回调并重建对象隔离。

这只是辅助程序代码和构建API：尚未由Rust拥有/打包/调用，尚未将辅助音频送到ASR，未绑定产品页面。无跨应用插入/复制回退。右Ctrl/Esc/真实麦克风/系统播放均未设备验收，T1未整体验收，完整两功能未交付。不能把编译或无权限惰性进程测试写为真机语音成功。正常权限流程、有效模型、唤醒回答/字幕/继续停止及受管资源等待都需后续完成。

## 验证

- 初次相关2项中1项通过、1项失败：禁止依赖扫描误匹配注释中的AppDelegate，改注释表述后2/2通过，未删除断言。
- 最终相关2/2、3976.735208ms/0：真实编译子程序并启动，只执行status/无效start/关闭hotkeys，确认无recording/audio；关闭stdin实际退出。另三个真实进程验证畸形JSON/截断/65536输入exit2且无超时。未触发授权/有效采集/播放/快捷键。
- Swift编译存在旧installTap API macOS27弃用警告，未当作错误隐藏或改动旧实现。
- 完整回归、mac非安装构建结果待本批执行结束记录。生产MuYan.app、.local/和私人配置未读取/改动，微信保持停用。

最终结果：首次完整2111/2110pass/1fail/0cancel、163226.144917ms/1，rust-state.test.mjs:71密钥恢复后start.status实际null而期望0，原因未定位（不推断为超时/签名竞争）。定向6/6、926.445709ms/0；构建结束后原截止/并发重跑完整2111/2111、170138.386333ms/0，无fail/cancel/skip。mac --ui-only --no-install/0，仅构建dist未安装；文档216/216、2139.057792ms/0，diff检查通过。重跑绿不证明首次或历史失败根因闭环。
