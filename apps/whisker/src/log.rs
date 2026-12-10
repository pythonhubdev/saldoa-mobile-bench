//! One line to logcat / the unified log. Whisker has no log call of its own.
use std::ffi::{CString, c_char, c_int};

#[cfg(target_os = "android")]
#[link(name = "log")]
unsafe extern "C" {
    fn __android_log_write(prio: c_int, tag: *const c_char, text: *const c_char) -> c_int;
}
#[cfg(not(target_os = "android"))]
unsafe extern "C" {
    fn syslog(priority: c_int, format: *const c_char, ...);
}

pub fn marker(name: &str) {
    let line = CString::new(format!("SALDOABENCH {name}")).expect("no NUL");
    #[cfg(target_os = "android")]
    unsafe {
        __android_log_write(4, c"SaldoaBench".as_ptr(), line.as_ptr());
    }
    #[cfg(not(target_os = "android"))]
    unsafe {
        syslog(5, c"%s".as_ptr(), line.as_ptr());
    }
}
