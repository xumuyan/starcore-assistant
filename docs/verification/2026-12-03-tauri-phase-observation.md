# SC-20261203-035 测试 worker 内分段耗时

## 起点与历史失败

第33轮起点6f5ec6601a03e5dff40692dd0fd195fb72c48635，跟踪干净仅原.local/；已读AGENTS/PLAN/operatelog，无适用嵌套规则。只读远端仍e6ea581a3117e9d92120791e35ba74453d89e133，033/034未上线，最终普通补推另核，不重复成功操作。

读取/tmp/moss-r32-audit-full.log确认1178通过/1失败/0取消、84087.438583ms。最大行15007.629666ms，restore-worker.mjs:50监督器抛restore validation deadline exceeded；worker online244/sample8007/CPU8018（user623/system36ms）/exit10141ms，无receipt。此为10秒监督期限失败，不是15秒外层取消。上轮执行1179通过、再前1174通过/1取消仍各自保留，不用补验抹除失败。

## 本批仅测试诊断

尚无证据定位wall/CPU差异。新增测试专用worker entry，在当前Worker环境内包装SQLite prepare/exec/close/get/all及迭代器next/return、crypto createDecipheriv/setAAD/setAuthTag/update/final、timers/promises.setImmediate，之后动态import原固定restore-worker-entry.mjs。每个原调用均通过Reflect.apply保留this/参数/结果/异常；没有替换SQL、解密实现或产品入口逻辑。同步调用用finally累计墙钟，yield从原Promise创建到settle累计。

专用factory保持原workerData/execArgv空/env空/stdout/stderr/32MiB旧生代8MiB新生代2MiB栈，沿用原superviseRestore、t.signal、实际exit后目录清理；仅最大行首轮认证用此factory，两个超限验证仍用原factory。原15秒测试、10秒监督、所有数据字节与父线程响应断言/默认并发不变。诊断开销可能改变结果，不能把此运行当作无观察器性能基准。

计数和毫秒为固定词汇RESTORE_PHASE_TOTAL sqlite=count/ms crypto=count/ms yield=count/ms；不保存参数/行/错误对象/路径/密钥。8秒一次unref局部样本及beforeExit最终样本，最多2条。stderr消费者最多接收2048bytes，只接受固定有界数字格式并捕获report异常，无原始stderr日志；actual exit移除监听并清空缓存。没有额外parentPort消息，不改业务回执协议、terminate、期限或重试。stdout不记录。

局限：SQLite构造、fs调用、Buffer/JSON、模块加载/GC等未单独统计；SQLite分类和crypto分类为同步调用期间墙钟，均可能包含线程未被调度的时间，不能当作纯I/O或纯CPU。yield是await等待，不是全部可调度等待。局部样本尚未完成的调用只增加count而未累计ms；终止可能没有最终样本，stderr和消息流无跨流顺序保证。诊断本身增加函数/计时/微任务，不允许用总和作为严格无开销分解。

## 分项实测

/tmp/moss-r33-related.log22/22、3113.053583ms，涵盖新增计时/格式过滤、真实129条认证及末行AAD失败、原worker排空和外层超时子进程检查。129条成功/失败均有645次独立crypto调用计数；真实source不变、真实worker退出、原回执协议通过。源码守卫核对原资源选项/固定产品入口/原15秒期限/50000与50001/字节断言，没有放宽原保护。

低负载最大行累计authenticate960/complete2601ms，worker online43/receipt1446/exit1450ms。最终sqlite=50012/233ms、crypto=250000/372ms、yield=783/405ms。计数证明观测覆盖整次认证，不证明性能修复。原生/产品源未变，因此没有重复产品构建、WebView、Mac构建或安装。完整默认并发回归另记。

## 完整目标未验收

T1未整体验收、完整新版未交付、未安装。继续定位真实负载与后台功耗/异常I/O取消退出延迟/残留治理；旧配置加密历史迁移回滚生产单消费者可信运行时许可；真实聊天唤醒连续ASR播报恢复监听；右Ctrl实际听写安全写入复制回退Esc权限焦点资源互斥；统一历史设置项目Codex原聊天交接微信默认Beam完成弹框和默认关闭受限浏览器语音；参考动效托盘穿透多DPI/Spaces睡眠性能；付款真实页面手机实收焦点保持；macOS正式签名公证授权安装回滚及Windows构建打包真机。未动真实数据配置权限/.local/，不恢复已移除工作台导航。

## 默认并发实测

相关含文档99/99、684.134209ms（/tmp/moss-r33-docs.log）。完整回归/tmp/moss-r33-full.log1183/1183通过，0失败取消跳过、75277.292875ms。最大行累计authenticate4924/over-limit13067/corrupt-over-limit13359/complete13674ms，worker online288/receipt7986/exit8037ms；最终sqlite50012次/1062ms、crypto250000次/1584ms、yield913次/3059ms。8秒外部采样在receipt之后，loop active=0/idle=0且cpu-unavailable，不能把零当作该次worker无活动/无CPU的证明。本次只有1条内部最终样本；未出现8秒局部样本。同步调用与主动让出均占显著墙钟，不能进一步断言系统I/O、调度、解密锁或历史失败根因；计时不覆盖所有阶段且观察器有开销。

成功进程快照/tmp/moss-r33-final-processes.txt未见本任务探针/编译器/Git远程进程，不终止既有服务。进程内设置既有Node24.15.0/Rust1.100.0，不改全局环境。未重跑不变完整回归求PASS，未重复成功产品构建或实际WebView。历史监督失败仍未解决，完整目标不通过。
