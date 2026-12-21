//! Saldoa benchmark app (SPEC2.md) in Whisker.
mod data;
mod icons;
mod log;

use data::{FILTERS, Item, build_items, transactions};
use whisker::css::{
    AlignItems, Border, BorderStyle, ClipBox, ClipFillRule, ClipPath, ClipPathCommand, ClipPoint, Color, ColorStop, Gradient,
    Percentage, Display, EasingFunction, FlexDirection, FontStyle, FontWeight, JustifyContent,
    Overflow, PositionKind, TransformFn, TransitionPropertyKind,
};
use whisker::prelude::*;
use whisker::event::ScrollEvent;
use whisker::runtime::view::Element;
use whisker_input::Input;
use whisker_safe_area::safe_area_insets;
use whisker_svg::Svg;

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

fn hex(c: u32) -> String {
    format!("#{c:06X}")
}
fn column() -> Css {
    Css::new().display(Display::Flex).flex_direction(FlexDirection::Column)
}
fn row() -> Css {
    Css::new().display(Display::Flex).flex_direction(FlexDirection::Row).align_items(AlignItems::Center)
}
fn between() -> Css {
    row().justify_content(JustifyContent::SpaceBetween)
}
fn fill() -> Css {
    column().flex_grow(1.0).flex_shrink(1.0).flex_basis(px(0)).min_height(px(0))
}
fn center(css: Css) -> Css {
    css.align_items(AlignItems::Center).justify_content(JustifyContent::Center)
}
fn circle(d: f32, color: Option<u32>) -> Css {
    let css = center(column()).width(px(d)).height(px(d)).border_radius(px(d / 2.0)).flex_shrink(0.0);
    match color {
        Some(c) => css.background_color(Color::hex(c)),
        None => css,
    }
}
fn line(color: u32) -> Border {
    Border::new().width(px(1)).style(BorderStyle::Solid).color(Color::hex(color))
}
fn outlined(css: Css) -> Css {
    css.background_color(Color::hex(SURFACE)).border(line(BORDER))
}
fn rule() -> Css {
    Css::new().height(px(1)).flex_shrink(0.0).background_color(Color::hex(BORDER))
}
fn absolute(css: Css) -> Css {
    css.position(PositionKind::Absolute)
}

/// Type: family, weight, size, line height, colour. The family names are the bundled fonts' (assets/fonts).
fn font(family: &str, weight: u16, size: f32, lh: f32, color: u32) -> Css {
    Css::new()
        .font_family(family)
        .font_weight(FontWeight::Numeric(weight))
        .font_size(px(size))
        .line_height(px(lh))
        .color(Color::hex(color))
}
fn body(weight: u16, size: f32, lh: f32, color: u32) -> Css {
    font(match weight { 600 => "Geist-SemiBold", 500 => "Geist-Medium", _ => "Geist-Regular" }, weight, size, lh, color)
}
fn num(weight: u16, size: f32, lh: f32, color: u32) -> Css {
    font(match weight { 600 => "GeistMono-SemiBold", 500 => "GeistMono-Medium", _ => "GeistMono-Regular" }, weight, size, lh, color)
}
fn display(color: u32, italic: bool) -> Css {
    let css = font(if italic { "SourceSerif4Display-It" } else { "SourceSerif4Display-Regular" }, 400, 32.0, 40.0, color)
        .letter_spacing(px(-0.5));
    if italic { css.font_style(FontStyle::Italic) } else { css }
}

#[component]
fn icon(svg: &'static str, size: f32, color: u32) -> Element {
    render! { Svg(content: svg.to_string(), color: hex(color), style: Css::new().width(px(size)).height(px(size)).flex_shrink(0.0)) }
}

/// The two logo halves, each in its own colour; the glyph box is 498 x 592.
#[component]
fn logo_mark(size: f32) -> Element {
    let w = size * 498.0 / 592.0;
    render! {
        View(style: Css::new().width(px(w)).height(px(size)).flex_shrink(0.0)) {
            Svg(content: icons::LOGO_UPPER.to_string(), color: hex(BRAND), style: absolute(Css::new()).top(px(0)).left(px(0)).width(px(w)).height(px(size)))
            Svg(content: icons::LOGO_LOWER.to_string(), color: hex(BRAND_SOFT), style: absolute(Css::new()).top(px(0)).left(px(0)).width(px(w)).height(px(size)))
        }
    }
}

#[whisker::main]
pub fn app() -> Element {
    render! { Root }
}

#[component]
fn root() -> Element {
    let signed_in = signal(false);
    render! {
        View(style: column().width(vw(100)).height(vh(100)).background_color(Color::hex(BG))) {
            Show(when: move || !signed_in.get()) {
                Welcome(signed_in: signed_in)
            }
            Show(when: move || signed_in.get()) {
                Shell
            }
        }
    }
}

// ───────────────────────────── Welcome ─────────────────────────────

/// Rise in: opacity 0 to 1 and 12 down to 0 over 900 ms, cubic-bezier(.3,.7,.3,1), after `delay` ms.
fn rise(css: Css, shown: bool, delay: f32) -> Css {
    css.opacity(if shown { 1.0 } else { 0.0 })
        .transform(TransformFn::TranslateY(px(if shown { 0.0 } else { 12.0 }).into()))
        .transition_property(TransitionPropertyKind::All)
        .transition_duration(ms(900))
        .transition_delay(ms(delay))
        .transition_timing_function(EasingFunction::CubicBezier(0.3, 0.7, 0.3, 1.0))
}

#[component]
fn welcome(signed_in: RwSignal<bool>) -> Element {
    let insets = safe_area_insets();
    let shown = signal(false);
    on_mount(move || {
        log::marker("welcome_ready");
        shown.set(true);
    });
    let top = move || insets.get().top as f32;
    render! {
        View(style: fill()) {
            View(style: computed(move || absolute(row()).top(px(top() + 12.0)).left(px(24)).gap(px(12)))) {
                LogoMark(size: 32.0)
                Text(value: "Saldoa", style: body(500, 24.0, 32.0, TEXT).letter_spacing(px(-0.48)))
            }
            View(style: computed(move || absolute(column()).left(px(16)).right(px(16)).top(px(top() + 68.0)).height(px(440))
                .border_radius(px(24)).overflow(Overflow::Hidden).background_color(Color::hex(SUNKEN)))
            ) {
                View(style: center(absolute(column())).top(px(0)).left(px(0)).right(px(0)).bottom(px(0))) {
                    LogoMark(size: 160.0)
                }
                View(style: computed(move || rise(outlined(absolute(row())).left(px(16)).bottom(px(16)).height(px(32))
                    .padding_left(px(12)).padding_right(px(12)).border_radius(px(999)).gap(px(8)), shown.get(), 500.0))
                ) {
                    View(style: circle(6.0, Some(BRAND)))
                    Text(value: "Bank · Card · Invest · Loan", style: body(500, 12.0, 16.0, MUTED))
                }
            }
            View(style: computed(move || absolute(column()).top(px(top() + 68.0 + 440.0 + 32.0)).left(px(24)).right(px(24)))) {
                View(style: computed(move || rise(column(), shown.get(), 0.0))) {
                    Text(value: "Your money,", style: display(TEXT, false))
                    View(style: row()) {
                        Text(value: "one", style: display(BRAND, true))
                        Text(value: " clear picture.", style: display(TEXT, false))
                    }
                }
                View(style: computed(move || rise(column().margin_top(px(8)), shown.get(), 100.0))) {
                    Text(value: "Bank accounts, cards, investments and loans, together in one view.", style: body(400, 16.0, 24.0, MUTED))
                }
            }
            View(style: computed(move || rise(absolute(row()).left(px(16)).right(px(16)).bottom(px(insets.get().bottom as f32 + 32.0)).gap(px(8)), shown.get(), 200.0))) {
                View(style: row().flex_grow(1.4).flex_basis(px(0)).height(px(56)).border_radius(px(999)).background_color(Color::hex(BRAND))
                    .padding_left(px(24)).padding_right(px(8))
                ) {
                    Text(value: "Create account", style: body(500, 16.0, 24.0, WHITE).flex_grow(1.0))
                    View(style: circle(40.0, Some(SURFACE))) { Icon(svg: icons::ARROW_RIGHT, size: 16.0, color: BRAND) }
                }
                View(
                    style: center(column()).flex_grow(1.0).flex_basis(px(0)).height(px(56)).border_radius(px(999)).border(line(BORDER)),
                    on_tap: move |_| signed_in.set(true),
                ) {
                    Text(value: "Log in", style: body(500, 16.0, 24.0, TEXT))
                }
            }
        }
    }
}

// ───────────────────────────── Shell ─────────────────────────────

const TABS: [(&str, &str); 5] = [
    (icons::HOME, "Home"),
    (icons::ACTIVITY, "Activity"),
    (icons::COMPANION, "Companion"),
    (icons::WEALTH, "Wealth"),
    (icons::INSIGHTS, "Insights"),
];

#[component]
fn shell() -> Element {
    let tab = signal(0usize);
    let visited = signal(false);
    let insets = safe_area_insets();
    let pane = move |i: usize| computed(move || if tab.get() == i { fill() } else { fill().display_none() });
    render! {
        View(style: fill()) {
            View(style: pane(0)) { Home }
            Show(when: move || visited.get()) {
                View(style: pane(1)) { Activity }
            }
            View(style: computed(move || row().align_items(AlignItems::FlexStart).flex_shrink(0.0).padding_top(px(8)).padding_left(px(4)).padding_right(px(4))
                .padding_bottom(px((insets.get().bottom as f32).max(8.0))).background_color(Color::hex(SURFACE)).border_top(line(BORDER))))
            {
                TabItem(index: 0usize, tab: tab, visited: visited)
                TabItem(index: 1usize, tab: tab, visited: visited)
                View(style: column().align_items(AlignItems::Center).flex_grow(1.0).flex_basis(px(0))) {
                    View(style: Css::new().width(px(56)).height(px(24))) {
                        View(style: absolute(circle(56.0, Some(SURFACE))).top(px(-24)).left(px(0))) {
                            View(style: circle(48.0, Some(TEXT)).box_shadow(px(0), px(6), px(16), px(0), Color::hex_alpha(0x0E0D0B2E))) {
                                Icon(svg: icons::COMPANION, size: 24.0, color: BG)
                            }
                        }
                    }
                    Text(value: "Companion", style: body(500, 12.0, 16.0, FAINT).margin_top(px(4)))
                }
                TabItem(index: 3usize, tab: tab, visited: visited)
                TabItem(index: 4usize, tab: tab, visited: visited)
            }
        }
    }
}

#[component]
fn tab_item(index: usize, tab: RwSignal<usize>, visited: RwSignal<bool>) -> Element {
    let (svg, label) = TABS[index];
    let on = move || tab.get() == index;
    render! {
        View(
            style: column().align_items(AlignItems::Center).flex_grow(1.0).flex_basis(px(0)),
            on_tap: move |_| {
                if index > 1 { return; }
                tab.set(index);
                if index == 1 { visited.set(true); }
            },
        ) {
            View(style: computed(move || center(row()).width(px(56)).height(px(32)).border_radius(px(999))
                .background_color(Color::hex(if on() { BRAND_WASH } else { SURFACE }))))
            {
                Show(when: move || on()) { Icon(svg: svg, size: 24.0, color: BRAND) }
                Show(when: move || !on()) { Icon(svg: svg, size: 24.0, color: FAINT) }
            }
            Text(value: label, style: computed(move || body(500, 12.0, 16.0, if on() { BRAND } else { FAINT }).margin_top(px(4))))
        }
    }
}

// ───────────────────────────── Home ─────────────────────────────

fn mask(v: &str, hidden: bool) -> String {
    if hidden { v.chars().map(|c| if c.is_ascii_digit() { '•' } else { c }).collect() } else { v.to_string() }
}

#[component]
fn amount(value: &'static str, style: Css, hidden: RwSignal<bool>) -> Element {
    let style = style.clone();
    render! { Text(value: computed(move || mask(value, hidden.get())), max_lines: 1u32, style: style) }
}

#[component]
fn home() -> Element {
    let hidden = signal(false);
    let insets = safe_area_insets();
    on_mount(|| log::marker("home_ready"));
    render! {
        ScrollView(style: fill()) {
            View(style: computed(move || column().padding_top(px(insets.get().top as f32)).padding_bottom(px(32)))) {
                TopBar(hidden: hidden)
                View(style: column().padding_left(px(16)).padding_right(px(16)).padding_top(px(8))) {
                    Text(value: "WEDNESDAY · 9 DECEMBER", style: num(400, 12.0, 16.0, FAINT).letter_spacing(px(0.72)))
                    View(style: row().margin_top(px(4))) {
                        Text(value: "Good evening, ", style: display(TEXT, false))
                        Text(value: "Aarav", style: display(BRAND, true))
                        Text(value: ".", style: display(TEXT, false))
                    }
                }
                View(style: column().padding_left(px(16)).padding_right(px(16)).padding_top(px(24)).gap(px(16))) {
                    AttentionBar
                    NetWorth(hidden: hidden)
                    Month(hidden: hidden)
                    SectionHeader(title: "What stands out", action: "All insights")
                    View(style: column().margin_top(px(-8))) { Insights }
                    SectionHeader(title: "Recent", action: "See all")
                    View(style: outlined(column()).margin_top(px(-8)).border_radius(px(16)).overflow(Overflow::Hidden)) {
                        TxRow(initials: "SW".to_string(), title: "Swiggy", meta: "Food and dining · 8:42 pm".to_string(), amount: "−₹486".to_string(), income: false, hidden: hidden, masked: true, fill: SURFACE)
                        View(style: rule())
                        TxRow(initials: "AC".to_string(), title: "Salary", meta: "Acme Labs · 1 Dec".to_string(), amount: "+₹1,20,000".to_string(), income: true, hidden: hidden, masked: true, fill: SURFACE)
                        View(style: rule())
                        TxRow(initials: "BB".to_string(), title: "BigBasket", meta: "Groceries · 7 Dec".to_string(), amount: "−₹2,318".to_string(), income: false, hidden: hidden, masked: true, fill: SURFACE)
                    }
                    CompanionEntry
                }
            }
        }
    }
}

#[component]
fn top_bar(hidden: RwSignal<bool>) -> Element {
    render! {
        View(style: row().height(px(56)).padding_left(px(16)).padding_right(px(16))) {
            LogoMark(size: 24.0)
            Text(value: "Saldoa", style: body(500, 20.0, 24.0, TEXT).letter_spacing(px(-0.4)).margin_left(px(8)).flex_grow(1.0))
            View(
                style: computed(move || if hidden.get() { circle(44.0, Some(BRAND_WASH)) } else { circle(44.0, None) }),
                on_tap: move |_| hidden.set(!hidden.get()),
            ) {
                Show(when: move || hidden.get()) { Icon(svg: icons::EYE, size: 20.0, color: BRAND) }
                Show(when: move || !hidden.get()) { Icon(svg: icons::EYE, size: 20.0, color: MUTED) }
            }
            View(style: circle(40.0, None).margin_left(px(4))) {
                Icon(svg: icons::BELL, size: 20.0, color: MUTED)
                View(style: absolute(circle(12.0, Some(LOSS))).top(px(6)).right(px(7)).border(Border::new().width(px(2)).style(BorderStyle::Solid).color(Color::hex(SURFACE))))
            }
            View(style: circle(40.0, Some(TEXT)).margin_left(px(8))) {
                Text(value: "AM", style: body(600, 14.0, 20.0, BG))
            }
        }
    }
}

#[component]
fn attention_bar() -> Element {
    render! {
        View(style: row().padding_left(px(16)).padding_right(px(16)).padding_top(px(12)).padding_bottom(px(12)).border_radius(px(16)).background_color(Color::hex(ATTENTION))) {
            View(style: circle(28.0, Some(WARN))) { Text(value: "3", style: num(600, 13.0, 16.0, WHITE)) }
            View(style: column().flex_grow(1.0).flex_basis(px(0)).margin_left(px(12)).margin_right(px(12))) {
                Text(value: "3 things need you", style: body(600, 14.0, 20.0, WARN_TEXT))
                Text(value: "HDFC card due in 4 days · 1 bank sync late", max_lines: 1u32, style: body(400, 12.0, 16.0, WARN_TEXT))
            }
            Icon(svg: icons::CHEVRON, size: 20.0, color: WARN_TEXT)
        }
    }
}

#[component]
fn eyebrow(left: &'static str, right: &'static str) -> Element {
    render! {
        View(style: between()) {
            Text(value: left, style: body(400, 14.0, 20.0, MUTED))
            Text(value: right, style: num(400, 12.0, 16.0, FAINT))
        }
    }
}

#[component]
fn big_amount(value: &'static str, symbol: Css, style: Css, hidden: RwSignal<bool>) -> Element {
    let symbol = symbol.clone().margin_right(px(2));
    let style = style.clone();
    render! {
        View(style: row().align_items(AlignItems::Baseline)) {
            Text(value: "₹", style: symbol)
            Amount(value: value, style: style, hidden: hidden)
        }
    }
}

/// Sparkline. whisker-svg (0.14.11) still draws no gradients, so the area under the line is a View painted with a CSS
/// `linear-gradient` (gain at 16 % to 0, top to bottom) and clipped by a CSS `clip-path` path through the same points;
/// the 2 dp line is an inline SVG on top. Both are Whisker's own drawing.
/// Fonts: Whisker 0.19.7 on Android still resolves font-family with Typeface.create(name), system fonts only, so the
/// bundled Geist and Source Serif cannot load there; text falls back to Roboto (METHODOLOGY.md, deviations).
const SPARK_POINTS: [(f32, f32); 13] = [(0., 40.), (30., 37.), (60., 38.), (90., 32.), (120., 33.), (150., 28.), (180., 30.), (210., 24.), (240., 25.), (270., 18.), (300., 16.), (330., 12.), (358., 8.)];
/// The line's SVG, drawn in the box's own size: whisker-svg always scales with `xMidYMid meet`, so a 358-wide viewBox
/// would not stretch to the card. Width = viewport - 16 * 2 page - 21 * 2 card + 4 * 2 bleed.
fn spark_line(width: f32) -> String {
    let d: Vec<String> = SPARK_POINTS.iter().map(|&(x, y)| format!("{:.2} {y}", x * width / 358.0)).collect();
    format!(
        r##"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width:.2} 48"><path d="M{}" fill="none" stroke="#2F8F3A" stroke-width="2" stroke-linejoin="round"/></svg>"##,
        d.join(" L")
    )
}

fn spark_area() -> Css {
    let at = |x: f32, y: f32| ClipPoint::new(Percentage::new(x / 358.0 * 100.0), Percentage::new(y / 48.0 * 100.0));
    let mut commands: Vec<ClipPathCommand> = SPARK_POINTS
        .iter()
        .enumerate()
        .map(|(i, &(x, y))| if i == 0 { ClipPathCommand::MoveTo(at(x, y)) } else { ClipPathCommand::LineTo(at(x, y)) })
        .collect();
    commands.extend([ClipPathCommand::LineTo(at(358.0, 48.0)), ClipPathCommand::LineTo(at(0.0, 48.0)), ClipPathCommand::Close]);
    absolute(Css::new())
        .top(px(0))
        .left(px(0))
        .right(px(0))
        .bottom(px(0))
        .background_image(Gradient::linear_to_bottom([
            ColorStop::new(Color::hex_alpha(0x2F8F3A29)),
            ColorStop::new(Color::hex_alpha(0x2F8F3A00)),
        ]))
        .clip_path(ClipPath::Path { reference_box: ClipBox::BorderBox, fill_rule: ClipFillRule::NonZero, commands })
}

#[component]
fn net_worth(hidden: RwSignal<bool>) -> Element {
    render! {
        View(style: outlined(column()).padding(px(20)).border_radius(px(24))) {
            Eyebrow(left: "Net worth", right: "Updated 6:02 pm")
            View(style: column().margin_top(px(6))) {
                BigAmount(value: "18,42,300", symbol: num(400, 24.0, 28.0, FAINT), style: num(500, 40.0, 48.0, TEXT).letter_spacing(px(-1.2)), hidden: hidden)
            }
            View(style: row().margin_top(px(6)).gap(px(8))) {
                View(style: row().height(px(24)).padding_left(px(8)).padding_right(px(8)).border_radius(px(8)).background_color(Color::hex(GAIN_WASH)).gap(px(4))) {
                    Icon(svg: icons::TREND_UP, size: 12.0, color: GAIN_TEXT)
                    Text(value: "+₹62,140 · 3.5%", style: num(500, 12.0, 16.0, GAIN_TEXT))
                }
                Text(value: "since 1 Dec", style: body(400, 12.0, 16.0, FAINT))
            }
            View(style: column().height(px(48)).margin_top(px(12)).margin_left(px(-4)).margin_right(px(-4))) {
                View(style: spark_area())
                Svg(content: computed(move || spark_line(whisker::viewport().get().width - 66.0)), color: hex(GAIN), style: absolute(Css::new()).top(px(0)).left(px(0)).right(px(0)).bottom(px(0)))
            }
            View(style: rule().margin_top(px(16)))
            View(style: row().margin_top(px(14)).align_items(AlignItems::FlexEnd).gap(px(12))) {
                Split(label: "You own", value: "₹24,08,900", hidden: hidden)
                Split(label: "You owe", value: "₹5,66,600", hidden: hidden)
                View(style: row()) {
                    Text(value: "Wealth", style: body(500, 14.0, 20.0, BRAND))
                    Icon(svg: icons::CHEVRON, size: 16.0, color: BRAND)
                }
            }
        }
    }
}

#[component]
fn split(label: &'static str, value: &'static str, hidden: RwSignal<bool>) -> Element {
    render! {
        View(style: column().flex_grow(1.0).flex_basis(px(0))) {
            Text(value: label, style: body(400, 12.0, 16.0, MUTED))
            View(style: column().margin_top(px(2))) { Amount(value: value, style: num(400, 16.0, 24.0, TEXT), hidden: hidden) }
        }
    }
}

#[component]
fn month(hidden: RwSignal<bool>) -> Element {
    render! {
        View(style: outlined(column()).padding(px(20)).border_radius(px(24))) {
            Eyebrow(left: "December so far", right: "22 days left")
            Text(value: "Left over", style: body(400, 12.0, 16.0, MUTED).margin_top(px(10)))
            BigAmount(value: "41,550", symbol: num(400, 20.0, 24.0, FAINT), style: num(500, 32.0, 40.0, TEXT).letter_spacing(px(-0.96)), hidden: hidden)
            View(style: row().margin_top(px(14)).gap(px(12))) {
                Legend(color: BRAND, label: "Money in", value: "₹1,20,000", hidden: hidden)
                Legend(color: FAINT, label: "Money out", value: "₹78,450", hidden: hidden)
            }
            View(style: rule().margin_top(px(16)))
            View(style: between().margin_top(px(16))) {
                Text(value: "Monthly budget", style: body(500, 14.0, 20.0, TEXT))
                Amount(value: "₹78,450 of ₹1,05,000", style: num(400, 13.0, 16.0, MUTED), hidden: hidden)
            }
            View(style: column().height(px(8)).margin_top(px(8)).border_radius(px(4)).background_color(Color::hex(SUNKEN)).overflow(Overflow::Hidden)) {
                View(style: Css::new().width(percent(75)).height(px(8)).border_radius(px(4)).background_color(Color::hex(WARN)))
            }
            Text(value: "Spending a little fast for the 9th", style: body(400, 12.0, 16.0, MUTED).margin_top(px(6)))
        }
    }
}

#[component]
fn legend(color: u32, label: &'static str, value: &'static str, hidden: RwSignal<bool>) -> Element {
    render! {
        View(style: column().flex_grow(1.0).flex_basis(px(0))) {
            View(style: row().gap(px(6))) {
                View(style: Css::new().width(px(8)).height(px(8)).border_radius(px(2)).background_color(Color::hex(color)))
                Text(value: label, style: body(400, 12.0, 16.0, MUTED))
            }
            Amount(value: value, style: num(400, 16.0, 24.0, TEXT), hidden: hidden)
        }
    }
}

#[component]
fn section_header(title: &'static str, action: &'static str) -> Element {
    render! {
        View(style: between().height(px(32))) {
            Text(value: title, style: body(600, 18.0, 28.0, TEXT).letter_spacing(px(-0.18)))
            Text(value: action, style: body(500, 14.0, 20.0, BRAND))
        }
    }
}

const INSIGHTS: [(u32, &str, &str, &str, &str); 3] = [
    (LOSS, "SPENDING", "Eating out is up 32% this month", "₹14,820 so far against ₹11,230 by this date in November.", "Ask Companion why"),
    (GAIN, "SAVING", "Best savings rate in 6 months", "You kept 34.6% of income in November, up from a 26% average.", "See the figures"),
    (FAINT, "BILLS", "₹6,420 due this week", "HDFC card, BESCOM and Airtel are due before Sunday.", "See what's due"),
];

#[component]
fn insights() -> Element {
    let page = signal(0usize);
    render! {
        View(style: column()) {
            ScrollView(
                axis: ScrollAxis::Horizontal,
                snap: ScrollSnap::start(),
                show_scroll_indicator: false,
                on_scroll: move |e: ScrollEvent| {
                    let p = ((e.detail.scroll_left / 308.0).round().clamp(0.0, 2.0)) as usize;
                    if p != page.get_untracked() { page.set(p); }
                },
                style: Css::new().margin_left(px(-16)).margin_right(px(-16)),
            ) {
                View(style: row().align_items(AlignItems::FlexStart).padding_left(px(16)).padding_right(px(16)).gap(px(12))) {
                    InsightCard(index: 0usize)
                    InsightCard(index: 1usize)
                    InsightCard(index: 2usize)
                }
            }
            View(style: center(row()).gap(px(6)).margin_top(px(4))) {
                PageDot(index: 0usize, page: page)
                PageDot(index: 1usize, page: page)
                PageDot(index: 2usize, page: page)
            }
        }
    }
}

#[component]
fn insight_card(index: usize) -> Element {
    let (dot, kind, title, text, link) = INSIGHTS[index];
    render! {
        View(style: outlined(column()).width(px(296)).height(px(176)).padding(px(16)).border_radius(px(16)).flex_shrink(0.0)) {
            View(style: row().gap(px(6))) {
                View(style: circle(6.0, Some(dot)))
                Text(value: kind, style: num(400, 11.0, 16.0, FAINT).letter_spacing(px(0.66)))
            }
            Text(value: title, style: body(600, 16.0, 24.0, TEXT).margin_top(px(8)))
            Text(value: text, style: body(400, 14.0, 20.0, MUTED).margin_top(px(8)))
            View(style: column().flex_grow(1.0))
            View(style: row().gap(px(4))) {
                Text(value: link, style: body(500, 14.0, 20.0, BRAND))
                Icon(svg: icons::CHEVRON, size: 16.0, color: BRAND)
            }
        }
    }
}

#[component]
fn page_dot(index: usize, page: RwSignal<usize>) -> Element {
    render! {
        View(style: computed(move || {
            let on = page.get() == index;
            Css::new().width(px(if on { 18 } else { 6 })).height(px(6)).border_radius(px(3)).background_color(Color::hex(if on { TEXT } else { BORDER }))
        }))
    }
}

#[component]
fn companion_entry() -> Element {
    render! {
        View(style: column().padding(px(16)).border_radius(px(24)).background_color(Color::hex(TEXT))) {
            View(style: row().gap(px(8))) {
                View(style: circle(28.0, Some(BRAND))) { Icon(svg: icons::SPARKLE, size: 14.0, color: WHITE) }
                Text(value: "Ask Companion", style: body(600, 14.0, 20.0, BG))
            }
            View(style: column().justify_content(JustifyContent::Center).margin_top(px(12)).height(px(44)).padding_left(px(16)).padding_right(px(16))
                .border_radius(px(22)).background_color(Color::hex_alpha(0xFFFFFF14)).border(Border::new().width(px(1)).style(BorderStyle::Solid).color(Color::hex_alpha(0xFFFFFF24))))
            {
                Text(value: "Ask anything about your money…", style: body(400, 14.0, 20.0, 0xA8A59B))
            }
            View(style: row().margin_top(px(10)).gap(px(8)).overflow(Overflow::Hidden)) {
                View(style: column().justify_content(JustifyContent::Center).height(px(32)).padding_left(px(12)).padding_right(px(12)).border_radius(px(999)).background_color(Color::hex_alpha(0xFFFFFF1A)).flex_shrink(0.0)) {
                    Text(value: "Why is eating out up this month?", max_lines: 1u32, style: body(400, 13.0, 16.0, BG))
                }
                View(style: column().justify_content(JustifyContent::Center).height(px(32)).padding_left(px(12)).padding_right(px(12)).border_radius(px(999)).background_color(Color::hex_alpha(0xFFFFFF1A)).flex_shrink(0.0)) {
                    Text(value: "What's due this week?", max_lines: 1u32, style: body(400, 13.0, 16.0, BG))
                }
            }
        }
    }
}

// ───────────────────────────── Transaction row ─────────────────────────────

#[component]
fn tx_row(initials: String, title: &'static str, meta: String, amount: String, income: bool, hidden: Option<RwSignal<bool>>, masked: bool, fill: u32) -> Element {
    let style = if income { num(500, 16.0, 24.0, GAIN_TEXT) } else { num(500, 16.0, 24.0, TEXT) };
    let amount = amount.clone();
    let initials = initials.clone();
    let meta = meta.clone();
    let shown = computed(move || match hidden {
        Some(h) if masked => mask(&amount, h.get()),
        _ => amount.clone(),
    });
    render! {
        View(style: row().height(px(64)).flex_shrink(0.0).padding_left(px(16)).padding_right(px(16)).background_color(Color::hex(fill))) {
            View(style: center(column()).width(px(40)).height(px(40)).border_radius(px(12)).background_color(Color::hex(SUNKEN)).flex_shrink(0.0)) {
                Text(value: initials, style: body(600, 14.0, 20.0, MUTED))
            }
            View(style: column().flex_grow(1.0).flex_basis(px(0)).margin_left(px(12)).margin_right(px(12))) {
                Text(value: title, max_lines: 1u32, style: body(500, 16.0, 24.0, TEXT))
                Text(value: meta, max_lines: 1u32, style: body(400, 14.0, 20.0, MUTED))
            }
            Text(value: shown, style: style)
        }
    }
}

// ───────────────────────────── Activity ─────────────────────────────

#[component]
fn cell(label: &'static str, value: &'static str, style: Css) -> Element {
    let style = style.clone().margin_top(px(2));
    render! {
        View(style: column()) {
            Text(value: label, style: body(400, 12.0, 16.0, MUTED))
            Text(value: value, style: style)
        }
    }
}

/// Bench build only. Whisker lays items out at fractional pixels (62, 52 and 66 dp are not whole pixels at the phone's
/// 2.2 density), so the anti-aliased edge where two items meet lets a hairline of the magenta List background through.
/// Each item therefore paints, as its first (bottom-most) child, a 2 dp bg strip straddling its bottom edge (1 dp in,
/// 1 dp out): the item's own content covers the inner half and the next item covers the outer half, so the strip shows
/// only in that edge pixel. Without the sentinel it is invisible (it is the colour behind the list anyway).
#[component]
fn seam() -> Element {
    render! { View(style: absolute(Css::new()).left(px(0)).right(px(0)).bottom(px(-1)).height(px(2)).background_color(Color::hex(BG))) }
}

/// One list item. Whisker's List keeps an item's Owner while its key stays, so the keys (data.rs) carry everything
/// that can change for the same transaction or day (card edges, the day total): a changed item is a new key.
/// Bench build (blank detection): every item paints its full width opaque (bg around the card, the card inside), so
/// only rows not yet drawn show the List's magenta background.
#[component]
fn item_view(item: Item) -> Element {
    let band = || column().background_color(Color::hex(BG)).padding_left(px(16)).padding_right(px(16));
    match item.clone() {
        Item::Summary => render! {
            View(style: band()) {
                Seam
                View(style: row().align_items(AlignItems::FlexStart).justify_content(JustifyContent::SpaceBetween).height(px(62))
                    .padding_left(px(16)).padding_right(px(16)).padding_top(px(12)).padding_bottom(px(12)).border_radius(px(16)).background_color(Color::hex(SUNKEN)))
                {
                    Cell(label: "December", value: "142 payments", style: num(500, 14.0, 20.0, TEXT))
                    Cell(label: "In", value: "₹1,20,000", style: num(500, 14.0, 20.0, GAIN_TEXT))
                    Cell(label: "Out", value: "₹78,450", style: num(500, 14.0, 20.0, TEXT))
                }
            }
        },
        Item::Header { title, total, review, .. } => render! {
            View(style: row().align_items(AlignItems::Baseline).justify_content(JustifyContent::SpaceBetween).height(px(52)).padding_top(px(24))
                .padding_left(px(20)).padding_right(px(20)).padding_bottom(px(8)).background_color(Color::hex(BG)))
            {
                Seam
                Text(value: title.clone(), style: body(600, 14.0, 20.0, if review { WARN_TEXT } else { TEXT }))
                Text(value: total.clone(), style: num(400, 12.0, 16.0, FAINT))
            }
        },
        Item::Row { id, first, last, review, .. } => {
            let tx = &transactions()[id];
            let edge = line(if review { REVIEW_BORDER } else { BORDER });
            let r = px(16);
            let mut css = column().overflow(Overflow::Hidden)
                .background_color(Color::hex(if review { REVIEW_FILL } else { SURFACE }))
                .border_left(edge.clone()).border_right(edge.clone()).border_top(edge.clone());
            if last { css = css.border_bottom(edge.clone()).border_bottom_left_radius(r).border_bottom_right_radius(r); }
            if first { css = css.border_top_left_radius(r).border_top_right_radius(r); }
            render! {
                View(style: band()) {
                    Seam
                    View(style: css.clone()) {
                        TxRow(initials: tx.initials.clone(), title: tx.merchant, meta: tx.meta.clone(), amount: tx.amount.clone(), income: tx.income, masked: false, fill: if review { REVIEW_FILL } else { SURFACE })
                    }
                }
            }
        }
    }
}

#[component]
fn activity() -> Element {
    let insets = safe_area_insets();
    let filter = signal(0usize);
    let query = signal(String::new());
    let items = computed(move || build_items(filter.get(), &query.get()));
    let list = ListHandle::<String>::new();
    on_mount(|| log::marker("activity_ready"));
    let handle = list.clone();
    effect(move || {
        filter.get();
        query.get();
        let _ = handle.scroll_to(ListScrollTarget::Start, ScrollBehavior::Instant);
    });
    render! {
        View(style: computed(move || fill().padding_top(px(insets.get().top as f32)))) {
            View(style: row().padding_left(px(16)).padding_right(px(16)).padding_top(px(8)).gap(px(8)).flex_shrink(0.0)) {
                Text(value: "Activity", style: display(TEXT, false).flex_grow(1.0))
                View(style: outlined(circle(40.0, None))) { Icon(svg: icons::SETTINGS, size: 20.0, color: TEXT) }
                View(style: outlined(circle(40.0, None))) { Icon(svg: icons::EXPORT, size: 20.0, color: TEXT) }
                View(style: circle(40.0, Some(TEXT))) { Icon(svg: icons::PLUS, size: 20.0, color: BG) }
            }
            View(style: outlined(row()).flex_shrink(0.0).margin_left(px(16)).margin_right(px(16)).margin_top(px(16)).height(px(48))
                .padding_left(px(16)).padding_right(px(16)).border_radius(px(999)).gap(px(12)))
            {
                Icon(svg: icons::SEARCH, size: 20.0, color: FAINT)
                Input(text: query, placeholder: "Search merchants, notes or amounts", style: body(400, 14.0, 20.0, TEXT).flex_grow(1.0).height(px(44)))
            }
            View(style: row().flex_shrink(0.0).padding_left(px(16)).padding_right(px(16)).padding_top(px(12)).padding_bottom(px(16)).gap(px(8))) {
                Chip(index: 0usize, filter: filter)
                Chip(index: 1usize, filter: filter)
                Chip(index: 2usize, filter: filter)
                Chip(index: 3usize, filter: filter)
            }
            List(
                each: move || items.get(),
                key: |it: &Item| it.key(),
                children: |it: ReadSignal<Item>| render! { ItemView(item: it.get_untracked()) },
                list_ref: list.r(),
                footer: || render! { View(style: Css::new().height(px(32)).background_color(Color::hex(BG))) },
                // Bench sentinel: the List's own background shows only where no item has drawn.
                style: fill().background_color(Color::hex(0xFF00FF)),
            )
            // Bench build only: the List's top edge also falls on a fractional pixel; this 1 dp bg strip, drawn over
            // the List and straddling that edge (172 dp of header above it), keeps its anti-aliased row free of magenta.
            View(style: computed(move || absolute(Css::new()).left(px(0)).right(px(0)).top(px(insets.get().top as f32 + 171.5)).height(px(1))
                .background_color(Color::hex(BG))))
        }
    }
}

#[component]
fn chip(index: usize, filter: RwSignal<usize>) -> Element {
    let on = move || filter.get() == index;
    render! {
        View(
            style: computed(move || row().height(px(32)).padding_left(px(12)).padding_right(px(12)).border_radius(px(999))
                .background_color(Color::hex(if on() { TEXT } else { SURFACE })).border(line(if on() { TEXT } else { BORDER })).gap(px(8))),
            on_tap: move |_| filter.set(index),
        ) {
            Show(when: move || index == 3 && !on()) { View(style: circle(6.0, Some(BRAND))) }
            Text(value: FILTERS[index], style: computed(move || body(500, 12.0, 16.0, if on() { BG } else { MUTED })))
        }
    }
}
