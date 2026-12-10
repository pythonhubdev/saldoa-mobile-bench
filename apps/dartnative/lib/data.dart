const merchants = [
  'Swiggy', 'Zomato', 'BigBasket', 'Amazon', 'Flipkart', 'Uber', 'Ola', //
  'IRCTC', 'Airtel', 'Jio', 'BESCOM', 'Netflix', 'Spotify', 'Apollo',
  'Decathlon', 'Croma', 'Blinkit', 'Zepto', 'MakeMyTrip', 'PVR',
];
const categories = ['Food', 'Groceries', 'Shopping', 'Travel', 'Bills', 'Health', 'Fun', 'Transfer'];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const transactionCount = 10000;

class Tx {
  const Tx(this.id, this.income, this.review, this.merchant, this.mark, this.meta, this.amount);
  final int id;
  final bool income;
  final bool review;
  final String merchant;
  final String mark;
  final String meta;
  final String amount;
}

String inr(int value) {
  final s = value.toString();
  if (s.length <= 3) return '₹$s';
  var head = s.substring(0, s.length - 3);
  var out = s.substring(s.length - 3);
  while (head.length > 2) {
    out = '${head.substring(head.length - 2)},$out';
    head = head.substring(0, head.length - 2);
  }
  return '₹$head,$out';
}

Tx _make(int i) {
  final income = i % 9 == 4;
  final merchant = income ? 'Salary credit' : merchants[(i * 7) % 20];
  final category = income ? 'Income' : categories[(i * 5) % 8];
  final rupees = income ? 20000 + (i * 7919) % 60000 : 40 + (i * 7919) % 4960;
  final day = 28 - (i ~/ 6) % 28;
  final month = months[11 - (i ~/ 168) % 12];
  return Tx(i, income, i % 13 == 6, merchant, merchant[0], '$category · $day $month',
      '${income ? '+' : '−'}${inr(rupees)}');
}

final List<Tx> transactions = List.generate(transactionCount, _make, growable: false);

const filters = ['All', 'Income', 'Spending', 'Review'];
List<Tx> filtered(int f) => switch (f) {
  1 => transactions.where((t) => t.income).toList(),
  2 => transactions.where((t) => !t.income).toList(),
  3 => transactions.where((t) => t.review).toList(),
  _ => transactions,
};

const ranges = ['1M', '3M', '6M', '1Y'];
double chart(int range, int j) => (24 + (j * 37 + range * 53) % 60 + j).toDouble();
const spend = [
  ('Food', '₹18,240', .82), ('Groceries', '₹14,310', .64), ('Shopping', '₹11,480', .51), //
  ('Bills', '₹8,560', .38), ('Travel', '₹4,930', .22),
];
