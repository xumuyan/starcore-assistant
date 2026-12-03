# Third-party notices

Dependencies remain subject to their own licenses. Exact npm versions and package metadata are recorded in `package-lock.json`; packages installed by npm include their license files.

| Component | Use | Notice |
| --- | --- | --- |
| Three.js | WebGL scene rendering | MIT; `client/build.py` and the scene preview build copy `node_modules/three/LICENSE` into their output |
| Phosphor Icons | Production interface icons | MIT; retained in `client/hud/icons/PHOSPHOR-LICENSE.txt` |
| Lucide and Feather icons | Visual prototype icons | ISC and MIT; retained in `client/scene/prototype/icons/LUCIDE-LICENSE.txt` |
| weixin-agent-sdk | WeChat channel bridge | MIT; installed from npm with its upstream license |
| transcribe-cpp | Local ASR bindings | MIT; native optional packages and model files may have additional notices |
| qrcode and qrcode-terminal | Login QR rendering | MIT and Apache-2.0 respectively; see the installed packages |
| esbuild | Frontend bundling | MIT; build dependency |
| SpeakMore | Native hotkey and clipboard reference for the opt-in dictation module | MIT; retained in `licenses/SpeakMore-MIT.txt` and copied into the app bundle |
| thinking-orbs (engine subset) | Thinking-orb state animation for the HUD status line | MIT; retained in `licenses/thinking-orbs-MIT.txt`, bundled locally by `client/build.py` without its React runtime |
| voice-ring / voice-glow / border-beam | Original Libraries.dev React components for the isolated desktop preview | MIT, Jakub Antalik; exact versions in package-lock.json; notices retained in licenses/voice-ring-MIT.txt, licenses/voice-glow-MIT.txt, licenses/border-beam-MIT.txt; all runtime notices copied into preview output. VoiceGlow Pro processing hook and models are not included |
| React / React DOM / scheduler | Locally bundled desktop preview runtime (thinking-orbs React component included) | MIT, Meta Platforms; retained in licenses/react-MIT.txt, licenses/react-dom-MIT.txt, licenses/scheduler-MIT.txt; runtime license text copied into preview output |
| Tauri API / CLI 2.12.4 | Isolated T0 page IPC / development tooling | Apache-2.0 OR MIT; API MIT license copied into probe output and retained in licenses/tauri-api-MIT.txt; CLI is build-only |
| beUI motion Button / Switch / Input (adapted) | T0 chooser pill entry and page controls | MIT, © 2026 Saurabh Chauhan; adapted from https://beui.dev/components/motion (source starc007/ui-components); Tailwind classes replaced by local CSS, not a pixel-exact copy; adapted-file license retained in licenses/beui-motion-MIT.txt |
| motion 14.12.0 (+ motion-dom / motion-utils / tslib) | Animation runtime for the adapted beUI controls | MIT; runtime notice copied into probe output; transitive versions in package-lock.json |
| Tauri 2.12.5 / tauri-build 2.7.4 / tauri-plugin-global-shortcut 2.4.1 | Isolated native T0 shell | Apache-2.0 OR MIT; exact transitive versions in desktop/src-tauri/Cargo.lock, upstream notices in Cargo source cache; complete native distribution-license audit pending, no distributable bundle released |
| Rust host crates (moss-host: serde, serde_json, libc, ureq, rustls, regex, aes-gcm, rand_core, getrandom) | Rust assistant host engine dependencies | MIT / Apache-2.0 (rustls additionally ISC); exact versions in `rust-host/Cargo.lock`; upstream license files are in the Cargo source cache, not automatically included in the app. A complete distribution-license audit remains required before enabling Rust in production |
| rusqlite / libsqlite3-sys / bundled SQLite | Rust encrypted conversation storage (SC-20261111-003) | rusqlite and libsqlite3-sys: MIT; SQLite: public domain. Exact versions in `rust-host/Cargo.lock`; distribution-license audit pending as above |

Scene and icon artwork was created through image generation during development. Model weights are not included in this repository. Users must obtain compatible model files separately and comply with the applicable model license and service terms.

Links in the development article identify references and services discussed during development; they do not imply that every referenced project was incorporated into this source tree. This notice does not assign a license to the project's original code or artwork.

The macOS native message serializer in `desktop/src-tauri/src/ipc-postmessage.js` adapts Tauri 2.12.5 `scripts/process-ipc-message-fn.js` and its documented IPC envelope. Copyright 2019–2024 Tauri Programme within The Commons Conservancy; used under MIT (upstream Apache-2.0 OR MIT), with complete MIT text in `licenses/tauri-ipc-MIT.txt`. The formal native distribution notice aggregation remains pending; no distributable bundle is released by this change.

The offline native license inventory tool `desktop/audit-native-licenses.mjs --offline` records the macOS ARM64 Cargo resolve graph including build dependencies, local license texts and missing-text entries. It does not authenticate the local cache, determine linked components, choose license alternatives, or establish fulfillment of distribution obligations. SC-20261204-013 collected 419 file entries for 244 crates (168 distinct texts), with 14 crates still missing identified license text. Complete native/product license review and packaged notices remain pending; see `docs/verification/2026-12-04-tauri-native-licenses.md`.

SC-20261204-014 adds exact-version upstream materials in `licenses/native-supplements/`. BSD text for alloc-stdlib and both MIT/Apache texts for tauri-plugin are retained byte-for-byte. The objc2 LICENSE.md is a declaration with external links and Apple SDK caveats, not full license terms; eleven objc2 entries and selectors remain missing full text (12 total). These materials do not establish final product licensing clearance or replace distribution notices/source obligations.

SC-20261204-015 retains Mozilla’s canonical MPL 2.0 text in `licenses/native-supplements/mozilla-MPL-2.0.txt`, applicable to selectors 0.38.0 by its explicit source declaration. Source availability, notices and distribution obligations remain pending; collecting the terms is not fulfillment. Eleven objc2 entries still lack full text. See `docs/verification/2026-12-04-tauri-mpl-authority.md` for official URL, exact hashes and source/archive checks.

SC-20261204-016 adds offline source-archive staging for the native dependency inventory. The 244 locked crate archives include five dependencies declaring MPL-2.0. Local staging is not publication or fulfillment of source availability, notices, modifications or product correspondence obligations. Eleven objc2 full-text gaps remain. See `docs/verification/2026-12-04-tauri-source-archives.md`.

SC-20261204-017: read-only source/cache comparison found 243 packages matching, but static_vcruntime@3.0.0 has distinct README.md and Readme.md archive members collapsed into one macOS cache entry. Their bytes match; full member identity does not. Archives remain unchanged, and final build correspondence and distribution obligations remain pending. See `docs/verification/2026-12-04-tauri-source-comparison.md`.

SC-20261204-018: isolated materialization preserved all 9,854 file members of 244 native archives on a case-sensitive temporary volume, including both static_vcruntime README names. This does not repair the shared cache or prove final build correspondence. Private file modes are used; no executable modes or Cargo vendor configuration are supplied. The image is retained but unmounted, built:false/complete:false/published:false; license and distribution obligations remain pending. See `docs/verification/2026-12-04-tauri-source-materialization.md`.

SC-20261204-019: an isolated Cargo directory-source copy adds file/package checksums without modifying the verified original source tree. The 244-package copy and synthetic Cargo compilation/tamper rejection passed; product resolution failed because the platform-filtered set omits resolver dependencies (first missing objc2-ui-kit). Full offline resolution also lacks cached bit-set. This is not a shipped-component map or product build: built:false/complete:false/published:false. Expanding the resolver set requires additional source/license review. See `docs/verification/2026-12-04-tauri-native-vendor.md`.

SC-20261204-020 stages all 442 locked registry archives (74811554 bytes) with lock checksums, including 20 fetched from the fixed crates.io archive host. Scope is the lock package set, not the resolved or shipped set; expanded license review remains pending and the original 244-package inventory is not enlarged by this collection. The full set exceeds existing extraction limits; no product build or publication is claimed. See `docs/verification/2026-12-04-tauri-lock-archives.md`; built:false/complete:false/published:false.
