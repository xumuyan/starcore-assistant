# SC-20261205-041 独立听写状态与结果页面接线

沿用现有隔离页面/玻璃控件，不重做视觉；RequestControls调用configureDictation/prepareDictation/stopDictation并消费dictationResult与状态，新增DictationControls结果区与用户点击复制入口。adapter仅在配置成功后发dictation-enabled/disabled确认。默认关闭，不自动读取模型、申请权限、复制或持久化结果。

结果以React文本呈现，业务UUID匹配后更新独立结果区，不混入chat messages；ACK须等待该结果revision进入DOM。失败保留已有结果。复制只在用户点击后调用系统clipboard API，串行快照text/revision；拒绝给出手动选择提示，卸载后抑制迟到状态，但已提交的剪贴板写入不能撤销。本批不是跨应用安全插入/复制回退的完整实现。

准备仅准备旧识别会话，不是录音，页面明确“尚未收音”。停止沿用全局取消，completed也不是资源释放证明；状态未确认需停止通信。尚未绑定真实采集、右Ctrl/Esc、自动插入、ASR工厂/有效模型、唤醒回答播放字幕继续停止；T1未整体验收，完整两功能未交付/未安装。入口是隔离验证壳，不冒充产品主界面完整集成。

## 证据

- 中断前完整npm test 2106/2106、157743.197417ms/0；新增配置确认测试后相关23/23、2067.139667ms/0，新增测试未计入此前完整数量。
- 中断前实际nonPersistent WKWebView：DICTATION_CONTROLS_WEBVIEW PASS/0。fixture渲染真实组件，验证默认关闭、显式启用/准备、结果revision、React转义HTML、忽略外来UUID及错误保留结果。仅注入合成事件，不含真实Node/Rust传输、麦克风/播放/clipboard写入验收。
- 首次debug构建中断，无最终结束记录，进程已退出；不能算成功，续跑结果另记。生产MuYan.app、.local/、私人配置模型均未读取/修改。
- 用户提供的独立round3完整2102/2102、相关26/26、正确MOSS_T1_NODE后Rust79/79、mac非安装构建通过保留为外部报告，非本轮重跑；首次Cargo漏MOSS_T1_NODE的24失败不抹去，历史超时未闭环。

续跑：debug29.79s/0，修正停止cancelled完成映射后最终debug20.87s/0；两次对应重建的既有WebView均PASS/0，仅旧start/service/ping/stop回归。最终完整2108/2108、164668.488708ms/0，无fail/cancel/skip；相关+文档238/238、670.640833ms/0。未改变测试截止/并发；历史超时/独立环境失败未因本批绿而闭环。git diff --check通过。

mac --ui-only --no-install/0，输出dist/MuYan.app，未安装/替换生产应用。该构建不证明真实语音链路可用。
