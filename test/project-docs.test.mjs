import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=name=>readFileSync(resolve(root,name),'utf8');
const files=['docs/verification/2026-11-23-tauri-t0-round3-preflight.md','docs/verification/2026-11-22-tauri-t0-retest.md','docs/verification/2026-11-14-voice-coordinator-model.md','docs/verification/2026-11-14-voice-adapter-contract.md','docs/verification/2026-11-12-tauri-t0-manual.md','README.md','AGENTS.md','operatelog.md','PLAN.md','docs/superpowers/specs/2026-11-01-global-dictation-design.md','docs/verification/2026-11-01-dictation-integration.md','docs/superpowers/specs/2026-11-02-moss-design.md','docs/verification/2026-11-02-moss.md','docs/troubleshooting/macos-permissions.md','design-qa.md','docs/verification/2026-11-09-reminder.md','docs/superpowers/specs/2026-11-12-voice-first-ui-redesign.md','docs/superpowers/specs/2026-11-12-tauri2-rust-migration.md'];

test('root project rules keep all five traceability requirements and existing behavior',()=>{
  const rules=read('AGENTS.md');
  assert.equal((rules.match(/^[1-5]\. /gm)||[]).length,5);
  for(const requirement of [/保留原有功能行为/,/Git commit/,/编写或更新相关测试/,/operatelog\.md/,/PLAN\.md/,/git push/,/Asia\/Shanghai/,/禁止记录密码、令牌和原始抓包载荷/])assert.match(rules,requirement);
});

test('every completed plan checkbox names evidence and unresolved scope stays explicit',()=>{
  const plan=read('PLAN.md');
  assert.match(plan,/解除条件/);
  assert.match(plan,/未勾选项均未验收完成/);
  const tasks=plan.split('\n').filter(line=>/^- \[[ x]\]/.test(line));
  assert.ok(tasks.length>=30,'keep implementation and acceptance steps actionable');
  for(const line of tasks.filter(line=>line.startsWith('- [x]')))assert.match(line,/证据：\s*\S.{5,}/,'completed steps require nonempty evidence, not a placeholder label');
});

test('Codex completion voice reminder acceptance is explicit and evidence-backed',()=>{
  const plan=read('PLAN.md');
  const section=plan.split('## Codex 完成语音提醒 · SC-20261104-001')[1]?.split('\n## ')[0];
  assert.ok(section,'record the approved reminder implementation');
  for(const requirement of [/用户已批准实施.*2026-11-04 登记/,/复用现有 Codex 完成监听/,/避免重复/,/独立开关[^\n]*默认关闭/,/不进入聊天记录/,/屏幕顶部/,/小爱音箱不纳入/,/本轮结束不等于代码或测试已通过/])assert.match(section,requirement);
  const lines=section.split('\n').filter(line=>/^- \[[ x]\]/.test(line));
  for(const line of lines.filter(line=>line.startsWith('- [x]')))assert.match(line,/证据：\s*\S.{5,}/,'completed reminder steps require evidence');
  const acceptance=lines.find(line=>/真实 Codex 任务结束后的自动播报验收/.test(line));
  assert.ok(acceptance,'the real-device acceptance line exists');
  assert.ok(acceptance.startsWith('- [x]') ? /用户.*确认/.test(acceptance) : true,'a checked acceptance must cite the user confirmation');
});

test('each operation entry records time, changes, difficulties, resolution, verification and commit',()=>{
  const entries=read('operatelog.md').split(/^## /m).slice(1).filter(entry=>/^SC-\d{8}-(?:H)?\d{3}\b/.test(entry));
  assert.ok(entries.length>=3);
  const ids=entries.map(entry=>entry.match(/^SC-\d{8}-(?:H)?\d{3}/)[0]);
  assert.equal(ids.length,new Set(ids).size);
  for(const entry of entries){
    for(const field of ['北京时间','修改或新增','遇到的难题','处理方式','验证结果','遗留问题','对应 Git 提交'])assert.ok(entry.includes('- '+field+'：'),`${ids[entries.indexOf(entry)]}: missing ${field}`);
    assert.match(entry,/\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} \+08:00/);
  }
});

test('project governance links resolve without exposing private paths or credential values',()=>{
  for(const file of files){
    const content=read(file);assert.ok(content.trim().length>100);
    assert.doesNotMatch(content,/\/Users\/|\/var\/folders\/|\b(?:ghp_|gho_|github_pat_|sk-)[A-Za-z0-9_-]{16,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/);
    for(const match of content.matchAll(/\]\(([^)]+)\)/g)){
      const target=match[1];if(/^(https?:|#)/.test(target))continue;
      assert.ok(existsSync(resolve(dirname(resolve(root,file)),target.split('#')[0])),`${file}: broken link ${target}`);
    }
  }
});


test('package and native version metadata agree with the current changelog',()=>{
  const pkg=JSON.parse(read('package.json')),lock=JSON.parse(read('package-lock.json'));
  assert.equal(lock.version,pkg.version);assert.equal(lock.packages[''].version,pkg.version);
  const build=read('client/build.py');
  assert.equal(build.match(/'CFBundleShortVersionString': '([^']+)'/)[1],pkg.version);
  const buildNumber=build.match(/'CFBundleVersion': '(\d+)'/)[1];
  assert.ok(read('CHANGELOG.md').includes('## '+pkg.version+' —'));
  assert.ok(read('CHANGELOG.md').includes('build '+buildNumber));
});


test('voice-first UI redesign stays batched and unaccepted until implementation evidence exists',()=>{
  const spec=read('docs/superpowers/specs/2026-11-12-voice-first-ui-redesign.md');
  for(const requirement of [/已实现独立参考组件预览/,/voice-ring/,/beam/,/voice 文字/,/orbs/,/退下\/退出/,/默认关闭/,/旧场景资源保留/,/离线复刻/])assert.match(spec,requirement);
  for(const batch of ['B1','B2','B3','B4','B5','B6','B7','B8'])assert.ok(spec.includes('- '+batch+' '));
  const plan=read('PLAN.md');
  const section=plan.split('## 单页语音助理界面重制')[1]?.split('\n## ')[0];
  assert.ok(section,'keep the redesign section');
  const lines=section.split('\n').filter(line=>/^- \[[ x]\] B\d/.test(line));
  assert.equal(lines.length,8,'keep eight implementation batches');
  for(const line of lines)if(line.startsWith('- [x] '))assert.match(line,/证据：\s*\S.{5,}/,'a checked redesign batch needs evidence');
});

test('confirmed redesign uses reference visuals, browser-only actions and a two-step history/settings menu',()=>{
  const spec=read('docs/superpowers/specs/2026-11-12-voice-first-ui-redesign.md');
  const plan=read('PLAN.md').split('## 单页语音助理界面重制')[1]?.split('\n## ')[0];
  assert.ok(plan);
  for(const content of [spec,plan]){
    assert.match(content,/完全照参考站/);
    assert.match(content,/不混用现有 MOSS/);
    assert.match(content,/先(?:显示|出现)「历史记录 \/ 设置」按钮组/);
    assert.match(content,/对应.*beam.*置顶窗口/);
    assert.match(content,/仅(?:限"打开浏览器|浏览器)/);
    assert.match(content,/系统默认浏览器/);
    assert.match(content,/HTTP\/HTTPS/);
    assert.match(content,/默认关闭/);
    assert.match(content,/加密历史记录|既有加密聊天记录/);
  }
  assert.match(spec,/尚未完成逐状态视觉比对/);
  assert.match(spec,/不执行脚本、Shell 或其他应用协议/);
  assert.doesNotMatch(spec,/点击打开置顶设置框|先支持常用浏览器\/Safari/);
  for(const name of ['voice-ring','beam','voice','orbs'])assert.ok(spec.includes('https://libraries.dev/'+name));
});

test('Tauri 2 decision keeps Windows, platform adapters, transition and acceptance explicit',()=>{
  const spec=read('docs/superpowers/specs/2026-11-12-tauri2-rust-migration.md');
  const plan=read('PLAN.md');
  const ui=read('docs/superpowers/specs/2026-11-12-voice-first-ui-redesign.md');
  for(const content of [spec,plan,ui]){
    assert.match(content,/Tauri 2 \+ Rust/);
    assert.match(content,/Windows/);
    assert.ok(content.includes('2026-11-12-tauri2-rust-migration.md') || content===spec);
  }
  for(const requirement of [/已引入 Tauri 2 依赖/,/WKWebView/,/WebView2/,/受管 sidecar/,/不能要求用户手动安装 Node.js/,/一个有效写入者\/事件消费者/,/capabilities\/permissions/,/不重置配置/,/Unix 专用/,/真实 Windows 设备/,/CI 构建通过不等于真机验收通过/])assert.match(spec,requirement);
  for(const id of ['T0','T1','T2','T3','T4']){
    assert.ok(spec.includes('- '+id+'：'));
    assert.ok(plan.includes('- [ ] '+id+' '),'migration stages remain unaccepted');
  }
  assert.match(ui, /依赖 T0\/T1/);
  assert.match(ui, /不直接复用 Swift 窗口实现/);
  assert.match(ui, /Windows 系统托盘/);
});

test('Rust P3 remains unaccepted until real switching and protocol gaps are verified', () => {
  const plan = read('PLAN.md');
  assert.match(plan, /- \[ \] P3 宿主能力逐模块对齐/);
  assert.match(plan, /- \[ \] P4 灰度切换与回滚演练/);
  assert.match(plan, /SC-20261111-001\/002\/003 仅为初版实现/);
  assert.match(plan, /CODEX_WEIXIN_STATE_DIR.*\/assistant/);
  assert.match(plan, /页面与样式冻结/);
  assert.match(plan, /沙箱自动测试不替代真机验收/);
  assert.match(read('THIRD_PARTY_NOTICES.md'), /rusqlite \/ libsqlite3-sys \/ bundled SQLite/);
});


test('Rust cancellation evidence distinguishes logical invalidation from transport and device acceptance', () => {
  const plan = read('PLAN.md');
  assert.match(plan, /SC-20261111-005.*stdin/);
  assert.match(plan, /逻辑取消.*不会立即中断阻塞 HTTP/);
  assert.match(plan, /真机打断和系统声音停止未验收/);
  assert.ok(existsSync(resolve(root, 'test/rust-chat-lifecycle.test.mjs')));
  assert.match(plan, /连续取消下的资源上限尚待补齐/);
});


test('Rust playback groundwork does not claim dictation or device acceptance', () => {
  const plan = read('PLAN.md');
  assert.match(plan, /SC-20261111-006.*playbackId/);
  assert.match(plan, /无编号 Node 协议保持兼容/);
  assert.match(plan, /Rust 听写未实现.*dictationError.*不录音/);
  assert.match(plan, /真实系统声音\/Fish 回调.*仍未验收.*实际提醒\/听写共存仍待/);
});


test('Rust reminder evidence keeps opt-in, resource and device acceptance boundaries explicit', () => {
  const plan = read('PLAN.md');
  assert.match(plan, /SC-20261111-007.*codexVoiceReminder=true.*独立于 speak/);
  assert.match(plan, /120 秒逻辑时钟与队列单测/);
  assert.match(plan, /真实 Codex 事件→Rust 声音.*未验收.*不能套用 Node/);
  assert.match(plan, /超大目录与长运行 seen 集合资源上限待压测/);
  assert.ok(existsSync(resolve(root, 'test/rust-reminder.test.mjs')));
});


test('T0 engineering evidence never substitutes for native focus or voice acceptance', () => {
  const report = read('docs/verification/2026-11-12-tauri-t0.md');
  const plan = read('PLAN.md');
  for (const phrase of [/macos-private-api/, /窗口\/焦点/, /未验收/, /Windows/, /未替换/, /npm test/]) assert.match(report, phrase);
  assert.match(plan, /- \[ \] T0 /);
  assert.match(report, /不绕过/);
});


test('T0 diagnostic controls retain an explicit opt-in and separate acceptance evidence', () => {
  const readme = read('desktop/README.md');
  const report = read('docs/verification/2026-11-12-tauri-t0.md');
  for (const content of [readme, report]) {
    assert.match(content, /--diagnostic-controls/);
    assert.match(content, /layer 5/);
    assert.match(content, /overlay/);
    assert.match(content, /不持久化/);
    assert.match(content, /T0.*未(?:验收|完成)/);
  }
  assert.match(report, /结果待反馈/);
  assert.match(report, /诊断模式成功不能替代/);
  assert.match(read('PLAN.md'), /- \[ \] T0 .*SC-20261112-007/);
});


test('native synthetic self-check evidence stays separate from desktop and service acceptance', () => {
  const report = read('docs/verification/2026-11-12-tauri-t0.md');
  const readme = read('desktop/README.md');
  for (const content of [report, readme]) {
    assert.match(content, /check:desktop:native/);
    assert.match(content, /--self-check/);
    assert.match(content, /T0.*仍未验收/);
    assert.match(content, /T1.*未接入/);
    assert.match(content, /不注入|不包含键盘\/鼠标注入/);
    assert.match(content, /20 秒/);
    assert.match(content, /30 秒/);
  }
  assert.match(report, /首次原生运行.*失败/);
  assert.match(report, /注册表状态不能代表物理 Esc/);
  assert.match(read('PLAN.md'), /- \[ \] T0 .*SC-20261112-008/);
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts['check:desktop:native'], 'node desktop/check-native.mjs');
  assert.equal(pkg.scripts.test, 'node --test');
});


test('manual T0 handoff stays pending, mode-separated and safe with a next action', () => {
  const sheet = read('docs/verification/2026-11-12-tauri-t0-manual.md');
  assert.match(sheet, /T0 仍未验收，T1 未启动/);
  assert.match(sheet, /npm run desktop:probe -- -- --diagnostic-controls/);
  assert.match(sheet, /```sh\nnpm run desktop:probe\n```/);
  for (const id of ['D01', 'D02', 'P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07', 'P08']) {
    assert.match(sheet, new RegExp(`\\| ${id} \\| .* \\| 未测 \\|`));
    assert.ok(sheet.includes(`${id}：未测`) || sheet.includes(`${id} 双屏：未测`));
  }
  for (const requirement of [/不能替代默认透明置顶模式验收/, /Ctrl\+C/, /不为本次测试授权新权限/,
    /不在真实发送\/删除按钮上试/, /未测/, /临时热键默认关闭/, /有失败先/, /精确视觉/,
    /没有发送点击\/键盘输入/, /不是界面“退出”功能验收/, /Windows 仍需独立/]) assert.match(sheet, requirement);
  for (const path of ['PLAN.md', 'desktop/README.md', 'docs/verification/2026-11-12-tauri-t0.md']) {
    assert.ok(read(path).includes('2026-11-12-tauri-t0-manual.md'));
  }
  assert.match(read('PLAN.md'), /当前下一步（SC-20261113-001）|当前下一步（SC-20261113-005）|当前下一步（SC-20261113-007）|当前下一步（SC-20261113-008）|当前下一步（SC-20261113-010）|当前下一步（SC-20261113-011）|当前下一步（SC-20261113-012）|当前下一步（SC-20261113-013）|当前下一步（SC-20261113-014）|当前下一步（SC-20261113-015）|当前下一步（SC-20261113-016）|当前下一步（SC-20261113-017）|当前下一步（SC-20261113-018）|当前下一步（SC-20261113-019）|当前下一步（SC-20261113-020）|当前下一步（SC-20261114-001）|当前下一步（SC-20261114-002）|当前下一步（SC-20261114-003）|当前下一步（SC-20261114-004）|当前下一步（SC-20261114-005）|当前下一步（SC-20261114-006）|当前下一步（SC-20261114-007）|当前下一步（SC-20261114-008）|当前下一步（SC-20261114-009）|当前下一步（SC-20261114-010）|当前下一步（SC-20261114-011）|当前下一步（SC-20261114-012）|当前下一步（SC-20261114-013）|当前下一步（SC-20261114-014）|当前下一步（SC-20261114-015）|当前下一步（SC-20261114-016）|当前下一步（SC-20261114-017）|当前下一步（SC-20261114-018）|当前下一步（SC-20261114-019）|当前下一步（SC-20261114-020）|当前下一步（SC-20261114-021）|当前下一步（SC-20261115-001）|当前下一步（SC-20261115-002）|当前下一步（SC-20261115-003）|当前下一步（SC-20261115-004）|当前下一步（SC-20261115-005）|当前下一步（SC-20261115-006）|当前下一步（SC-20261115-007）|当前下一步（SC-20261115-008）|当前下一步（SC-20261115-009）|当前下一步（SC-20261115-010）|当前下一步（SC-20261115-012）|当前下一步（SC-20261115-013）|当前下一步（SC-20261115-019）|当前下一步（SC-20261115-020）|当前下一步（SC-20261115-021）|当前下一步（SC-20261115-022）|当前下一步（SC-20261117-001）|当前下一步（SC-20261122-001）|当前下一步（SC-20261123-001）|当前下一步（SC-20261205-036）/);
  assert.match(read('desktop/README.md'), /beui\.dev/);
  assert.match(read('docs/verification/2026-11-12-tauri-t0.md'), /SC-20261113-001/);
  assert.match(read('licenses/beui-motion-MIT.txt'), /Saurabh Chauhan/);
});


test('libraries.dev main visual work takes priority without claiming business migration', () => {
  const plan = read('PLAN.md');
  assert.match(plan, /优先推进独立视觉层/);
  assert.match(plan, /不阻塞隔离主视觉开发/);
  assert.match(plan, /真实服务接线仍依赖 T0\/T1/);
  assert.ok(existsSync(resolve(root, 'docs/verification/2026-11-13-reference-scene.md')));
  assert.match(read('desktop/README.md'), /播放完整语音流程（合成）/);
});


test('full-flow cancellation evidence distinguishes browser deadlines from device cancellation', () => {
  for (const name of ['docs/verification/2026-11-13-reference-scene.md', 'docs/verification/2026-11-13-voice-view-events.md']) {
    const section = read(name).split('## SC-20261114-001 主流程取消矩阵')[1];
    assert.ok(section);
    for (const requirement of [/27 组/, /返回手动/, /fastForward/, /180 秒/, /物理全局 Esc/, /T0 未验收、T1 未启动/]) assert.match(section, requirement);
  }
  assert.match(read('PLAN.md'), /SC-20261114-001 已补齐 27 组/);
});


test('toolchain recovery checkpoint preserves failed regression and process-only configuration boundaries',()=>{
  const path='docs/verification/2026-11-15-rust-toolchain-recovery.md';
  const evidence=read(path);
  for(const requirement of [/SC-20261115-001/,/static_bucket=static-rust-lang-org/,/SHA-256/,/RUSTUP_TOOLCHAIN=1\.100\.0/,/729 pass \/ 6 fail \/ 1 cancelled/,/10 pass \/ 3 fail/,/missing manifest/,/默认配置未重置/,/未证明负载与失败的因果/,/T0 未验收、T1 未启动/,/G1～G6 仍未验收/])assert.match(evidence,requirement);
  for(const file of ['PLAN.md','desktop/README.md','docs/verification/2026-11-14-dictation-copy-result.md'])assert.ok(read(file).includes('2026-11-15-rust-toolchain-recovery.md'),file);
  assert.match(read('PLAN.md'),/SC-20261115-001/);
});


test('control diagnostics evidence preserves failed acceptance and timing limits',()=>{
  const file='docs/verification/2026-11-15-control-subprocess-diagnostics.md';
  const evidence=read(file);
  for(const requirement of [/SC-20261115-002/,/739 pass\/4 fail/,/原 timeoutMs 均 30000/,/不证明 Node 缺陷/,/原异常/,/不读取或新增记录 args\/env\/input\/stdout\/stderr/,/根因未定位|原因未定位/,/T0 未验收、T1 未启动/])assert.match(evidence,requirement);
  for(const path of ['PLAN.md','desktop/README.md','docs/verification/2026-11-15-rust-toolchain-recovery.md'])assert.ok(read(path).includes('2026-11-15-control-subprocess-diagnostics.md'));
  for(const path of ['test/client-control.test.mjs','test/rust-host.test.mjs'])assert.match(read(path),/measuredExecFileSync as execFileSync/);
});


test('descriptor evidence distinguishes manual probe from regression and root cause',()=>{
 const evidence=read('docs/verification/2026-11-15-devnull-descriptor-probe.md');
 for(const requirement of [/SC-20261115-003/,/23723\/76/,/2033 次/,/timeout≠总墙钟期限/,/740 pass\/4 fail/,/不能断言所有超时均由此造成/,/T0 未验收、T1 未启动/,/不终止未知进程/])assert.match(evidence,requirement);
 for(const path of ['PLAN.md','desktop/README.md','docs/verification/2026-11-15-control-subprocess-diagnostics.md'])assert.ok(read(path).includes('2026-11-15-devnull-descriptor-probe.md'));
 assert.doesNotMatch(read('test/client-control.test.mjs'),/subprocess-stdio-probe|stdio:/);
});


test('environment checkpoint keeps device controls, attribution and acceptance restrictive',()=>{
 const evidence=read('docs/verification/2026-11-15-devnull-descriptor-probe.md').split('## SC-20261115-004')[1];
 assert.ok(evidence);
 for(const rule of [/15502\.646ms/,/22517\.115/,/已有 null 描述符 dup/,/系统根因仍未知/,/不能作为归责或结束进程的依据/,/18项13 pass\/5 fail/,/暂停继续堆叠诊断代码/,/重启不是已验证修复/,/T0 未验收、T1 未启动/])assert.match(evidence,rule);
 assert.match(read('PLAN.md'),/SC-20261115-004 环境阻塞检查点/);
 assert.match(read('desktop/README.md'),/SC-20261115-004/);
});


test('resource checkpoint remains observational and non-destructive',()=>{
 const evidence=read('docs/verification/2026-11-15-devnull-descriptor-probe.md').split('## SC-20261115-005')[1];
 assert.ok(evidence);
 for(const rule of [/571\.85\/571\.00\/559\.16/,/863\.45\/6387\.724/,/0\.049\/0\.002/,/top.*ps.*未完成/,/不能由上限值推导具体阻塞/,/也没有执行终止、重启、权限修改/,/SC021、T0\/T1、G1～G6均保持未验收/])assert.match(evidence,rule);
 assert.match(read('PLAN.md'),/SC-20261115-005 只读资源检查/);
 assert.match(read('desktop/README.md'),/SC-20261115-005/);
});


test('stop isolation checkpoint corrects the historical safety claim without accepting the native stage',()=>{
 const evidence=read('docs/verification/2026-11-15-control-stop-isolation.md');
 for(const rule of [/SC-20261115-006/,/临时 HOME 不能隔离/,/历史影响未核实/,/MOSS_LAUNCHCTL/,/755\/755/,/build:mac:check/,/不证明设备延迟已修复/,/SC021 整批仍未验收、T0 未验收、T1 未启动/])assert.match(evidence,rule);
 assert.match(read('PLAN.md'),/SC-20261115-006 回归恢复检查点/);
 for(const path of ['PLAN.md','desktop/README.md'])assert.ok(read(path).includes('2026-11-15-control-stop-isolation.md'));
});


test('combined copy sampling preserves ownership, pending-frame side effects and stage limits',()=>{
 const evidence=read('docs/verification/2026-11-15-dictation-copy-composition.md');
 for(const rule of [/SC-20261115-007/,/copy-waiting/,/36条/,/canCopy.*展示信息/,/替换其 pending frame/,/不是可提交帧/,/不会自动刷新/,/TOCTOU/,/SC021 整批仍未验收、T0 未验收、T1 未启动/])assert.match(evidence,rule);
 assert.match(read('PLAN.md'),/SC-20261115-007 组合采样检查点/);
 for(const path of ['PLAN.md','desktop/README.md'])assert.ok(read(path).includes('2026-11-15-dictation-copy-composition.md'));
});


test('copy delivery frames distinguish synchronous invalidation from real renderer acceptance',()=>{
 const evidence=read('docs/verification/2026-11-15-dictation-copy-frames.md');
 for(const rule of [/SC-20261115-008/,/144条/,/拒绝、同刻同值或抛错也失效/,/没有新增数字generation/,/ABA/,/sample\/commit不推进逻辑时钟/,/不会自行消失/,/TOCTOU/,/SC021 整批仍未验收、T0 未验收、T1 未启动/])assert.match(evidence,rule);
 assert.match(read('PLAN.md'),/SC-20261115-008 组合帧投递检查点/);
 for(const path of ['PLAN.md','desktop/README.md'])assert.ok(read(path).includes('2026-11-15-dictation-copy-frames.md'));
});


test('single parent and tested child remain an offline delivery chain, not production acceptance',()=>{
 const evidence=read('docs/verification/2026-11-15-dictation-parent-child.md');
 for(const rule of [/SC-20261115-009/,/实际fork/,/144条/,/一槽in-flight加一槽最新queued/,/5000ms/,/SIGTERM/,/SIGKILL/,/close Promise只在实际close事件后完成/,/不制造复制执行器的stop证明/,/不是沙箱或认证边界/,/TOCTOU/,/SC021 整批仍未验收、T0 未验收、T1 未启动/])assert.match(evidence,rule);
 assert.match(read('PLAN.md'),/SC-20261115-010 消费者边界审查检查点/);
 for(const path of ['PLAN.md','desktop/README.md'])assert.ok(read(path).includes('2026-11-15-dictation-parent-child.md'));
});


test('consumer boundary audit lists verified limits, production gaps and counterexamples without wiring',()=>{
 const evidence=read('docs/verification/2026-11-15-dictation-consumer-boundary.md');
 for(const rule of [/SC-20261115-010/,/SC-20261115-008/,/SC-20261115-009/,/一次 commit 的最新帧/,/一槽 in-flight \+ 一槽最新 queued/,/fail-closed/,/DOM\/IPC 事务/,/真实输入与 clipboard/,/单消费者认证/,/TOCTOU/,/不是沙箱或认证边界/,/不能从 ACK 推断展示已消失/,/SIGTERM/,/SC021 整批\/T0\/T1\/G1～G6/,/只做离线审查文档/,/不接真实 UI\/输入\/剪贴板/])assert.match(evidence,rule);
 assert.match(read('PLAN.md'),/SC-20261115-010 消费者边界审查检查点/);
 for(const path of ['PLAN.md','desktop/README.md'])assert.ok(read(path).includes('2026-11-15-dictation-consumer-boundary.md'));
 // 链接检查：文档必须以相对链接引用 008/009 证据文档，且 PLAN/README 也链接到本文件
 assert.ok(evidence.includes('](2026-11-15-dictation-copy-frames.md)'), 'relative link to 008 evidence');
 assert.ok(evidence.includes('](2026-11-15-dictation-parent-child.md)'), 'relative link to 009 evidence');
 assert.ok(evidence.includes('](2026-11-14-dictation-copy-effect.md)'), 'relative link to copy effect boundary');
 assert.ok(evidence.includes('](2026-11-14-voice-coordinator-model.md)'), 'relative link to disconnected latch evidence');
 // 隐私检查：审查文档不得包含凭据/令牌/真实运行数据痕迹
 for(const forbidden of [/api[_-]?key/i,/token\s*[:=]/i,/password/i,/secret/i,/Bearer /,/sk-/])assert.doesNotMatch(evidence,forbidden);
 // 未验收措辞：生产差距逐条为未实现、未验收；不得预填通过结论或把离线回归写成生产验收
 for(const rule of [/未实现、未验收/,/SC021 整批、T0、T1、G1～G6 未验收|SC021 整批、T0、T1、G1～G6 仍未验收/])assert.match(evidence,rule);
 assert.doesNotMatch(evidence,/生产接线.*验收通过|已验收完成/);
 assert.doesNotMatch(evidence,/878\/878.*生产|完整回归.*验收完成/);
});


test('renderer ack protocol design stays offline default-off with fail-closed acks and single consumer auth',()=>{
 const evidence=read('docs/verification/2026-11-15-renderer-ack-protocol.md');
 for(const rule of [/SC-20261115-012/,/SC-20261115-011/,/prepare→展示更新→确认回执/,/rendered/,/hidden-ack/,/精确三键/,/迟到回执/,/重复回执/,/陌生回执/,/fail-closed/,/唯一身份绑定/,/退役不可逆/,/冒充/,/不接真实 UI、输入、剪贴板或任何服务/,/enabled` 非真/,/不能从 `rendered` 回执推断/,/SC021 整批、T0、T1、G1～G6 保持未验收/,/未实现、未验收/])assert.match(evidence,rule);
 assert.match(read('PLAN.md'),/SC-20261115-012 renderer 回执协议检查点/);
 assert.ok(read('PLAN.md').includes('2026-11-15-renderer-ack-protocol.md'));
 assert.ok(read('desktop/README.md').includes('2026-11-15-renderer-ack-protocol.md'));
 assert.ok(evidence.includes('](2026-11-15-dictation-consumer-boundary.md)'), 'relative link to consumer boundary audit');
 // 隐私检查：设计文档不得包含凭据样式或真实运行数据痕迹
 for(const forbidden of [/api[_-]?key/i,/token\s*[:=]/i,/password/i,/secret/i,/Bearer /,/sk-/])assert.doesNotMatch(evidence,forbidden);
 // 不得预填通过结论或把离线专项写成生产/真机验收
 assert.doesNotMatch(evidence,/生产接线.*验收通过|已验收完成|真机验收通过/);
});


test('input/clipboard wiring readiness stays an evaluation without any real wiring or permission grants',()=>{
 const evidence=read('docs/verification/2026-11-15-wiring-input-clipboard-readiness.md');
 for(const rule of [/SC-20261115-013/,/差距清单第 2 条/,/TOCTOU/,/handoffAt/,/checkedAt/,/not-written/,/unknown/,/未实现、未验收/,/NSPasteboard|pbcopy/,/CGEvent/,/辅助功能\/输入监控/,/不自动替用户授予|不自动授予|不自动授权/,/T0/,/T1/,/G1～G6/,/不能从 `allowed=true` 推断/,/只读引用/,/正文最小化/])assert.match(evidence,rule);
 assert.match(read('PLAN.md'),/SC-20261115-013 接线准备评估检查点/);
 for(const path of ['PLAN.md','desktop/README.md'])assert.ok(read(path).includes('2026-11-15-wiring-input-clipboard-readiness.md'));
 assert.ok(evidence.includes('](2026-11-14-dictation-copy-effect.md)'), 'relative link to copy effect boundary');
 assert.ok(evidence.includes('](2026-11-15-dictation-consumer-boundary.md)'), 'relative link to consumer boundary audit');
 assert.ok(evidence.includes('](2026-11-15-renderer-ack-protocol.md)'), 'relative link to renderer ack protocol');
 // 隐私检查
 for(const forbidden of [/api[_-]?key/i,/token\s*[:=]/i,/password/i,/secret/i,/Bearer /,/sk-/])assert.doesNotMatch(evidence,forbidden);
 // 不得预填通过结论
 assert.doesNotMatch(evidence,/真机验收通过|生产接线.*验收通过|已验收完成/);
});


test('timer/listener and fork readiness stays an evaluation without real listeners or production forks',()=>{
 const evidence=read('docs/verification/2026-11-15-wiring-timer-fork-readiness.md');
 for(const rule of [/SC-20261115-013/,/差距清单第 4 条/,/第 5 条/,/sourceTtl/,/逻辑单位/,/无自动活性检测/,/watchdog/,/5000ms/,/SIGTERM/,/SIGKILL/,/close Promise/,/未实现、未验收/,/锁屏/,/休眠唤醒/,/不自动重启|不自动复活/,/runtimeEngine/,/T0/,/T1/,/G1～G6/,/不能从测试 fork 通过推断生产 fork 可用/,/只读引用/])assert.match(evidence,rule);
 assert.match(read('PLAN.md'),/SC-20261115-013 接线准备评估检查点/);
 for(const path of ['PLAN.md','desktop/README.md'])assert.ok(read(path).includes('2026-11-15-wiring-timer-fork-readiness.md'));
 assert.ok(evidence.includes('](2026-11-14-dictation-source-lease.md)'), 'relative link to source lease model');
 assert.ok(evidence.includes('](2026-11-15-dictation-parent-child.md)'), 'relative link to parent child evidence');
 assert.ok(evidence.includes('](2026-11-15-renderer-ack-protocol.md)'), 'relative link to renderer ack protocol');
 for(const forbidden of [/api[_-]?key/i,/token\s*[:=]/i,/password/i,/secret/i,/Bearer /,/sk-/])assert.doesNotMatch(evidence,forbidden);
 assert.doesNotMatch(evidence,/真机验收通过|生产接线.*验收通过|已验收完成/);
});


test('executor recheck and timing/fork constraint models stay offline default-off readiness models',()=>{
 const evidence=read('docs/verification/2026-11-15-wiring-recheck-timing-models.md');
 for(const rule of [/SC-20261115-019/,/SC-20261115-013/,/差距清单第 2 条/,/第 4\/5 条/,/TOCTOU/,/observedAt === now/,/not-written/,/unknown/,/等待不排队|等待不排队|waitsRecorded/,/单调逻辑时钟|单调时钟/,/clock-rewound/,/不自动复活/,/watchdog/,/close-before-kill/,/watchdogMs/,/forkGraceMs/,/默认关闭/,/不接真实 UI、输入设备、剪贴板、系统监听、权限或生产 fork/,/未实现、未验收/,/SC021 整批、T0、T1、G1～G6 保持未验收/,/macOS 正常授权流程/,/不能从边界复查通过推断写入成功/,/15\/15/])assert.match(evidence,rule);
 assert.match(read('PLAN.md'),/SC-20261115-019 接线准备模型检查点/);
 for(const path of ['PLAN.md','desktop/README.md'])assert.ok(read(path).includes('2026-11-15-wiring-recheck-timing-models.md'));
 assert.ok(evidence.includes('](2026-11-15-dictation-consumer-boundary.md)'), 'relative link to consumer boundary audit');
 assert.ok(evidence.includes('](2026-11-14-dictation-copy-effect.md)'), 'relative link to copy effect boundary');
 assert.ok(evidence.includes('](2026-11-15-wiring-input-clipboard-readiness.md)'), 'relative link to input clipboard readiness');
 assert.ok(evidence.includes('](2026-11-15-wiring-timer-fork-readiness.md)'), 'relative link to timer fork readiness');
 // 两个模型与专项测试必须存在于仓库且默认关闭
 for(const path of ['test-helpers/dictation-executor-recheck-model.mjs','test-helpers/dictation-timing-fork-constraint-model.mjs','test/dictation-executor-recheck-model.test.mjs','test/dictation-timing-fork-constraint-model.test.mjs'])assert.ok(read(path).length>0);
 assert.match(read('test-helpers/dictation-executor-recheck-model.mjs'),/enabled = false/);
 assert.match(read('test-helpers/dictation-timing-fork-constraint-model.mjs'),/enabled = false/);
 // 模型源码保持离线：无 OS/进程/timer/真实时钟依赖
 for(const path of ['test-helpers/dictation-executor-recheck-model.mjs','test-helpers/dictation-timing-fork-constraint-model.mjs']){
  const source=read(path);
  for(const banned of [/NSPasteboard/,/pbcopy/,/CGEvent/,/child_process/,/setTimeout|setInterval/,/Date\.now/,/performance\.now/,/process\.kill/])assert.doesNotMatch(source,banned);
 }
 // 隐私检查
 for(const forbidden of [/api[_-]?key/i,/token\s*[:=]/i,/password/i,/secret/i,/Bearer /,/sk-/])assert.doesNotMatch(evidence,forbidden);
 // 不得预填通过结论
 assert.doesNotMatch(evidence,/真机验收通过|生产接线.*验收通过|已验收完成/);
});

test('single-instance and data-safety model stays offline default-off readiness model',()=>{
 const evidence=read('docs/verification/2026-11-15-single-instance-model.md');
 for(const rule of [/SC-20261115-020/,/单实例互斥认领/,/fail-closed/,/contended/,/不可逆/,/不存在 unretire|无 unretire/,/白名单/,/encrypted-record/,/精确匹配/,/不建新文件|不建新目录/,/API 不含任何内容参数|无内容参数/,/默认关闭/,/不接真实文件系统、剪贴板、输入注入、系统监听、进程、timer 或生产接线/,/未实现、未验收/,/SC021 整批、T0、T1、G1～G6 仍未验收/,/不能从 claim 通过推断系统级单实例成立/,/7\/7/])assert.match(evidence,rule);
 assert.match(read('PLAN.md'),/SC-20261115-020 单实例与数据安全离线检查点/);
 for(const path of ['PLAN.md','desktop/README.md'])assert.ok(read(path).includes('2026-11-15-single-instance-model.md'));
 assert.ok(evidence.includes('](2026-11-15-wiring-recheck-timing-models.md)'), 'relative link to prior readiness evidence');
 for(const forbidden of [/api[_-]?key/i,/token\s*[:=]/i,/password/i,/secret/i,/Bearer /,/sk-/])assert.doesNotMatch(evidence,forbidden);
 assert.doesNotMatch(evidence,/真机验收通过|生产接线.*验收通过|已验收完成/);
 // 模型与专项测试必须存在且默认关闭、保持离线
 for(const path of ['test-helpers/dictation-single-instance-model.mjs','test/dictation-single-instance-model.test.mjs'])assert.ok(read(path).length>0);
 const source=read('test-helpers/dictation-single-instance-model.mjs');
 assert.match(source,/enabled = false/);
 for(const banned of [/NSPasteboard/,/pbcopy/,/CGEvent/,/child_process/,/setTimeout|setInterval/,/Date\.now/,/performance\.now/,/process\.kill/,/launchctl/,/osascript/,/readFile|writeFile/])assert.doesNotMatch(source,banned);
});

test('wiring chain composition test stays offline and reuses models unchanged',()=>{
 const evidence='test/dictation-wiring-chain.test.mjs';
 const src=read(evidence);
 assert.ok(src.length>0);
 assert.match(src,/SC-20261115-021/);
 assert.match(src,/DictationPresentationController/);
 assert.match(src,/DictationRendererAckProtocol/);
 assert.match(src,/DictationExecutorRecheckModel/);
 assert.match(src,/DictationTimingForkModel/);
 // 未修改既有模型：链路测试只导入组合，不重新实现
 for(const banned of [/NSPasteboard/,/pbcopy/,/CGEvent/,/osascript/,/launchctl/])assert.doesNotMatch(src,banned);
 assert.match(read('PLAN.md'),/SC-20261115-021 接线准备链路组合检查点/);
 for(const path of ['PLAN.md','desktop/README.md'])assert.ok(read(path).includes('2026-11-15-wiring-chain.md'));
 assert.ok(read('docs/verification/2026-11-15-wiring-chain.md').includes('](2026-11-15-wiring-recheck-timing-models.md)'),'relative link to prior evidence');
});

test('single-instance and wiring-chain summary doc links, privacy and unaccepted wording',()=>{
 const evidence=read('docs/verification/2026-11-15-single-instance-wiring-chain.md');
 for(const rule of [/SC-20261115-020/,/SC-20261115-021/,/已验证边界/,/生产差距/,/不可推断事实/,/单实例互斥认领/,/fail-closed/,/退役不可逆|不存在 unretire/,/白名单/,/fail-closed 整链|整链 fail-closed/,/不穿越新一代/,/默认关闭/,/不接真实 UI、剪贴板、输入注入、系统监听、文件系统、进程、timer 或生产接线/,/未实现、未验收/,/SC021 整批、T0、T1、G1～G6 仍未验收/,/macOS 用户正常授权流程/,/不能从 claim 通过推断系统级单实例成立/,/不能从专项\/回归全绿推断验收完成/])assert.match(evidence,rule);
 assert.match(read('PLAN.md'),/SC-20261115-022 文档汇总同步检查点/);
 for(const path of ['PLAN.md','desktop/README.md'])assert.ok(read(path).includes('2026-11-15-single-instance-wiring-chain.md'));
 assert.ok(evidence.includes('](2026-11-15-single-instance-model.md)'),'relative link to SC-020 evidence');
 assert.ok(evidence.includes('](2026-11-15-wiring-chain.md)'),'relative link to SC-021 evidence');
 assert.ok(evidence.includes('](2026-11-15-wiring-recheck-timing-models.md)'),'relative link to SC-019 evidence');
 for(const forbidden of [/api[_-]?key/i,/token\s*[:=]/i,/password/i,/secret/i,/Bearer /,/sk-/])assert.doesNotMatch(evidence,forbidden);
 assert.doesNotMatch(evidence,/真机验收通过|生产接线.*验收通过|已验收完成/);
});

test('installed T0 probe bundle stays isolated and coexists with the installed product',()=>{
 assert.match(read('PLAN.md'),/MOSS T0 Probe\.app/);
 assert.match(read('desktop/README.md'),/SC-20261117-001/);
 const probe=read('test/desktop-probe.test.mjs');
 for(const rule of [/bundle\.active, true/,/'app'\]/,/'dev\.starcore\.moss\.t0-probe'/,/app\.windows, \[\]/])assert.match(probe,rule);
});


test('T0 manual entry points separate a verified app bundle from CLI dev', () => {
  const sheet = read('docs/verification/2026-11-12-tauri-t0-manual.md');
  assert.match(sheet, /^open -a "\/Applications\/MOSS T0 Probe\.app" --args --diagnostic-controls$/m);
  assert.match(sheet, /^open -a "\/Applications\/MOSS T0 Probe\.app"$/m);
  for (const rule of [/SC-20261117-003/, /dev\.starcore\.moss\.t0-probe/, /codesign --verify --deep --strict/,
    /shasum -a 256/, /构建来源/, /只有开发版.*Ctrl\+C/, /不要并行运行/, /350 ms/, /参考动效：未测/]) {
    assert.match(sheet, rule);
  }
});

test('post-fix T0 checkpoint preserves the per-mode evidence and does not mark acceptance', () => {
  const path = 'docs/verification/2026-11-22-tauri-t0-retest.md';
  const evidence = read(path);
  const rows = [...evidence.matchAll(/^\| ((?:D|P)0\d|参考动效) \| (诊断|默认) \| [^|]+ \| [^|]+ \| (未测|通过|失败) \|$/gm)];
  const ids = ['D01', 'D02', 'P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07', 'P08', '参考动效'];
  assert.deepEqual(rows.map(([, id, mode, verdict]) => [id, mode, verdict]),
    ids.map(id => [id, id.startsWith('D') ? '诊断' : '默认', '未测']));
  for (const rule of [/3cab5c4dfbd31bfa2e7b287f0680d924847b6ece/, /Operation not permitted/, /AXIsProcessTrusted/, /没有发送点击或按键/,
    /既有证据/, /本轮工程检查/, /未复现/, /解除条件/, /不使用诊断信号/, /T0 仍未验收，T1 未启动/]) assert.match(evidence, rule);
  assert.doesNotMatch(evidence, /真机验收通过|T0 已验收/);
  for (const filename of ['PLAN.md', 'desktop/README.md', 'docs/verification/2026-11-12-tauri-t0.md',
    'docs/verification/2026-11-12-tauri-t0-manual.md', 'operatelog.md']) {
    assert.ok(read(filename).includes('2026-11-22-tauri-t0-retest.md'), `${filename} must point to the retest evidence`);
  }
  assert.match(read('PLAN.md'), /^- \[ \] T0 /m);
  assert.match(read('PLAN.md'), /^- \[ \] T1 /m);
});


test('round 3 T0 preflight keeps installation, isolated bundle and desktop verdicts separate', () => {
  const path = 'docs/verification/2026-11-23-tauri-t0-round3-preflight.md';
  const evidence = read(path);
  for (const link of ['2026-11-22-tauri-t0-retest.md', '2026-11-12-tauri-t0-manual.md']) {
    assert.ok(evidence.includes(`](${link})`));
    assert.ok(existsSync(resolve(root, dirname(path), link)));
  }
  for (const rule of [/安装副本整包未通过.*codesign --verify --deep --strict --verbose=2.*退出 1/,
    /dev\.starcore\.moss\.t0-probe/, /3cab5c4dfbd31bfa2e7b287f0680d924847b6ece/,
    /隔离构建记录/, /--bundles app --ci --no-sign -- --locked --offline/,
    /隔离包整包通过（未安装、未启动）/, /codesign --force --sign -.*退出 0/,
    /整包\*\*严格校验退出 0/, /可执行文件 `[a-f0-9]{64}`/,
    /Aqua/, /AXIsProcessTrusted/, /无法确认会话安全空闲/, /没有截图或发送输入/,
    /D01～D02、P01～P08 和参考动效均未测/, /T0 仍未验收，T1 未启动/, /开发版须独立记录/]) {
    assert.match(evidence, rule);
  }
  assert.doesNotMatch(evidence, /T0 已验收|真机验收通过/);
  assert.match(read('PLAN.md'), /历史预检（SC-20261123-001）/);
  assert.match(read('PLAN.md'), /当前下一步（SC-20261205-036）/);
  for (const file of ['PLAN.md', 'operatelog.md']) assert.ok(read(file).includes(path));
});

test('round 3 desktop gap ledger has separate source and mode verdicts without accepting T0', () => {
  const path = 'docs/verification/2026-11-12-tauri-t0-manual.md';
  const ledger = read(path).split('## 第 3 轮实际门槛与逐项未测记录（SC-20261123-003）')[1]?.split('\n## ')[0];
  assert.ok(ledger);
  assert.match(ledger, /\| 隔离打包·诊断 \| 开发版·诊断 \| 隔离打包·默认 \| 开发版·默认 \|/);
  const labels = ['D01 托盘、按钮、失焦｜优先', 'P01 默认托盘与页面｜优先', 'D02 输入、四效果与逐次 Esc',
    'P02 四效果与逐次 Esc', 'P03 临时热键及实际冲突', 'P04 外部焦点', 'P05 鼠标穿透', 'P06 Esc 与关闭热键释放',
    'P07 正常退出、同源默认重开', 'P08 双屏/不同缩放', 'P08 全屏', 'P08 Spaces', 'P08 自然睡眠恢复',
    '原生 WKWebView 参考：配色/形状', '原生 WKWebView 参考：逐状态入场/切换/隐藏',
    '原生 WKWebView 参考：透明/裁切', '原生 WKWebView 参考：时序/帧节奏/性能'];
  const rows = [...ledger.matchAll(/^\| ((?:D0|P0|原生 WKWebView)[^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| [^|]+ \|$/gm)];
  assert.deepEqual(rows.map(([, label, ...verdicts]) => [label, ...verdicts.map(value => value.trim())]),
    labels.map(label => [label, ...(label.startsWith('D') ? ['未测', '未测', '—', '—'] : ['—', '—', '未测', '未测'])]));
  for (const requirement of [/真机判定：未通过/, /隔离打包制品.*退出 0/, /安装副本.*退出 1/, /开发版.*没有启动 CLI/,
    /受保护工具/, /无 PID 或实际可执行路径/, /未发送输入、未截图/, /P01\/D01/, /超过 350 ms/, /不是 P07/]) {
    assert.match(ledger, requirement);
  }
  assert.doesNotMatch(ledger, /T0 已验收|真机验收通过/);
  assert.match(read('PLAN.md'), /SC-20261123-003.*34 个适用单元格均未测/);
  for (const id of [0, 1]) assert.match(read('PLAN.md'), new RegExp(`^- \\[ \\] T${id} `, 'm'));
});

test('round 4 T0 dev compilation does not grant runtime or desktop acceptance', () => {
  const manual = 'docs/verification/2026-11-12-tauri-t0-manual.md';
  const id = 'SC-20261123-004';
  const text = read(manual);
  const delta = text.split(`## 第 4 轮开发制品与真机差距（${id}）`)[1]?.split('\n## ')[0];
  assert.ok(delta, 'record the new dev artifact separately from the historical matrix');
  for (const rule of [
    /3cab5c4dfbd31bfa2e7b287f0680d924847b6ece/, /Cargo\.lock/, /package-lock\.json/,
    /cargo build .*--target aarch64-apple-darwin --no-default-features --locked --offline/,
    /dev-profile\.exit.*退出 0/, /8fc7b043d86ff72279ca75dc36a57f88c3749e63b1d0bacd151ee5c31bfb83f0/,
    /custom-protocol.*不能代填/, /未启动 CLI dev/, /实际 PID.*可执行路径.*哈希/,
    /安装副本.*退出 1/, /安全空闲.*专用会话/, /状态项.*窗口.*外部专用测试目标.*焦点.*取消/,
    /17 行、34 个适用单元格均未测/, /P01\/D01/, /超过 350 ms/, /原生 WKWebView.*未测/,
    /voice-glow@0\.3\.0.*Pro/, /本地文字入场/, /T0 仍未验收，T1 未启动/,
  ]) assert.match(delta, rule);
  assert.doesNotMatch(delta, /T0 已验收|真机验收通过|CLI dev 已启动/);
  assert.match(text, /\]\(#第-4-轮开发制品与真机差距sc-20261123-004\)/);
  assert.match(read('PLAN.md'), new RegExp(`${id}.*${manual}#.*34 个适用单元格均未测`));
  for (const stage of [0, 1]) assert.match(read('PLAN.md'), new RegExp(`^- \\[ \\] T${stage} `, 'm'));
  const log = read('operatelog.md').split(`## ${id} `)[1]?.split('\n## ')[0];
  assert.match(log, /北京时间：2026-11-23 \d{2}:\d{2}:\d{2} \+08:00/);
  assert.match(log, /本条所在提交.*docs: \[SC-20261123-004\] record isolated T0 dev build and acceptance gap/);
});

test('round 6 T0 delivery records the recovered push while all desktop cells stay untested', () => {
  const manual = 'docs/verification/2026-11-12-tauri-t0-manual.md';
  const id = 'SC-20261124-001';
  const heading = `第 6 轮补推与真机门槛复查（${id}）`;
  const anchor = '#第-6-轮补推与真机门槛复查sc-20261124-001';
  const sheet = read(manual);
  const delta = sheet.split(`## ${heading}`)[1]?.split('\n## ')[0];
  assert.ok(delta, 'record the round 6 delta after the historical matrix');
  assert.ok(sheet.includes(`](${anchor})`));
  for (const requirement of [
    /SC-20261123-004.*git push.*退出 0/,
    /git ls-remote.*退出 0.*ec4e06fe67b76f6bca93950370fe5db3fefdc65b/,
    /17 项、34 个适用格.*通过 0.*产品行为失败 0.*未测 34/,
    /隔离打包.*实际 CLI dev.*诊断.*默认/,
    /专用 Aqua 会话.*安全空闲/,
    /状态项.*窗口.*外部专用测试目标.*焦点.*取消/,
    /实际 PID.*路径.*签名.*哈希/, /界面退出未测.*CLI 终止不适用.*清理动作 0/,
    /P01\/D01.*4 个首测格.*超过 350 ms/, /T0 仍未验收，T1 未启动/,
  ]) assert.match(delta, requirement);
  assert.doesNotMatch(delta, /T0 已验收|真机验收通过|CLI dev 已启动/);
  const plan = read('PLAN.md');
  assert.ok(plan.includes(`](${manual}${anchor})`));
  for (const stage of [0, 1]) assert.match(plan, new RegExp(`^- \\[ \\] T${stage} `, 'm'));
  const log = read('operatelog.md').split(`## ${id} `)[1]?.split('\n## ')[0];
  assert.ok(log?.includes(`](${manual}${anchor})`));
  assert.match(log, /北京时间：2026-11-24 \d{2}:\d{2}:\d{2} \+08:00/);
  assert.match(log, /本条所在提交.*docs: \[SC-20261124-001\] record T0 round 6 delivery and desktop gate evidence/);
});

test('diagnostic desktop evidence keeps keyboard failures separate from observed input and exit', () => {
  const manual = read('docs/verification/2026-11-12-tauri-t0-manual.md');
  const delta = manual.split('## 诊断模式桌面操作增量（SC-20261124-004）')[1]?.split('\n## ')[0];
  assert.ok(delta);
  for (const requirement of [/仅适用于临时bundle诊断模式/, /T0-input-123/, /退出验证壳/, /精确进程查询无匹配/, /Escape.*仍有在屏浮层/, /Cmd\+Shift\+F8.*未出现浮层/, /原因尚未定位|尚不能确定/, /T0仍未验收，T1未启动/]) {
    assert.match(delta, requirement);
  }
  assert.doesNotMatch(delta, /全局按键验收通过|T0已验收|默认模式验收通过/);
});

test('physical keyboard evidence distinguishes the tested bundle and modes from outstanding T0 coverage', () => {
  const manual = read('docs/verification/2026-11-12-tauri-t0-manual.md');
  const delta = manual.split('## 物理按键与默认模式核心交互（SC-20261124-007）')[1]?.split('\n## ')[0];
  assert.ok(delta);
  for (const requirement of [/提交8e48475/, /诊断模式/, /默认模式/, /用户实际按键/, /原生回调仍为0/, /历史与外点/, /四种效果/, /逐帧视觉与性能未测/, /实际CLI dev仍分别待测/, /T0未验收，T1未启动/]) assert.match(delta, requirement);
  assert.doesNotMatch(delta, /T0已验收|全平台验收通过/);
});

test('CI keeps both full native jobs on the supported pinned macOS runner', () => {
  const workflow = read('.github/workflows/check.yml');
  const runners = [...workflow.matchAll(/^\s+runs-on:\s*(\S+)/gm)].map(match => match[1]);
  assert.deepEqual(runners, ['macos-15-intel', 'macos-15-intel']);
  assert.equal((workflow.match(/- run: npm test\b/g) || []).length, 2);
  assert.match(workflow, /RUSTUP_TOOLCHAIN: '1\.100\.0'/);
  assert.match(workflow, /- run: npm run build:mac:check/);
  assert.equal((workflow.match(/- run: npm run build:hud\s+- run: npm test/g) || []).length, 2);
  assert.equal((workflow.match(/"\$HOME\/\.cargo\/bin\/cargo" --version/g) || []).length, 2);
});


test('default-mode retest records separate user confirmations without completing T0', () => {
  const manual = read('docs/verification/2026-11-12-tauri-t0-manual.md');
  const delta = manual.split('## 默认模式分项复测（SC-20261124-011）')[1]?.split('\n## ')[0];
  assert.ok(delta);
  for (const requirement of [/SC007同一临时制品/, /Cmd\+Shift\+F8显示\/收起正常/, /Esc关闭正常/, /设置页退出按钮正常/, /精确进程查询无匹配/, /用户实际按键/, /完整重开生命周期未测/, /T0未验收，T1未启动/]) assert.match(delta, requirement);
  assert.doesNotMatch(delta, /T0已验收|全平台验收通过/);
  assert.match(read('PLAN.md'), /SC-20261124-011 默认模式快捷键与退出复测/);
});


test('external input sampling does not substitute for physical hotkeys and full-screen acceptance', () => {
  const manual = read('docs/verification/2026-11-12-tauri-t0-manual.md');
  const delta = manual.split('## 外部输入与全屏采样（SC-20261124-012）')[1]?.split('\n## ')[0];
  assert.ok(delta);
  for (const requirement of [/P04保持未完成/, /不将P05整项勾选通过/, /物理全局Esc/, /overlay仍在/, /这是清理，不是P07退出验收/, /自然睡眠恢复仍未测/, /T0未验收，T1未启动/]) assert.match(delta, requirement);
  assert.doesNotMatch(delta, /T0已验收|全屏验收通过|鼠标穿透验收通过/);
  assert.match(read('PLAN.md'), /P04\/P05\/P06\/P08仍未完成/);
  const physical = manual.split('## 全屏物理按键与焦点对照（SC-20261124-013）')[1]?.split('\n## ')[0];
  assert.ok(physical);
  for (const requirement of [/鼠标点击文稿空白处/, /不点击鼠标继续输入/, /真实截图/, /物理Esc仅关闭浮层/, /根因未证实/, /不据本次通过修改焦点代码/, /不是鼠标穿透完整验收/, /T0未验收，T1未启动/]) assert.match(physical, requirement);
  assert.doesNotMatch(physical, /T0已验收|全平台验收通过|已确认根因是未聚焦/);
  assert.match(read('PLAN.md'), /SC-20261124-013 全屏物理按键与焦点对照/);

});

test('current manual input and Escape feedback stays bounded by screenshot and runtime identity', () => {
  const manual = read('docs/verification/2026-11-12-tauri-t0-manual.md');
  const delta = manual.split('## 本轮输入与 Esc 手工反馈（SC-20261126-002）')[1]?.split('\n## ')[0];
  assert.ok(delta);
  for (const rule of [/dirty=false/, /输入保持和 Esc 关闭反馈通过/, /需重新附加/, /运行PID\/路径未独立核实/, /不等于实际运行进程身份已核实/, /截图原文件、聊天原文不提交/, /按鼠标所在屏定位/, /T0未验收，T1未启动/]) assert.match(delta, rule);
  assert.doesNotMatch(delta, /T0已验收|混合DPI通过|运行身份已核实/);
  assert.match(read('PLAN.md'), /SC-20261126-002 手工反馈检查点/);
});

test('pointer-display feedback does not certify DPI, mouse passthrough or runtime identity', () => {
  const delta = read('docs/verification/2026-11-12-tauri-t0-manual.md').split('## 按鼠标所在屏显示与输入反馈（SC-20261126-003）')[1]?.split('\n## ')[0];
  assert.ok(delta);
  for (const rule of [/用户手工确认的目标屏选择及输入保持分项通过/, /没有新增截图或工具观测/, /运行PID\/路径未独立核实/, /显示大小未明确确认/, /混合DPI\/620×440逻辑尺寸未验收/, /输入成功不等于鼠标穿透通过/, /插入点确实改变/, /圆环与字幕覆盖区域分别检查/, /不使用提交、删除、付款按钮/, /T0未验收，T1未启动/]) assert.match(delta, rule);
  assert.doesNotMatch(delta, /T0已验收|全平台验收通过/);
  assert.match(read('PLAN.md'), /SC-20261126-003 当前手测下一步/);
});

test('click-through feedback keeps region coverage and restart acceptance pending', () => {
  const delta = read('docs/verification/2026-11-12-tauri-t0-manual.md').split('## 点击穿透手工反馈（SC-20261126-004）')[1]?.split('\n## ')[0];
  assert.ok(delta);
  for (const rule of [/点击穿透用户反馈通过/, /没有新增截图或工具观测/, /不推断两个区域均逐一完成/, /运行PID\/路径未独立核实/, /显示大小及混合DPI仍未明确确认/, /临时测试热键默认关闭/, /不要启动旧安装副本或退出旧沐言/, /仅图标消失不能证明/, /退出重开尚未执行/, /T0未验收，T1未启动/]) assert.match(delta, rule);
  assert.doesNotMatch(delta, /T0已验收|重开验收通过/);
  assert.match(read('PLAN.md'), /SC-20261126-004 当前手测进展/);
});

test('reopen feedback preserves the still-running process and lifecycle uncertainty', () => {
  const delta = read('docs/verification/2026-11-12-tauri-t0-manual.md').split('## 重开退出反馈及进程复查（SC-20261126-005）')[1]?.split('\n## ')[0];
  assert.ok(delta);
  for (const rule of [/--verify 成功/, /精确app路径打开/, /用户报告的打开\/退出行为正常/, /热键默认关闭、隐藏启动和应用级退出方式未明确确认/, /仍读到PID 61072/, /不能记录进程已退出/, /不能据此判断退出按钮失效/, /未终止或重启/, /不强制睡眠/, /T0未验收，T1未启动/]) assert.match(delta, rule);
  assert.doesNotMatch(delta, /T0已验收|生命周期验收通过/);
  assert.match(read('PLAN.md'), /当前下一步（SC-20261205-036）/);
});

test('Spaces display feedback does not certify independent Spaces settings or DPI', () => {
  const delta = read('docs/verification/2026-11-12-tauri-t0-manual.md').split('## 桌面切换显示与残留反馈（SC-20261126-006）')[1]?.split('\n## ')[0];
  assert.ok(delta);
  for (const rule of [/桌面切换显示及无残留的用户反馈通过/, /没有新增截图或工具观测/, /未逐项重述输入、Esc或桌面编号/, /未核实“显示器具有单独的空间”/, /不新增进程查询结论/, /不以“正常显示”推断精确620×440/, /不强制睡眠/, /T0未验收，T1未启动/]) assert.match(delta, rule);
  assert.doesNotMatch(delta, /T0已验收|全部环境验收通过/);
  assert.match(read('PLAN.md'), /当前下一步（SC-20261205-036）/);
});

test('settings exit and fresh PID evidence does not certify default-off UI or all resource cleanup', () => {
  const delta = read('docs/verification/2026-11-12-tauri-t0-manual.md').split('## 设置退出与同包重启进程核验（SC-20261126-007）')[1]?.split('\n## ')[0];
  assert.ok(delta);
  for (const rule of [/用户明确确认点击设置页退出/, /NO_EXACT_PROBE_PATH_MATCH/, /没有通过kill代替退出/, /--verify 复核成功/, /PID 42673/, /此前PID 61072不同/, /不证明全部WebKit子进程/, /默认关闭和重启后交互尚未实际确认/, /T0未验收，T1未启动/]) assert.match(delta, rule);
  assert.doesNotMatch(delta, /T0已验收|全部资源已释放/);
  assert.match(read('PLAN.md'), /当前下一步（SC-20261205-036）/);
});

test('restart default-state feedback does not certify OS registration or re-enabled interaction', () => {
  const delta = read('docs/verification/2026-11-12-tauri-t0-manual.md').split('## 重启隐藏浮层与热键默认关闭反馈（SC-20261126-008）')[1]?.split('\n## ')[0];
  assert.ok(delta);
  for (const rule of [/隐藏浮层启动与热键默认关闭的用户反馈通过/, /没有新增截图或工具观测/, /不证明系统层未注册任何快捷键/, /不推断所有窗口均隐藏/, /不新增当前PID/, /重启后显式启用交互尚未确认/, /T0未验收，T1未启动/]) assert.match(delta, rule);
  assert.doesNotMatch(delta, /T0已验收|完整生命周期已通过/);
  assert.match(read('PLAN.md'), /当前下一步（SC-20261205-036）/);
});

test('re-enabled shortcut feedback closes one cycle only and leaves tray edges pending', () => {
  const delta = read('docs/verification/2026-11-12-tauri-t0-manual.md').split('## 重启后显式启用热键反馈（SC-20261126-009）')[1]?.split('\n## ')[0];
  assert.ok(delta);
  for (const rule of [/唤出\/收起交互的用户反馈通过/, /没有新增截图或工具观测/, /不新增当前PID核验结论/, /一次设置退出→同包重开→默认关闭→显式启用交互/, /不代表反复启动、崩溃恢复、全部资源释放/, /等待一秒/, /不覆盖350毫秒保护期/, /T0未验收，T1未启动/]) assert.match(delta, rule);
  assert.doesNotMatch(delta, /T0已验收|完整生命周期已通过/);
  assert.match(read('PLAN.md'), /当前下一步（SC-20261205-036）/);
});

test('whole Beam panels track user scope and keep browser and physical acceptance distinct', () => {
  const doc = read('docs/verification/2026-11-28-beam-panels.md');
  for (const rule of [/SC-20261128-001/, /https:\/\/libraries.dev\/beam/, /border-beam@1.4.1/, /每个窗口仅一个Beam/, /220×160/, /当前执行多次超时/, /未安装或切换用户当前探针/, /T0未验收，T1未启动/]) assert.match(doc, rule);
  assert.match(read('PLAN.md'), /当前下一步（SC-20261205-036）/);
});


test('Beam installation records exact scope, provenance and pending UI acceptance', () => {
  const doc = read('docs/verification/2026-11-28-beam-install.md');
  for (const rule of [/SC-20261128-002/, /60b9280b4dd9ba6324ac9fdefc8252321405a3ae/, /93672/, /SIGTERM/, /备份/, /未确认修复/, /T0未验收，T1未启动/]) assert.match(doc, rule);
  assert.match(read('PLAN.md'), /当前下一步（SC-20261205-036）/);
});


test('T1 starts by explicit user direction without inventing full T0 or production acceptance', () => {
  const evidence = read('docs/verification/2026-11-29-tauri-t1-transport.md');
  for (const rule of [/SC-20261129-001/, /T1已启动、未验收/, /默认关闭/, /真实Node子进程/, /系统级单实例锁未实现/, /不等于语音或聊天已接通/, /未安装/, /用户反馈/]) assert.match(evidence, rule);
  assert.match(read('PLAN.md'), /当前下一步（SC-20261205-036）/);
});


test('T1 isolation evidence bounds lock scope and keeps production migration pending', () => {
  const evidence = read('docs/verification/2026-11-29-tauri-t1-isolation.md');
  for (const term of ['SC-20261129-002', 'T1已启动、未验收', '默认关闭', '独立进程', '父端锁句柄', '不是OS安全沙箱', 'Windows支持未实现', '未安装', '生产单写者/单消费者']) assert.ok(evidence.includes(term));
  assert.ok(read('PLAN.md').includes('热journal失败检查点（SC-20261203-024）'));
});


test('service adapter evidence separates local real service from pending IPC acceptance', () => {
  const evidence = read('docs/verification/2026-11-30-tauri-t1-service-adapter.md');
  for (const term of ['SC-20261130-001', 'T1已启动、未验收', '没有接入bootstrap', '默认值完全沿用旧入口', '真实AssistantService', '受控Promise', '未安装', '不回滚已写历史']) assert.ok(evidence.includes(term));
  assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});


test('fixed service IPC evidence keeps WebView and production acceptance pending', () => {
  const evidence = read('docs/verification/2026-11-30-tauri-t1-service-ipc.md');
  for (const term of ['SC-20261130-002', 'T1已启动、未验收', 'SERVICE_CHECK', 'SERVICE_OK', '不是通用事件ACK', '不包含新增T1按钮', '未安装', '500ms', 'status=101']) assert.ok(evidence.includes(term));
  assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});


test('WebView evidence separates programmatic buttons from physical and active-exit acceptance', () => {
  const evidence = read('docs/verification/2026-11-30-tauri-t1-webview.md');
  for (const term of ['SC-20261130-003', 'T1已启动、未验收', '实际WKWebView', 'Button.click', 'graceful', 'forced', 'exited', 'not-running', '没有安装', '不等于带活动任务整壳退出验收', '根因未定位']) assert.ok(evidence.includes(term));
  assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});


test('exit evidence distinguishes idle Node GUI exit from independent owner kill and unresolved lock flakiness', () => {
  const evidence = read('docs/verification/2026-11-30-tauri-t1-exit.md');
  for (const term of ['SC-20261130-004', 'T1已启动、未验收', 'RunEvent::Exit', 'SIGKILL', 'kqueue', '不是进行中聊天/录音drain', '没有安装', '原因未确认', '没有改这些测试、延长时间或串行化']) assert.ok(evidence.includes(term));
  assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});


test('fork diagnostic does not claim production repair or stable acceptance', () => {
 const evidence = read('docs/verification/2026-11-30-tauri-t1-fork-window.md');
 for (const term of ['SC-20261130-005', 'T1已启动、未验收', '未修复生产', 'FD_CLOEXEC', 'stdin写端', 'Forced', '39/40', '不将所有历史失败都唯一归因于它', 'posix_spawn', '未安装']) assert.ok(evidence.includes(term));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});


test('spawn fix evidence keeps the complete product scope and residual acceptance separate', () => {
 const evidence = read('docs/verification/2026-12-02-tauri-t1-spawn.md');
 for (const text of ['SC-20261202-001', 'T1已启动、未验收', '未安装', 'POSIX_SPAWN_CLOEXEC_DEFAULT', '多个spawn仍可并发', '40/42', '10轮42/42', '不受管第三方fork', '整GUI SIGKILL', 'Windows']) assert.ok(evidence.includes(text), text);
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});


test('request protocol evidence does not claim renderer or real network acceptance', () => {
 const evidence = read('docs/verification/2026-12-02-tauri-t1-requests.md');
 for (const text of ['SC-20261202-002', 'T1已启动、未验收', '未安装', 'Rust/页面尚未接线', '1008/1008', '取消不释放任务槽', '完整目标未完成']) assert.ok(evidence.includes(text), text);
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});


test('native request scope keeps renderer and production acceptance pending', () => {
 const evidence = read('docs/verification/2026-12-02-tauri-t1-native-requests.md');
 for (const term of ['SC-20261202-003', 'T1已启动、未验收', '页面尚未接线', '未安装', '45/45', '根因未定位', 'Windows']) assert.ok(evidence.includes(term), term);
});

 test('session history evidence preserves failed live acceptance and full scope', () => {
 const evidence=read('docs/verification/2026-12-03-tauri-session-history.md');
 for(const term of ['SC-20261203-005','TIMEOUT','实际验收未通过','未读取','Windows']) {
   if(term==='未读取') assert.ok(evidence.includes('没有读取旧产品库')); else assert.ok(evidence.includes(term));
 }
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
 });

test('ACK reentry evidence separates deterministic repair from live timeout and full delivery', () => {
 const evidence=read('docs/verification/2026-12-03-tauri-ack-reentry.md');
 for(const term of ['SC-20261203-006','ackIntent','7/8','TIMEOUT','不能证明','Windows','未交付']) assert.ok(evidence.includes(term));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});

test('request scheduling evidence preserves partial-fix failure and full delivery boundaries', () => {
 const evidence=read('docs/verification/2026-12-03-tauri-request-scheduling.md');
 for(const term of ['SC-20261203-007','50ms','flushSync','TIMEOUT','第一轮ping后FAIL','未交付','Windows']) assert.ok(evidence.includes(term));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});

test('retained-session foundation does not claim UI migration or crash recovery',()=>{
 const evidence=read('docs/verification/2026-12-03-tauri-retained-session.md');
 for(const term of ['SC-20261203-008','不是恢复UI','只读SQLite','独立Node进程','3秒IPC','同OS用户','未交付','Windows'])assert.ok(evidence.includes(term));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});

test('restore drain evidence retains live failure and bounded cancellation limitations',()=>{
 const evidence=read('docs/verification/2026-12-03-tauri-restore-drain.md');
 for(const term of ['SC-20261203-009','每64条','starting','TIMEOUT','不可中断','3秒IPC','未交付','Windows']) assert.ok(evidence.includes(term));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});

test('explicit restore entry evidence preserves unsuccessful live acceptance and full scope',()=>{
 const source=read('docs/verification/2026-12-03-tauri-restore-entry.md');
 for(const term of ['SC-20261203-010','storage/restore','3秒','DOM','不回滚','TIMEOUT','未交付','Windows'])assert.ok(source.includes(term));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});

test('storage commit evidence distinguishes controlled PASS from full acceptance',()=>{
 const source=read('docs/verification/2026-12-03-tauri-storage-commit.md');
 for(const value of ['SC-20261203-011','storageRevision','acceptedByOld=true','4秒','PASS','TIMEOUT','未交付','Windows']) assert.ok(source.includes(value));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});

test('restore limits evidence retains hard blocking and product delivery boundaries',()=>{
 const source=read('docs/verification/2026-12-03-tauri-restore-bounds.md');
 for(const value of ['SC-20261203-012','64 MiB','50000','256 KiB','10000','trusted_schema=OFF','trigger/view/index','4096','同步','未交付','Windows']) assert.ok(source.includes(value));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
 assert.ok(read('desktop/frontend/request-controls.jsx').includes('超限拒绝而不截断原记录'));
});

test('restore worker evidence preserves exit ownership and full delivery limits',()=>{
 const source=read('docs/verification/2026-12-03-tauri-restore-worker.md');
 for(const value of ['SC-20261203-013','50000','50001','exit','terminate','did not drain','null.id','同步','未交付','Windows']) assert.ok(source.includes(value));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});

test('copy-only journal recovery evidence retains limits and full delivery scope',()=>{
 const source=read('docs/verification/2026-12-03-tauri-recovery-copy.md');
 for(const text of ['SC-20261203-014','SIGKILL','COPYFILE_EXCL','WAL','实际exit','90秒','未交付','Windows','未安装']) assert.ok(source.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});

test('WAL recovery evidence preserves source safety, strict limits and pending full delivery',()=>{
 const evidence=read('docs/verification/2026-12-03-tauri-wal-recovery.md');
 for(const text of ['SC-20261203-015','SIGKILL','checksum','checkpoint','SHM','import.meta','未交付','Windows','付款','未安装'])assert.ok(evidence.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});

test('request completion evidence distinguishes durable identity, attempted cancellation and pending delivery',()=>{
 const evidence=read('docs/verification/2026-12-03-tauri-request-completion.md');
 for(const text of ['SC-20261203-016','MutationObserver','attemptedCancel','4秒','TIMEOUT','Windows','付款','未交付','未安装'])assert.ok(evidence.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});

test('transport readiness evidence retains actual resend failure and full delivery scope',()=>{
 const evidence=read('docs/verification/2026-12-03-tauri-transport-readiness.md');
 for(const term of ['SC-20261203-017','resend deadline','transportPending','deny_unknown_fields','51/51','未交付','未安装','Windows','付款','成功WAL恢复按钮'])assert.ok(evidence.includes(term));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});

test('recovery drain test evidence retains WAL uncertainty and current disable failure',()=>{const e=read('docs/verification/2026-12-03-tauri-recovery-drain-check.md');for(const t of ['SC-20261203-018','64次','3秒','disable deadline','未交付','未安装','Windows','付款'])assert.ok(e.includes(t));});

test('configuration evidence preserves actual native timeout without claiming disable repair',()=>{const e=read('docs/verification/2026-12-03-tauri-configuration-check.md');for(const t of ['SC-20261203-019','disable deadline','TIMEOUT','未交付','未安装','Windows','付款','不重复运行'])assert.ok(e.includes(t));});

test('native boundary evidence preserves current timeout and limits localization',()=>{const e=read('docs/verification/2026-12-03-tauri-native-boundary.md');for(const t of ['SC-20261203-020','TIMEOUT','1110','不证明页面已收到','未交付','未安装','Windows','付款'])assert.ok(e.includes(t));});

test('journal button evidence retains failed live acceptance rather than inferring full delivery',()=>{
 const evidence=read('docs/verification/2026-12-03-tauri-journal-button.md');
 for(const text of ['SC-20261203-024','authority deadline','57/57','1140/1140','不勾选完成','完整新版未交付','七文件'])assert.ok(evidence.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});

test('wait-boundary evidence separates present recovery pass from unresolved historical failures',()=>{
 const evidence=read('docs/verification/2026-12-03-tauri-wait-boundaries.md');
 for(const text of ['SC-20261203-025','1140通过','15000ms','58/58','1141/1141','T1_RECOVERY_SOURCE_UNCHANGED','不是停滞修复','完整新版未交付'])assert.ok(evidence.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
 const source=read('test/desktop-restore-worker.test.mjs');
 for(const text of ['timeout:15000','RESTORE_LIMIT_PHASE','50000','50001',"mark('authenticate')", "mark('complete')"])assert.ok(source.includes(text));
});

test('bounded restore scan evidence preserves authentication and unresolved delivery scope',()=>{
 const evidence=read('docs/verification/2026-12-03-tauri-restore-scan.md');
 for(const text of ['SC-20261203-026','CASE','没有WHERE过滤','256KiB','1144/1144','58/58','T1_RECOVERY_SOURCE_UNCHANGED','不等于已证明端到端性能改善','完整新版未交付'])assert.ok(evidence.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});

test('recovery cleanup evidence distinguishes retained residuals and current live failure',()=>{
 const evidence=read('docs/verification/2026-12-03-tauri-recovery-cleanup.md');
 for(const text of ['SC-20261203-027','清理失败','EACCES','resend deadline','returned 1010','未到恢复按钮','没有重复当前构建至PASS','1147通过、1失败','原10秒supervisor预算','本批是未验收的实现检查点','完整新版未交付'])assert.ok(evidence.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
 const request=read('desktop/sidecar/request-session.mjs');
 assert.ok(request.includes('recoverSession(root, id, { signal: recoveryAbort.signal })'));
 assert.ok(!request.includes('remove:'));
});

test('worker observation evidence does not claim timeout repair or new unchanged-build acceptance',()=>{
 const evidence=read('docs/verification/2026-12-03-tauri-worker-observation.md');
 for(const text of ['SC-20261203-028','1152/1152','active7922ms','user718ms/system40ms','不是CPU时间','15秒测试','默认并发','resend deadline','无新WebView验收','完整新版未交付'])assert.ok(evidence.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});

test('bounded diagnostic flight evidence preserves current failure and full delivery scope',()=>{
 const evidence=read('docs/verification/2026-12-03-tauri-diagnostic-flight.md');
 for(const text of ['SC-20261203-029','最近16条','512','不重试','原生TIMEOUT','不是WebView停滞修复','58/58','没有重复同构建求PASS','完整新版未交付'])assert.ok(evidence.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
});

test('native message transport evidence separates local acceptance from complete delivery',()=>{
 const evidence=read('docs/verification/2026-12-03-tauri-native-message.md');
 for(const text of ['SC-20261203-030','invoke_system','__INVOKE_KEY__','绝不超时重发','T1_RECOVERY_SOURCE_UNCHANGED','58/58','不是历史停滞根因已确证','完整新版未交付','Windows'])assert.ok(evidence.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
 assert.ok(read('licenses/tauri-ipc-MIT.txt').includes('Permission is hereby granted'));
 assert.ok(read('THIRD_PARTY_NOTICES.md').includes('ipc-postmessage.js'));
});

test('four-row recovery evidence keeps exact Unicode acceptance and platform explanation boundaries',()=>{
 const doc=read('docs/verification/2026-12-03-tauri-history-payload.md');
 for(const text of ['SC-20261203-031','SIGKILL','1001','T1_RECOVERY_SOURCE_UNCHANGED','明确排除macOS/iOS','不是协议最大包','完整新版未交付','Windows'])assert.ok(doc.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
 assert.ok(read('operatelog.md').includes('SC-20261203-031'));
});

test('history read bounds keep search compatibility and full-scope limitations explicit',()=>{
 const doc=read('docs/verification/2026-12-03-tauri-history-read-bounds.md');
 for(const text of ['SC-20261203-032','LIMIT ?','真实SQLite','不证明端到端延迟','1167通过/0失败/1取消','15秒外层期限','T1_RECOVERY_SOURCE_UNCHANGED','完整新版未交付','Windows'])assert.ok(doc.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
 assert.ok(read('operatelog.md').includes('SC-20261203-032'));
});

test('test fixture cleanup waits actual exit without hiding timeout or shrinking delivery scope',()=>{
 const doc=read('docs/verification/2026-12-03-tauri-test-drain.md');
 for(const text of ['SC-20261203-033','1174通过/0失败/1取消','exit9858ms','t.signal','allSettled','真实exit','test timed out after 500ms','15000ms','10000ms','完整新版未交付','Windows'])assert.ok(doc.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
 assert.ok(read('operatelog.md').includes('SC-20261203-033'));
});

test('restore key reuse preserves authentication and avoids unsupported performance claims',()=>{
 const doc=read('docs/verification/2026-12-03-tauri-restore-key.md');
 for(const text of ['SC-20261203-034','KeyObject','独立GCM','末行错误AAD','不保证堆安全擦除','尚未证明耗时','T1_RECOVERY_SOURCE_UNCHANGED','完整新版未交付','Windows'])assert.ok(doc.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
 assert.ok(read('operatelog.md').includes('SC-20261203-034'));
});

test('worker phase observation remains test-only bounded and does not erase supervisor failure',()=>{
 const doc=read('docs/verification/2026-12-03-tauri-phase-observation.md');
 for(const text of ['SC-20261203-035','1178通过/1失败/0取消','2048bytes','Reflect.apply','默认并发','诊断开销','完整新版未交付','Windows'])assert.ok(doc.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
 assert.ok(read('operatelog.md').includes('SC-20261203-035'));
});

test('real loopback chat drain is not provider or native stop acceptance',()=>{
 const doc=read('docs/verification/2026-12-04-tauri-chat-drain.md');
 for(const text of ['SC-20261204-001','127.0.0.1','真实Node fetch','服务端close被单独等待','不证明500ms','033/034/035已上线','1178通过/1监督期限失败','完整新版未交付','Windows'])assert.ok(doc.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
 assert.ok(read('operatelog.md').includes('SC-20261204-001'));
});

test('WAL test ownership preserves actual exit and historical independent failures',()=>{
 const doc=read('docs/verification/2026-12-04-tauri-wal-test-drain.md');
 for(const text of ['SC-20261204-002','1132通过/52失败/2取消','5010.1505ms','AbortSignal.any','真实exit','5秒','不是产品超时修复','完整新版未交付','Windows'])assert.ok(doc.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
 assert.ok(read('operatelog.md').includes('SC-20261204-002'));
});

test('bounded ciphertext views preserve authentication and independent failures',()=>{
 const doc=read('docs/verification/2026-12-04-tauri-ciphertext-view.md');
 for(const text of ['SC-20261204-003','1186通过/1失败/2取消','configured','byteOffset','byteLength','不是全链路零复制','129次final','58/58','完整新版未交付','Windows'])assert.ok(doc.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
 assert.ok(read('operatelog.md').includes('SC-20261204-003'));
});

test('configuration drain is owned until completion without claiming full delivery',()=>{
 const doc=read('docs/verification/2026-12-04-tauri-config-drain.md');
 for(const text of ['SC-20261204-004','0通过/5失败','pending','参数快照','取消不是回滚','Buffer视图本身可写','58/58','完整新版未交付','Windows'])assert.ok(doc.includes(text));
 assert.ok(read('PLAN.md').includes('当前下一步（SC-20261205-036）'));
 assert.ok(read('operatelog.md').includes('SC-20261204-004'));
});

test('phase count correction retains failed regression and complete goal boundaries',()=>{
 const doc=read('docs/verification/2026-12-04-tauri-yield-count.md');
 for(const text of ['SC-20261204-005','1197通过/2失败','3..130','ENOENT','13/13','完整新版未交付','Windows'])assert.ok(doc.includes(text));
 assert.ok(read('operatelog.md').includes('SC-20261204-005'));
});

test('offline runtime candidate does not claim signed release or complete delivery',()=>{
 const doc=read('docs/verification/2026-12-04-tauri-node-runtime.md');
 for(const text of ['SC-20261204-006','24.15.0','SHASUMS256.txt','installed=false','signedByProduct=false','bundled runtime not available','58/58','完整新版未交付','Windows'])assert.ok(doc.includes(text));
 assert.ok(read('operatelog.md').includes('SC-20261204-006'));
 assert.ok(read('desktop/README.md').includes('stage-node-runtime.mjs'));
});

test('runtime manifest boundary evidence retains release and full-goal gaps',()=>{
 const doc=read('docs/verification/2026-12-04-tauri-runtime-manifest.md');
 for(const text of ['SC-20261204-007','4096','4097','O_NOFOLLOW','UTF-8','2MiB','18/18','完整新版未交付','Windows','末级'])assert.ok(doc.includes(text));
 assert.ok(read('operatelog.md').includes('SC-20261204-007'));
});

test('embedded runtime packaging evidence separates copy sealing from release delivery',()=>{
 const doc=read('docs/verification/2026-12-04-tauri-runtime-package.md');
 for(const text of ['SC-20261204-008','sourceBinarySha256','supplied-probe-not-current-build-proof','probe source changed','bundled runtime not available','完整新版未交付','Windows','23/23'])assert.ok(doc.includes(text));
 assert.ok(read('operatelog.md').includes('SC-20261204-008'));
 assert.ok(read('desktop/README.md').includes('package-runtime-probe.mjs'));
});

test('current runtime build evidence preserves explicit debug and provenance limits',()=>{
 const doc=read('docs/verification/2026-12-04-tauri-runtime-build.md');
 for(const text of ['SC-20261204-009','buildBinarySha256','preRuntimeBinarySha256','dirty=true','MOSS_T1_NODE','T1_WEBVIEW_CHECK PASS','bundled runtime not available','完整新版未交付','Windows','27/27','node_modules'])assert.ok(doc.includes(text));
 assert.ok(read('operatelog.md').includes('SC-20261204-009'));
 assert.ok(read('desktop/README.md').includes('build-runtime-probe.mjs'));
});

test('native bundled debug runtime records failed timing and release boundary',()=>{
 const doc=read('docs/verification/2026-12-04-tauri-native-runtime.md');
 for(const text of ['SC-20261204-010','10917ms','548ms','62/62','MOSS_T1_BUNDLED','T1_WEBVIEW_CHECK PASS','不验证启动时整包签名','bundled runtime not available','完整新版未交付','Windows','missing manifest'])assert.ok(doc.includes(text));
 assert.ok(read('operatelog.md').includes('SC-20261204-010'));
});

test('native manifest evidence distinguishes metadata validation from product trust',()=>{
 const doc=read('docs/verification/2026-12-04-tauri-native-manifest.md');
 for(const text of ['SC-20261204-011','65/65','4096','4097','重复','T1_WEBVIEW_CHECK PASS','启动时仍不校验整包签名','bundled runtime not available','完整新版未交付','Windows','字段重排'])assert.ok(doc.includes(text));
 assert.ok(read('operatelog.md').includes('SC-20261204-011'));
});

test('native seal evidence does not equate ad-hoc integrity with publisher trust or delivery',()=>{
 const doc=read('docs/verification/2026-12-04-tauri-native-seal.md');
 for(const text of ['SC-20261204-012','68/68','SecStaticCodeCheckValidity','ad-hoc','不是Developer ID','没有硬时限','SyntaxError','T1_WEBVIEW_CHECK PASS','runtime bundle seal invalid','bundled runtime not available','完整新版未交付','Windows'])assert.ok(doc.includes(text));
 assert.ok(read('operatelog.md').includes('SC-20261204-012'));
});

test('native license inventory documents incomplete local-cache provenance and full remaining scope',()=>{
 const doc=read('docs/verification/2026-12-04-tauri-native-licenses.md');
 for(const text of ['SC-20261204-013','244','419','168','14项缺文本','complete:false','本地缓存文本未获注册表认证','EEXIST','ENOENT','完整新版未交付','Windows'])assert.ok(doc.includes(text));
 assert.ok(read('operatelog.md').includes('SC-20261204-013'));
});

test('upstream license supplement evidence preserves missing declarations and delivery scope',()=>{
 const doc=read('docs/verification/2026-12-04-tauri-license-supplements.md');
 for(const text of ['SC-20261204-014','ECONNRESET','declaration-only','complete:false','14缺项降到12','169','完整新版未交付','Windows'])assert.ok(doc.includes(text));
 assert.ok(read('licenses/native-supplements/README.md').includes('not publisher signature'));
});

test('canonical MPL evidence keeps distribution obligations pending and full delivery scope',()=>{
 const doc=read('docs/verification/2026-12-04-tauri-mpl-authority.md');
 for(const text of ['SC-20261204-015','16726','ETIMEDOUT','缺全文12降11','complete:false','MPL-source-availability-notices-and-distribution-review-pending','完整新版未交付','Windows'])assert.ok(doc.includes(text));
 assert.ok(read('licenses/native-supplements/README.md').includes('not an automatic archive check'));
});

test('native source staging records actual scope without declaring source obligations fulfilled',()=>{
 const d=read('docs/verification/2026-12-04-tauri-source-archives.md');
 for(const s of ['SC-20261204-016','20271341','244归档','complete:false','published:false','11全文缺项','不自称通用TOML','临时目录不是对用户的源码提供渠道','完整新版未交付','Windows'])assert.ok(d.includes(s));
 assert.ok(read('desktop/README.md').includes('stage-native-sources.mjs --inventory'));
});

test('source comparison preserves case collision and failed whole-cache acceptance',()=>{
 const d=read('docs/verification/2026-12-04-tauri-source-comparison.md');
 for(const s of ['SC-20261204-017','243包9842文件','README.md','Readme.md','大小写碰撞','Unexpected end of JSON input','全部缓存对应性未通过','完整新版未交付','Windows'])assert.ok(d.includes(s));
 assert.ok(read('desktop/README.md').includes('check-native-sources.py --staged'));
});

test('isolated materialization preserves source and build acceptance boundaries',()=>{
 const d=read('docs/verification/2026-12-04-tauri-source-materialization.md');
 for(const s of ['SC-20261204-018','244包9854文件104835507字节','APFSX','O_EXCL','built:false','README.md','Readme.md','disk5 ejected','未用该树构建','完整新版未交付','Windows'])assert.ok(d.includes(s));
 assert.ok(read('desktop/README.md').includes('materialize-native-sources.py --staged'));
});

test('Cargo directory source preparation retains product resolution failures and full goal',()=>{
 const d=read('docs/verification/2026-12-04-tauri-native-vendor.md');
 for(const s of ['SC-20261204-019','244包9854','objc2-ui-kit','bit-set','442注册表包','20归档','101','complete:false/published:false/built:false','disk5 ejected','完整新版未交付','Windows'])assert.ok(d.includes(s));
 assert.ok(read('desktop/README.md').includes('prepare-native-vendor.py --staged'));
});

test('lock-wide archive evidence keeps expanded licensing and bounded materialization pending',()=>{
 const d=read('docs/verification/2026-12-04-tauri-lock-archives.md');
 for(const s of ['SC-20261204-020','442包74811554','631274235','114212919','licenseReview:pending','complete:false/published:false/built:false','未修改旧限额','16','20','完整新版未交付','Windows'])assert.ok(d.includes(s));
 assert.ok(read('desktop/README.md').includes('collect-locked-sources.mjs --lock'));
});

test('restore plaintext evidence preserves audit failure and original budgets',()=>{
 const d=read('docs/verification/2026-12-04-tauri-restore-plaintext.md');
 for(const s of ['SC-20261204-021','1271通过/1失败','10050ms','final','UTF8','10秒','15秒','根因','198','11项','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('streamed complete lock evidence preserves failures and separates resolution from delivery',()=>{
 const d=read('docs/verification/2026-12-04-tauri-locked-vendor.md');
 for(const s of ['SC-20261204-022','166','GNU','192MiB','1GiB','631274235','650669568','33项','198','built:false/complete:false/published:false','完整新版未交付','Windows'])assert.ok(d.includes(s));
 assert.ok(read('desktop/README.md').includes('materialize-locked-vendor.py --staged'));
});

test('expanded license evidence keeps declarations, copyright gaps and delivery boundaries explicit',()=>{
 const d=read('docs/verification/2026-12-04-tauri-expanded-license-texts.md');
 for(const s of ['SC-20261204-023','313','311','33项','24项','760','NDK','版权','complete:false','B1–B8','Windows','完整新版未交付'])assert.ok(d.includes(s));
 assert.ok(read('THIRD_PARTY_NOTICES.md').includes('SC-20261204-023'));
});

test('embedded license evidence retains alternative obligations, audit failure and full scope',()=>{
 const d=read('docs/verification/2026-12-04-tauri-license-declarations.md');
 for(const s of ['SC-20261204-024','21项','763','AUTHORS','Apache/LGPL','blank-at-eof','20通过/1失败','complete:false','B1–B8','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('restore instrumentation evidence retains failed audit and full delivery requirements',()=>{
 const d=read('docs/verification/2026-12-04-tauri-phase-overhead.md');
 for(const s of ['SC-20261204-025','1286/1287','10018ms','200,000','250000','27/27','21许可','B1–B8','Windows','完整新版未交付','不能声称'])assert.ok(d.includes(s));
});

test('array restore evidence keeps failed whole-test deadline distinct and full delivery open',()=>{
 const d=read('docs/verification/2026-12-04-tauri-array-rows.md');
 for(const s of ['SC-20261204-026','15109.318625','9762','setReturnArrays(true)','34/34','21全文','B1–B8','Windows','完整新版未交付','不是历史超时根因证明'])assert.ok(d.includes(s));
});

test('repository binding evidence preserves absent metadata and full delivery gaps',()=>{
 const d=read('docs/verification/2026-12-04-tauri-repository-binding.md');
 for(const text of ['SC-20261204-027','repositoryBinding','765','20缺少全文','complete:false','tomllib','B1–B8','Windows','完整新版未交付'])assert.ok(d.includes(text));
});

test('JavaScript build observation does not claim immutable inputs or native delivery',()=>{
 const d=read('docs/verification/2026-12-04-tauri-javascript-inputs.md');
 for(const s of ['SC-20261204-028','494','22辅助','post-build-esbuild-input-observation-only','complete:false','并发','npm归档','B1–B8','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('npm selected input comparison keeps publisher and complete delivery boundaries',()=>{
 const d=read('docs/verification/2026-12-04-tauri-npm-inputs.md');
 for(const s of ['SC-20261204-029','464','5465422','lock-archive-selected-input-comparison-only','complete:false','AssertionError','发布者','B1–B8','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('frontend graph notices evidence preserves raw texts and incomplete product clearance',()=>{
 const d=read('docs/verification/2026-12-04-tauri-frontend-notices.md');
 for(const s of ['SC-20261204-030','472','25331','LICENSE-APACHE-2.0','23通过/1失败','complete:false','B1–B8','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('bundle notice resource evidence does not promote debug packaging to distribution clearance',()=>{
 const d=read('docs/verification/2026-12-04-tauri-bundle-notices.md');
 for(const s of ['SC-20261204-031','25331','dirty:true','14原许可','20s超时','20native','B1–B8','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('scoped packaging evidence preserves privacy and incomplete provenance boundaries',()=>{
 const d=read('docs/verification/2026-12-04-tauri-scoped-packaging.md');
 for(const s of ['SC-20261204-032','ENOTEMPTY','buildInputScope','dirty:true','20native','B1–B8','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('locked license entry records actual membership without granting distribution clearance',()=>{
 const d=read('docs/verification/2026-12-04-tauri-locked-license-entry.md');
 for(const s of ['SC-20261204-033','lockMembershipVerified:true','archiveIntegrityVerified:false','20缺全文','complete:false','B1–B8','Windows','完整新版未交付','LOCKED_LICENSE_INVENTORY_FAILED'])assert.ok(d.includes(s));
});

test('source review packet retains unresolved licensing, publication and full-goal gates',()=>{
 const d=read('docs/verification/2026-12-04-tauri-source-review-packet.md');
 for(const s of ['SC-20261204-034','offline-source-review-packet-only','distributionCleared:false','published:false','20缺全文','422待审查','687文件','B1–B8','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('restore AAD evidence preserves deadlines, authentication and unresolved complete goal',()=>{
 const d=read('docs/verification/2026-12-04-tauri-restore-aad.md');
 for(const s of ['SC-20261204-035','33字节','16个固定视图','cipher.final','15秒','历史根因仍开放','B1–B8','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('parent phase evidence distinguishes thread CPU, ELU and whole-test deadlines without goal reduction',()=>{
 const d=read('docs/verification/2026-12-04-tauri-parent-phase.md');
 for(const s of ['SC-20261204-036','process.threadCpuUsage','ELU active不是CPU','15秒','不是稳定性修复','B1–B8','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('plaintext cleanup evidence retains authentication order and secure-erasure limitations',()=>{
 const d=read('docs/verification/2026-12-04-tauri-plaintext-cleanup.md');
 for(const s of ['SC-20261204-037','final先于JSON.parse','fill(0)','不是安全堆擦除','15秒','B1–B8','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('retained inventory evidence distinguishes discovery from authentication and delivery',()=>{
 const d=read('docs/verification/2026-12-04-tauri-retained-inventory.md');
 for(const s of ['SC-20261204-038','authenticated:false','rootEntries=256','candidates=64','无硬I/O期限','TOCTOU','未接入启动','B1–B8','完整新版未交付'])assert.ok(d.includes(s));
});

test('inventory wiring retains opt-in, settlement, authentication and full delivery gates',()=>{
 const d=read('docs/verification/2026-12-04-tauri-inventory-wiring.md');
 for(const s of ['SC-20261204-039','authenticated:false','settlement','默认空选择','失败不是空清单','30秒WebView','B1–B8','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('round74 inventory handoff retains failed regression and reuses interrupted build',()=>{
 const d=read('docs/verification/2026-12-04-tauri-inventory-wiring.md');
 for(const s of ['1349通过、11失败、1取消','185085.406625ms','exit1','未重复启动','不重跑刷PASS','mac构建与本次完整测试开始存在时间重叠','解除条件','完整新版未交付'])assert.ok(d.includes(s));
 assert.ok(read('PLAN.md').includes('1349通过11失败1取消'));
});

test('exact inventory membership preserves failure evidence and full delivery gates',()=>{
 const d=read('docs/verification/2026-12-04-tauri-inventory-membership.md');
 for(const s of ['SC-20261204-040','22个候选','旧实现先实际失败','逐项相等','不串行化测试','1349通过11失败1取消','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('recovery sync documents publication failure, bounded claims and full delivery gates',()=>{
 const d=read('docs/verification/2026-12-04-tauri-recovery-sync.md');
 for(const s of ['SC-20261204-041','六个阶段','失败不是回滚','F_FULLFSYNC','不包含随后父线程fsync','默认并发不变','11失败1取消','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('async recovery sync evidence keeps settlement, historical failures and release boundaries',()=>{
 const d=read('docs/verification/2026-12-04-tauri-recovery-async-sync.md');
 for(const s of ['SC-20261204-042','FileHandle.sync/close','关闭也必须实际settle','第76轮3超时','原日志已不可用','F_FULLFSYNC','默认并发不变','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('async recovery cleanup evidence preserves actual settlement and all delivery gates',()=>{
 const d=read('docs/verification/2026-12-04-tauri-recovery-async-cleanup.md');
 for(const s of ['SC-20261204-043','await remove','maxRetries为0','第76轮3超时','F_FULLFSYNC','默认并发不变','Windows','完整新版未交付'])assert.ok(d.includes(s));
});

test('framework declaration evidence does not claim full terms or product delivery',()=>{
 const d=read('docs/verification/2026-12-04-tauri-framework-declarations.md');
 for(const x of ['SC-20261204-044','missing-license-text','truncated:false','Connection reset by peer','七包子图','第76轮3超时','Windows','完整新版未交付'])assert.ok(d.includes(x));
});

test('protocol observation evidence retains budgets and historical delivery failures',()=>{
 const d=read('docs/verification/2026-12-04-tauri-protocol-lines.md');
 for(const x of ['SC-20261204-045','StringDecoder','3秒','5秒','不是历史失败重跑','第76轮3超时','Windows','完整新版未交付'])assert.ok(d.includes(x));
});

test('chat cleanup evidence preserves settlement and incomplete product acceptance',()=>{
 const d=read('docs/verification/2026-12-04-tauri-chat-cleanup-errors.md');
 for(const x of ['SC-20261204-046','releaseLock','settlement','6fail','262144','第76轮3超时','Windows','完整新版未交付'])assert.ok(d.includes(x));
});

test('chat outcome evidence distinguishes service failure from actual settlement and product acceptance',()=>{
 const d=read('docs/verification/2026-12-04-tauri-chat-outcomes.md');
 for(const x of ['SC-20261204-047','state:error','settlement','7fail','cancelled','非致命','T0–T4','第76轮3超时','Windows','完整新版未交付'])assert.ok(d.includes(x));
});

test('loopback chat evidence distinguishes real reader checks from provider and whole-product acceptance',()=>{
 const d=read('docs/verification/2026-12-04-tauri-chat-http-outcomes.md');
 for(const x of ['SC-20261204-048','Content-Length','socket.destroy()','TCP可以合并','18/18','未改生产代码','第76轮3超时','Windows','完整新版未交付'])assert.ok(d.includes(x));
});

test('ASR disposal evidence preserves settlement and real audio acceptance boundaries',()=>{
 const d=read('docs/verification/2026-12-04-asr-disposal-queue.md');
 for(const x of ['SC-20261204-049','3失败','28/28','#disposeNow','process.exit(0)','真实设备仍待验收','Windows','完整新版未交付'])assert.ok(d.includes(x));
});

test('ASR initialization failure evidence preserves partial ownership and native limitations',()=>{
 const d=read('docs/verification/2026-12-04-asr-load-failure.md');
 for(const x of ['SC-20261204-050','4失败','86/86','throw undefined','deferFree','不是证实','Windows','完整新版未交付'])assert.ok(d.includes(x));
});

test('native ASR evidence distinguishes real failure paths from valid-model inference',()=>{
 const d=read('docs/verification/2026-12-04-asr-native-failure.md');
 for(const x of ['SC-20261204-051','11/11','无mock','没有process.exit','15000ms','不是OS网络沙箱','不能证明SC050','Windows','完整新版未交付'])assert.ok(d.includes(x));
});

test('ASR readiness evidence keeps generation ownership separate from physical capture acceptance',()=>{
 const d=read('docs/verification/2026-12-04-asr-readiness-generation.md');
 for(const x of ['SC-20261204-052','96/96','3/3失败','WeakMap','generation/modelPath','4.86s','完整新版未交付','不是历史74/76失败根因'])assert.ok(d.includes(x));
});

test('host listening evidence separates real protocol from synthetic ASR and active drain',()=>{
 const d=read('docs/verification/2026-12-04-assistant-host-listening.md');
 for(const x of ['SC-20261204-053','20/20','SC051/052均已上线','registerHooks','stdin','fixture-settled','process.exit(0)','不是自然无强制退出','完整新版未交付'])assert.ok(d.includes(x));
});

test('host EOF evidence preserves settlement and synthetic acceptance boundaries',()=>{
 const d=read('docs/verification/2026-12-04-assistant-host-drain.md');
 for(const x of ['SC-20261204-054','3/3失败','43/43','process.exit','永不settle','外部Swift/Rust','registerHooks','完整新版未交付'])assert.ok(d.includes(x));
});

test('host HTTP EOF evidence separates transport abort from wrapper settlement',()=>{
 const d=read('docs/verification/2026-12-04-assistant-host-http-drain.md');
 for(const x of ['SC-20261204-055','9/9','AbortError','fixture-settled','空实例dispose','不是旧实现新缺陷复现','TCP RST','完整新版未交付'])assert.ok(d.includes(x));
});

test('dictation transport drain evidence preserves responsive cancellation and settlement limits',()=>{
 const d=read('docs/verification/2026-12-04-dictation-transport-drain.md');
 for(const x of ['SC-20261204-056','65/65','service.drain is not a function','2/2失败','不描述为整个旧commit','资源上限','完整新版未交付'])assert.ok(d.includes(x),x);
});

test('dictation polish capacity evidence bounds work without claiming total resource clearance',()=>{
 const d=read('docs/verification/2026-12-04-dictation-polish-capacity.md');
 for(const x of ['SC-20261204-057','64/64','2/2通过','calls=2','SC056已线上发布','不是底层传输字节','永不settle','完整新版未交付'])assert.ok(d.includes(x),x);
});

test('published ASR cleanup evidence distinguishes attempts from native release',()=>{
 const d=read('docs/verification/2026-12-04-asr-published-disposal.md');
 for(const x of ['SC-20261204-058','28/28','5/5失败','1/1通过','throw undefined','不等于原生资源成功释放','child1','完整新版未交付'])assert.ok(d.includes(x),x);
});

test('host stdout evidence distinguishes writable finish from receipt and release',()=>{
 const d=read('docs/verification/2026-12-04-assistant-output-finish.md');
 for(const x of ['SC-20261204-059','19/19','2/2','1/1失败','不是父进程ACK','SC058已线上发布','外部强杀','完整新版未交付'])assert.ok(d.includes(x),x);
});

test('broken stdout evidence distinguishes real EPIPE from synthetic ASR settlement',()=>{
 const d=read('docs/verification/2026-12-04-assistant-broken-output.md');
 for(const x of ['SC-20261204-060','22/22','2/2失败','实际EPIPE','IPC本身保活','configure调用总数仍1','完整新版未交付'])assert.ok(d.includes(x),x);
});

test('shutdown cancellation evidence distinguishes attempts from successful cancellation',()=>{
 const d=read('docs/verification/2026-12-04-assistant-cancel-failure.md');
 for(const x of ['SC-20261204-061','25/25','3/3失败','throw undefined','尝试取消不等于取消成功','IPC本身保活','完整新版未交付'])assert.ok(d.includes(x),x);
});

test('input framing evidence preserves UTF16 compatibility and separates retained text from heap caps',()=>{
 const d=read('docs/verification/2026-12-04-assistant-input-bounds.md');
 for(const x of ['SC-20261204-062','27/27','25通过1失败','3211264','3145728','不是总堆','无hook、无IPC','完整新版未交付'])assert.ok(d.includes(x),x);
});

test('Rust suite build evidence separates controlled path disappearance from historical relink causality',()=>{
 const d=read('docs/verification/2026-12-04-rust-suite-build-ownership.md');
 for(const x of ['SC-20261204-063','28/28','4/4','300000ms','不能认定','无启动重试','其他Rust suite','完整新版未交付'])assert.ok(d.includes(x),x);
});

test('Rust child cleanup evidence waits close and retains controlled negative outcome',()=>{
 const d=read('docs/verification/2026-12-04-rust-child-settlement.md');for(const x of ['SC-20261204-064','29/29','5/5','ETIMEDOUT','NODE_TEST_CONTEXT','不能认定97轮','完整新版未交付'])assert.ok(d.includes(x),x);
});

test('host input failure evidence separates failed transport from normal EOF and actual drain',()=>{
 const d=read('docs/verification/2026-12-04-assistant-input-failure.md');for(const x of ['SC-20261204-065','4/4失败','23/23','正常EOF','不是自然OS EIO','IPC','完整新版未交付'])assert.ok(d.includes(x),x);
});

test('pending capacity evidence separates operation count from total resource and device acceptance',()=>{
 const d=read('docs/verification/2026-12-04-assistant-pending-capacity.md');for(const x of ['SC-20261204-066','64','23/23','2/2失败','极密集合法命令','不是总字节','完整新版未交付'])assert.ok(d.includes(x),x);
});

test('output capacity evidence separates byte callbacks from total memory and parent receipt',()=>{
 const d=read('docs/verification/2026-12-04-assistant-output-capacity.md');for(const x of ['SC-20261204-067','32 MiB','25/25','2/2失败','三次相关检查','不是总heap','完整新版未交付'])assert.ok(d.includes(x),x);
});

test('output terminal evidence separates actual close from cancellation and normal final finish',()=>{
 const d=read('docs/verification/2026-12-04-assistant-output-terminal.md');for(const x of ['SC-20261204-068','23/23','4/4失败','SIGKILL','不是自然parent','finishingOutput','完整新版未交付'])assert.ok(d.includes(x),x);
});

test('real pipe evidence distinguishes parent counting from whole host acceptance',()=>{const d=read('docs/verification/2026-12-04-assistant-real-pipe.md');for(const x of ['SC-20261204-069','16/16','无IPC','32 MiB','未对每个payload','永久不读取','完整新版未交付'])assert.ok(d.includes(x),x);});


test('new shell close failure evidence separates retirement from resource release',()=>{const d=read('docs/verification/2026-12-04-tauri-close-failure.md');for(const x of ['SC-20261204-070','6/6失败','38/38','8/8','throw undefined','不等于资源释放成功','永久等待','完整新版未交付'])assert.ok(d.includes(x),x);});


test('history navigation evidence preserves bounded cursors and full product acceptance limits',()=>{const d=read('docs/verification/2026-12-04-tauri-history-navigation.md');for(const x of ['SC-20261204-071','64个返回游标','36/36','7/7','不是固定数据库快照','不是物理键盘','555.45375ms','完整新版未交付'])assert.ok(d.includes(x),x);});


test('pipe observer evidence preserves failures, original budgets and product limits',()=>{const d=read('docs/verification/2026-12-04-real-pipe-observer.md');for(const x of ['SC-20261204-072','227726.903625ms','13893632','Buffer.indexOf','3s轮询、4s watchdog、5s测试时限','867.872417ms','完整新版未交付'])assert.ok(d.includes(x),x);});


test('chat form validation evidence preserves network opt-in and full acceptance limits',()=>{const d=read('docs/verification/2026-12-04-chat-form-validation.md');for(const x of ['SC-20261204-073','41/41','2 !== 1','aria-invalid','模型草稿','底层Rust/sidecar仍独立校验','完整新版未交付'])assert.ok(d.includes(x),x);});


test('Fish ownership records real failure and keeps acceptance boundaries',()=>{const d=read('docs/verification/2026-12-04-fish-suite-ownership.md');for(const x of ['SC-20261204-074','19/19','ENOENT','300000ms','真实close','不把外部缺失路径演练写成原ENOENT因果证明','T1未整体验收'])assert.ok(d.includes(x),x);});


test('isolated search evidence distinguishes bounded partial pages from complete product acceptance',()=>{const d=read('docs/verification/2026-12-04-tauri-history-search.md');for(const x of ['SC-20261204-075','45/45','70/70','64条','1048576','不是硬时限','无明文索引','完整新版未交付'])assert.ok(d.includes(x),x);});


test('startup cleanup evidence preserves failure, publication and incomplete release boundaries',()=>{const d=read('docs/verification/2026-12-04-tauri-startup-cleanup.md');for(const x of ['SC-20261204-076','4失败','46/46','releaseService','undefined','独立远端','不是原生SQLite','完整新版未交付'])assert.ok(d.includes(x),x);});


test('abort reservation evidence distinguishes synchronous injection and complete acceptance',()=>{const d=read('docs/verification/2026-12-04-tauri-abort-reservation.md');for(const x of ['SC-20261204-077','3项全失败','49/49','同一Promise','undefined','异步报告','独立remote','完整新版未交付'])assert.ok(d.includes(x),x);});


test('async cancellation evidence keeps synthetic scope and complete release gaps',()=>{const d=read('docs/verification/2026-12-05-tauri-async-cancel-drain.md');for(const x of ['SC-20261205-001','5失败','57/57','undefined','then getter','当前AssistantService.cancel仍为同步函数','永久不settle','完整新版未交付'])assert.ok(d.includes(x),x);});


test('confirmed history clearing evidence preserves destructive scope and release gaps',()=>{const d=read('docs/verification/2026-12-05-tauri-history-clear.md');for(const x of ['SC-20261205-002','46/46','72/72','E0004','取消不等于回滚','不等于SSD','完整新版未交付'])assert.ok(d.includes(x),x);});


test('bounded history detail evidence retains limits and whole product scope',()=>{const d=read('docs/verification/2026-12-05-tauri-history-detail.md');for(const x of ['SC-20261205-003','48/48','256 KiB','1000码点','不是流式解密','字素','完整新版未交付'])assert.ok(d.includes(x),x);});

test('constructor cleanup evidence retains ownership and physical release limits',()=>{const d=read('docs/verification/2026-12-05-construction-cleanup.md');for(const x of ['SC-20261205-004','7失败','59/59','InitializationCleanupError','不是不确定原生句柄释放的证明','T0–T4','B1–B8','完整新版未交付'])assert.ok(d.includes(x),x);});

test('missing history key evidence preserves legacy compatibility and full release boundaries',()=>{const d=read('docs/verification/2026-12-05-missing-history-key.md');for(const x of ['SC-20261205-005','9失败','76/76','旧明文','不是快照','不扫描任意备份','T0–T4/B1–B8','完整新版未交付'])assert.ok(d.includes(x),x);});

test('backup key preflight evidence retains metadata bounds and whole-product limitations',()=>{const d=read('docs/verification/2026-12-05-backup-key-preflight.md');for(const x of ['SC-20261205-006','16失败','100/100','1024','16层','不扫描任意目录','不是文件系统快照','T0–T4/B1–B8','完整新版未交付'])assert.ok(d.includes(x),x);});

test('explicit cancellation evidence retains request drain and real resource limits',()=>{const d=read('docs/verification/2026-12-05-explicit-cancel-drain.md');for(const x of ['SC-20261205-007','3失败','68/68','3000ms','当前AssistantService.cancel仍同步','取消不是回滚','T0–T4/B1–B8','完整新版未交付'])assert.ok(d.includes(x),x);});

test('chat generation evidence keeps actual cancellation and full scope boundaries',()=>{const d=read('docs/verification/2026-12-05-chat-generation-ownership.md');for(const x of ['SC-20261205-008','4失败/1通过','80/80','60秒','当前cancel仍同步','T0–T4/B1–B8','完整新版未交付/未安装','供应商TLS'])assert.ok(d.includes(x),x);});

test('speech generation evidence keeps cancellation boundaries and full goal',()=>{const d=read('docs/verification/2026-12-05-speech-generation-ownership.md');for(const x of ['SC-20261205-009','7失败/5通过','80/80','45秒','cancel仍同步','arrayBuffer仍整包分配','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('speech stream evidence retains cleanup and whole goal boundaries',()=>{const d=read('docs/verification/2026-12-05-speech-stream-bound.md');for(const x of ['SC-20261205-010','red3/3失败','99/99','20MiB','不是总RSS上限','cancel仍同步','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('speech scheduling evidence preserves deadlines and full goal',()=>{const d=read('docs/verification/2026-12-05-speech-read-scheduling.md');for(const x of ['SC-20261205-011','6/6失败','105/105','64次','45秒','不是墙钟延迟SLA','cancel仍同步','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('answer generation evidence retains reentry and full scope boundaries',()=>{const d=read('docs/verification/2026-12-05-answer-generation.md');for(const x of ['SC-20261205-012','8失败/2通过','118/118','cancel仍同步','不回滚','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('text admission evidence retains callback limits and full scope',()=>{const d=read('docs/verification/2026-12-05-text-admission.md');for(const x of ['SC-20261205-013','15失败/1通过','137/137','取消不是回滚','cancel仍同步','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('cancel reentry evidence distinguishes synchronous faults and resource drain',()=>{const d=read('docs/verification/2026-12-05-cancel-reentry.md');for(const x of ['SC-20261205-014','9失败/1通过','153/153','cancel仍同步','异步监听器异常','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('control reentry evidence retains configuration and cancellation limits',()=>{const d=read('docs/verification/2026-12-05-control-reentry.md');for(const x of ['SC-20261205-015','10失败/4通过','161/161','cancel仍同步','不回滚','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('ASR reentry evidence distinguishes cancellation from settled inference',()=>{const d=read('docs/verification/2026-12-05-asr-reentry.md');for(const x of ['SC-20261205-016','9失败/2通过','150/150','cancel仍同步','不是有效模型','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('listening reentry evidence distinguishes events from physical capture',()=>{const d=read('docs/verification/2026-12-05-listening-reentry.md');for(const x of ['SC-20261205-017','7失败/2通过','118/118','cancel仍同步','不是物理麦克风状态ACK','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('Codex settlement evidence distinguishes receipt preservation from cancellation',()=>{const d=read('docs/verification/2026-12-05-codex-settlement.md');for(const x of ['SC-20261205-018','9失败/2通过','118/118','取消不撤回已派发任务','不是跨进程事务','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('Codex admission evidence separates unsent from uncertain dispatch',()=>{const d=read('docs/verification/2026-12-05-codex-admission.md');for(const x of ['SC-20261205-019','12失败/1通过','121/121','取消不撤回已派发任务','不是跨进程事务','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('Codex receipt evidence distinguishes local failure from delivery result',()=>{const d=read('docs/verification/2026-12-05-codex-receipt.md');for(const x of ['SC-20261205-020','14失败/1通过','138/138','回执已记录不等于任务完成','取消不撤回已派发任务','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('remote turn identity evidence preserves ambiguity and delivery boundaries',()=>{const d=read('docs/verification/2026-12-05-remote-turn-identity.md');for(const x of ['SC-20261205-021','10失败/12通过','125/125','不是跨进程事务','取消不撤回已派发任务','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('host asynchronous cancellation evidence retains shutdown and resource boundaries',()=>{const d=read('docs/verification/2026-12-05-host-async-cancel.md');for(const x of ['SC-20261205-022','6/6失败','46/46','当前AssistantService.cancel仍同步','永久阻塞','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('dictation reentry evidence retains serialized preparation and physical acceptance limits',()=>{const d=read('docs/verification/2026-12-05-dictation-reentry.md');for(const x of ['SC-20261205-023','7失败/7通过/1超时取消','96/96','cancel仍同步','永久不结束','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('host drain failure evidence keeps failed release distinct from successful shutdown',()=>{const d=read('docs/verification/2026-12-05-host-drain-failure.md');for(const x of ['SC-20261205-024','4失败/1通过','53/53','失败drain不等于全部资源释放','AssistantService.cancel仍同步','永久阻塞','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('browser voice evidence retains opt-in and unfinished product boundaries',()=>{const d=read('docs/verification/2026-12-05-browser-voice-dispatch.md');for(const x of ['SC-20261205-025','默认关闭','90/90','不能视为B7完成','不宣称页面加载','永久不close','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('browser settings evidence preserves native and product acceptance limits',()=>{const d=read('docs/verification/2026-12-05-browser-voice-settings.md');for(const x of ['SC-20261205-026','默认关闭','81/81','UNEXPECTED_ACTION tasks','新壳设置/收音仍未接通','不能视为B7完成','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('named browser evidence retains whitelist and unfinished product boundaries',()=>{const d=read('docs/verification/2026-12-05-browser-voice-selection.md');for(const x of ['SC-20261205-027','默认关闭','96/96','Object.hasOwn','尚未确认窗口显示','不能视为B7完成','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('default browser query evidence retains actual refusal and whole scope',()=>{const d=read('docs/verification/2026-12-05-browser-default-query.md');for(const x of ['SC-20261205-028','默认关闭','119/119','BROWSER_NATIVE_UNSUPPORTED_REFUSAL_PASS','本机仅说打开浏览器仍不可用','不能视为B7完成','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(d.includes(x),x);});

test('system default browser evidence distinguishes metadata query from actual launch', () => {
  const evidence = read('docs/verification/2026-12-05-system-default-browser.md');
  for (const text of ['SC-20261205-029','默认关闭','130/130','不是签名身份认证','没有启动真实浏览器','不能视为B7完成','T0–T4/B1–B8','完整新版未交付/未安装']) assert.ok(evidence.includes(text));
});


test('audio adapter evidence separates injected capability from microphone delivery',()=>{
 const evidence=read('docs/verification/2026-12-05-tauri-audio-adapter.md');
 for(const text of ['SC-20261205-030','87/87','默认关闭','合成ASR','IPC','麦克风','完整新版未交付/未安装','T0–T4/B1–B8','永久阻塞'])assert.ok(evidence.includes(text));
});


test('audio upload evidence retains fixed bounds and full delivery limitations',()=>{
 const evidence=read('docs/verification/2026-12-05-tauri-audio-protocol.md');
 for(const text of ['SC-20261205-031','71/71','32768','1536000','47','默认关闭','合成ASR','Rust','麦克风','完整新版未交付/未安装','T0–T4/B1–B8','永久阻塞'])assert.ok(evidence.includes(text));
});


test('native audio boundary evidence keeps synthetic and delivery limitations explicit',()=>{
 const evidence=read('docs/verification/2026-12-05-tauri-native-audio.md');
 for(const text of ['SC-20261205-032','77/77','32768','1536000','默认audio: false','Rust','麦克风','完整新版未交付/未安装','T0–T4/B1–B8','永久阻塞','Node会话'])assert.ok(evidence.includes(text));
});


test('renderer audio sender evidence distinguishes submission from ASR and device acceptance',()=>{
 const evidence=read('docs/verification/2026-12-05-tauri-audio-sender.md');
 for(const text of ['SC-20261205-033','66/66','47片','32768','默认关闭','不是ASR完成','未通过实际WebView调用','永久阻塞','完整新版未交付/未安装','T0–T4/B1–B8'])assert.ok(evidence.includes(text));
});


test('audio settings evidence retains default refusal and microphone acceptance boundaries',()=>{
 const evidence=read('docs/verification/2026-12-05-tauri-audio-settings.md');
 for(const text of ['SC-20261205-034','40/40','默认关闭','未申请麦克风权限','默认audio: false','关闭配置都会failed','永久阻塞','完整新版未交付/未安装','T0–T4/B1–B8'])assert.ok(evidence.includes(text));
});


test('restore lifetime evidence preserves original deadlines and unaccepted full product',()=>{
 const evidence=read('docs/verification/2026-12-05-restore-lifetime.md');
 for(const text of ['SC-20261205-035','26/26','15000ms','10000ms','50000/50001','不改产品','实际exit','未确认线上更新','T0–T4/B1–B8','完整新版未交付/未安装'])assert.ok(evidence.includes(text));
});


test('worker comparison records failures separately from low-load diagnostics and publication recovery',()=>{
 const evidence=read('docs/verification/2026-12-05-restore-comparison.md');
 for(const text of ['SC-20261205-036','2079项/2077pass/1fail/1cancel','364265.151417ms/exit1','15000ms','30000ms','19/19','1330','1323','1354','1317','不是因果闭环','完整新版未交付/未安装','T0–T4/B1–B8','4965ea0afb98aaf88e877238b62be450e169c096'])assert.ok(evidence.includes(text),text);
});


test('current user scope prioritizes reuse for wake conversation and independent dictation',()=>{
 const scope=read('docs/verification/2026-12-05-voice-reuse-scope.md');
 for(const text of ['SC-20261205-037','两个大功能','Microphone.swift','AssistantDictationHost','AssistantBridge','migrateRequests','未改产品','完整新版未交付/未安装']) assert.ok(scope.includes(text),text);
 const plan=read('PLAN.md');
 assert.ok(plan.indexOf('当前优先范围（SC-20261205-037')<plan.indexOf('## 沐宿付款交接提醒'));
 assert.match(plan,/不要求全部Rust重写/);
 assert.match(plan,/恢复最大行诊断不再作为开发唯一前置/);
});


test('legacy dictation adapter checkpoint distinguishes module reuse from device delivery',()=>{
 const d=read('docs/verification/2026-12-05-dictation-reuse-adapter.md');
 for(const text of ['SC-20261205-038','AssistantDictationHost','默认关闭','pending','dictationError','未开放Rust/wire/前端按钮/麦克风/右Ctrl','完整新版未交付/未安装'])assert.ok(d.includes(text),text);
 assert.ok(read('PLAN.md').includes('038代码检查点'));
});


test('dictation request checkpoint preserves full goal and failed independent regression',()=>{
 const d=read('docs/verification/2026-12-05-dictation-request-wire.md');
 for(const text of ['SC-20261205-039','dictationbegin','dictationstop','ACK','Rust/renderer','fail55','完整新版未交付/未安装','真实模型'])assert.ok(d.includes(text),text);
 assert.ok(read('PLAN.md').includes('039代码检查点'));
});


test('native controller dictation checkpoint does not claim physical delivery',()=>{
 const d=read('docs/verification/2026-12-05-dictation-native-controller.md');
 for(const text of ['SC-20261205-040','Rust','request-controller','79/79','19/19','尚未绑定当前页面','复制回退','完整新版未交付/未安装'])assert.ok(d.includes(text),text);
 assert.ok(read('PLAN.md').includes('040代码检查点'));
});

test('dictation page evidence distinguishes synthetic DOM from complete voice delivery', () => {
  const evidence = readFileSync(new URL('../docs/verification/2026-12-05-dictation-page-result.md', import.meta.url), 'utf8');
  for (const phrase of ['SC-20261205-041', '尚未收音', 'T1未整体验收', 'nonPersistent WKWebView', '不含真实Node/Rust', 'clipboard写入验收', '右Ctrl/Esc', '2106/2106']) assert.ok(evidence.includes(phrase), phrase);
});

test('native voice helper checkpoint preserves unaccepted transport and device scope',()=>{
 const evidence=read('docs/verification/2026-12-05-managed-voice-helper.md');
 for(const phrase of ['SC-20261205-042','尚未由Rust拥有/打包/调用','右Ctrl/Esc/真实麦克风/系统播放均未设备验收','T1未整体验收','正常权限流程','exit2','非阻塞']) assert.ok(evidence.includes(phrase),phrase);
});

test('Rust voice ownership evidence preserves production and real-device gaps',()=>{
 const evidence=read('docs/verification/2026-12-05-rust-voice-owner.md');
 for(const phrase of ['SC-20261205-043','MOSS_TEST_VOICE_HELPER','尚未加入Tauri调用/包内helper资源','真实右Ctrl/Esc/麦克风/播放未验收','完整目标未完成','T1未整体验收','不能置于UI线程']) assert.ok(evidence.includes(phrase),phrase);
});

test('native audio stream evidence distinguishes synthetic PCM from complete voice delivery',()=>{
 const evidence=read('docs/verification/2026-12-05-native-audio-stream.md');
 for(const phrase of ['SC-20261205-044','native合成事件不代表真实麦克风','未接Tauri命令/打包','T1未整体验收','单段待消费','实际回收','不是内存安全擦除']) assert.ok(evidence.includes(phrase),phrase);
});

test('toolchain build checkpoint preserves independent failures and unaccepted voice scope',()=>{
 const evidence=read('docs/verification/2026-12-05-build-toolchain-diagnostics.md');
 for(const phrase of ['SC-20261205-045','52fail','libLLVM.dylib','不修改用户安装','STRIP=none','完整两功能仍未完成','T1未整体验收','未强推']) assert.ok(evidence.includes(phrase),phrase);
});

test('bundled voice resource checkpoint does not claim actual speech acceptance',()=>{
 const evidence=read('docs/verification/2026-12-05-bundled-voice-resource.md');
 for(const phrase of ['SC-20261205-046','build.rs','初版原生cargo失败','不是签名验证','T1未整体验收','完整复制回退','不收音不播放不申请权限']) assert.ok(evidence.includes(phrase),phrase);
});

test('voice worker checkpoint distinguishes inert Tauri commands from complete voice delivery',()=>{
 const evidence=read('docs/verification/2026-12-05-voice-worker-lifecycle.md');
 for(const phrase of ['SC-20261205-047','未执行真正Tauri WebView invoke','容量1','响应错误也join','T1未整体验收','完整复制回退','默认不启动']) assert.ok(evidence.includes(phrase),phrase);
});

test('voice settings checkpoint preserves uncertain ownership and incomplete device acceptance',()=>{
 const evidence=read('docs/verification/2026-12-05-voice-settings-controls.md');
 for(const phrase of ['SC-20261205-048','不是真正Tauri invoke','T1未整体验收','uncertain','完整复制回退','未延长30s']) assert.ok(evidence.includes(phrase),phrase);
});

test('voice business pump checkpoint preserves audio ownership and complete two-feature scope',()=>{
 const evidence=read('docs/verification/2026-12-05-voice-business-pump.md');
 for(const phrase of ['SC-20261205-049','最多32事件','不调用take_audio','T1未整体验收','完整复制回退','没有真正Tauri WebView invoke','hotkeys:false'])assert.ok(evidence.includes(phrase),phrase);
});

test('native fixture boundary evidence retains failed audit and unproven historical cause',()=>{
 const evidence=read('docs/verification/2026-12-05-native-fixture-spawn-boundary.md');
 for(const phrase of ['SC-20261205-050','native89/90','不能断言已经证明唯一根因','不改原重获断言','T1未整体验收','完整复制回退'])assert.ok(evidence.includes(phrase),phrase);
});

test('native Node transfer evidence distinguishes commit from ASR and keeps cancellation limitations visible',()=>{
 const evidence=read('docs/verification/2026-12-05-native-node-audio-transfer.md');
 for(const phrase of ['SC-20261205-051','commit不是ASR完成','最多49次原有3s','合成Node Reply','T1未整体验收','完整复制回退'])assert.ok(evidence.includes(phrase),phrase);
});

test('native dictation page evidence retains synthetic transport and incomplete full voice scope',()=>{
 const evidence=read('docs/verification/2026-12-05-native-dictation-page-binding.md');
 for(const term of ['SC-20261205-052','DOM-before-ACK','SQLite ExperimentalWarning','未执行实际Tauri invoke','完整复制回退','T1未整体验收'])assert.ok(evidence.includes(term),term);
});

test('remaining code roadmap has stable numbered scope and separates device acceptance',()=>{
 const roadmap=read('docs/verification/2026-12-06-code-roadmap.md');
 const rows=[...roadmap.matchAll(/^\| (\d{2}) \|/gm)].map(m=>Number(m[1]));
 assert.deepEqual(rows,Array.from({length:24},(_,i)=>i+1));
 for(const term of ['总计24步，代码侧已完成2步，剩余22步','当前完成第2步','下一步第3步','编号映射','不静默改分母','先全部逻辑代码与代码侧测试','代码后独立阶段','右Ctrl','Esc','“沐言”','完整复制回退','代码阶段放行审查'])assert.ok(roadmap.includes(term),term);
 assert.match(read('PLAN.md'),/24步详细清单.*2026-12-06-code-roadmap\.md/);
});


test('blocked chain matrix does not advance code completion or hide failed full runs',()=>{
 const roadmap=read('docs/verification/2026-12-06-code-roadmap.md');
 for(const term of ['第03步未完成、受阻','已完成2/24、剩余22','27fail/4cancel','22fail/1cancel','解除条件','原设置'])assert.ok(roadmap.includes(term),term);
 assert.match(read('PLAN.md'),/当前第3步.*进行中\/受阻/);
});


test('green regression does not silently resolve undiagnosed chain blockers',()=>{
 const roadmap=read('docs/verification/2026-12-06-code-roadmap.md');
 for(const term of ['SC-20261206-066','2184/2184','根因未定位','第03步仍未完成/受阻','已完成2/24、剩余22'])assert.ok(roadmap.includes(term),term);
});


test('partial resource failure attribution does not claim all historical timeouts fixed',()=>{
 const roadmap=read('docs/verification/2026-12-06-code-roadmap.md');
 for(const term of ['SC-20261206-067','posix_spawn failed: Resource temporarily unavailable','不能推广为全部','2187/2187','第03步仍未完成'])assert.ok(roadmap.includes(term),term);
});


test('lifecycle diagnostics retain restore boundary timeout as a blocked full regression',()=>{
 const roadmap=read('docs/verification/2026-12-06-code-roadmap.md');
 for(const term of ['SC-20261206-068','2190pass/0fail/1cancel','保持原3秒等待','50000行/50001','第03步仍受阻'])assert.ok(roadmap.includes(term),term);
});
