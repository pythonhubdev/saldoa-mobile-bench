import 'package:dartnative/dartnative.dart';

import 'dartnative_plugin_registrant.dart';
import 'data.dart';

const paper = Color(0xFFF1EFE7), raised = Color(0xFFF8F7F1), sunken = Color(0xFFE6E3D9);
const ink = Color(0xFF0E0D0B), inkMuted = Color(0xFF55524A), emerald = Color(0xFF00724F);

// Constant, so that a rebuild allocates no styles.
const ink14w400 = TextStyle(fontSize: 14, color: ink, fontWeight: FontWeight.w400);
const ink15w600 = TextStyle(fontSize: 15, color: ink, fontWeight: FontWeight.w600);
const ink15w500 = TextStyle(fontSize: 15, color: ink, fontWeight: FontWeight.w500);
const inkMuted12w400 = TextStyle(fontSize: 12, color: inkMuted, fontWeight: FontWeight.w400);
const emerald15w600 = TextStyle(fontSize: 15, color: emerald, fontWeight: FontWeight.w600);
const inkMuted14w400 = TextStyle(fontSize: 14, color: inkMuted, fontWeight: FontWeight.w400);
const ink22w600 = TextStyle(fontSize: 22, color: ink, fontWeight: FontWeight.w600);
const inkMuted11w400 = TextStyle(fontSize: 11, color: inkMuted, fontWeight: FontWeight.w400);
const ink40w700 = TextStyle(fontSize: 40, color: ink, fontWeight: FontWeight.w700);
const emerald14w400 = TextStyle(fontSize: 14, color: emerald, fontWeight: FontWeight.w400);
const inkMuted13w400 = TextStyle(fontSize: 13, color: inkMuted, fontWeight: FontWeight.w400);
const ink20w600 = TextStyle(fontSize: 20, color: ink, fontWeight: FontWeight.w600);
const ink16w600 = TextStyle(fontSize: 16, color: ink, fontWeight: FontWeight.w600);
const tabOnStyle = TextStyle(fontSize: 14, color: emerald, fontWeight: FontWeight.w600);
const tabOffStyle = TextStyle(fontSize: 14, color: inkMuted, fontWeight: FontWeight.w400);
const segmentOnStyle = TextStyle(fontSize: 14, color: Colors.white, fontWeight: FontWeight.w400);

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

  void _choose(int i) => setState(() {
    tab = i;
    visited = visited || i == 1;
  });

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
                  for (final (i, l) in const ['Overview', 'Activity'].indexed) Expanded(child: TabButton(label: l, on: tab == i, onTap: () => _choose(i))),
                ],
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

class TabButton extends StatelessWidget {
  const TabButton({super.key, required this.label, required this.on, required this.onTap});
  final String label;
  final bool on;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => GestureDetector(
    behavior: HitTestBehavior.opaque,
    onTap: onTap,
    child: Center(child: Text(label, style: on ? tabOnStyle : tabOffStyle)),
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
              child: Text(label, style: i == selected ? segmentOnStyle : ink14w400),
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
              child: Text(tx.mark, style: ink15w600),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(tx.merchant, maxLines: 1, style: ink15w500),
                  Text(tx.meta, maxLines: 1, style: inkMuted12w400),
                ],
              ),
            ),
            Text(
              tx.amount,
              style: tx.income ? emerald15w600 : ink15w600,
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
            Text('Good morning', style: inkMuted14w400),
            Text('Saldoa', style: ink22w600),
          ],
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('NET WORTH', style: inkMuted11w400),
            Text('₹24,86,320', style: ink40w700),
            Text('+₹42,180 this month', style: emerald14w400),
          ],
        ),
        const RangeChart(),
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
                      Text(label, style: inkMuted13w400),
                      Text(value, style: ink20w600),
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
            Text('Where it went', style: ink16w600),
            for (final (name, amount, part) in spend)
              Column(
                spacing: 6,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(name, style: ink14w400),
                      Text(amount, style: ink14w400),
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
            Text('Recent', style: ink16w600),
            for (var i = 0; i < 6; i++) TxRow(transactions[i]),
          ],
        ),
      ],
    ),
  );
}

/// Holds the range state, so that a tap rebuilds only the cells and the chart.
class RangeChart extends StatefulWidget {
  const RangeChart({super.key});
  @override
  State<RangeChart> createState() => _RangeChartState();
}

class _RangeChartState extends State<RangeChart> {
  int range = 0;

  @override
  Widget build(BuildContext context) => Column(
    spacing: 24,
    children: [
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
    ],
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
            Text('Activity', style: ink22w600),
            Text('${rows.length} transactions', style: inkMuted14w400),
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
