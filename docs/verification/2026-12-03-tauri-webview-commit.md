# SC-20261203-001 隐藏WebView提交等待

T1已启动、未验收，完整目标未完成，未安装。开始时HEAD e10da201785db20e2a5b905d79befe98c2c0174e，已跟踪文件无差异，仅原有.local/。

本轮原包有界计时复现：1240ms start、1279ms service、1292ms ping、1329ms stop、1420ms start，20692ms原生TIMEOUT，退出1/无signal。此前独立验收在第二轮service后超时，均保留。所有页面创建时visible(false)，原检查通过160次25ms定时轮询读取DOM。改为MutationObserver观察status及按钮disabled，立即检查同步提交，精确phase/outcome/revision及非空文本要求不变；结束或超时断开观察并清理计时器。仍4秒单步/20秒原生/30秒进程，未禁用后台节流、未显示窗口、未改业务IPC或锁。

新增模拟明确证明无轮询tick时DOM提交可以推进，并覆盖busy未解除、错误状态、stale超时、观察清理。最初测试迁移漏改一个模拟注入导致8/9，已改为使用真实waiter而非空函数，断言不放松。最终9/9，完整npm test 1013/1013。Tauri debug构建通过，实际WKWebView五次两轮均PASS，ACTIVE_EXIT PASS。这是提交等待修复证据，不足以唯一归责所有历史失败或证明业务页面验收；尚无页面文本入口/显示ACK。

runner新增只输出固定生命周期标记、status/signal/error及TIMEOUT布尔值，禁止任意stderr/业务载荷转发。原生代码无变化，本批未重复Mac安装或原生回归。下一步页面文本与commit后ACK，再继续真实配置聊天、唤醒语音、右Ctrl听写、历史设置/迁移、提醒、macOS正式分发和Windows，不缩减完整目标。
