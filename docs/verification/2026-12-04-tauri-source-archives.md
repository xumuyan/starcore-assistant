# SC-20261204-016 原生依赖源码归档材料

2026-12-04 05:03:26 +08:00。起点c05046b6ec4c1a288404f08c797bd1c8596dd350；跟踪干净仅原.local/，根AGENTS/PLAN/operatelog已读，无嵌套规则和任务probe/git-remote/cargo/rustc残留。核实上轮audit1251/1251、91540.568291ms，专项127/127、919.831417ms；未重复旧完整回归/构建/GUI/安装。远端只读查询20秒ETIMEDOUT，上轮015上线状态仍未确认。

## 改动与边界

新增desktop/stage-native-sources.mjs，CLI必须显式--inventory，使用当前仓库Cargo.lock及显式CARGO_HOME（否则HOME/.cargo）的固定crates.io缓存。输入为既有许可清单，不重新生成它。严格核对schema/target/scope/acceptance/complete:false/lockSha256；身份与当前lock匹配，拒绝重复包、缺版本、其他源、缺checksum和不安全名字。生成lock格式专用受限读取器，不自称通用TOML解析器：仅version4单一头、[[package]]块和简单引号身份/校验和行，未知段/重复身份/转义身份拒绝。

每个固定{name}-{version}.crate用O_NOFOLLOW/O_NONBLOCK打开，fstat非空普通文件、16MiB上限、size+1读取检测变化，与锁文件SHA256匹配才写入；总计128MiB/最多2000包。新mkdtemp私有目录，archives0700、每份归档/sources.json0600且wx。失败只清理新输出；源缓存不写入。保留完整压缩归档原字节，不提取、执行脚本、调用外部进程、联网或安装；不会发布到外部服务。

sources.json记录每包名称版本声明许可/源/hash/字节数/相对路径，绑定输入清单与锁文件hash。declaredLicense来自输入清单，不表示自动许可选择；本次实际验收另与当前Cargo metadata匹配。acceptance=locked-archive-staging-not-source-obligation-clearance，complete:false，published:false。清单成员由调用者提供，工具自身不独立运行Cargo解析；只与项目lock匹配不是发布者认证。未比较全部构建缓存源文件与归档，没有证明本地修改/patch/最终链接对象对应。系统I/O硬截止、同账户替换/祖先链接隔离、合法归档格式校验/安全提取均不在本工具保证范围。

objc2上游声明只链接通用条款并提示Apple SDK衍生分发问题，不能用模板和虚构版权补齐；11全文缺项仍在。MPL收件人可获得源码、通知、修改说明和最终产品对应性等义务仍待实际实现；临时目录不是对用户的源码提供渠道。本批为后续最终包/源码分发准备可核对材料，不是发行许可完成。

## 实际验证

- 首次专项/tmp/moss-r48-related.log：6/6通过、246.769292ms。字节保真和权限/不宣称交付、失败清理且源不变、lock漂移/重复/版本/外来源、symlink/目录/空/超限文件、重复/转义/不支持lock格式、无网络执行分发路径。
- /tmp/moss-r48-stage.log：实际生成/private/tmp/moss-native-sources-yvXrIe，244归档，共20271341字节；没有覆盖既有材料。随后对受限lock头增加拒绝重复version/未知头的断言，输出格式及当前lock处理未变；不重复成功生成。
- /tmp/moss-r48-metadata.json：当前固定工具链Cargo metadata --locked --offline --filter-platform aarch64-apple-darwin；/tmp/moss-r48-artifact.log核对当前resolve成员、每包许可与输出、全部hash/长度/0600/根0700及输入清单/lock摘要，源归档与输出逐字节一致。MPL声明包cssparser@0.37.0、cssparser-macros@0.7.1、dtoa-short@0.3.5、option-ext@0.2.0、selectors@0.38.0均已包含。11全文缺项不变。
- 未修改Rust/应用运行路径，未重跑原生构建或GUI/安装。实际验收仅离线源码材料，不作为真实语音/发布验收。

## 完整范围保留

T1未整体验收、完整新版未交付、未安装；release关闭。完整npm/Node/Rust/native/系统许可、11缺全文与Apple SDK/MPL源码通知最终分发、发布者信任更新签名公证、旧配置加密历史迁移回滚生产单消费者长期稳定功耗异常I/O退出和历史恢复/WAL/播放/ENOENT、真实聊天唤醒连续ASR播报恢复监听右Ctrl写入复制Esc权限焦点互斥、B1–B8历史设置项目Codex原聊天交接微信默认Beam受限浏览器语音、参考动效托盘穿透多DPI/Spaces睡眠、付款页手机实收焦点、macOS授权正式安装回滚及Windows构建打包真机验收仍需完成。任何本批测试通过不证明历史故障修复。

- 最终验证：完整/tmp/moss-r48-full.log1258/1258通过、0失败/取消/跳过、96708.4275ms；专项含文档134/134、663.717625ms。最终受限lock读取器解析当前443条锁定包成功，产物244成员与当前平台resolve核验一致。不据通过推断历史间歇问题修复。
