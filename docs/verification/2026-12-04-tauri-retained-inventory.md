# SC-20261204-038 显式隔离恢复候选清单

北京时间2026-12-04 12:18:19 +08:00记录，第72轮起点d3ce9025a9d4cae9587b5b71cb49778e7569455c；规则/计划/日志已读，无嵌套规则，跟踪干净，仅原.local/未读未动，无相关残留。复核第71轮独立154/154、2506.184791ms，复用第70轮完整1345/1345及native68/debug/WebView成功证据。不重复构建、启动探针、下载、生成687文件审查包或读取真实聊天。

## 实现边界

新增inventoryRetainedSessions(root,{signal})仅显式导入调用，未接入启动、IPC、UI或adapter，不自动扫描生产根。调用者必须持有原native根租约直至异步settlement，不能与写入同时运行。此函数不创建或获取租约，也不替代实际worker退出所有权。

使用fs/promises的opendir流式枚举（bufferSize 8），rootEntries=256、candidates=64、childEntries=8固定上限；根总项/候选超限整项拒绝而非返回截断清单，候选内部超限标记unavailable，不伪造正常布局。原生迭代器退出时关闭目录句柄，取消抛错不返回部分结果。每次异步枚举/候选检查有取消边界，但无硬I/O期限：正在等待的系统调用不能抢占，真实卡住文件系统时不能保证及时settlement。

根必须显式绝对规范路径、同uid/0700/非链接；候选严格service-[A-Za-z0-9]{6}，目录同条件，已知文件普通/同uid/0600/单硬链接且规范路径，禁止符号链接。未知根项只计入总数，不进入、不输出；recovery-*残留不猜测为会话。只枚举目录及lstat/realpath，不读任何文件内容/密钥/SQLite，不修改权限、不恢复、不删除、不自动选择latest。

输出冻结的{candidates:[{id,layout,authenticated:false}],authenticated:false}；布局database/journal/wal/unsupported/unavailable。排序仅ID词典序，不是时间/最新排序；不输出mtime、绝对路径、任意文件名或载荷。schema/GCM/密钥尺寸/数据库尺寸/行数/完整性均未检查，故即使payload非法仍可标database布局，必须重新经过原restore/recover认证流程才可恢复。清单不是不可变快照，不抵御同账户恶意祖先替换/TOCTOU，取消也不是回滚。

## 检查

初专项6/6、251.666583ms（/tmp/moss-r72-related.log）：布局、非法payload不冒充认证、冻结输出、源字节不变、链接/硬链接/权限/非普通节点、根规范性、根256与候选64边界、子项超限、预取消/在途取消、无payload读/写/自动接线。增加真实隔离adapter关闭后清单发现/文件集合与字节不变用例；后续测试结果另记。全部synthetic，不读用户数据。

本批模块尚未进入原生bundle，无原生源码变化，不重复第70轮构建/WebView。实际使用的是本机Node文件系统及真实合成服务，不是用户可见UI或生产数据验收。恢复选择UI/IPC/错误呈现、回收保留策略、fsync、历史WAL/15秒恢复/playback configured/ENOENT/ACK稳定性仍待完成。

## 交付状态

第71轮未上线提交本轮普通push再次低速25秒失败exit128（/tmp/moss-r72-push-existing.log/exit），不能声称远端更新。20许可全文/422审查/SDK版权NOTICE/MPL持久源码分发、最终来源签名公证更新信任release、真实迁移回滚生产单消费者/语音听写B1–B8原Codex微信默认Beam受限浏览器语音/桌面矩阵真实付款手机实收/macOS正式安装回滚/Windows构建封装真机全目标保持未完成。T1未整体验收，完整新版未交付、未安装，release关闭。

候选模块含文档141/141、1233.680833ms（/tmp/moss-r72-related2.log），含真实隔离服务关闭后发现、文件集合及全部字节不变。完整默认并发npm test 1353/1353、88347.515583ms、exit0（full.log/exit）；最大行11983.334375ms、complete11968/closed可见、worker receipt7835/exit7877ms、250000crypto。未改变原15秒/10秒预算与认证断言，本次通过不关闭历史恢复稳定性。实时GitHub API确认远端仍06fcbf5056c5e87bcc26a77d7eda48fe7cf950ce，与本地d3ce902不同（remote-existing.json），已保留push128，不冒充线上更新。无新原生构建/探针启动/生产数据操作；完整目标仍未通过。
