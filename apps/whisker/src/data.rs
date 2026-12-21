//! SPEC2.md, Data: the same generator as apps/reactnative/src/data.ts.
use std::sync::OnceLock;

const MERCHANTS: [&str; 20] = [
    "Swiggy", "Zomato", "BigBasket", "Amazon", "Flipkart", "Uber", "Ola", "IRCTC", "Airtel", "Jio",
    "BESCOM", "Netflix", "Spotify", "Apollo", "Decathlon", "Croma", "Blinkit", "Zepto",
    "MakeMyTrip", "PVR",
];
const CATEGORIES: [&str; 8] = [
    "Food and dining", "Groceries", "Shopping", "Transport", "Bills", "Health", "Entertainment", "Transfers",
];
const MONTHS: [&str; 12] = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
pub const COUNT: usize = 10_000;
pub const FILTERS: [&str; 4] = ["All", "Money out", "Money in", "To review · 769"];

pub struct Tx {
    pub income: bool,
    pub review: bool,
    pub merchant: &'static str,
    pub initials: String,
    pub meta: String,
    pub amount: String,
    pub value: i64,
    pub search: String,
}

pub fn inr(value: i64) -> String {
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

pub fn signed(v: i64) -> String {
    format!("{}{}", if v < 0 { "−" } else { "+" }, inr(v.abs()))
}

fn make(i: usize) -> Tx {
    let income = i % 9 == 4;
    let review = i % 13 == 6;
    let merchant = if income { "Salary credit" } else { MERCHANTS[(i * 7) % 20] };
    let category = if income { "Income" } else { CATEGORIES[(i * 5) % 8] };
    let value = if income { 20000 + ((i * 7919) % 60000) as i64 } else { -(40 + ((i * 7919) % 4960) as i64) };
    let time = format!("{}:{:02} {}", 1 + (i * 5) % 12, (i * 17) % 60, if i % 2 == 0 { "pm" } else { "am" });
    Tx {
        income,
        review,
        merchant,
        value,
        initials: merchant.chars().take(2).collect::<String>().to_uppercase(),
        meta: if review { format!("Needs a category · {time}") } else { format!("{category} · {time}") },
        amount: signed(value),
        search: format!("{}\n{}", merchant.to_lowercase(), category.to_lowercase()),
    }
}

pub fn transactions() -> &'static [Tx] {
    static TX: OnceLock<Vec<Tx>> = OnceLock::new();
    TX.get_or_init(|| (0..COUNT).map(make).collect())
}

pub fn day_label(g: usize) -> String {
    match g {
        0 => "Today".into(),
        1 => "Yesterday".into(),
        _ => format!("{} {}", 28 - (g % 28), MONTHS[11 - (g / 28) % 12]),
    }
}

fn passes(t: &Tx, f: usize) -> bool {
    match f {
        1 => !t.income,
        2 => t.income,
        3 => t.review,
        _ => true,
    }
}

#[derive(Clone, PartialEq)]
pub enum Item {
    Summary,
    Header { key: String, title: String, total: String, review: bool },
    Row { key: String, id: usize, first: bool, last: bool, review: bool },
}

impl Item {
    pub fn key(&self) -> String {
        match self {
            Item::Summary => "summary".into(),
            // The day total and the card edges change with the filter and search; Whisker keeps an item's
            // Owner while its key stays, so they are part of the key.
            Item::Header { key, total, .. } => format!("{key}:{total}"),
            Item::Row { key, first, last, .. } => format!("{key}:{}{}", *first as u8, *last as u8),
        }
    }
    /// SPEC2.md, Activity: summary 62, header 52, row 65 (66 when it closes a card).
    pub fn height(&self) -> f32 {
        match self {
            Item::Summary => 62.0,
            Item::Header { .. } => 52.0,
            Item::Row { last, .. } => if *last { 66.0 } else { 65.0 },
        }
    }
}

pub fn build_items(filter: usize, query: &str) -> Vec<Item> {
    let q = query.trim().to_lowercase();
    let tx = transactions();
    let mut items = Vec::new();
    let card = |items: &mut Vec<Item>, ids: &[usize], review: bool, prefix: &str| {
        for (j, &id) in ids.iter().enumerate() {
            items.push(Item::Row { key: format!("{prefix}{id}"), id, first: j == 0, last: j == ids.len() - 1, review });
        }
    };
    if filter == 0 && q.is_empty() {
        items.push(Item::Summary);
        items.push(Item::Header { key: "review".into(), title: "To review".into(), total: "2".into(), review: true });
        card(&mut items, &[6, 19], true, "r");
    }
    let mut g = 0;
    while g * 6 < COUNT {
        let mut ids = Vec::new();
        let mut total = 0;
        for i in g * 6..(g * 6 + 6).min(COUNT) {
            let t = &tx[i];
            if !passes(t, filter) || (!q.is_empty() && !t.search.contains(&q)) {
                continue;
            }
            ids.push(i);
            total += t.value;
        }
        if !ids.is_empty() {
            items.push(Item::Header { key: format!("g{g}"), title: day_label(g), total: signed(total), review: false });
            card(&mut items, &ids, false, "t");
        }
        g += 1;
    }
    items
}
