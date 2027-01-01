// SPEC2.md, Data.
import 'dart:typed_data';

const merchants = [
  'Swiggy', 'Zomato', 'BigBasket', 'Amazon', 'Flipkart', 'Uber', 'Ola', //
  'IRCTC', 'Airtel', 'Jio', 'BESCOM', 'Netflix', 'Spotify', 'Apollo',
  'Decathlon', 'Croma', 'Blinkit', 'Zepto', 'MakeMyTrip', 'PVR',
];
const categories = ['Food and dining', 'Groceries', 'Shopping', 'Transport', 'Bills', 'Health', 'Entertainment', 'Transfers'];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const transactionCount = 10000;

/// Indian grouping (last 3 digits, then pairs), built in a StringBuffer (no string concatenation in a loop).
String inr(int value) {
  final s = value.toString();
  if (s.length <= 3) return '₹$s';
  final head = s.length - 3, out = StringBuffer('₹');
  var i = head % 2 == 0 ? 2 : 1;
  out.write(s.substring(0, i));
  for (; i < head; i += 2) {
    out..write(',')..write(s.substring(i, i + 2));
  }
  out..write(',')..write(s.substring(head));
  return out.toString();
}

String signed(int value) => '${value < 0 ? '−' : '+'}${inr(value.abs())}';

class Tx {
  Tx(int i)
    : id = i,
      income = i % 9 == 4,
      review = i % 13 == 6,
      merchant = i % 9 == 4 ? 'Salary credit' : merchants[(i * 7) % 20],
      category = i % 9 == 4 ? 'Income' : categories[(i * 5) % 8],
      value = i % 9 == 4 ? 20000 + (i * 7919) % 60000 : -(40 + (i * 7919) % 4960) {
    initials = merchant.substring(0, 2).toUpperCase();
    final time = '${1 + (i * 5) % 12}:${((i * 17) % 60).toString().padLeft(2, '0')} ${i % 2 == 0 ? 'pm' : 'am'}';
    meta = review ? 'Needs a category · $time' : '$category · $time';
    amount = signed(value);
    search = '${merchant.toLowerCase()}\n${category.toLowerCase()}';
  }
  final int id;
  final bool income, review;
  final String merchant, category;
  final int value;
  late final String initials, meta, amount, search;
}

final List<Tx> transactions = List.generate(transactionCount, Tx.new, growable: false);

String dayLabel(int g) => switch (g) {
  0 => 'Today',
  1 => 'Yesterday',
  _ => '${28 - g % 28} ${months[11 - (g ~/ 28) % 12]}',
};

const filterLabels = ['All', 'Money out', 'Money in', 'To review · 769'];

bool passes(Tx t, int filter) => switch (filter) {
  1 => !t.income,
  2 => t.income,
  3 => t.review,
  _ => true,
};

// List item kinds. Row kinds carry the card position in their low bits.
const kSummary = 0, kReviewHeader = 1, kDayHeader = 2, kRow = 3, kReviewRow = 4;
const kFirst = 8, kLast = 16;

/// Activity's list as flat arrays: what each item is, and its transaction or group.
class Items {
  Items(this.kind, this.ref, this.label);
  final Uint8List kind;
  final Int32List ref;
  final List<String?> label; // header totals, by item
  int get length => kind.length;

  static Items build(int filter, String query) {
    final q = query.trim().toLowerCase();
    final kinds = <int>[], refs = <int>[], labels = <String?>[];
    void card(List<int> ids, int rowKind) {
      for (var j = 0; j < ids.length; j++) {
        kinds.add(rowKind | (j == 0 ? kFirst : 0) | (j == ids.length - 1 ? kLast : 0));
        refs.add(ids[j]);
        labels.add(null);
      }
    }

    if (filter == 0 && q.isEmpty) {
      kinds.add(kSummary); refs.add(0); labels.add(null);
      kinds.add(kReviewHeader); refs.add(0); labels.add('2');
      card(const [6, 19], kReviewRow);
    }
    final ids = <int>[];
    for (var g = 0; g * 6 < transactionCount; g++) {
      ids.clear();
      var total = 0;
      for (var i = g * 6; i < g * 6 + 6 && i < transactionCount; i++) {
        final t = transactions[i];
        if (!passes(t, filter) || (q.isNotEmpty && !t.search.contains(q))) continue;
        ids.add(i);
        total += t.value;
      }
      if (ids.isEmpty) continue;
      kinds.add(kDayHeader); refs.add(g); labels.add(signed(total));
      card(ids, kRow);
    }
    return Items(Uint8List.fromList(kinds), Int32List.fromList(refs), labels);
  }
}
