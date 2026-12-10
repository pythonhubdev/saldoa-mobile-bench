//! The two Saldoa screens in NSH, written in Rust as NSH's performance guide asks.
mod data;

use std::rc::Rc;

use data::{FILTERS, RANGES, SPEND, Tx, chart, filtered, transactions};
use nsh_core::prelude::*;

const PAPER: u32 = 0xF1EFE7;
const RAISED: u32 = 0xF8F7F1;
const SUNKEN: u32 = 0xE6E3D9;
const INK: u32 = 0x0E0D0B;
const MUTED: u32 = 0x55524A;
const EMERALD: u32 = 0x00724F;
const WHITE: u32 = 0xFFFFFF;

#[native_module("saldoa/native")]
fn native(registry: &mut Registry) {
    registry.register::<App>();
}

/// Logs a marker once the elements made in this pass exist.
fn mark(name: &'static str) {
    effect(move || log::info!("SALDOABENCH {name}"));
}

fn label(content: &'static str, size: f32, color: u32, weight: FontWeight) -> impl IntoElement {
    text(content).text_size(px(size)).text_color(rgb(color)).font_weight(weight)
}

#[component]
pub fn App() -> impl IntoElement {
    let tab = signal(0_usize);
    let visited = signal(false);
    view()
        .flex_1()
        .bg(rgb(PAPER))
        .pt(move || safe_area().top)
        .child(view().flex_1().style_when(move || tab.get() != 0, |s| s.hidden()).child(overview()))
        .child(when(visited, move || {
            view().flex_1().style_when(move || tab.get() != 1, |s| s.hidden()).child(activity())
        }))
        .child(
            view()
                .flex_row()
                .bg(rgb(RAISED))
                .border_t(px(1.0))
                .border_t_color(rgb(SUNKEN))
                .pb(move || safe_area().bottom)
                .children(["Overview", "Activity"].into_iter().enumerate().map(|(i, name)| {
                    view()
                        .flex_1()
                        .h(px(56.0))
                        .items_center()
                        .justify_center()
                        .on_press(move || {
                            tab.set(i);
                            if i == 1 {
                                visited.set(true);
                            }
                        })
                        .child(
                            text(name)
                                .text_size(px(14.0))
                                .text_color(move || rgb(if tab.get() == i { EMERALD } else { MUTED }))
                                .style_when(move || tab.get() == i, |s| s.font_weight(FontWeight::SEMIBOLD)),
                        )
                })),
        )
}

fn segments(
    labels: [&'static str; 4],
    selected: Signal<usize>,
    on_select: impl Fn(usize) + Clone + 'static,
) -> impl IntoElement {
    view().flex_row().children(labels.into_iter().enumerate().map(move |(i, name)| {
        let on_select = on_select.clone();
        view()
            .flex_1()
            .h(px(36.0))
            .items_center()
            .justify_center()
            .bg(move || rgb(if selected.get() == i { EMERALD } else { SUNKEN }))
            .on_press(move || on_select(i))
            .child(
                text(name)
                    .text_size(px(14.0))
                    .text_color(move || rgb(if selected.get() == i { WHITE } else { INK })),
            )
    }))
}

/// One row. `tx` is read inside each binding, because a list's cell is reused for other rows.
fn tx_row(tx: impl Fn() -> &'static Tx + Copy + 'static, inset: f32) -> impl IntoElement {
    view()
        .h(px(64.0))
        .flex_row()
        .items_center()
        .border_b_1()
        .border_b_color(rgb(SUNKEN))
        .px(px(inset))
        .child(
            view()
                .w(px(36.0))
                .h(px(36.0))
                .mr(px(12.0))
                .bg(rgb(SUNKEN))
                .items_center()
                .justify_center()
                .child(
                    text(move || tx().mark)
                        .text_size(px(15.0))
                        .font_weight(FontWeight::SEMIBOLD)
                        .text_color(rgb(INK)),
                ),
        )
        .child(
            view()
                .flex_1()
                .child(
                    text(move || tx().merchant)
                        .number_of_lines(1_u32)
                        .text_size(px(15.0))
                        .font_weight(FontWeight::MEDIUM)
                        .text_color(rgb(INK)),
                )
                .child(
                    text(move || tx().meta.as_str())
                        .number_of_lines(1_u32)
                        .text_size(px(12.0))
                        .text_color(rgb(MUTED)),
                ),
        )
        .child(
            text(move || tx().amount.as_str())
                .text_size(px(15.0))
                .font_weight(FontWeight::SEMIBOLD)
                .text_color(move || rgb(if tx().income { EMERALD } else { INK })),
        )
}

fn overview() -> impl IntoElement {
    let range = signal(0_usize);
    mark("home_ready");
    scroll().flex_1().child(
        view()
            .p(px(20.0))
            .gap(px(24.0))
            .child(
                view()
                    .child(label("Good morning", 14.0, MUTED, FontWeight::NORMAL))
                    .child(label("Saldoa", 22.0, INK, FontWeight::SEMIBOLD)),
            )
            .child(
                view()
                    .child(label("NET WORTH", 11.0, MUTED, FontWeight::NORMAL))
                    .child(label("₹24,86,320", 40.0, INK, FontWeight::BOLD))
                    .child(label("+₹42,180 this month", 14.0, EMERALD, FontWeight::NORMAL)),
            )
            .child(segments(RANGES, range, move |i| range.set(i)))
            .child(view().h(px(132.0)).flex_row().items_end().gap(px(2.0)).children((0..48).map(move |j| {
                view()
                    .flex_1()
                    .h(move || px(chart(range.get(), j)))
                    .bg(rgb(if j == 47 { INK } else { EMERALD }))
            })))
            .child(view().flex_row().gap(px(12.0)).children(
                [("Income", "₹1,84,000"), ("Spending", "₹96,420")].map(|(name, value)| {
                    view()
                        .flex_1()
                        .p(px(16.0))
                        .bg(rgb(RAISED))
                        .child(label(name, 13.0, MUTED, FontWeight::NORMAL))
                        .child(label(value, 20.0, INK, FontWeight::SEMIBOLD))
                }),
            ))
            .child(
                view()
                    .gap(px(12.0))
                    .child(label("Where it went", 16.0, INK, FontWeight::SEMIBOLD))
                    .children(SPEND.map(|(name, amount, part)| {
                        view()
                            .gap(px(6.0))
                            .child(
                                view()
                                    .flex_row()
                                    .justify_between()
                                    .child(label(name, 14.0, INK, FontWeight::NORMAL))
                                    .child(label(amount, 14.0, INK, FontWeight::NORMAL)),
                            )
                            .child(view().h(px(6.0)).bg(rgb(SUNKEN)).child(
                                view().h(px(6.0)).w(relative(part as f32 / 100.0)).bg(rgb(EMERALD)),
                            ))
                    })),
            )
            .child(
                view()
                    .child(label("Recent", 16.0, INK, FontWeight::SEMIBOLD))
                    .children((0..6).map(|i| tx_row(move || &transactions()[i], 0.0))),
            ),
    )
}

fn activity() -> impl IntoElement {
    let filter = signal(0_usize);
    let rows = computed(move || Rc::new(filtered(filter.get())));
    let list_ref = element_ref();
    mark("activity_ready");
    view()
        .flex_1()
        .child(
            view()
                .p(px(20.0))
                .child(label("Activity", 22.0, INK, FontWeight::SEMIBOLD))
                .child(
                    text(move || format!("{} transactions", rows.with(|r| r.len())))
                        .text_size(px(14.0))
                        .text_color(rgb(MUTED)),
                )
                .child(view().h(px(16.0)))
                .child(segments(FILTERS, filter, move |i| {
                    filter.set(i);
                    list_ref.scroll_to_offset(px(0.0), false);
                })),
        )
        .child(
            list(move || rows.with(|r| r.len()), move |at| {
                tx_row(move || &transactions()[rows.with(|r| r.get(at.index()).copied().unwrap_or(0))], 20.0)
            })
            .estimated_item_size(px(64.0))
            .flex_1()
            .element_ref(&list_ref),
        )
}
