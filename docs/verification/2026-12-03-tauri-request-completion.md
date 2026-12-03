# SC-20261203-016 请求完成身份与自检瞬态竞争

## 确定性缺陷

原request-self-check两次重发后等待取消按钮enabled，随后再等completed/取消结束。MutationObserver交付可合并多次DOM变更；快速请求可在回调前完成，按钮已经disabled，旧predicate永远不能满足。测试重现合法active→completed合并后旧predicate=false，而新的同请求完成验证通过。这是确定性自检缺陷，不是所有历史WebView TIMEOUT的已证实根因。

## 实现

RequestControls在既有flushSync完整snapshot中投影data-request-active、data-request-completion-id；仅已有安全请求序号，不增加文本、密钥或路径诊断。保留matching revision useLayoutEffect原事件ACK，未预先ACK或修改controller/Node/Rust协议。

checkTextCompletion在点击前捕获上一完成ID，要求新安全整数ID严格更大且不在观察中更换；最终要求同一request完成、active为空、queue=0、cancel禁用、send恢复可用、ready及正确outcome。旧completed不计成功，失败/身份混合拒绝。取消场景仅在观察到相同active且按钮enabled时尝试一次；若完成已先赢，不虚构取消已发生。返回attemptedCancel区分，但不作为实际服务取消或网络/音频drain证明。重发仍实际发送两次；原文本、历史、恢复、队列断言保留。

waitForRequestCommit抽出原MutationObserver等待，捕获初始和异步predicate异常并清理observer/timer，防止异常抛出到事件循环而Promise悬挂。原4秒期限不变；同样不增加轮询、重试或延长native20秒/runner30秒。

## 验证

7个专门测试：合并瞬态、旧完成拒绝、同ID排空、可观察active只取消一次、错误/身份变化/不可用/timeout拒绝、源码接线、observer异步异常与清理、实际controller的active及completed两次发布延迟观察。测试注入仅位于测试文件，生产controller不增加模拟状态或等待。

相关首组28/28，抽出observer后33/33，新增实际controller用例后专门7/7。最终相关/full结果见operatelog。Tauri当前源码构建53.87s成功；实际WKWebView一次执行两轮PASS（/tmp/moss-r17-webview.log），无重试。没有原生源改动，未重复Mac构建或安装。此WebView仍未覆盖成功WAL恢复按钮或物理输入，不可据此宣布间歇稳定性根治。

远端先查询成功确认为846eb1b351d65797172f10041e5aa879f6d653fe，随后普通补推97f34b3ebc066dca9b35b4ee5119d232af7838d6，独立ls-remote精确确认97f34b3。没有盲目重复已成功推送。

## 完整目标

T1未整体验收、完整新版未交付、未安装；历史FAIL/TIMEOUT保留。后续仍需成功WAL恢复按钮/物理路径与全负载稳定性、异常I/O、崩溃残留保留清理/超限导出、旧设置加密历史迁移回滚/生产单消费者、真实服务商对话/唤醒连续语音ASR播报/右Ctrl全局听写插入复制回退/退出恢复监听、项目/Codex原聊天交接/微信/默认Beam完成弹框/默认关闭HTTP/HTTPS浏览器语音、参考动效/焦点穿透多屏DPI睡眠性能完整生命周期、付款页面触发手机实收焦点保持、可信运行时macOS正式分发授权安装回滚与Windows构建打包真机。完整目标不缩减，不恢复已批准移除面板，不动真实权限配置运行数据或原.local/。
