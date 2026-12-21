//! iOS entry point (standalone UIKit shell: `rune::run` via `App::run`, bundled by Rune's `scripts/ios-app`).
//! Android does not use this binary: it loads the `cdylib` through `rune::android_main!` in lib.rs.

fn main() {
    #[cfg(target_os = "ios")]
    saldoa_rune::start();
}
