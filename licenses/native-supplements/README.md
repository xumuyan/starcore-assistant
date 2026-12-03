# Version-pinned upstream materials

SC-20261204-014 records public upstream materials for packages whose local Cargo source archives lack named license files. `manifest.json` binds package/version/license expression/repository and `.cargo_vcs_info.json` revision/path to upstream root file, Git blob SHA-1, SHA-256 and exact bytes. Files retain upstream bytes. No automatic license choice is made.

Source trees and blobs were read over GitHub HTTPS at the immutable revisions in the manifest. Root tree entries were compared with blob identities; blob headers and bytes were hashed locally. These checks establish the retrieved material's recorded identity, not publisher signature, crate archive authentication, or fulfillment of legal obligations. Cargo metadata and VCS metadata are still local-cache inputs. Collection thereafter is offline, with no URL fetching or arbitrary source execution.

- `alloc.txt`: Dropbox rust-alloc-no-stdlib root LICENSE, BSD-3-Clause text, associated with alloc-stdlib 0.3.0.
- `tauri-mit.txt`, `tauri-apache.txt`: Tauri root license texts, associated with tauri-plugin 2.7.2; both alternatives retained without choosing one.
- `objc2.txt`: objc2 root LICENSE.md, **declaration-only**, associated with the eleven missing-text packages listed in the manifest. It links to terms instead of reproducing them, and discusses Apple SDK derived works. It does not satisfy the missing-license-text check. Do not replace it with an invented copyright notice.

`selectors` 0.38.0 remains missing; its exact upstream tree has no matching full license text for that crate. Other directories' licenses are not assigned to it. MPL source availability and notices remain a separate review obligation.

These files are review materials, not the final product's complete notices. The inventory remains `complete:false`. Full npm/Node/Rust/native/system coverage, attribution and source obligations, upstream authenticity review, and inclusion in the distributed app remain pending.
