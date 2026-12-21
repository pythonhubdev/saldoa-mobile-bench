//! Saldoa benchmark app (SPEC2.md) in NSH, written in Rust: the same screens as apps/nsh/App.tsx.
mod data;

use std::rc::Rc;
use std::sync::OnceLock;

use data::{FILTERS, Item, build_items, transactions};
use nsh_core::prelude::*;

// Tokens
const BG: u32 = 0xF1EFE7;
const SURFACE: u32 = 0xF8F7F1;
const SUNKEN: u32 = 0xE6E3D9;
const BORDER: u32 = 0xD6D2C6;
const TEXT: u32 = 0x0E0D0B;
const MUTED: u32 = 0x55524A;
const FAINT: u32 = 0x8D897D;
const BRAND: u32 = 0x00724F;
const BRAND_SOFT: u32 = 0x7FBFA6;
const BRAND_WASH: u32 = 0xDCEBE3;
const GAIN: u32 = 0x2F8F3A;
const GAIN_TEXT: u32 = 0x26762F;
const GAIN_WASH: u32 = 0xE2EFE0;
const LOSS: u32 = 0xC5392B;
const WARN: u32 = 0xB5872A;
const WARN_TEXT: u32 = 0x77580C;
const ATTENTION: u32 = 0xF6EBD3;
const REVIEW_BORDER: u32 = 0xE7D3A6;
const REVIEW_FILL: u32 = 0xFBF4E4;
const WHITE: u32 = 0xFFFFFF;

#[native_module("saldoa/native")]
fn native(registry: &mut Registry) {
    registry.register::<App>();
}

// ───────────────────────────── Fonts ─────────────────────────────

const FONT_FILES: [&[u8]; 9] = [
    include_bytes!("../fonts/Geist-Regular.ttf"),
    include_bytes!("../fonts/Geist-Medium.ttf"),
    include_bytes!("../fonts/Geist-SemiBold.ttf"),
    include_bytes!("../fonts/GeistMono-Regular.ttf"),
    include_bytes!("../fonts/GeistMono-Medium.ttf"),
    include_bytes!("../fonts/GeistMono-SemiBold.ttf"),
    include_bytes!("../fonts/SourceSerif4Display-Regular.ttf"),
    include_bytes!("../fonts/SourceSerif4Display-It.ttf"),
    include_bytes!("../fonts/SaldoaIcons.ttf"),
];

struct Families {
    body: String,
    mono: String,
    serif: String,
    icons: String,
}

/// The family names the bundled fonts register under (read from their name tables).
fn families() -> &'static Families {
    static F: OnceLock<Families> = OnceLock::new();
    F.get_or_init(|| {
        let name = |i: usize| nsh_core::font_family(FONT_FILES[i]).unwrap_or_default();
        Families { body: name(0), mono: name(3), serif: name(6), icons: name(8) }
    })
}

fn register_fonts() {
    for data in FONT_FILES {
        drop(register_font(data.to_vec()));
    }
}

// ───────────────────────────── Helpers ─────────────────────────────

fn weight(w: u16) -> FontWeight {
    match w {
        600 => FontWeight::SEMIBOLD,
        500 => FontWeight::MEDIUM,
        _ => FontWeight::NORMAL,
    }
}

fn styled(t: Text, family: &str, w: u16, size: f32, lh: f32, color: u32) -> Text {
    t.font_family(family.to_string()).font_weight(weight(w)).text_size(px(size)).line_height(px(lh)).text_color(rgb(color))
}
fn body(s: impl IntoReactive<SharedString>, w: u16, size: f32, lh: f32, color: u32) -> Text {
    styled(text(s), &families().body, w, size, lh, color)
}
fn num(s: impl IntoReactive<SharedString>, w: u16, size: f32, lh: f32, color: u32) -> Text {
    num_t(text(s), w, size, lh, color)
}
fn num_t(t: Text, w: u16, size: f32, lh: f32, color: u32) -> Text {
    styled(t, &families().mono, w, size, lh, color)
}
fn display(s: &'static str, color: u32, italic: bool) -> Text {
    let t = styled(text(s), &families().serif, 400, 32.0, 40.0, color).letter_spacing(px(-0.5));
    if italic { t.italic() } else { t }
}

fn row() -> View {
    view().flex_row().items_center()
}
fn between() -> View {
    row().justify_between()
}
fn circle(d: f32) -> View {
    view().w(px(d)).h(px(d)).rounded(px(d / 2.0)).items_center().justify_center()
}
fn outlined(v: View) -> View {
    v.bg(rgb(SURFACE)).border(px(1.0)).border_color(rgb(BORDER))
}
fn rule() -> View {
    view().h(px(1.0)).bg(rgb(BORDER))
}

/// Icons (assets/icons.json): glyphs of SaldoaIcons.ttf.
fn icon(code: char, size: f32, color: u32) -> Text {
    text(code.to_string()).font_family(families().icons.clone()).text_size(px(size)).line_height(px(size)).text_color(rgb(color))
}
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

fn logo_mark(size: f32) -> View {
    view()
        .child(icon(LOGO_UPPER, size, BRAND))
        .child(view().absolute().top(px(0.0)).left(px(0.0)).child(icon(LOGO_LOWER, size, BRAND_SOFT)))
}

/// One marker line: logcat through NSH's logger on Android; syslog elsewhere, because on iOS `log` output does not
/// reach the unified log in a release build.
fn log_marker(name: &str) {
    #[cfg(any(target_os = "android", target_arch = "wasm32"))]
    log::info!("SALDOABENCH {name}");
    #[cfg(not(any(target_os = "android", target_arch = "wasm32")))]
    {
        unsafe extern "C" {
            fn syslog(priority: std::ffi::c_int, format: *const std::ffi::c_char, ...);
        }
        let line = std::ffi::CString::new(format!("SALDOABENCH {name}")).expect("no NUL");
        unsafe { syslog(5, c"%s".as_ptr(), line.as_ptr()) };
    }
}

/// Logs a marker once the elements made in this pass exist.
fn mark(name: &'static str) {
    let done = std::cell::Cell::new(false);
    effect(move || {
        if !done.replace(true) {
            log_marker(name);
        }
    });
}

// ───────────────────────────── App ─────────────────────────────

#[component]
pub fn App() -> impl IntoElement {
    register_fonts();
    let signed_in = signal(false);
    view()
        .flex_1()
        .bg(rgb(BG))
        .child(when(move || !signed_in.get(), move || welcome(signed_in)).otherwise(shell))
}

// ───────────────────────────── Welcome ─────────────────────────────

/// Rise in: opacity 0 to 1 and 12 down to 0 over 900 ms, cubic-bezier(.3,.7,.3,1), after `delay` ms.
fn rise(v: View, shown: Signal<bool>, delay: f32) -> View {
    v.opacity(move || if shown.get() { 1.0_f32 } else { 0.0 })
        .translate_y(move || px(if shown.get() { 0.0 } else { 12.0 }))
        .transition()
        .duration(900.0)
        .delay(delay)
        .ease_bezier(0.3, 0.7, 0.3, 1.0)
}

fn welcome(signed_in: Signal<bool>) -> impl IntoElement {
    mark("welcome_ready");
    let shown = signal(false);
    request_animation_frame(move |_| shown.set(true));
    let top = move || safe_area().top.0;
    let stage = move || {
        let usable: f32 = window().height.0 - safe_area().top.0 - safe_area().bottom.0;
        if usable >= 780.0 { 440.0 } else { (440.0 - (780.0 - usable)).clamp(320.0, 440.0) }
    };
    view()
        .flex_1()
        .child(
            row()
                .absolute()
                .top(move || px(top() + 12.0))
                .left(px(24.0))
                .child(logo_mark(32.0))
                .child(body("Saldoa", 500, 24.0, 32.0, TEXT).letter_spacing(px(-0.48)).ml(px(12.0))),
        )
        .child(
            view()
                .absolute()
                .left(px(16.0))
                .right(px(16.0))
                .top(move || px(top() + 68.0))
                .h(move || px(stage()))
                .rounded(px(24.0))
                .overflow_hidden()
                .bg(rgb(SUNKEN))
                .child(
                    view()
                        .absolute()
                        .top(px(0.0))
                        .left(px(0.0))
                        .right(px(0.0))
                        .bottom(px(0.0))
                        .items_center()
                        .justify_center()
                        .child(logo_mark(160.0)),
                )
                .child(rise(
                    outlined(row().absolute().left(px(16.0)).bottom(px(16.0)).h(px(32.0)).px(px(12.0)).rounded(px(999.0)))
                        .child(view().w(px(6.0)).h(px(6.0)).rounded(px(3.0)).bg(rgb(BRAND)).mr(px(8.0)))
                        .child(body("Bank · Card · Invest · Loan", 500, 12.0, 16.0, MUTED)),
                    shown,
                    500.0,
                )),
        )
        .child(
            view()
                .absolute()
                .top(move || px(top() + 68.0 + stage() + 32.0))
                .left(px(24.0))
                .right(px(24.0))
                .child(rise(
                    view()
                        .child(display("Your money,", TEXT, false))
                        .child(row().child(display("one", BRAND, true)).child(display(" clear picture.", TEXT, false))),
                    shown,
                    0.0,
                ))
                .child(rise(
                    view().mt(px(8.0)).child(body(
                        "Bank accounts, cards, investments and loans, together in one view.",
                        400,
                        16.0,
                        24.0,
                        MUTED,
                    )),
                    shown,
                    100.0,
                )),
        )
        .child(rise(
            view()
                .absolute()
                .left(px(16.0))
                .right(px(16.0))
                .bottom(move || px(safe_area().bottom.0 + 32.0))
                .flex_row()
                .gap(px(8.0))
                .child(
                    row()
                        .flex_1()
                        .flex_grow(1.4)
                        .h(px(56.0))
                        .rounded(px(999.0))
                        .bg(rgb(BRAND))
                        .pl(px(24.0))
                        .pr(px(8.0))
                        .child(body("Create account", 500, 16.0, 24.0, WHITE).flex_1())
                        .child(circle(40.0).bg(rgb(SURFACE)).child(icon(ARROW_RIGHT, 16.0, BRAND))),
                )
                .child(
                    view()
                        .flex_1()
                        .h(px(56.0))
                        .rounded(px(999.0))
                        .border(px(1.0))
                        .border_color(rgb(BORDER))
                        .items_center()
                        .justify_center()
                        .on_press(move || signed_in.set(true))
                        .child(body("Log in", 500, 16.0, 24.0, TEXT)),
                ),
            shown,
            200.0,
        ))
}

// ───────────────────────────── Shell ─────────────────────────────

const TABS: [(char, &str); 5] =
    [(HOME, "Home"), (ACTIVITY, "Activity"), (COMPANION, "Companion"), (WEALTH, "Wealth"), (INSIGHTS_ICON, "Insights")];

fn shell() -> impl IntoElement {
    let tab = signal(0_usize);
    let visited = signal(false);
    let hidden = signal(false);
    view()
        .flex_1()
        .child(view().flex_1().style_when(move || tab.get() != 0, |s| s.hidden()).child(home(hidden)))
        .child(when(visited, move || {
            view().flex_1().style_when(move || tab.get() != 1, |s| s.hidden()).child(activity())
        }))
        .child(
            view()
                .flex_row()
                .pt(px(8.0))
                .px(px(4.0))
                .pb(move || px(safe_area().bottom.0.max(8.0)))
                .bg(rgb(SURFACE))
                .border_t(px(1.0))
                .border_t_color(rgb(BORDER))
                .children(TABS.into_iter().enumerate().map(move |(i, (glyph, label))| {
                    if i == 2 {
                        view()
                            .flex_1()
                            .items_center()
                            .child(
                                view().w(px(56.0)).h(px(24.0)).child(
                                    circle(56.0).bg(rgb(SURFACE)).absolute().top(px(-24.0)).child(
                                        circle(48.0)
                                            .bg(rgb(TEXT))
                                            .shadow([BoxShadow {
                                                offset_x: px(0.0),
                                                offset_y: px(6.0),
                                                blur: px(16.0),
                                                spread: px(0.0),
                                                color: rgba(0x0E0D0B2E).into(),
                                                inset: false,
                                            }])
                                            .child(icon(COMPANION, 24.0, BG)),
                                    ),
                                ),
                            )
                            .child(body(label, 500, 12.0, 16.0, FAINT).mt(px(4.0)))
                    } else {
                        let on = move || tab.get() == i;
                        view()
                            .flex_1()
                            .items_center()
                            .on_press(move || {
                                if i > 1 {
                                    return;
                                }
                                tab.set(i);
                                if i == 1 {
                                    visited.set(true);
                                }
                            })
                            .child(
                                view()
                                    .w(px(56.0))
                                    .h(px(32.0))
                                    .rounded(px(999.0))
                                    .items_center()
                                    .justify_center()
                                    .bg(move || if on() { rgb(BRAND_WASH) } else { rgba(0) })
                                    .child(icon(glyph, 24.0, FAINT).text_color(move || rgb(if on() { BRAND } else { FAINT }))),
                            )
                            .child(body(label, 500, 12.0, 16.0, FAINT).mt(px(4.0)).text_color(move || rgb(if on() { BRAND } else { FAINT })))
                    }
                })),
        )
}

// ───────────────────────────── Home ─────────────────────────────

fn mask(v: &str, hidden: bool) -> String {
    if hidden { v.chars().map(|c| if c.is_ascii_digit() { '•' } else { c }).collect() } else { v.to_string() }
}

fn amount(value: &'static str, t: fn(Text) -> Text, hidden: Signal<bool>) -> Text {
    t(text(move || mask(value, hidden.get()))).number_of_lines(1_u32)
}

fn home(hidden: Signal<bool>) -> impl IntoElement {
    mark("home_ready");
    scroll().flex_1().child(
        view()
            .pt(move || px(safe_area().top.0))
            .pb(px(32.0))
            .child(top_bar(hidden))
            .child(
                view()
                    .px(px(16.0))
                    .pt(px(8.0))
                    .child(num("WEDNESDAY · 9 DECEMBER", 400, 12.0, 16.0, FAINT).letter_spacing(px(0.72)))
                    .child(
                        row()
                            .mt(px(4.0))
                            .child(display("Good evening, ", TEXT, false))
                            .child(display("Aarav", BRAND, true))
                            .child(display(".", TEXT, false)),
                    ),
            )
            .child(
                view()
                    .px(px(16.0))
                    .pt(px(24.0))
                    .gap(px(16.0))
                    .child(attention_bar())
                    .child(net_worth(hidden))
                    .child(month(hidden))
                    .child(section_header("What stands out", "All insights"))
                    .child(view().mt(px(-8.0)).child(insights()))
                    .child(section_header("Recent", "See all"))
                    .child(
                        outlined(view().mt(px(-8.0)).rounded(px(16.0)).overflow_hidden())
                            .child(tx_row("SW", "Swiggy", "Food and dining · 8:42 pm", "−₹486", false, Some(hidden), SURFACE))
                            .child(rule())
                            .child(tx_row("AC", "Salary", "Acme Labs · 1 Dec", "+₹1,20,000", true, Some(hidden), SURFACE))
                            .child(rule())
                            .child(tx_row("BB", "BigBasket", "Groceries · 7 Dec", "−₹2,318", false, Some(hidden), SURFACE)),
                    )
                    .child(companion_entry()),
            ),
    )
}

fn top_bar(hidden: Signal<bool>) -> View {
    row()
        .h(px(56.0))
        .px(px(16.0))
        .child(logo_mark(24.0))
        .child(body("Saldoa", 500, 20.0, 24.0, TEXT).letter_spacing(px(-0.4)).ml(px(8.0)).flex_1())
        .child(
            circle(44.0)
                .bg(move || if hidden.get() { rgb(BRAND_WASH) } else { rgba(0) })
                .on_press(move || hidden.set(!hidden.get_untracked()))
                .child(icon(EYE, 20.0, MUTED).text_color(move || rgb(if hidden.get() { BRAND } else { MUTED }))),
        )
        .child(
            circle(40.0).ml(px(4.0)).child(icon(BELL, 20.0, MUTED)).child(
                view()
                    .absolute()
                    .top(px(6.0))
                    .right(px(7.0))
                    .w(px(12.0))
                    .h(px(12.0))
                    .rounded(px(6.0))
                    .bg(rgb(LOSS))
                    .border(px(2.0))
                    .border_color(rgb(SURFACE)),
            ),
        )
        .child(circle(40.0).bg(rgb(TEXT)).ml(px(8.0)).child(body("AM", 600, 14.0, 20.0, BG)))
}

fn attention_bar() -> View {
    row()
        .px(px(16.0))
        .py(px(12.0))
        .rounded(px(16.0))
        .bg(rgb(ATTENTION))
        .child(circle(28.0).bg(rgb(WARN)).child(num("3", 600, 13.0, 16.0, WHITE)))
        .child(
            view()
                .flex_1()
                .mx(px(12.0))
                .child(body("3 things need you", 600, 14.0, 20.0, WARN_TEXT))
                .child(body("HDFC card due in 4 days · 1 bank sync late", 400, 12.0, 16.0, WARN_TEXT).number_of_lines(1_u32)),
        )
        .child(icon(CHEVRON, 20.0, WARN_TEXT))
}

fn eyebrow(left: &'static str, right: &'static str) -> View {
    between().child(body(left, 400, 14.0, 20.0, MUTED)).child(num(right, 400, 12.0, 16.0, FAINT))
}

fn big_amount(value: &'static str, symbol: Text, style: fn(Text) -> Text, hidden: Signal<bool>) -> View {
    view().flex_row().items_baseline().child(symbol.mr(px(2.0))).child(amount(value, style, hidden))
}

const SPARK: [(f32, f32); 13] = [(0., 40.), (30., 37.), (60., 38.), (90., 32.), (120., 33.), (150., 28.), (180., 30.), (210., 24.), (240., 25.), (270., 18.), (300., 16.), (330., 12.), (358., 8.)];

/// Sparkline on a canvas, as apps/nsh/App.tsx draws it: a gradient area under a 2 pt line. The canvas stretches to the
/// card's inner width plus 4 on each side; its width comes from `on_layout`, as nsh-core's `canvas` doc suggests.
fn sparkline() -> impl IntoElement {
    let width = signal(0.0_f32);
    canvas(move || {
        let w = width.get();
        let (sx, sy) = (w / 358.0, 1.0);
        let trace = |p: Painter| {
            SPARK.iter().enumerate().fold(p.begin_path(), |p, (i, &(x, y))| if i == 0 { p.move_to(x * sx, y * sy) } else { p.line_to(x * sx, y * sy) })
        };
        let g = nsh_core::canvas::CanvasGradient::linear(point(px(0.0), px(0.0)), point(px(0.0), px(48.0)))
            .add_color_stop(Percentage(0.0), rgba(0x2F8F3A29))
            .add_color_stop(Percentage(1.0), rgba(0x2F8F3A00));
        let p = trace(Painter::new()).line_to(w, 48.0).line_to(0.0, 48.0).close_path().fill_style(g).fill();
        trace(p).stroke_color(rgb(GAIN)).line_width(2.0).line_join(nsh_core::canvas::LineJoin::Round).stroke()
    })
    .on_layout(move |b: &Bounds<Points>| width.set(b.size.width.0))
    .h(px(48.0))
    .mt(px(12.0))
    .mx(px(-4.0))
}

fn net_worth(hidden: Signal<bool>) -> View {
    outlined(view().p(px(20.0)).rounded(px(24.0)))
        .child(eyebrow("Net worth", "Updated 6:02 pm"))
        .child(view().mt(px(6.0)).child(big_amount(
            "18,42,300",
            num("₹", 400, 24.0, 28.0, FAINT),
            |t| num_t(t, 500, 40.0, 48.0, TEXT).letter_spacing(px(-1.2)),
            hidden,
        )))
        .child(
            row()
                .mt(px(6.0))
                .gap(px(8.0))
                .child(
                    row()
                        .h(px(24.0))
                        .px(px(8.0))
                        .rounded(px(8.0))
                        .bg(rgb(GAIN_WASH))
                        .gap(px(4.0))
                        .child(icon(TREND_UP, 12.0, GAIN_TEXT))
                        .child(num("+₹62,140 · 3.5%", 500, 12.0, 16.0, GAIN_TEXT)),
                )
                .child(body("since 1 Dec", 400, 12.0, 16.0, FAINT)),
        )
        .child(sparkline())
        .child(rule().mt(px(16.0)))
        .child(
            row()
                .mt(px(14.0))
                .items_end()
                .gap(px(12.0))
                .child(split("You own", "₹24,08,900", hidden))
                .child(split("You owe", "₹5,66,600", hidden))
                .child(row().child(body("Wealth", 500, 14.0, 20.0, BRAND)).child(icon(CHEVRON, 16.0, BRAND))),
        )
}

fn split(label: &'static str, value: &'static str, hidden: Signal<bool>) -> View {
    view()
        .flex_1()
        .child(body(label, 400, 12.0, 16.0, MUTED))
        .child(view().mt(px(2.0)).child(amount(value, |t| num_t(t, 400, 16.0, 24.0, TEXT), hidden)))
}

fn month(hidden: Signal<bool>) -> View {
    outlined(view().p(px(20.0)).rounded(px(24.0)))
        .child(eyebrow("December so far", "22 days left"))
        .child(body("Left over", 400, 12.0, 16.0, MUTED).mt(px(10.0)))
        .child(big_amount(
            "41,550",
            num("₹", 400, 20.0, 24.0, FAINT),
            |t| num_t(t, 500, 32.0, 40.0, TEXT).letter_spacing(px(-0.96)),
            hidden,
        ))
        .child(
            row()
                .mt(px(14.0))
                .gap(px(12.0))
                .child(legend(BRAND, "Money in", "₹1,20,000", hidden))
                .child(legend(FAINT, "Money out", "₹78,450", hidden)),
        )
        .child(rule().mt(px(16.0)))
        .child(
            between()
                .mt(px(16.0))
                .child(body("Monthly budget", 500, 14.0, 20.0, TEXT))
                .child(amount("₹78,450 of ₹1,05,000", |t| num_t(t, 400, 13.0, 16.0, MUTED), hidden)),
        )
        .child(
            view()
                .h(px(8.0))
                .mt(px(8.0))
                .rounded(px(4.0))
                .bg(rgb(SUNKEN))
                .overflow_hidden()
                .child(view().w(relative(0.75)).h(px(8.0)).rounded(px(4.0)).bg(rgb(WARN))),
        )
        .child(body("Spending a little fast for the 9th", 400, 12.0, 16.0, MUTED).mt(px(6.0)))
}

fn legend(color: u32, label: &'static str, value: &'static str, hidden: Signal<bool>) -> View {
    view()
        .flex_1()
        .child(
            row()
                .gap(px(6.0))
                .child(view().w(px(8.0)).h(px(8.0)).rounded(px(2.0)).bg(rgb(color)))
                .child(body(label, 400, 12.0, 16.0, MUTED)),
        )
        .child(amount(value, |t| num_t(t, 400, 16.0, 24.0, TEXT), hidden))
}

fn section_header(title: &'static str, action: &'static str) -> View {
    between()
        .h(px(32.0))
        .child(body(title, 600, 18.0, 28.0, TEXT).letter_spacing(px(-0.18)))
        .child(body(action, 500, 14.0, 20.0, BRAND))
}

const INSIGHTS: [(u32, &str, &str, &str, &str); 3] = [
    (LOSS, "SPENDING", "Eating out is up 32% this month", "₹14,820 so far against ₹11,230 by this date in November.", "Ask Companion why"),
    (GAIN, "SAVING", "Best savings rate in 6 months", "You kept 34.6% of income in November, up from a 26% average.", "See the figures"),
    (FAINT, "BILLS", "₹6,420 due this week", "HDFC card, BESCOM and Airtel are due before Sunday.", "See what's due"),
];

fn insights() -> View {
    let page = signal(0_usize);
    view()
        .child(
            scroll()
                .horizontal()
                .scrollbar(false)
                .snap_interval(px(308.0))
                .on_scroll(move |e: &ScrollEvent| {
                    let p = (e.offset.x.0 / 308.0).round().clamp(0.0, 2.0) as usize;
                    if p != page.get_untracked() {
                        page.set(p);
                    }
                })
                .mx(px(-16.0))
                .child(row().items_start().px(px(16.0)).gap(px(12.0)).children(INSIGHTS.map(|(dot, kind, title, t, link)| {
                    outlined(view().w(px(296.0)).h(px(176.0)).p(px(16.0)).rounded(px(16.0)))
                        .child(
                            row()
                                .gap(px(6.0))
                                .child(view().w(px(6.0)).h(px(6.0)).rounded(px(3.0)).bg(rgb(dot)))
                                .child(num(kind, 400, 11.0, 16.0, FAINT).letter_spacing(px(0.66))),
                        )
                        .child(body(title, 600, 16.0, 24.0, TEXT).mt(px(8.0)))
                        .child(body(t, 400, 14.0, 20.0, MUTED).mt(px(8.0)))
                        .child(view().flex_1())
                        .child(row().gap(px(4.0)).child(body(link, 500, 14.0, 20.0, BRAND)).child(icon(CHEVRON, 16.0, BRAND)))
                }))),
        )
        .child(row().justify_center().gap(px(6.0)).mt(px(4.0)).children((0..3_usize).map(move |i| {
            view()
                .w(move || px(if page.get() == i { 18.0 } else { 6.0 }))
                .h(px(6.0))
                .rounded(px(3.0))
                .bg(move || rgb(if page.get() == i { TEXT } else { BORDER }))
        })))
}

fn companion_entry() -> View {
    view()
        .p(px(16.0))
        .rounded(px(24.0))
        .bg(rgb(TEXT))
        .child(
            row()
                .gap(px(8.0))
                .child(circle(28.0).bg(rgb(BRAND)).child(icon(SPARKLE, 14.0, WHITE)))
                .child(body("Ask Companion", 600, 14.0, 20.0, BG)),
        )
        .child(
            view()
                .mt(px(12.0))
                .h(px(44.0))
                .px(px(16.0))
                .rounded(px(22.0))
                .bg(rgba(0xFFFFFF14))
                .border(px(1.0))
                .border_color(rgba(0xFFFFFF24))
                .justify_center()
                .child(body("Ask anything about your money…", 400, 14.0, 20.0, 0xA8A59B)),
        )
        .child(row().mt(px(10.0)).gap(px(8.0)).overflow_hidden().children(
            ["Why is eating out up this month?", "What's due this week?"].map(|q| {
                view()
                    .h(px(32.0))
                    .px(px(12.0))
                    .rounded(px(999.0))
                    .bg(rgba(0xFFFFFF1A))
                    .justify_center()
                    .child(body(q, 400, 13.0, 16.0, BG).number_of_lines(1_u32))
            }),
        ))
}

// ───────────────────────────── Transaction row ─────────────────────────────

fn tx_row(
    initials: &'static str,
    title: &'static str,
    meta: &'static str,
    value: &'static str,
    income: bool,
    hidden: Option<Signal<bool>>,
    fill: u32,
) -> View {
    let shown = move || match hidden {
        Some(h) => mask(value, h.get()),
        None => value.to_string(),
    };
    row()
        .h(px(64.0))
        .px(px(16.0))
        .bg(rgb(fill))
        .child(
            view()
                .w(px(40.0))
                .h(px(40.0))
                .rounded(px(12.0))
                .bg(rgb(SUNKEN))
                .items_center()
                .justify_center()
                .child(body(initials, 600, 14.0, 20.0, MUTED)),
        )
        .child(
            view()
                .flex_1()
                .mx(px(12.0))
                .child(body(title, 500, 16.0, 24.0, TEXT).number_of_lines(1_u32))
                .child(body(meta, 400, 14.0, 20.0, MUTED).number_of_lines(1_u32)),
        )
        .child(num(shown, 500, 16.0, 24.0, if income { GAIN_TEXT } else { TEXT }))
}

// ───────────────────────────── Activity ─────────────────────────────

fn cell(label: &'static str, value: &'static str, color: u32) -> View {
    view().child(body(label, 400, 12.0, 16.0, MUTED)).child(num(value, 500, 14.0, 20.0, color).mt(px(2.0)))
}

/// One list item. Cells are recycled, so everything reads the cell's current item, through one `computed` per cell
/// (nsh.dev/docs/performance: derive values used by several bindings with `computed`). The branch is a `when`, made
/// again only when the item's kind changes (nsh.dev/docs/lists, "Branch on the kind of a row inside the row").
/// Bench build (blank detection): every item paints its full width opaque (bg around the card, the card inside), so
/// only rows not yet drawn show the list's magenta background.
fn item_view(item: impl Fn() -> Item + Copy + 'static) -> View {
    let current = computed(item);
    let row_of = move || {
        current.with(|it| match it {
            Item::Row { id, first, last, review, .. } => (*id, *first, *last, *review),
            _ => (0, false, false, false),
        })
    };
    let tx = move || &transactions()[row_of().0];
    let r = 16.0;
    let summary = || {
        view().px(px(16.0)).child(
            view()
                .h(px(62.0))
                .px(px(16.0))
                .py(px(12.0))
                .rounded(px(16.0))
                .bg(rgb(SUNKEN))
                .flex_row()
                .justify_between()
                .child(cell("December", "142 payments", TEXT))
                .child(cell("In", "₹1,20,000", GAIN_TEXT))
                .child(cell("Out", "₹78,450", TEXT)),
        )
    };
    let header = move || {
        let field = move |f: fn(&str, &str, bool) -> SharedString| {
            move || {
                current.with(|it| match it {
                    Item::Header { title, total, review, .. } => f(title, total, *review),
                    _ => SharedString::default(),
                })
            }
        };
        let review = move || current.with(|it| matches!(it, Item::Header { review: true, .. }));
        view()
            .h(px(52.0))
            .pt(px(24.0))
            .px(px(20.0))
            .pb(px(8.0))
            .flex_row()
            .justify_between()
            .items_baseline()
            .child(body(field(|t, _, _| t.to_string().into()), 600, 14.0, 20.0, TEXT).text_color(move || rgb(if review() { WARN_TEXT } else { TEXT })))
            .child(num(field(|_, t, _| t.to_string().into()), 400, 12.0, 16.0, FAINT))
    };
    let tx_card = move || {
        let edge = move || rgb(if row_of().3 { REVIEW_BORDER } else { BORDER });
        view().px(px(16.0)).child(
            view()
                .border_l(px(1.0))
                .border_r(px(1.0))
                .border_t(px(1.0))
                .border_b(move || px(if row_of().2 { 1.0 } else { 0.0 }))
                .border_color(edge)
                .overflow_hidden()
                .bg(move || rgb(if row_of().3 { REVIEW_FILL } else { SURFACE }))
                .rounded_tl(move || px(if row_of().1 { r } else { 0.0 }))
                .rounded_tr(move || px(if row_of().1 { r } else { 0.0 }))
                .rounded_bl(move || px(if row_of().2 { r } else { 0.0 }))
                .rounded_br(move || px(if row_of().2 { r } else { 0.0 }))
                .child(
                    row()
                        .h(px(64.0))
                        .px(px(16.0))
                        .child(
                            view()
                                .w(px(40.0))
                                .h(px(40.0))
                                .rounded(px(12.0))
                                .bg(rgb(SUNKEN))
                                .items_center()
                                .justify_center()
                                .child(body(move || tx().initials.clone(), 600, 14.0, 20.0, MUTED)),
                        )
                        .child(
                            view()
                                .flex_1()
                                .mx(px(12.0))
                                .child(body(move || tx().merchant, 500, 16.0, 24.0, TEXT).number_of_lines(1_u32))
                                .child(body(move || tx().meta.clone(), 400, 14.0, 20.0, MUTED).number_of_lines(1_u32)),
                        )
                        .child(
                            num(move || tx().amount.clone(), 500, 16.0, 24.0, TEXT)
                                .text_color(move || rgb(if tx().income { GAIN_TEXT } else { TEXT })),
                        ),
                ),
        )
    };
    let is_summary = move || current.with(|it| matches!(it, Item::Summary));
    let is_header = move || current.with(|it| matches!(it, Item::Header { .. }));
    view().bg(rgb(BG)).child(when(is_summary, summary).otherwise(move || when(is_header, header).otherwise(tx_card)))
}

fn activity() -> impl IntoElement {
    mark("activity_ready");
    let filter = signal(0_usize);
    let query = signal(String::new());
    let items = computed(move || Rc::new(build_items(filter.get(), &query.get())));
    let list_ref = element_ref();
    let update = move |f: usize, q: String| {
        filter.set(f);
        query.set(q);
        list_ref.scroll_to_offset(px(0.0), false);
    };
    view()
        .flex_1()
        .pt(move || px(safe_area().top.0))
        .child(
            row()
                .px(px(16.0))
                .pt(px(8.0))
                .gap(px(8.0))
                .child(display("Activity", TEXT, false).flex_1())
                .child(outlined(circle(40.0)).child(icon(SETTINGS, 20.0, TEXT)))
                .child(outlined(circle(40.0)).child(icon(EXPORT, 20.0, TEXT)))
                .child(circle(40.0).bg(rgb(TEXT)).child(icon(PLUS, 20.0, BG))),
        )
        .child(
            outlined(row().mx(px(16.0)).mt(px(16.0)).h(px(48.0)).px(px(16.0)).rounded(px(999.0)).gap(px(12.0)))
                .child(icon(SEARCH, 20.0, FAINT))
                .child(
                    nsh_core::element::input()
                        .flex_1()
                        .p(px(0.0))
                        .font_family(families().body.clone())
                        .text_size(px(14.0))
                        .line_height(px(20.0))
                        .text_color(rgb(TEXT))
                        .placeholder("Search merchants, notes or amounts")
                        .value(move || query.get())
                        .on_change(move |s: &str| update(filter.get_untracked(), s.to_string())),
                ),
        )
        .child(row().px(px(16.0)).pt(px(12.0)).pb(px(16.0)).gap(px(8.0)).children(FILTERS.into_iter().enumerate().map(
            move |(i, label)| {
                let on = move || filter.get() == i;
                row()
                    .h(px(32.0))
                    .px(px(12.0))
                    .rounded(px(999.0))
                    .border(px(1.0))
                    .bg(move || rgb(if on() { TEXT } else { SURFACE }))
                    .border_color(move || rgb(if on() { TEXT } else { BORDER }))
                    .on_press(move || update(i, query.get_untracked()))
                    .child(when(move || i == 3 && !on(), || {
                        view().w(px(6.0)).h(px(6.0)).rounded(px(3.0)).bg(rgb(BRAND)).mr(px(8.0))
                    }))
                    .child(body(label, 500, 12.0, 16.0, MUTED).text_color(move || rgb(if on() { BG } else { MUTED })))
            },
        )))
        .child(
            list(move || items.with(|r| r.len()), move |at| {
                item_view(move || items.with(|r| r.get(at.index()).cloned().unwrap_or(Item::Summary)))
            })
            .key_at(move |i| items.with(|r| r.get(i).map(|it| it.key()).unwrap_or_default()))
            .estimated_item_size(px(65.0))
            .footer(view().h(px(32.0)).bg(rgb(BG)))
            .flex_1()
            .bg(rgb(0xFF00FF)) // bench sentinel: shows only where no item has drawn
            .element_ref(&list_ref),
        )
}
