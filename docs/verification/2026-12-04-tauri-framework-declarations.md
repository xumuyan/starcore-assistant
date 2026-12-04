# SC-20261204-044 七个锁定framework的许可声明来源

北京时间2026-12-04 15:50:31 +08:00记录。第79轮从4aa876f88c7a15c434ec91f744a6771b35dee4bd开始，跟踪干净，仅原.local/；规则计划日志已读，desktop/test/docs无嵌套规则。未读私有数据、未安装应用，初始相关进程快照未发现构建/push残留，不代表全系统孤儿检查。

直接核对第78轮related/full/build/webview原始日志及退出码，支持29/29、1384/1384、5.99s、两轮源不变PASS均0；实时ls-remote精确4aa876f88c7a15c434ec91f744a6771b35dee4bd。不重复已成功操作。用户六组独立检查/goal_verdict拒绝只作历史提供记录，无新登记调用。

## 实际材料与边界

固定上游 https://github.com/madsmtm/objc2 revision `7b1abfd750a2cacaea71d6a56ecfb83cb7de560b` 的GitHub tree（recursive、truncated:false）逐个给出七个framework Cargo.toml blob与LICENSE.md。另查block2固定revision b4167b582b2f75f9a1be75495c41b765344fd03c完整tree，只有LICENSE.md许可声明，不能凭空补全MIT版权。

raw.githubusercontent.com读取LICENSE.md实际失败：curl35 Connection reset by peer，后续读取不存在文件也失败，未视作通过。转为GitHub API获取指定blob540ae4c81adb5f64a9f61e222b688880da24300e，解码后验证size1339、Git blob SHA1、SHA256、与仓库objc2.txt逐字节一致，不重复成功下载。该文件仅链接MIT/Zlib/Apache文本并保留Apple SDK衍生作品限制，不是完整许可或可分发法律判断。

七个0.3.2版本：objc2-cloud-kit/core-data/core-image/core-location/core-text/ui-kit/user-notifications。每个本地官方索引缓存.crate整体SHA256匹配Cargo.lock；只用tarfile读三个指定成员，不提取/执行archive代码：.cargo_vcs_info.json、Cargo.toml.orig、Cargo.toml。核对本地展开源与归档相同，VCS revision/path匹配；原Cargo.toml的Git blob哈希匹配固定tree对应路径。归档/原manifest哈希与大小见同目录framework-bindings.json。保留Zlib OR Apache-2.0 OR MIT原表达式、独立包路径；共同blob只去重文本，不合并来源/义务。

HTTPS tree/blob与锁文件内容匹配不是发布者签名，也不证明编译产物完整来源。本批archive核验是一次实际检查，不把collector每次离线运行说成自动重新验证所有archive。新增manifest七项沿用既有版本/VCS/path/文本hash与blob校验；没有修改collector实现、授权/准入或许可分类。

## 验证

专项23/23、362.221375ms、exit0。覆盖七个精确包名/版本/锁校验和、声明文本/SDK警告、无版本继承、revision/path漂移拒绝；全部仍missing-license-text、complete:false。另对七个实际缓存源运行collector（显式七包子图，不冒充Cargo全量图）：七包零本地全文/各一声明/一份去重文本，全为missing-license-text，SEVEN_REAL_ARCHIVE_SOURCES_DECLARATIONS_PASS。

旧/private/tmp/moss-lock-sources-xeewn9及moss-lock-licenses-8mrrbG本轮不存在。历史442包/20缺全文/422审查统计不改称当前全量结果；未重新生成或发布完整source packet。新声明不会减少缺失数。完整回归/最终文档/提交推送结果后记。未改变native/sidecar/frontend，不重复debug/WebView/mac构建。

## 交付门槛

本批是许可来源补全，不是完整全文/审查完成或持久源码分发。历史第74轮11失败1取消、第76轮3超时未闭环；稳定性/保留/断电恢复、20全文422审查历史缺口、SDK版权NOTICE/MPL持久源码、最终来源签名公证更新信任release、真实配置加密历史迁移备份回滚生产单消费者、B1–B8唤醒听写/默认Beam/受限浏览器/原Codex微信、付款手机实收及桌面矩阵、macOS安装回滚和Windows构建封装真机仍全部待验收。T1未整体验收，完整新版未交付、未安装，release关闭。

### 第79轮实际结果

北京时间2026-12-04 15:53:03 +08:00记录。文档141/141、465.838041ms、exit0；完整默认并发npm test 1386/1386、55577.106666ms、exit0，无失败取消跳过。未重跑刷PASS、未放宽预算/并发；不据此关闭第74/76轮历史失败。核对本批8文件仅许可补充/公开来源证据/测试/计划日志，不改运行实现、原生源码、生产配置或真实数据，既有debug/WebView/mac成功不重复。

本地原始证据/private/tmp/moss-r79-related.log/exit、actual.log、docs.log/exit、full.log/exit；GitHub固定tree/blob与七归档比对成功，raw连接失败保留。不将raw API载荷提交；只提交公开身份哈希摘要。旧source-review全量产物本轮不重造不发布，七包缺全文仍缺全文，完整目标未完成。提交后普通push和精确远端核对另报。
