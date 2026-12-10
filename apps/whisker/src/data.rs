//! Deterministic data from SPEC.md.
use std::sync::OnceLock;

const MERCHANTS: [&str; 20] = [
    "Swiggy", "Zomato", "BigBasket", "Amazon", "Flipkart", "Uber", "Ola", "IRCTC", "Airtel", "Jio",
    "BESCOM", "Netflix", "Spotify", "Apollo", "Decathlon", "Croma", "Blinkit", "Zepto",
    "MakeMyTrip", "PVR",
];
const CATEGORIES: [&str; 8] = [
    "Food", "Groceries", "Shopping", "Travel", "Bills", "Health", "Fun", "Transfer",
];
const MONTHS: [&str; 12] = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

pub struct Tx {
    pub income: bool,
    pub review: bool,
    pub merchant: &'static str,
    pub mark: &'static str,
    pub meta: String,
    pub amount: String,
}

fn inr(value: usize) -> String {
    let s = value.to_string();
    if s.len() <= 3 {
        return format!("₹{s}");
    }
    let (mut head, tail) = s.split_at(s.len() - 3);
    let mut out = tail.to_string();
    while head.len() > 2 {
        let (rest, pair) = head.split_at(head.len() - 2);
        out = format!("{pair},{out}");
        head = rest;
    }
    format!("₹{head},{out}")
}

fn make(i: usize) -> Tx {
    let income = i % 9 == 4;
    let merchant = if income { "Salary credit" } else { MERCHANTS[(i * 7) % 20] };
    let category = if income { "Income" } else { CATEGORIES[(i * 5) % 8] };
    let rupees = if income { 20000 + (i * 7919) % 60000 } else { 40 + (i * 7919) % 4960 };
    let day = 28 - (i / 6) % 28;
    let month = MONTHS[11 - (i / 168) % 12];
    Tx {
        income,
        review: i % 13 == 6,
        merchant,
        mark: &merchant[..1],
        meta: format!("{category} · {day} {month}"),
        amount: format!("{}{}", if income { "+" } else { "−" }, inr(rupees)),
    }
}

pub fn transactions() -> &'static [Tx] {
    static ALL: OnceLock<Vec<Tx>> = OnceLock::new();
    ALL.get_or_init(|| (0..10_000).map(make).collect())
}

pub fn filtered(f: usize) -> Vec<usize> {
    let all = transactions();
    (0..all.len())
        .filter(|&i| match f {
            1 => all[i].income,
            2 => !all[i].income,
            3 => all[i].review,
            _ => true,
        })
        .collect()
}

pub const FILTERS: [&str; 4] = ["All", "Income", "Spending", "Review"];
pub const RANGES: [&str; 4] = ["1M", "3M", "6M", "1Y"];
pub fn chart(range: usize, j: usize) -> f32 {
    (24 + (j * 37 + range * 53) % 60 + j) as f32
}
pub const SPEND: [(&str, &str, i32); 5] = [
    ("Food", "₹18,240", 82),
    ("Groceries", "₹14,310", 64),
    ("Shopping", "₹11,480", 51),
    ("Bills", "₹8,560", 38),
    ("Travel", "₹4,930", 22),
];
