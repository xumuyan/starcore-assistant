# SC-20261205-035 恢复worker结束时汇总诊断

北京时间：2026-12-05 10:34:42 +08:00（记录时间）。本批仅测试诊断，不改产品、原生、数据库/密钥格式、认证、行数、并发或截止，不安装/启动生产、不读.local/真实数据、不启用微信。

## 问题与边界

034提交619187fc8b3d42b8a25c2d08fbb1c386a931a388两次完整回归均2077项/2076pass/1cancel，分别300476.083708ms/1与347524.794125ms/1。test/desktop-restore-worker.test.mjs:63超过原15000ms，50000行认证+50001行拒绝+损坏超量拒绝全阶段仍在同一截止内。首次populate39ms→authenticate5291ms→over-limit14988ms，第二次authenticate5807ms、worker9061ms退出且认证未完成。不能由阶段时间独断调度/硬件/代码原因。

034最终文档208/208、867.381458ms/0；本地实现检查点不是整体验收。034普通push超15s、随后独立ls-remote超10s；本轮初独立查询仍超10s，之后普通补推超15s，尚未确认线上更新，不猜测远端状态。

## 本批实现

测试worker追加RESTORE_LIFETIME固定数字汇总：从测试entry开始到beforeExit的墙钟/线程CPU/ELU。每worker只接收一条lifetime、原phase最多两条，仍总2048字节，不记录参数、密钥、路径、PCM、行内容、结果或错误原文。不可用、倒退、越界读数显示unavailable；允许缺少汇总，实际exit仍决定drain，终止可能没有beforeExit。没有新增计时器/超时、没有将ELU active当CPU、没有从墙钟减CPU直接推导特定调度原因。测试入口导入既有产品entry，无生产插桩。

仅增加测试指标不能修复耗时。先验证诊断可用，再保留默认并发/原15000ms整体截止、10000ms监督、50000/50001与原字节/响应性断言的完整回归，失败不得抹去。

## 实际验证

- 修改前四文件定向25/25、3059.056458ms/0，最大行完成2345ms；填充约881ms，认证worker约1200ms。与034失败有明显差异，不等于原因闭环。
- 新指标测试旧代码红灯：createLifetimeMetrics is not a function/exit1。
- 修改后四文件26/26、4329.966417ms/0；最大行完成3274ms，worker lifetime wall1512ms/thread CPU538+38ms/ELU1512+0ms。单位/精度不同、instrumentation与采样窗口不同，不直接对齐旧8s采样；只作有界事实。
- 完整npm test默认并发2079项/2078pass/0fail/1cancel，333683.818167ms/exit1。同一最大行用例15077.511042ms超过15000ms，本批未验收；不是修复。填充6405ms/thread CPU600+45ms；authenticate6444ms才开始；worker在线234ms，8s采样CPU536+39ms，部分计数34775行/173825次crypto，8541ms退出，未触发beforeExit故无lifetime汇总。这验证了终止可缺汇总的边界，不证明完整worker耗时原因。文档209/209、1556.962458ms/0，node --check三项/差异检查通过；Rust/Swift/嵌入服务/前端未变，不重新构建旧产物，不新增WebView或真机验收声明。

## 遗留与下一步

恢复最大行测试完整并发稳定性、034和145历史失败原因未闭环；下一步需覆盖取消路径的有界结束事实或受控性能归因，先定位准备与认证的CPU/墙钟差异；不能把差异直接归因为某个外部进程/特定调度器。不得未经所有权核实终止其他进程，不重复改超时或减少行数。音频配置入口未等于采集、ASR工厂/模型包或真实唤醒→回答→播放→字幕，默认audio: false、codex: false、bundled runtime not available和非macOS隔离拒绝仍在。完整T0–T4/B1–B8、迁移/备份回滚/单消费者、听写/Codex/Beam/受限浏览器/微信付款手机、视觉焦点/可访问性/多屏Spaces睡眠、永久阻塞/总资源/断电、许可分发/签名公证/安装回滚/Windows均有未验收项；T1未整体验收，完整新版未交付/未安装。

对应Git提交：本条所在提交，test: [SC-20261205-035] observe restore worker lifetime at exit。普通push和独立精确remote以实际结果为准。
