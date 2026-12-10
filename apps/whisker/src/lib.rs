//! Saldoa benchmark screens on Whisker.
mod data;
mod log;

use data::{FILTERS, RANGES, SPEND, chart, filtered, transactions};
use whisker::css::{
    AlignItems, Border, BorderStyle, Color, Display, FlexDirection, FontWeight, JustifyContent,
};
use whisker::prelude::*;
use whisker::runtime::view::Element;
use whisker_safe_area::safe_area_insets;

const PAPER: u32 = 0xF1EFE7;
const RAISED: u32 = 0xF8F7F1;
const SUNKEN: u32 = 0xE6E3D9;
const INK: u32 = 0x0E0D0B;
const MUTED: u32 = 0x55524A;
const EMERALD: u32 = 0x00724F;
const WHITE: u32 = 0xFFFFFF;

fn column() -> Css {
    Css::new().display(Display::Flex).flex_direction(FlexDirection::Column)
}
fn row() -> Css {
    Css::new().display(Display::Flex).flex_direction(FlexDirection::Row)
}
fn fill() -> Css {
    column().flex_grow(1.0).flex_shrink(1.0).flex_basis(px(0)).min_height(px(0))
}
fn centered(css: Css) -> Css {
    css.align_items(AlignItems::Center).justify_content(JustifyContent::Center)
}
fn text(size: f32, weight: u16, color: u32) -> Css {
    Css::new()
        .font_size(px(size))
        .font_weight(FontWeight::Numeric(weight))
        .color(Color::hex(color))
}
fn rule() -> Border {
    Border::new().width(px(1)).style(BorderStyle::Solid).color(Color::hex(SUNKEN))
}

#[whisker::main]
pub fn app() -> Element {
    render! { Root }
}

#[component]
fn root() -> Element {
    let tab = signal(0usize);
    let visited = signal(false);
    let insets = safe_area_insets();
    let pane = move |i: usize| {
        computed(move || {
            let css = fill();
            if tab.get() == i { css } else { css.display_none() }
        })
    };
    render! {
        View(style: computed(move || column()
            .width(vw(100)).height(vh(100))
            .background_color(Color::hex(PAPER))
            .padding_top(px(insets.get().top as f32)))
        ) {
            View(style: pane(0)) { Overview }
            Show(when: move || visited.get()) {
                View(style: pane(1)) { Activity }
            }
            View(style: computed(move || row()
                .flex_shrink(0.0)
                .background_color(Color::hex(RAISED))
                .border_top(rule())
                .padding_bottom(px(insets.get().bottom as f32)))
            ) {
                TabItem(label: "Overview", index: 0usize, tab: tab, visited: visited)
                TabItem(label: "Activity", index: 1usize, tab: tab, visited: visited)
            }
        }
    }
}

#[component]
fn tab_item(label: &'static str, index: usize, tab: RwSignal<usize>, visited: RwSignal<bool>) -> Element {
    render! {
        View(
            style: centered(column()).flex_grow(1.0).flex_basis(px(0)).height(px(56)),
            on_tap: move |_| {
                tab.set(index);
                if index == 1 {
                    visited.set(true);
                }
            },
        ) {
            Text(value: label, style: computed(move || if tab.get() == index { text(14.0, 600, EMERALD) } else { text(14.0, 400, MUTED) }))
        }
    }
}

#[component]
fn segments(labels: [&'static str; 4], selected: RwSignal<usize>) -> Element {
    render! {
        View(style: row()) {
            ForEach(
                each: || vec![0usize, 1, 2, 3],
                key: |i: &usize| *i,
                children: move |i: ReadSignal<usize>| {
                    let i = i.get_untracked();
                    render! {
                        View(
                            style: computed(move || centered(column())
                                .flex_grow(1.0).flex_basis(px(0)).height(px(36))
                                .background_color(Color::hex(if selected.get() == i { EMERALD } else { SUNKEN }))),
                            on_tap: move |_| selected.set(i),
                        ) {
                            Text(value: labels[i], style: computed(move || text(14.0, 400, if selected.get() == i { WHITE } else { INK })))
                        }
                    }
                },
            )
        }
    }
}

#[component]
fn tx_row(id: usize, inset: i32) -> Element {
    let tx = &transactions()[id];
    render! {
        View(style: row().align_items(AlignItems::Center).height(px(64)).flex_shrink(0.0)
            .padding_left(px(inset)).padding_right(px(inset)).border_bottom(rule())
        ) {
            View(style: centered(column()).width(px(36)).height(px(36)).flex_shrink(0.0)
                .margin_right(px(12)).background_color(Color::hex(SUNKEN))
            ) {
                Text(value: tx.mark, style: text(15.0, 600, INK))
            }
            View(style: column().flex_grow(1.0).flex_basis(px(0))) {
                Text(value: tx.merchant, max_lines: 1u32, style: text(15.0, 500, INK))
                Text(value: tx.meta.clone(), max_lines: 1u32, style: text(12.0, 400, MUTED))
            }
            Text(value: tx.amount.clone(), style: text(15.0, 600, if tx.income { EMERALD } else { INK }))
        }
    }
}

#[component]
fn overview() -> Element {
    let range = signal(0usize);
    on_mount(|| log::marker("home_ready"));
    render! {
        ScrollView(style: fill()) {
            View(style: column().padding(px(20)).gap(px(24))) {
                View(style: column()) {
                    Text(value: "Good morning", style: text(14.0, 400, MUTED))
                    Text(value: "Saldoa", style: text(22.0, 600, INK))
                }
                View(style: column()) {
                    Text(value: "NET WORTH", style: text(11.0, 400, MUTED))
                    Text(value: "₹24,86,320", style: text(40.0, 700, INK))
                    Text(value: "+₹42,180 this month", style: text(14.0, 400, EMERALD))
                }
                Segments(labels: RANGES, selected: range)
                View(style: row().height(px(132)).align_items(AlignItems::FlexEnd).gap(px(2))) {
                    ForEach(
                        each: || (0..48usize).collect::<Vec<_>>(),
                        key: |j: &usize| *j,
                        children: move |j: ReadSignal<usize>| {
                            let j = j.get_untracked();
                            render! {
                                View(style: computed(move || Css::new()
                                    .flex_grow(1.0).flex_basis(px(0))
                                    .height(px(chart(range.get(), j)))
                                    .background_color(Color::hex(if j == 47 { INK } else { EMERALD }))))
                            }
                        },
                    )
                }
                View(style: row().gap(px(12))) {
                    Tile(label: "Income", value: "₹1,84,000")
                    Tile(label: "Spending", value: "₹96,420")
                }
                View(style: column().gap(px(12))) {
                    Text(value: "Where it went", style: text(16.0, 600, INK))
                    ForEach(
                        each: || (0..SPEND.len()).collect::<Vec<_>>(),
                        key: |i: &usize| *i,
                        children: |i: ReadSignal<usize>| {
                            let (name, amount, share) = SPEND[i.get_untracked()];
                            render! {
                                View(style: column().gap(px(6))) {
                                    View(style: row().justify_content(JustifyContent::SpaceBetween)) {
                                        Text(value: name, style: text(14.0, 400, INK))
                                        Text(value: amount, style: text(14.0, 400, INK))
                                    }
                                    View(style: column().height(px(6)).background_color(Color::hex(SUNKEN))) {
                                        View(style: Css::new().height(px(6)).width(percent(share)).background_color(Color::hex(EMERALD)))
                                    }
                                }
                            }
                        },
                    )
                }
                View(style: column()) {
                    Text(value: "Recent", style: text(16.0, 600, INK))
                    ForEach(
                        each: || (0..6usize).collect::<Vec<_>>(),
                        key: |i: &usize| *i,
                        children: |i: ReadSignal<usize>| render! { TxRow(id: i.get_untracked(), inset: 0) },
                    )
                }
            }
        }
    }
}

#[component]
fn tile(label: &'static str, value: &'static str) -> Element {
    render! {
        View(style: column().flex_grow(1.0).flex_basis(px(0)).padding(px(16)).background_color(Color::hex(RAISED))) {
            Text(value: label, style: text(13.0, 400, MUTED))
            Text(value: value, style: text(20.0, 600, INK))
        }
    }
}

#[component]
fn activity() -> Element {
    let filter = signal(0usize);
    let rows = computed(move || filtered(filter.get()));
    let list = ListHandle::<usize>::new();
    on_mount(|| log::marker("activity_ready"));
    let handle = list.clone();
    effect(move || {
        filter.get();
        let _ = handle.scroll_to(ListScrollTarget::Start, ScrollBehavior::Instant);
    });
    render! {
        View(style: fill()) {
            View(style: column().padding(px(20)).flex_shrink(0.0)) {
                Text(value: "Activity", style: text(22.0, 600, INK))
                Text(value: computed(move || format!("{} transactions", rows.with(Vec::len))), style: text(14.0, 400, MUTED))
                View(style: Css::new().height(px(16)))
                Segments(labels: FILTERS, selected: filter)
            }
            List(
                each: move || rows.get(),
                key: |id: &usize| *id,
                children: |id: ReadSignal<usize>| render! { TxRow(id: id.get_untracked(), inset: 20) },
                list_ref: list.r(),
                style: fill(),
            )
        }
    }
}
