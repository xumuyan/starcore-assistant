# SC-20261203-004 会话联网显式设置

## 实现边界

页面默认关闭网络，显式打开隔离会话后，用户输入云桥密钥/模型并点击启用本会话联网。设置文字明确后续文本与本会话上下文会发送至固定网关且可能收费。启用本身不请求网络，不加载旧密钥，不持久化凭据。关闭或停止清理服务密钥引用，不能承诺JS内存安全擦除。

配置复用严格类型Request::Configure，新增enabled/key/model精确字段，Rust/Node重复校验可打印ASCII密钥1–4096字节、模型1–100白名单字符；关闭必须空密钥。沿用session/request/sequence身份、单请求槽及事件ACK，配置不能越过活动文本或未确认事件，取消不回滚已生效配置。UI状态由实际network-enabled/disabled事件提交，不从点击推断启用。

服务使用既有AssistantService/relayChat并只允许https://api.yunqiao.me/v1/responses POST、redirect:error。boundedChatFetch限制响应262144字节，严格UTF8/JSON、错误体取消和reader释放；无隐式重试/服务商降级。关闭仍中止真实AbortSignal并等待实际工作/响应体结束。会话仍为新建隔离加密历史，不是迁移旧数据。语音、ASR、Codex、提醒仍关闭。回复仅现有投影，配置及密钥不回传、不写诊断日志。

## 验证

- 受控fetch测试：默认不请求、显式启用本身不请求、固定URL/授权/model/redirect、真实旧服务返回回复、关闭再离线、磁盘无合成密钥、事件无密钥；abort信号与受控不合作响应体的实际drain；超限/坏UTF8/坏JSON/错误响应取消。全部不访问真实服务商。
- 实际Node捆绑协议及Rust类型桥：配置事件、密钥不回显、精确ACK、关闭回收。Rust46/46。
- 首次WebView第一轮ping后FAIL：新关闭按钮漏加data-request-disable选择器；补齐并增加唯一选择器守卫，未放宽期限。修正后两轮实际WebView启用合成密钥→输入清空→关闭并确认→离线文字→取消→再提交→stop全部PASS。合成密钥只用于配置，关闭之后才提交文字，未发送真实网络请求。
- 相关47/47、完整npm test1028/1028、Tauri debug构建、Mac非安装build:mac:check（RUST_HOST_READY/APP_BUILT）、git diff --check通过。未替换安装的旧沐言/探针，不动用户权限、配置、聊天。

## 未验收及后续

真实云桥连通/额度/模型兼容与真人聊天未验收，必须由用户显式启用有效凭据后验证，不能用合成fetch或WebView配置通过代替。此前start后间歇WebView超时仍未定位，不因本次成功抹去。会话保留/恢复/生产单消费者、旧数据设置迁移回滚、唤醒和右Ctrl听写/插入/声音、项目Codex/微信提醒/浏览器、视觉性能/生命周期矩阵、可信捆绑运行时/正式macOS分发与Windows真机均待完成。T1已启动、未整体验收；完整目标未完成且未缩减。
