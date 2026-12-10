import 'package:dartnative/dartnative.dart';

import 'dartnative_plugin_registrant.dart';
import 'data.dart';

const paper = Color(0xFFF1EFE7), raised = Color(0xFFF8F7F1), sunken = Color(0xFFE6E3D9);
const ink = Color(0xFF0E0D0B), inkMuted = Color(0xFF55524A), emerald = Color(0xFF00724F);

TextStyle ts(double size, {Color color = ink, FontWeight weight = FontWeight.w400}) =>
    TextStyle(fontSize: size, color: color, fontWeight: weight);

void main() {
  DartNativePluginRegistrant.registerAll();
  SystemChrome.defaultStyle = const SystemUiOverlayStyle(
    statusBarColor: Colors.transparent,
    statusBarBrightness: Brightness.light,
    statusBarIconBrightness: Brightness.dark,
    systemNavigationBarColor: Colors.transparent,
    systemNavigationBarIconBrightness: Brightness.dark,
  );
  runApp(const BenchApp());
}

/// Logs a marker once the first frame holding this widget has been built.
void mark(String name) => WidgetsBinding.instance.addPostFrameCallback((_) => print('SALDOABENCH $name'));

class BenchApp extends StatelessWidget {
  const BenchApp({super.key});
  @override
  Widget build(BuildContext context) =>
      App(debugShowCheckedModeBanner: false, themeMode: ThemeMode.light, theme: ThemeData.light(), home: const Shell());
}

class Shell extends StatefulWidget {
  const Shell({super.key});
  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> {
  int tab = 0;
  bool visited = false;

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: paper,
    brightness: Brightness.light,
    body: SafeArea(
      bottom: false,
      child: IndexedStack(index: tab, children: [const Overview(), visited ? const Activity() : const SizedBox()]),
    ),
    // DartNative already keeps this bar above the gesture area, so no SafeArea here. Its Border draws every side, so
    // the top rule is a box.
    bottomNavigationBar: Container(
      color: raised,
      child: SizedBox(
        height: 57,
        child: Column(
          children: [
            Container(height: 1, color: sunken),
            SizedBox(
              height: 56,
              child: Row(
                children: [
                  for (final (i, l) in const ['Overview', 'Activity'].indexed) _tab(i, l),
                ],
              ),
            ),
          ],
        ),
      ),
    ),
  );

  Widget _tab(int i, String label) => Expanded(
    child: GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => setState(() {
        tab = i;
        visited = visited || i == 1;
      }),
      child: Center(
        child: Text(
          label,
          style: ts(14, color: tab == i ? emerald : inkMuted, weight: tab == i ? FontWeight.w600 : FontWeight.w400),
        ),
      ),
    ),
  );
}

class Segments extends StatelessWidget {
  const Segments({super.key, required this.labels, required this.selected, required this.onSelect});
  final List<String> labels;
  final int selected;
  final ValueChanged<int> onSelect;
  @override
  Widget build(BuildContext context) => Row(
    children: [
      for (final (i, label) in labels.indexed)
        Expanded(
          child: GestureDetector(
            onTap: () => onSelect(i),
            child: Container(
              height: 36,
              color: i == selected ? emerald : sunken,
              alignment: Alignment.center,
              child: Text(label, style: ts(14, color: i == selected ? Colors.white : ink)),
            ),
          ),
        ),
    ],
  );
}

class TxRow extends StatelessWidget {
  const TxRow(this.tx, {super.key, this.inset = 0});
  final Tx tx;
  final double inset;
  @override
  Widget build(BuildContext context) => Column(
    children: [
      Container(
        height: 63,
        padding: EdgeInsets.symmetric(horizontal: inset),
        child: Row(
          children: [
            Container(
              width: 36,
              height: 36,
              color: sunken,
              alignment: Alignment.center,
              child: Text(tx.mark, style: ts(15, weight: FontWeight.w600)),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(tx.merchant, maxLines: 1, style: ts(15, weight: FontWeight.w500)),
                  Text(tx.meta, maxLines: 1, style: ts(12, color: inkMuted)),
                ],
              ),
            ),
            Text(
              tx.amount,
              style: ts(15, color: tx.income ? emerald : ink, weight: FontWeight.w600),
            ),
          ],
        ),
      ),
      Container(height: 1, color: sunken),
    ],
  );
}

class Overview extends StatefulWidget {
  const Overview({super.key});
  @override
  State<Overview> createState() => _OverviewState();
}

class _OverviewState extends State<Overview> {
  int range = 0;

  @override
  void initState() {
    super.initState();
    mark('home_ready');
  }

  @override
  Widget build(BuildContext context) => SingleChildScrollView(
    padding: const EdgeInsets.all(20),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 24,
      children: [
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Good morning', style: ts(14, color: inkMuted)),
            Text('Saldoa', style: ts(22, weight: FontWeight.w600)),
          ],
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('NET WORTH', style: ts(11, color: inkMuted)),
            Text('₹24,86,320', style: ts(40, weight: FontWeight.w700)),
            Text('+₹42,180 this month', style: ts(14, color: emerald)),
          ],
        ),
        Segments(labels: ranges, selected: range, onSelect: (i) => setState(() => range = i)),
        SizedBox(
          height: 132,
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            spacing: 2,
            children: [
              for (var j = 0; j < 48; j++)
                Expanded(
                  child: Container(height: chart(range, j), color: j == 47 ? ink : emerald),
                ),
            ],
          ),
        ),
        Row(
          spacing: 12,
          children: [
            for (final (label, value) in const [('Income', '₹1,84,000'), ('Spending', '₹96,420')])
              Expanded(
                child: Container(
                  color: raised,
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(label, style: ts(13, color: inkMuted)),
                      Text(value, style: ts(20, weight: FontWeight.w600)),
                    ],
                  ),
                ),
              ),
          ],
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 12,
          children: [
            Text('Where it went', style: ts(16, weight: FontWeight.w600)),
            for (final (name, amount, part) in spend)
              Column(
                spacing: 6,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(name, style: ts(14)),
                      Text(amount, style: ts(14)),
                    ],
                  ),
                  Container(
                    height: 6,
                    color: sunken,
                    alignment: Alignment.centerLeft,
                    child: FractionallySizedBox(
                      widthFactor: part,
                      child: Container(color: emerald),
                    ),
                  ),
                ],
              ),
          ],
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Recent', style: ts(16, weight: FontWeight.w600)),
            for (var i = 0; i < 6; i++) TxRow(transactions[i]),
          ],
        ),
      ],
    ),
  );
}

class Activity extends StatefulWidget {
  const Activity({super.key});
  @override
  State<Activity> createState() => _ActivityState();
}

class _ActivityState extends State<Activity> {
  int filter = 0;
  List<Tx> rows = transactions;
  final scroll = ScrollController();

  @override
  void initState() {
    super.initState();
    mark('activity_ready');
  }

  @override
  void dispose() {
    scroll.dispose();
    super.dispose();
  }

  void _choose(int i) {
    setState(() {
      filter = i;
      rows = filtered(i);
    });
    scroll.jumpTo(0);
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Activity', style: ts(22, weight: FontWeight.w600)),
            Text('${rows.length} transactions', style: ts(14, color: inkMuted)),
            const SizedBox(height: 16),
            Segments(labels: filters, selected: filter, onSelect: _choose),
          ],
        ),
      ),
      Expanded(
        child: ListView.builder(
          controller: scroll,
          padding: EdgeInsets.zero,
          itemExtent: 64,
          itemCount: rows.length,
          itemBuilder: (_, i) => TxRow(rows[i], inset: 20),
        ),
      ),
    ],
  );
}
