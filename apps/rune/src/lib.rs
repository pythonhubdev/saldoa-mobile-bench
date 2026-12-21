//! Saldoa benchmark app (SPEC2.md) in Rune (github.com/anomalyco/rune), the same screens as
//! apps/nsh-rust and apps/whisker.
mod data;

use std::rc::Rc;
use std::time::Duration;

use data::{FILTERS, Item, Kind, build_items, transactions};
use rune::{
    AnimExt, App, AppSpec, Color, Curve, Cx, Easing, El, Family, ShapeGradient, GrowthSpec, ScrollSnapAlign,
    ScrollSnapAxis, ScrollSnapType, ScrollSpec, Shape, Span, TextEdit, TextStyle, Tx, col, el, memo, rich, row,
    text, text_input,
};

// ───────────────────────────── Tokens ─────────────────────────────

fn c(rgb: u32) -> Color {
    Color::srgb(rgb)
}
#[allow(non_snake_case)]
#[inline]
fn BG() -> Color {
    c(0xF1EFE7)
}
#[allow(non_snake_case)]
#[inline]
fn SURFACE() -> Color {
    c(0xF8F7F1)
}
#[allow(non_snake_case)]
#[inline]
fn SUNKEN() -> Color {
    c(0xE6E3D9)
}
#[allow(non_snake_case)]
#[inline]
fn BORDER() -> Color {
    c(0xD6D2C6)
}
#[allow(non_snake_case)]
#[inline]
fn TEXT() -> Color {
    c(0x0E0D0B)
}
#[allow(non_snake_case)]
#[inline]
fn MUTED() -> Color {
    c(0x55524A)
}
#[allow(non_snake_case)]
#[inline]
fn FAINT() -> Color {
    c(0x8D897D)
}
#[allow(non_snake_case)]
#[inline]
fn BRAND() -> Color {
    c(0x00724F)
}
#[allow(non_snake_case)]
#[inline]
fn BRAND_SOFT() -> Color {
    c(0x7FBFA6)
}
#[allow(non_snake_case)]
#[inline]
fn BRAND_WASH() -> Color {
    c(0xDCEBE3)
}
#[allow(non_snake_case)]
#[inline]
fn WHITE() -> Color {
    c(0xFFFFFF)
}
#[allow(non_snake_case)]
#[inline]
fn GAIN() -> Color {
    c(0x2F8F3A)
}
#[allow(non_snake_case)]
#[inline]
fn GAIN_TEXT() -> Color {
    c(0x26762F)
}
#[allow(non_snake_case)]
#[inline]
fn GAIN_WASH() -> Color {
    c(0xE2EFE0)
}
#[allow(non_snake_case)]
#[inline]
fn LOSS() -> Color {
    c(0xC5392B)
}
#[allow(non_snake_case)]
#[inline]
fn WARN() -> Color {
    c(0xB5872A)
}
#[allow(non_snake_case)]
#[inline]
fn WARN_TEXT() -> Color {
    c(0x77580C)
}
#[allow(non_snake_case)]
#[inline]
fn ATTENTION() -> Color {
    c(0xF6EBD3)
}
#[allow(non_snake_case)]
#[inline]
fn REVIEW_BORDER() -> Color {
    c(0xE7D3A6)
}
#[allow(non_snake_case)]
#[inline]
fn REVIEW_FILL() -> Color {
    c(0xFBF4E4)
}
#[allow(non_snake_case)]
#[inline]
fn PLACEHOLDER_DARK() -> Color {
    c(0xA8A59B)
}
/// BENCH BUILD RULE: the Activity list's own background, so a blank (unpainted) area shows as magenta.
#[allow(non_snake_case)]
#[inline]
fn SENTINEL() -> Color {
    c(0xFF00FF)
}

// ───────────────────────────── Fonts and icons ─────────────────────────────

/// SPEC2 fonts (assets/fonts), bundled into the library and handed to Rune at launch
/// (`AppSpec::fonts`), which replaces Rune's built-in Inter.
static FONTS: [&[u8]; 9] = [
    include_bytes!("../../../assets/fonts/Geist-Regular.ttf"),
    include_bytes!("../../../assets/fonts/Geist-Medium.ttf"),
    include_bytes!("../../../assets/fonts/Geist-SemiBold.ttf"),
    include_bytes!("../../../assets/fonts/GeistMono-Regular.ttf"),
    include_bytes!("../../../assets/fonts/GeistMono-Medium.ttf"),
    include_bytes!("../../../assets/fonts/GeistMono-SemiBold.ttf"),
    include_bytes!("../../../assets/fonts/SourceSerif4Display-Regular.ttf"),
    include_bytes!("../../../assets/fonts/SourceSerif4Display-It.ttf"),
    include_bytes!("../../../assets/fonts/SaldoaIcons.ttf"),
];
const BODY: Family = Family::Named("Geist");
const MONO: Family = Family::Named("Geist Mono");
const SERIF: Family = Family::Named("Source Serif 4 Display");
const ICONS: Family = Family::Named("SaldoaIcons");

const fn style(family: Family, size: f32, lh: f32, weight: f32) -> TextStyle {
    TextStyle::new(size, weight).family(family).lh(lh)
}
fn body(s: impl Into<String>, size: f32, lh: f32, weight: f32, color: Color) -> El {
    text(s.into()).font(style(BODY, size, lh, weight)).color(color)
}
fn num(s: impl Into<String>, size: f32, lh: f32, weight: f32, color: Color) -> El {
    text(s.into()).font(style(MONO, size, lh, weight)).color(color)
}
const DISPLAY: TextStyle = style(SERIF, 32.0, 40.0, 400.0).tracking(-0.5);

// Icons (assets/icons.json): glyphs of SaldoaIcons.ttf.
const EYE: char = '\u{E000}';
const BELL: char = '\u{E001}';
const CHEVRON: char = '\u{E002}';
const SETTINGS: char = '\u{E003}';
const EXPORT: char = '\u{E004}';
const PLUS: char = '\u{E005}';
const SEARCH: char = '\u{E006}';
const TREND_UP: char = '\u{E007}';
const ARROW_RIGHT: char = '\u{E008}';
const SPARKLE: char = '\u{E009}';
const HOME: char = '\u{E00A}';
const ACTIVITY: char = '\u{E00B}';
const COMPANION: char = '\u{E00C}';
const WEALTH: char = '\u{E00D}';
const INSIGHTS_ICON: char = '\u{E00E}';
const LOGO_UPPER: char = '\u{E00F}';
const LOGO_LOWER: char = '\u{E010}';

fn icon(code: char, size: f32, color: Color) -> El {
    text(code.to_string()).font(style(ICONS, size, size, 400.0)).color(color)
}

/// The logo mark: two glyphs drawn on top of each other (upper brand, lower brandSoft).
fn logo_mark(size: f32) -> El {
    el().child(icon(LOGO_UPPER, size, BRAND())).child(icon(LOGO_LOWER, size, BRAND_SOFT()).absolute(0.0, 0.0))
}

fn circle(d: f32) -> El {
    el().size(d, d).radius(d / 2.0).center()
}
fn outlined(e: El) -> El {
    e.fill(SURFACE()).border(1.0, BORDER())
}
fn hrule() -> El {
    el().w_full().h(1.0).fill(BORDER())
}

// ───────────────────────────── Markers ─────────────────────────────

#[cfg(target_os = "android")]
fn log_marker(name: &str) {
    #[link(name = "log")]
    unsafe extern "C" {
        fn __android_log_write(prio: std::ffi::c_int, tag: *const std::ffi::c_char, text: *const std::ffi::c_char)
        -> std::ffi::c_int;
    }
    let line = std::ffi::CString::new(format!("SALDOABENCH {name}")).expect("no NUL");
    // 4 = ANDROID_LOG_INFO.
    unsafe { __android_log_write(4, c"SaldoaBench".as_ptr(), line.as_ptr()) };
}
/// iOS: NSLog (unified logging / os_log, subsystem-less, process `saldoa-rune`; also stderr), the iOS
/// counterpart of the Android logcat line. Read it with `xcrun simctl spawn <udid> log stream` or
/// `idevicesyslog` / Console.app on a device.
#[cfg(target_os = "ios")]
fn log_marker(name: &str) {
    use std::ffi::{c_char, c_void};
    #[link(name = "CoreFoundation", kind = "framework")]
    unsafe extern "C" {
        fn CFStringCreateWithCString(alloc: *const c_void, s: *const c_char, enc: u32) -> *const c_void;
        fn CFRelease(cf: *const c_void);
    }
    #[link(name = "Foundation", kind = "framework")]
    unsafe extern "C" {
        fn NSLog(format: *const c_void, ...);
    }
    let line = std::ffi::CString::new(format!("SALDOABENCH {name}")).expect("no NUL");
    // 0x0800_0100 = kCFStringEncodingUTF8.
    unsafe {
        let fmt = CFStringCreateWithCString(std::ptr::null(), c"%s".as_ptr(), 0x0800_0100);
        NSLog(fmt, line.as_ptr());
        CFRelease(fmt);
    }
}
#[cfg(not(any(target_os = "android", target_os = "ios")))]
fn log_marker(name: &str) {
    eprintln!("SALDOABENCH {name}");
}

// ───────────────────────────── State ─────────────────────────────

struct State {
    /// Welcome's entrance has been asked to play (set on the second frame: nothing animates on frame 1).
    shown: bool,
    started: bool,
    signed_in: bool,
    tab: usize,
    activity_mounted: bool,
    hidden: bool,
    page: usize,
    filter: usize,
    query: TextEdit,
    last_query: String,
    items: Rc<Vec<Item>>,
    /// Bumped whenever `items` is rebuilt: versions the virtual list's keys and heights.
    version: u64,
}

impl Default for State {
    fn default() -> Self {
        Self {
            shown: false,
            started: false,
            signed_in: false,
            tab: 0,
            activity_mounted: false,
            hidden: false,
            page: 0,
            filter: 0,
            query: TextEdit::new(""),
            last_query: String::new(),
            items: Rc::new(Vec::new()),
            version: 0,
        }
    }
}

impl State {
    fn rebuild(&mut self, tx: &mut Tx) {
        self.items = Rc::new(build_items(self.filter, &self.last_query));
        self.version += 1;
        tx.instant();
        tx.scroll_to_instant("activity/list", 0.0, 0.0);
    }
}

/// Starts Welcome's entrance one frame after the first (Rune never animates frame 1).
fn poll(s: &mut State, _: f64, tx: &mut Tx) -> bool {
    if s.shown {
        return false;
    }
    if !s.started {
        s.started = true;
        tx.wake_after(Duration::from_millis(1));
        return false;
    }
    s.shown = true;
    true
}

fn view(s: &State, cx: &mut Cx<State>) -> El {
    let [top, _, bottom, _] = cx.safe_area();
    let root = col().w_full().h_full().fill(BG());
    if !s.signed_in {
        let usable = cx.window_size().1 - top - bottom;
        root.child(welcome(s, top, bottom, usable))
    } else {
        root.child(shell(s, top, bottom))
    }
}

// ───────────────────────────── Welcome ─────────────────────────────

/// Rise in: opacity 0 to 1 and 12 down to 0 over 900 ms, cubic-bezier(.3,.7,.3,1), after `delay` s.
fn rise(e: El, shown: bool, delay: f32) -> El {
    let curve = Curve::tween(0.9, Easing::cubic(0.3, 0.7, 0.3, 1.0)).delay(delay);
    e.opacity(if shown { 1.0 } else { 0.0 })
        .offset(0.0, if shown { 0.0 } else { 12.0 })
        .opacity_motion(curve)
        .offset_motion(curve)
}

fn welcome(s: &State, top: f32, bottom: f32, usable: f32) -> El {
    let stage_h = if usable >= 780.0 { 440.0 } else { (440.0 - (780.0 - usable)).clamp(320.0, 440.0) };
    let lockup = row()
        .items_center()
        .pl(24.0)
        .h(32.0)
        .gap(12.0)
        .child(logo_mark(32.0))
        .child(body("Saldoa", 24.0, 32.0, 500.0, TEXT()).font(style(BODY, 24.0, 32.0, 500.0).tracking(-0.48)));
    let chip = outlined(row().items_center().h(32.0).px(12.0).radius(999.0).gap(8.0))
        .child(el().size(6.0, 6.0).radius(3.0).fill(BRAND()))
        .child(body("Bank · Card · Invest · Loan", 12.0, 16.0, 500.0, MUTED()))
        .absolute(16.0, stage_h - 16.0 - 32.0);
    let stage = el()
        .mx(16.0)
        .h(stage_h)
        .radius(24.0)
        .clip_rounded(24.0)
        .fill(SUNKEN())
        .center()
        .child(logo_mark(160.0))
        .child(rise(chip, s.shown, 0.5));
    let title = rich(
        "Your money,\none clear picture.",
        vec![Span::new(12, 15).italic().color(BRAND())],
    )
    .font(DISPLAY)
    .color(TEXT());
    let copy = col()
        .px(24.0)
        .mt(32.0)
        .child(rise(title, s.shown, 0.0))
        .child(rise(
            body("Bank accounts, cards, investments and loans, together in one view.", 16.0, 24.0, 400.0, MUTED())
                .wrap()
                .mt(8.0),
            s.shown,
            0.1,
        ));
    let create = row()
        .grow(1.4)
        .h(56.0)
        .radius(999.0)
        .fill(BRAND())
        .pl(24.0)
        .pr(8.0)
        .items_center()
        .child(body("Create account", 16.0, 24.0, 500.0, WHITE()).grow(1.0))
        .child(circle(40.0).fill(SURFACE()).child(icon(ARROW_RIGHT, 16.0, BRAND())))
        .key("create")
        .on_press(|_: &mut State| {});
    let login = el()
        .grow(1.0)
        .h(56.0)
        .radius(999.0)
        .border(1.0, BORDER())
        .center()
        .child(body("Log in", 16.0, 24.0, 500.0, TEXT()))
        .key("login")
        .on_press(|s: &mut State, tx: &mut Tx| {
            tx.instant();
            s.signed_in = true;
        });
    let actions = rise(row().px(16.0).gap(8.0).child(create).child(login), s.shown, 0.2);
    col()
        .w_full()
        .h_full()
        .pt(top + 12.0)
        .pb(bottom + 32.0)
        .child(lockup)
        .child(el().h(24.0))
        .child(stage)
        .child(copy)
        .child(el().grow(1.0))
        .child(actions)
}

// ───────────────────────────── Shell ─────────────────────────────

const TABS: [(char, &str); 5] =
    [(HOME, "Home"), (ACTIVITY, "Activity"), (COMPANION, "Companion"), (WEALTH, "Wealth"), (INSIGHTS_ICON, "Insights")];

fn shell(s: &State, top: f32, bottom: f32) -> El {
    let mut body_col = col().w_full().grow(1.0).min_h(0.0).child(
        col().key("home").w_full().grow(1.0).min_h(0.0).hidden(s.tab != 0).child(
            // Fast apps: memo a whole panel; it only changes with the mask toggle and the pager dot.
            memo("home/body", (s.hidden, s.page, top.to_bits()), || home(s, top)),
        ),
    );
    if s.activity_mounted {
        body_col = body_col.child(
            col().key("activity").w_full().grow(1.0).min_h(0.0).hidden(s.tab != 1).child(activity(s, top)),
        );
    }
    let bar = memo("tabbar", (s.tab, bottom.to_bits()), || tab_bar(s, bottom));
    col().w_full().h_full().child(body_col).child(bar)
}

fn tab_bar(s: &State, bottom: f32) -> El {
    let tabs = TABS.iter().enumerate().map(|(i, &(glyph, label))| {
        if i == 2 {
            let orb = circle(56.0)
                .fill(SURFACE())
                .absolute(0.0, -24.0)
                .child(circle(48.0).fill(TEXT()).child(icon(COMPANION, 24.0, BG())));
            col()
                .grow(1.0)
                .items_center()
                .child(el().size(56.0, 24.0).child(orb))
                .child(body(label, 12.0, 16.0, 500.0, FAINT()).mt(4.0))
        } else {
            let on = s.tab == i;
            let tint = if on { BRAND() } else { FAINT() };
            let mut pill = circle(32.0).w(56.0).radius(999.0);
            if on {
                pill = pill.fill(BRAND_WASH());
            }
            col()
                .key(format!("tab/{label}"))
                .grow(1.0)
                .items_center()
                .on_press(move |s: &mut State, tx: &mut Tx| {
                    if i > 1 {
                        return;
                    }
                    tx.instant();
                    s.tab = i;
                    if i == 1 && !s.activity_mounted {
                        s.activity_mounted = true;
                        s.items = Rc::new(build_items(s.filter, &s.last_query));
                        s.version += 1;
                    }
                })
                .child(pill.child(icon(glyph, 24.0, tint)))
                .child(body(label, 12.0, 16.0, 500.0, tint).mt(4.0))
        }
    });
    row()
        .w_full()
        .pt(8.0)
        .px(4.0)
        .pb(bottom.max(8.0))
        .fill(SURFACE())
        .border_sides([1.0, 0.0, 0.0, 0.0], BORDER())
        .children(tabs)
}

// ───────────────────────────── Home ─────────────────────────────

fn mask(v: &str, hidden: bool) -> String {
    if hidden { v.chars().map(|c| if c.is_ascii_digit() { '•' } else { c }).collect() } else { v.to_string() }
}

fn home(s: &State, top: f32) -> El {
    let h = s.hidden;
    let content = col()
        .px(16.0)
        .pt(24.0)
        .gap(16.0)
        .child(attention_bar())
        .child(net_worth(h))
        .child(month(h))
        .child(section_header("What stands out", "All insights"))
        .child(insights(s.page).mt(-8.0))
        .child(section_header("Recent", "See all"))
        .child(
            outlined(col().mt(-8.0).radius(16.0).clip_rounded(16.0))
                .child(tx_row("SW", "Swiggy", "Food and dining · 8:42 pm", &mask("−₹486", h), false))
                .child(hrule())
                .child(tx_row("AC", "Salary", "Acme Labs · 1 Dec", &mask("+₹1,20,000", h), true))
                .child(hrule())
                .child(tx_row("BB", "BigBasket", "Groceries · 7 Dec", &mask("−₹2,318", h), false)),
        )
        .child(companion_entry());
    col().key("home/scroll").w_full().grow(1.0).min_h(0.0).scroll(ScrollSpec { stick_bottom: false }).child(
        col()
            .w_full()
            .pt(top)
            .pb(32.0)
            .child(top_bar(h))
            .child(
                col()
                    .px(16.0)
                    .pt(8.0)
                    .child(num("WEDNESDAY · 9 DECEMBER", 12.0, 16.0, 400.0, FAINT()).font(
                        style(MONO, 12.0, 16.0, 400.0).tracking(0.72),
                    ))
                    .child(
                        rich("Good evening, Aarav.", vec![Span::new(14, 19).italic().color(BRAND())])
                            .font(DISPLAY)
                            .color(TEXT())
                            .mt(4.0),
                    ),
            )
            .child(content),
    )
}

fn top_bar(hidden: bool) -> El {
    let eye = circle(44.0)
        .key("home/eye")
        .on_press(|s: &mut State, tx: &mut Tx| {
            tx.instant();
            s.hidden = !s.hidden;
        })
        .child(icon(EYE, 20.0, if hidden { BRAND() } else { MUTED() }));
    let eye = if hidden { eye.fill(BRAND_WASH()) } else { eye };
    let bell = circle(40.0)
        .ml(4.0)
        .child(icon(BELL, 20.0, MUTED()))
        .child(el().size(12.0, 12.0).radius(6.0).fill(LOSS()).border(2.0, SURFACE()).absolute(21.0, 6.0));
    row()
        .h(56.0)
        .px(16.0)
        .items_center()
        .child(logo_mark(24.0))
        .child(
            body("Saldoa", 20.0, 24.0, 500.0, TEXT())
                .font(style(BODY, 20.0, 24.0, 500.0).tracking(-0.4))
                .ml(8.0)
                .grow(1.0),
        )
        .child(eye)
        .child(bell)
        .child(circle(40.0).fill(TEXT()).ml(8.0).child(body("AM", 14.0, 20.0, 600.0, BG())))
}

fn attention_bar() -> El {
    row()
        .px(16.0)
        .py(12.0)
        .radius(16.0)
        .fill(ATTENTION())
        .items_center()
        .child(circle(28.0).fill(WARN()).child(num("3", 13.0, 16.0, 600.0, WHITE())))
        .child(
            col()
                .grow(1.0)
                .shrink()
                .mx(12.0)
                .child(body("3 things need you", 14.0, 20.0, 600.0, WARN_TEXT()))
                .child(body("HDFC card due in 4 days · 1 bank sync late", 12.0, 16.0, 400.0, WARN_TEXT()).truncate()),
        )
        .child(icon(CHEVRON, 20.0, WARN_TEXT()))
}

fn eyebrow(left: &str, right: &str) -> El {
    row()
        .justify_between()
        .items_center()
        .child(body(left, 14.0, 20.0, 400.0, MUTED()))
        .child(num(right, 12.0, 16.0, 400.0, FAINT()))
}

fn panel() -> El {
    outlined(col().padding(20.0).radius(24.0))
}

const SPARK: [[f32; 2]; 13] = [
    [0., 40.], [30., 37.], [60., 38.], [90., 32.], [120., 33.], [150., 28.], [180., 30.], [210., 24.], [240., 25.],
    [270., 18.], [300., 16.], [330., 12.], [358., 8.],
];

/// Rune's vector drawing (`El::shape_with`): a vertical-gradient area under a 2-wide round-joined line.
/// The element is the panel's content width; the drawing reaches 4 past it on each side.
fn sparkline() -> El {
    el().w_full().h(48.0).mt(12.0).shape_with(|[w, h], _| {
        let width = w + 8.0;
        let sx = width / 358.0;
        let pts: Vec<[f32; 2]> = SPARK.iter().map(|&[x, y]| [x * sx - 4.0, y]).collect();
        let mut area = pts.clone();
        area.push([w + 4.0, h]);
        area.push([-4.0, h]);
        let fill = ShapeGradient::linear([0.0, 0.0], [0.0, h], [(0.0, Color::srgba(0x2F8F3A29)), (1.0, Color::srgba(0x2F8F3A00))]);
        Shape::new().fill_gradient(area, fill).stroke(pts, 2.0, GAIN())
    })
}

fn split(label: &str, value: String) -> El {
    col().grow(1.0).child(body(label, 12.0, 16.0, 400.0, MUTED())).child(num(value, 16.0, 24.0, 400.0, TEXT()).mt(2.0))
}

fn net_worth(h: bool) -> El {
    panel()
        .child(eyebrow("Net worth", "Updated 6:02 pm"))
        .child(
            row()
                .mt(6.0)
                .items_baseline()
                .child(num("₹", 24.0, 28.0, 400.0, FAINT()).mr(2.0))
                .child(num(mask("18,42,300", h), 40.0, 48.0, 500.0, TEXT()).font(
                    style(MONO, 40.0, 48.0, 500.0).tracking(-1.2),
                )),
        )
        .child(
            row()
                .mt(6.0)
                .gap(8.0)
                .items_center()
                .child(
                    row()
                        .h(24.0)
                        .px(8.0)
                        .radius(8.0)
                        .fill(GAIN_WASH())
                        .gap(4.0)
                        .items_center()
                        .child(icon(TREND_UP, 12.0, GAIN_TEXT()))
                        .child(num("+₹62,140 · 3.5%", 12.0, 16.0, 500.0, GAIN_TEXT())),
                )
                .child(body("since 1 Dec", 12.0, 16.0, 400.0, FAINT())),
        )
        .child(sparkline())
        .child(hrule().mt(16.0))
        .child(
            row()
                .mt(14.0)
                .items_end()
                .gap(12.0)
                .child(split("You own", mask("₹24,08,900", h)))
                .child(split("You owe", mask("₹5,66,600", h)))
                .child(
                    row()
                        .items_center()
                        .child(body("Wealth", 14.0, 20.0, 500.0, BRAND()))
                        .child(icon(CHEVRON, 16.0, BRAND())),
                ),
        )
}

fn legend(color: Color, label: &str, value: String) -> El {
    col()
        .grow(1.0)
        .child(
            row()
                .gap(6.0)
                .items_center()
                .child(el().size(8.0, 8.0).radius(2.0).fill(color))
                .child(body(label, 12.0, 16.0, 400.0, MUTED())),
        )
        .child(num(value, 16.0, 24.0, 400.0, TEXT()))
}

fn month(h: bool) -> El {
    panel()
        .child(eyebrow("December so far", "22 days left"))
        .child(body("Left over", 12.0, 16.0, 400.0, MUTED()).mt(10.0))
        .child(
            row()
                .items_baseline()
                .child(num("₹", 20.0, 24.0, 400.0, FAINT()).mr(2.0))
                .child(num(mask("41,550", h), 32.0, 40.0, 500.0, TEXT()).font(style(MONO, 32.0, 40.0, 500.0).tracking(-0.96))),
        )
        .child(
            row()
                .mt(14.0)
                .gap(12.0)
                .child(legend(BRAND(), "Money in", mask("₹1,20,000", h)))
                .child(legend(FAINT(), "Money out", mask("₹78,450", h))),
        )
        .child(hrule().mt(16.0))
        .child(
            row()
                .mt(16.0)
                .justify_between()
                .items_center()
                .child(body("Monthly budget", 14.0, 20.0, 500.0, TEXT()))
                .child(num(mask("₹78,450 of ₹1,05,000", h), 13.0, 16.0, 400.0, MUTED())),
        )
        .child(
            el().w_full()
                .h(8.0)
                .mt(8.0)
                .radius(4.0)
                .fill(SUNKEN())
                .child(el().w_frac(0.75).h(8.0).radius(4.0).fill(WARN())),
        )
        .child(body("Spending a little fast for the 9th", 12.0, 16.0, 400.0, MUTED()).mt(6.0))
}

fn section_header(title: &str, action: &str) -> El {
    row()
        .h(32.0)
        .justify_between()
        .items_center()
        .child(body(title, 18.0, 28.0, 600.0, TEXT()).font(style(BODY, 18.0, 28.0, 600.0).tracking(-0.18)))
        .child(body(action, 14.0, 20.0, 500.0, BRAND()))
}

const INSIGHTS: [(fn() -> Color, &str, &str, &str, &str); 3] = [
    (LOSS, "SPENDING", "Eating out is up 32% this month", "₹14,820 so far against ₹11,230 by this date in November.", "Ask Companion why"),
    (GAIN, "SAVING", "Best savings rate in 6 months", "You kept 34.6% of income in November, up from a 26% average.", "See the figures"),
    (FAINT, "BILLS", "₹6,420 due this week", "HDFC card, BESCOM and Airtel are due before Sunday.", "See what's due"),
];

fn insights(page: usize) -> El {
    let cards = INSIGHTS.iter().map(|&(dot, kind, title, t, link)| {
        outlined(col().w(296.0).h(176.0).padding(16.0).radius(16.0))
            .scroll_snap_align(ScrollSnapAlign::Start)
            .scroll_snap_margin_sides([0.0, 0.0, 0.0, 16.0])
            .child(
                row()
                    .gap(6.0)
                    .items_center()
                    .child(el().size(6.0, 6.0).radius(3.0).fill(dot()))
                    .child(num(kind, 11.0, 16.0, 400.0, FAINT()).font(style(MONO, 11.0, 16.0, 400.0).tracking(0.66))),
            )
            .child(body(title, 16.0, 24.0, 600.0, TEXT()).mt(8.0))
            .child(body(t, 14.0, 20.0, 400.0, MUTED()).wrap().mt(8.0))
            .child(el().grow(1.0))
            .child(row().gap(4.0).items_center().child(body(link, 14.0, 20.0, 500.0, BRAND())).child(icon(CHEVRON, 16.0, BRAND())))
    });
    let pager = row()
        .key("home/insights")
        .mx(-16.0)
        .scroll_x()
        .scroll_snap_type(ScrollSnapType::Mandatory(ScrollSnapAxis::X))
        .on_scroll_offset_state(|s: &mut State, pos, tx: &mut Tx| {
            let p = (pos.offset[0] / 308.0).round().clamp(0.0, 2.0) as usize;
            if p != s.page {
                s.page = p;
            } else {
                tx.live_only();
            }
        })
        .child(row().items_start().px(16.0).gap(12.0).children(cards));
    let dots = row().justify_center().gap(6.0).mt(4.0).children((0..3usize).map(|i| {
        el().w(if page == i { 18.0 } else { 6.0 }).h(6.0).radius(3.0).fill(if page == i { TEXT() } else { BORDER() })
    }));
    col().child(pager).child(dots)
}

fn companion_entry() -> El {
    col()
        .padding(16.0)
        .radius(24.0)
        .fill(TEXT())
        .child(
            row()
                .gap(8.0)
                .items_center()
                .child(circle(28.0).fill(BRAND()).child(icon(SPARKLE, 14.0, WHITE())))
                .child(body("Ask Companion", 14.0, 20.0, 600.0, BG())),
        )
        .child(
            row()
                .mt(12.0)
                .h(44.0)
                .px(16.0)
                .radius(22.0)
                .fill(Color::srgba(0xFFFFFF14))
                .border(1.0, Color::srgba(0xFFFFFF24))
                .items_center()
                .child(body("Ask anything about your money…", 14.0, 20.0, 400.0, PLACEHOLDER_DARK())),
        )
        .child(row().mt(10.0).gap(8.0).clip_rounded(0.0).children(
            ["Why is eating out up this month?", "What's due this week?"].map(|q| {
                row()
                    .h(32.0)
                    .px(12.0)
                    .radius(999.0)
                    .fill(Color::srgba(0xFFFFFF1A))
                    .items_center()
                    .child(body(q, 13.0, 16.0, 400.0, BG()))
            }),
        ))
}

// ───────────────────────────── Transaction row ─────────────────────────────

/// Design `ListRow`, 64 tall: padding 8 16, gap 12.
fn tx_row(initials: &str, title: &str, meta: &str, amount: &str, income: bool) -> El {
    row()
        .w_full()
        .h(64.0)
        .px(16.0)
        .items_center()
        .child(circle(40.0).radius(12.0).fill(SUNKEN()).child(body(initials, 14.0, 20.0, 600.0, MUTED())))
        .child(
            col()
                .grow(1.0)
                .shrink()
                .mx(12.0)
                .child(body(title, 16.0, 24.0, 500.0, TEXT()).truncate())
                .child(body(meta, 14.0, 20.0, 400.0, MUTED()).truncate()),
        )
        .child(num(amount, 16.0, 24.0, 500.0, if income { GAIN_TEXT() } else { TEXT() }))
}

// ───────────────────────────── Activity ─────────────────────────────

fn cell(label: &str, value: &str, color: Color) -> El {
    col().child(body(label, 12.0, 16.0, 400.0, MUTED())).child(num(value, 14.0, 20.0, 500.0, color).mt(2.0))
}

/// One list item. Every item paints its full width opaque (BENCH BUILD RULE): the bg colour
/// around a card, the card's own colour inside it, so a fully drawn list shows no magenta.
fn item_view(item: &Item) -> El {
    let full = || el().w_full().fill(BG());
    match &item.kind {
        Kind::Summary => full().h(62.0).px(16.0).child(
            row()
                .w_full()
                .h(62.0)
                .px(16.0)
                .py(12.0)
                .radius(16.0)
                .fill(SUNKEN())
                .justify_between()
                .child(cell("December", "142 payments", TEXT()))
                .child(cell("In", "₹1,20,000", GAIN_TEXT()))
                .child(cell("Out", "₹78,450", TEXT())),
        ),
        Kind::Header { title, total, review } => full().h(52.0).child(
            row()
                .w_full()
                .h(52.0)
                .pt(24.0)
                .px(20.0)
                .pb(8.0)
                .justify_between()
                .items_baseline()
                .child(body(title.as_str(), 14.0, 20.0, 600.0, if *review { WARN_TEXT() } else { TEXT() }))
                .child(num(total.as_str(), 12.0, 16.0, 400.0, FAINT())),
        ),
        Kind::Row { id, first, last, review } => {
            let t = &transactions()[*id];
            let (fill, edge) = if *review { (REVIEW_FILL(), REVIEW_BORDER()) } else { (SURFACE(), BORDER()) };
            let r = 16.0;
            let h = if *last { 66.0 } else { 65.0 };
            let card = col()
                .w_full()
                .h(h)
                .pt(1.0)
                .fill(fill)
                .border_sides([1.0, 1.0, if *last { 1.0 } else { 0.0 }, 1.0], edge)
                .corners([if *first { r } else { 0.0 }, if *first { r } else { 0.0 }, if *last { r } else { 0.0 }, if *last { r } else { 0.0 }])
                .child(tx_row(&t.initials, t.merchant, &t.meta, &t.amount, t.income));
            full().h(h).px(16.0).child(card)
        }
        Kind::Footer => full().h(32.0),
    }
}

fn activity(s: &State, top: f32) -> El {
    let title = row()
        .px(16.0)
        .pt(8.0)
        .gap(8.0)
        .items_center()
        .child(text("Activity").font(DISPLAY).color(TEXT()).grow(1.0))
        .child(outlined(circle(40.0)).child(icon(SETTINGS, 20.0, TEXT())))
        .child(outlined(circle(40.0)).child(icon(EXPORT, 20.0, TEXT())))
        .child(circle(40.0).fill(TEXT()).child(icon(PLUS, 20.0, BG())));
    let field = text_input(&s.query, style(BODY, 14.0, 20.0, 400.0))
        .key("activity/search")
        .single_line()
        .placeholder("Search merchants, notes or amounts", FAINT())
        .color(TEXT())
        .grow(1.0)
        .shrink()
        .on_edit(|s: &mut State| &mut s.query)
        .on_input_change(|s: &mut State, tx: &mut Tx| {
            let q = s.query.text.as_str();
            if q != s.last_query {
                s.last_query = q.to_string();
                s.rebuild(tx);
            }
        });
    let search = outlined(row().mx(16.0).mt(16.0).h(48.0).px(16.0).radius(999.0).gap(12.0).items_center())
        .child(icon(SEARCH, 20.0, FAINT()))
        .child(field);
    let chips = row().px(16.0).pt(12.0).pb(16.0).gap(8.0).children(FILTERS.iter().enumerate().map(|(i, &label)| {
        let on = s.filter == i;
        let mut chip = row()
            .key(format!("activity/filter/{i}"))
            .h(32.0)
            .px(12.0)
            .radius(999.0)
            .items_center()
            .fill(if on { TEXT() } else { SURFACE() })
            .border(1.0, if on { TEXT() } else { BORDER() })
            .on_press(move |s: &mut State, tx: &mut Tx| {
                if s.filter != i {
                    s.filter = i;
                    s.rebuild(tx);
                }
            });
        if i == 3 && !on {
            chip = chip.child(el().size(6.0, 6.0).radius(3.0).fill(BRAND()).mr(8.0));
        }
        chip.child(body(label, 12.0, 16.0, 500.0, if on { BG() } else { MUTED() }))
    }));
    let n = s.items.len();
    let list = col()
        .key("activity/list")
        .w_full()
        .grow(1.0)
        .min_h(0.0)
        .fill(SENTINEL())
        .scroll(ScrollSpec { stick_bottom: false })
        .child(
            col()
                .key("activity/rows")
                .w_full()
                .growth(GrowthSpec::default())
                .virtual_rows(
                    n,
                    65.0,
                    |s: &State, i| s.items[i].key.as_str().into(),
                    |s: &State, i| {
                        let item = &s.items[i];
                        let version = match item.kind {
                            Kind::Row { first, last, .. } => (first, last),
                            _ => (false, false),
                        };
                        memo(item.key.as_str(), version, || item_view(item))
                    },
                )
                .virtual_rows_version(s.version)
                .virtual_row_heights(|s: &State, i| s.items[i].height())
                .virtual_row_heights_version(s.version),
        );
    col().w_full().grow(1.0).min_h(0.0).pt(top).child(title).child(search).child(chips).child(list)
}

// ───────────────────────────── Entry ─────────────────────────────

pub fn start() {
    let mut spec = AppSpec::new("Saldoa", (393.0, 852.0), State::default, view);
    spec.fonts = &FONTS;
    spec.families = ("Geist", "Geist Mono");
    #[cfg(not(target_os = "ios"))]
    {
        spec.poll = Some(poll);
        let (mut welcome, mut home, mut activity) = (false, false, false);
        App::new(spec)
            .on_frame_drawn(move |rt| {
                let s = &rt.state;
                if !welcome && !s.signed_in {
                    welcome = true;
                    log_marker("welcome_ready");
                }
                if !home && s.signed_in && s.tab == 0 {
                    home = true;
                    log_marker("home_ready");
                }
                if !activity && s.signed_in && s.tab == 1 && s.activity_mounted {
                    activity = true;
                    log_marker("activity_ready");
                }
            })
            .run();
    }
    #[cfg(target_os = "ios")]
    {
        spec.poll = Some(ios_markers::poll);
        App::new(spec).on_frame_stage(ios_markers::on_stage).run();
    }
}

/// iOS markers. Rune's UIKit shell does not call `App::on_frame_drawn` at this rev (only the desktop, web
/// and Android hosts do), and its frame path reports only the `Acquire` and `Runtime` stages
/// (`App::on_frame_stage`), not `Submit`/`Present`. So: `poll` runs inside each frame's runtime step, after
/// queued input and before commit/layout/paint, and notes which screen that frame commits; at the end of that
/// frame's `Runtime` stage the marker is queued on the main dispatch queue. The frame runs synchronously
/// inside the `CADisplayLink` callback (runtime step, drawable acquire, encode, submit, `presentDrawable`), and
/// the main queue is drained only after that callback returns, so the line is written right after the frame
/// that shows the screen has been handed to present: the same point as Android's `on_frame_drawn`.
/// Each marker once.
#[cfg(target_os = "ios")]
mod ios_markers {
    use super::{log_marker, State};
    use rune::{FrameStage, FrameStageEvent, StageBoundary, Tx};
    use std::cell::Cell;

    const NAMES: [&str; 3] = ["welcome_ready", "home_ready", "activity_ready"];
    thread_local! {
        static PENDING: Cell<u8> = const { Cell::new(0) };
        static DONE: Cell<u8> = const { Cell::new(0) };
    }

    #[link(name = "System", kind = "dylib")]
    unsafe extern "C" {
        static _dispatch_main_q: u8;
        fn dispatch_async_f(queue: *const u8, context: *mut std::ffi::c_void, work: extern "C" fn(*mut std::ffi::c_void));
    }
    extern "C" fn log_after_frame(context: *mut std::ffi::c_void) {
        let bits = context as usize as u8;
        for (i, name) in NAMES.iter().enumerate() {
            if bits & (1 << i) != 0 {
                log_marker(name);
            }
        }
    }

    pub(super) fn poll(s: &mut State, dt: f64, tx: &mut Tx) -> bool {
        let bit = if !s.signed_in {
            1
        } else if s.tab == 0 {
            2
        } else if s.tab == 1 && s.activity_mounted {
            4
        } else {
            0
        };
        if bit != 0 && DONE.get() & bit == 0 {
            PENDING.set(PENDING.get() | bit);
        }
        super::poll(s, dt, tx)
    }

    pub(super) fn on_stage(e: &FrameStageEvent) {
        if e.stage() != FrameStage::Runtime || e.boundary() != StageBoundary::End {
            return;
        }
        let pending = PENDING.replace(0) & !DONE.get();
        if pending == 0 {
            return;
        }
        DONE.set(DONE.get() | pending);
        // SAFETY: the main queue outlives the process; the context is a plain bit set, not a pointer.
        unsafe { dispatch_async_f(&raw const _dispatch_main_q, pending as usize as *mut _, log_after_frame) };
    }
}

rune::android_main!(start);
