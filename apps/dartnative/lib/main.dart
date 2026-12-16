// Saldoa benchmark app (SPEC2.md) in DartNative.
import 'package:dartnative/dartnative.dart';

import 'dartnative_plugin_registrant.dart';

import 'data.dart';

// Tokens
const bg = Color(0xFFF1EFE7), surface = Color(0xFFF8F7F1), sunken = Color(0xFFE6E3D9), border = Color(0xFFD6D2C6);
const text = Color(0xFF0E0D0B), muted = Color(0xFF55524A), faint = Color(0xFF8D897D);
const brand = Color(0xFF00724F), brandSoft = Color(0xFF7FBFA6), brandWash = Color(0xFFDCEBE3);
const gain = Color(0xFF2F8F3A), gainText = Color(0xFF26762F), gainWash = Color(0xFFE2EFE0);
const loss = Color(0xFFC5392B), warn = Color(0xFFB5872A), warnText = Color(0xFF77580C);
const attention = Color(0xFFF6EBD3), reviewBorder = Color(0xFFE7D3A6), reviewFill = Color(0xFFFBF4E4);

// Type: constant, so a rebuild allocates no styles.
TextStyle _s(String f, double size, double lh, FontWeight w, Color c, {double ls = 0, bool italic = false}) =>
    TextStyle(fontFamily: f, fontSize: size, height: lh / size, fontWeight: w, color: c, letterSpacing: ls,
        fontStyle: italic ? FontStyle.italic : FontStyle.normal);
const w4 = FontWeight.w400, w5 = FontWeight.w500, w6 = FontWeight.w600;
final body12Muted = _s('Geist', 12, 16, w4, muted), body12Faint = _s('Geist', 12, 16, w4, faint);
final body12w5Muted = _s('Geist', 12, 16, w5, muted), body12w5Faint = _s('Geist', 12, 16, w5, faint);
final body12w5Brand = _s('Geist', 12, 16, w5, brand), body12w5Bg = _s('Geist', 12, 16, w5, bg);
final body12Warn = _s('Geist', 12, 16, w4, warnText), body13Bg = _s('Geist', 13, 16, w4, bg);
final body14 = _s('Geist', 14, 20, w4, text), body14Muted = _s('Geist', 14, 20, w4, muted);
final body14Faint = _s('Geist', 14, 20, w4, faint), body14Prompt = _s('Geist', 14, 20, w4, const Color(0xFFA8A59B));
final body14w5 = _s('Geist', 14, 20, w5, text), body14w5Brand = _s('Geist', 14, 20, w5, brand);
final body14w6 = _s('Geist', 14, 20, w6, text), body14w6Muted = _s('Geist', 14, 20, w6, muted);
final body14w6Warn = _s('Geist', 14, 20, w6, warnText), body14w6Bg = _s('Geist', 14, 20, w6, bg);
final body16Muted = _s('Geist', 16, 24, w4, muted), body16w5 = _s('Geist', 16, 24, w5, text);
final body16w5OnBrand = _s('Geist', 16, 24, w5, const Color(0xFFFFFFFF)), body16w6 = _s('Geist', 16, 24, w6, text);
final body18w6 = _s('Geist', 18, 28, w6, text, ls: -0.18), body20w5 = _s('Geist', 20, 24, w5, text, ls: -0.4);
final body24w5 = _s('Geist', 24, 32, w5, text, ls: -0.48);
final num11Faint = _s('GeistMono', 11, 16, w4, faint, ls: 0.66), num12Faint = _s('GeistMono', 12, 16, w4, faint);
final num12Date = _s('GeistMono', 12, 16, w4, faint, ls: 0.72), num12w5Gain = _s('GeistMono', 12, 16, w5, gainText);
final num13Muted = _s('GeistMono', 13, 16, w4, muted), num13w6White = _s('GeistMono', 13, 16, w6, const Color(0xFFFFFFFF));
final num14w5 = _s('GeistMono', 14, 20, w5, text), num14w5Gain = _s('GeistMono', 14, 20, w5, gainText);
final num16 = _s('GeistMono', 16, 24, w4, text), num16w5 = _s('GeistMono', 16, 24, w5, text);
final num16w5Gain = _s('GeistMono', 16, 24, w5, gainText);
final num20Faint = _s('GeistMono', 20, 24, w4, faint), num24Faint = _s('GeistMono', 24, 28, w4, faint);
final num32w5 = _s('GeistMono', 32, 40, w5, text, ls: -0.96), num40w5 = _s('GeistMono', 40, 48, w5, text, ls: -1.2);
final display32 = _s('SourceSerif', 32, 40, w4, text, ls: -0.5);
final display32Brand = _s('SourceSerif', 32, 40, w4, brand, ls: -0.5, italic: true);

// Icons (assets/icons.json)
const iEye = 0xE000, iBell = 0xE001, iChevron = 0xE002, iSettings = 0xE003, iExport = 0xE004, iPlus = 0xE005;
const iSearch = 0xE006, iTrendUp = 0xE007, iArrowRight = 0xE008, iSparkle = 0xE009, iHome = 0xE00A;
const iActivity = 0xE00B, iCompanion = 0xE00C, iWealth = 0xE00D, iInsights = 0xE00E, iLogoUpper = 0xE00F, iLogoLower = 0xE010;

class Icon extends StatelessWidget {
  const Icon(this.code, this.size, this.color, {super.key});
  final int code;
  final double size;
  final Color color;
  @override
  Widget build(BuildContext context) => Text(String.fromCharCode(code),
      style: TextStyle(fontFamily: 'SaldoaIcons', fontSize: size, height: 1, color: color));
}

class LogoMark extends StatelessWidget {
  const LogoMark(this.size, {super.key});
  final double size;
  @override
  Widget build(BuildContext context) =>
      Stack(children: [Icon(iLogoUpper, size, brand), Icon(iLogoLower, size, brandSoft)]);
}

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

/// Logs a marker once the first frame holding this widget has been rasterized and presented.
void mark(String name) => WidgetsBinding.instance.addPostFrameCallback((_) => print('SALDOABENCH $name'));

class BenchApp extends StatelessWidget {
  const BenchApp({super.key});
  @override
  Widget build(BuildContext context) =>
      App(debugShowCheckedModeBanner: false, themeMode: ThemeMode.light, theme: ThemeData.light(), home: const Root());
}

class Root extends StatefulWidget {
  const Root({super.key});
  @override
  State<Root> createState() => _RootState();
}

class _RootState extends State<Root> {
  bool signedIn = false;
  @override
  Widget build(BuildContext context) => ColoredBox(
    color: bg,
    child: signedIn ? const Shell() : Welcome(onLogIn: () => setState(() => signedIn = true)),
  );
}

// ───────────────────────────── Welcome ─────────────────────────────

class Welcome extends StatefulWidget {
  const Welcome({super.key, required this.onLogIn});
  final VoidCallback onLogIn;
  @override
  State<Welcome> createState() => _WelcomeState();
}

class _WelcomeState extends State<Welcome> with SingleTickerProviderStateMixin {
  late final AnimationController enter = AnimationController(vsync: this, duration: const Duration(milliseconds: 1400))
    ..forward();

  @override
  void initState() {
    super.initState();
    mark('welcome_ready');
  }

  @override
  void dispose() {
    enter.dispose();
    super.dispose();
  }

  /// Rise 12 and fade in over 900 ms after [delay] ms (SPEC2.md, Welcome 5).
  Widget rise(int delay, Widget child) {
    final curve = CurvedAnimation(
      parent: enter,
      curve: Interval(delay / 1400, (delay + 900) / 1400, curve: const Cubic(.3, .7, .3, 1)),
    );
    return AnimatedBuilder(
      animation: curve,
      child: child,
      builder: (_, c) => Opacity(
        opacity: curve.value,
        child: Transform.translate(offset: Offset(0, 12 * (1 - curve.value)), child: c),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final pad = MediaQuery.paddingOf(context), size = MediaQuery.sizeOf(context);
    final top = pad.top, usable = size.height - pad.top - pad.bottom;
    final stage = usable >= 780 ? 440.0 : (440 - (780 - usable)).clamp(320, 440).toDouble();
    return Stack(children: [
      Positioned(top: top + 12, left: 24, child: Row(children: [
        const LogoMark(32),
        const SizedBox(width: 12),
        Text('Saldoa', style: body24w5),
      ])),
      Positioned(top: top + 68, left: 16, right: 16, height: stage, child: ClipRRect(
        borderRadius: BorderRadius.circular(24),
        child: ColoredBox(color: sunken, child: Stack(children: [
          const Positioned.fill(child: Center(child: LogoMark(160))),
          Positioned(left: 16, bottom: 16, child: rise(500, Container(
            height: 32,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            decoration: BoxDecoration(color: surface, borderRadius: BorderRadius.circular(999), border: Border.all(color: border)),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              Container(width: 6, height: 6, decoration: const BoxDecoration(color: brand, shape: BoxShape.circle)),
              const SizedBox(width: 8),
              Text('Bank · Card · Invest · Loan', style: body12w5Muted),
            ]),
          ))),
        ])),
      )),
      Positioned(top: top + 68 + stage + 32, left: 24, right: 24, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        rise(0, Text.rich(TextSpan(style: display32, children: [
          const TextSpan(text: 'Your money,\n'),
          TextSpan(text: 'one', style: display32Brand),
          const TextSpan(text: ' clear picture.'),
        ]))),
        const SizedBox(height: 8),
        rise(100, Text('Bank accounts, cards, investments and loans, together in one view.', style: body16Muted)),
      ])),
      Positioned(left: 16, right: 16, bottom: pad.bottom + 32, child: rise(200, Row(children: [
        Expanded(flex: 14, child: Container(
          height: 56,
          padding: const EdgeInsets.fromLTRB(24, 0, 8, 0),
          decoration: BoxDecoration(color: brand, borderRadius: BorderRadius.circular(999)),
          child: Row(children: [
            Expanded(child: Text('Create account', style: body16w5OnBrand)),
            Container(
              width: 40, height: 40, alignment: Alignment.center,
              decoration: const BoxDecoration(color: surface, shape: BoxShape.circle),
              child: const Icon(iArrowRight, 16, brand),
            ),
          ]),
        )),
        const SizedBox(width: 8),
        Expanded(flex: 10, child: GestureDetector(
          onTap: widget.onLogIn,
          child: Container(
            height: 56, alignment: Alignment.center,
            decoration: BoxDecoration(borderRadius: BorderRadius.circular(999), border: Border.all(color: border)),
            child: Text('Log in', style: body16w5),
          ),
        )),
      ]))),
    ]);
  }
}

// ───────────────────────────── Shell ─────────────────────────────

class Shell extends StatefulWidget {
  const Shell({super.key});
  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> {
  int tab = 0;
  bool visited = false;

  void _choose(int i) {
    if (i > 1) return;
    setState(() {
      tab = i;
      visited = visited || i == 1;
    });
  }

  @override
  Widget build(BuildContext context) => Column(children: [
    Expanded(child: IndexedStack(index: tab, children: [const Home(), visited ? const Activity() : const SizedBox()])),
    TabBar(active: tab, onTap: _choose),
  ]);
}

class TabBar extends StatelessWidget {
  const TabBar({super.key, required this.active, required this.onTap});
  final int active;
  final ValueChanged<int> onTap;

  Widget item(int i, int icon, String label) {
    final on = i == active;
    return Expanded(child: GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => onTap(i),
      child: Column(children: [
        Container(
          width: 56, height: 32, alignment: Alignment.center,
          decoration: BoxDecoration(color: on ? brandWash : null, borderRadius: BorderRadius.circular(999)),
          child: Icon(icon, 24, on ? brand : faint),
        ),
        const SizedBox(height: 4),
        Text(label, style: on ? body12w5Brand : body12w5Faint),
      ]),
    ));
  }

  @override
  Widget build(BuildContext context) {
    final inset = MediaQuery.paddingOf(context).bottom;
    return Container(
      padding: EdgeInsets.fromLTRB(4, 8, 4, inset > 8 ? inset : 8),
      decoration: const BoxDecoration(color: surface, border: Border(top: BorderSide(color: border))),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        item(0, iHome, 'Home'),
        item(1, iActivity, 'Activity'),
        // Companion: the 48 orb sits 20 above the row (its 4 ring 24 above) and takes 24 of layout, then gap 4.
        Expanded(child: Column(children: [
          SizedBox(width: 56, height: 24, child: Stack(clipBehavior: Clip.none, children: [
            Positioned(top: -24, left: 0, child: Container(
              width: 56, height: 56, alignment: Alignment.center,
              decoration: const BoxDecoration(color: surface, shape: BoxShape.circle),
              child: Container(
                width: 48, height: 48, alignment: Alignment.center,
                decoration: const BoxDecoration(color: text, shape: BoxShape.circle,
                    boxShadow: [BoxShadow(color: Color(0x2E0E0D0B), blurRadius: 16, offset: Offset(0, 6))]),
                child: const Icon(iCompanion, 24, bg),
              ),
            )),
          ])),
          const SizedBox(height: 4),
          Text('Companion', style: body12w5Faint),
        ])),
        item(3, iWealth, 'Wealth'),
        item(4, iInsights, 'Insights'),
      ]),
    );
  }
}

// ───────────────────────────── Home ─────────────────────────────

/// Hide amounts: only the amount widgets listen, so a toggle rebuilds only them.
final hidden = ValueNotifier(false);

class Amount extends StatelessWidget {
  const Amount(this.value, this.style, {super.key});
  final String value;
  final TextStyle style;
  @override
  Widget build(BuildContext context) => ValueListenableBuilder(
    valueListenable: hidden,
    builder: (_, on, _) => Text(on ? value.replaceAll(RegExp(r'\d'), '•') : value, style: style, maxLines: 1),
  );
}

class Panel extends StatelessWidget {
  const Panel({super.key, required this.children});
  final List<Widget> children;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(20),
    decoration: BoxDecoration(color: surface, borderRadius: BorderRadius.circular(24), border: Border.all(color: border)),
    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: children),
  );
}

Widget eyebrow(String left, String right) => Row(
  mainAxisAlignment: MainAxisAlignment.spaceBetween,
  children: [Text(left, style: body14Muted), Text(right, style: num12Faint)],
);

Widget sectionHeader(String title, String action) => SizedBox(height: 32, child: Row(
  mainAxisAlignment: MainAxisAlignment.spaceBetween,
  children: [Text(title, style: body18w6), Text(action, style: body14w5Brand)],
));

class Home extends StatefulWidget {
  const Home({super.key});
  @override
  State<Home> createState() => _HomeState();
}

class _HomeState extends State<Home> {
  @override
  void initState() {
    super.initState();
    mark('home_ready');
  }

  @override
  Widget build(BuildContext context) => SingleChildScrollView(
    padding: EdgeInsets.only(top: MediaQuery.paddingOf(context).top, bottom: 32),
    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const TopBar(),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('WEDNESDAY · 9 DECEMBER', style: num12Date),
          const SizedBox(height: 4),
          Text.rich(TextSpan(style: display32, children: [
            const TextSpan(text: 'Good evening, '),
            TextSpan(text: 'Aarav', style: display32Brand),
            const TextSpan(text: '.'),
          ])),
        ]),
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 24, 16, 0),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          const AttentionBar(),
          const SizedBox(height: 16),
          const NetWorth(),
          const SizedBox(height: 16),
          const Month(),
          const SizedBox(height: 16),
          sectionHeader('What stands out', 'All insights'),
          const SizedBox(height: 8),
          const Insights(),
          const SizedBox(height: 8),
          sectionHeader('Recent', 'See all'),
          const SizedBox(height: 8),
          Container(
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(color: border, borderRadius: BorderRadius.circular(16)),
            padding: const EdgeInsets.all(1),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(15),
              child: Column(children: [
                const TxRow('SW', 'Swiggy', 'Food and dining · 8:42 pm', '−₹486', false, hide: true),
                Container(height: 1, color: border),
                const TxRow('AC', 'Salary', 'Acme Labs · 1 Dec', '+₹1,20,000', true, hide: true),
                Container(height: 1, color: border),
                const TxRow('BB', 'BigBasket', 'Groceries · 7 Dec', '−₹2,318', false, hide: true),
              ]),
            ),
          ),
          const SizedBox(height: 16),
          const CompanionEntry(),
        ]),
      ),
    ]),
  );
}

class TopBar extends StatelessWidget {
  const TopBar({super.key});
  @override
  Widget build(BuildContext context) => SizedBox(
    height: 56,
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(children: [
        const LogoMark(24),
        const SizedBox(width: 8),
        Text('Saldoa', style: body20w5),
        const Spacer(),
        GestureDetector(
          onTap: () => hidden.value = !hidden.value,
          child: ValueListenableBuilder(
            valueListenable: hidden,
            builder: (_, on, _) => Container(
              width: 44, height: 44, alignment: Alignment.center,
              decoration: BoxDecoration(color: on ? brandWash : null, shape: BoxShape.circle),
              child: Icon(iEye, 20, on ? brand : muted),
            ),
          ),
        ),
        const SizedBox(width: 4),
        SizedBox(width: 40, height: 40, child: Stack(children: [
          const Center(child: Icon(iBell, 20, muted)),
          Positioned(top: 6, right: 7, child: Container(
            width: 12, height: 12,
            decoration: const BoxDecoration(color: surface, shape: BoxShape.circle),
            alignment: Alignment.center,
            child: Container(width: 8, height: 8, decoration: const BoxDecoration(color: loss, shape: BoxShape.circle)),
          )),
        ])),
        const SizedBox(width: 8),
        Container(
          width: 40, height: 40, alignment: Alignment.center,
          decoration: const BoxDecoration(color: text, shape: BoxShape.circle),
          child: Text('AM', style: body14w6Bg),
        ),
      ]),
    ),
  );
}

class AttentionBar extends StatelessWidget {
  const AttentionBar({super.key});
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
    decoration: BoxDecoration(color: attention, borderRadius: BorderRadius.circular(16)),
    child: Row(children: [
      Container(
        width: 28, height: 28, alignment: Alignment.center,
        decoration: const BoxDecoration(color: warn, shape: BoxShape.circle),
        child: Text('3', style: num13w6White),
      ),
      const SizedBox(width: 12),
      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('3 things need you', style: body14w6Warn),
        Text('HDFC card due in 4 days · 1 bank sync late', style: body12Warn, maxLines: 1, overflow: TextOverflow.ellipsis),
      ])),
      const SizedBox(width: 12),
      const Icon(iChevron, 20, warnText),
    ]),
  );
}

Widget bigAmount(String value, TextStyle symbol, TextStyle style) => Row(
  crossAxisAlignment: CrossAxisAlignment.baseline,
  children: [Text('₹', style: symbol), const SizedBox(width: 2), Amount(value, style)],
);

class NetWorth extends StatelessWidget {
  const NetWorth({super.key});
  @override
  Widget build(BuildContext context) => Panel(children: [
    eyebrow('Net worth', 'Updated 6:02 pm'),
    const SizedBox(height: 6),
    bigAmount('18,42,300', num24Faint, num40w5),
    const SizedBox(height: 6),
    Row(children: [
      Container(
        height: 24,
        padding: const EdgeInsets.symmetric(horizontal: 8),
        decoration: BoxDecoration(color: gainWash, borderRadius: BorderRadius.circular(8)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          const Icon(iTrendUp, 12, gainText),
          const SizedBox(width: 4),
          Text('+₹62,140 · 3.5%', style: num12w5Gain),
        ]),
      ),
      const SizedBox(width: 8),
      Text('since 1 Dec', style: body12Faint),
    ]),
    const SizedBox(height: 12),
    const SizedBox(height: 48, child: Stack(clipBehavior: Clip.none, children: [
      Positioned(left: -4, right: -4, top: 0, bottom: 0, child: CustomPaint(painter: Sparkline())),
    ])),
    const SizedBox(height: 16),
    Container(height: 1, color: border),
    const SizedBox(height: 14),
    Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
      Expanded(child: split('You own', '₹24,08,900')),
      const SizedBox(width: 12),
      Expanded(child: split('You owe', '₹5,66,600')),
      const SizedBox(width: 12),
      Row(children: [Text('Wealth', style: body14w5Brand), const SizedBox(width: 2), const Icon(iChevron, 16, brand)]),
    ]),
  ]);
}

Widget split(String label, String value) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
  Text(label, style: body12Muted),
  const SizedBox(height: 2),
  Amount(value, num16),
]);

class Sparkline extends CustomPainter {
  const Sparkline();
  static const xs = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 358];
  static const ys = [40, 37, 38, 32, 33, 28, 30, 24, 25, 18, 16, 12, 8];
  @override
  void paint(Canvas canvas, Size size) {
    Path trace() {
      final p = Path();
      for (var i = 0; i < xs.length; i++) {
        final x = xs[i] / 358 * size.width, y = ys[i] / 48 * size.height;
        i == 0 ? p.moveTo(x, y) : p.lineTo(x, y);
      }
      return p;
    }
    final line = trace();
    final fill = trace()..lineTo(size.width, size.height)..lineTo(0, size.height)..close();
    canvas.drawPath(fill, Paint()..shader = LinearGradient(
      begin: Alignment.topCenter, end: Alignment.bottomCenter,
      colors: [gain.withValues(alpha: .16), gain.withValues(alpha: 0)],
    ).createShader(Offset.zero & size));
    canvas.drawPath(line, Paint()..color = gain..style = PaintingStyle.stroke..strokeWidth = 2..strokeJoin = StrokeJoin.round);
  }

  @override
  bool shouldRepaint(Sparkline old) => false;
}

class Month extends StatelessWidget {
  const Month({super.key});
  @override
  Widget build(BuildContext context) => Panel(children: [
    eyebrow('December so far', '22 days left'),
    const SizedBox(height: 10),
    Text('Left over', style: body12Muted),
    bigAmount('41,550', num20Faint, num32w5),
    const SizedBox(height: 14),
    Row(children: [
      Expanded(child: legend(brand, 'Money in', '₹1,20,000')),
      const SizedBox(width: 12),
      Expanded(child: legend(faint, 'Money out', '₹78,450')),
    ]),
    const SizedBox(height: 16),
    Container(height: 1, color: border),
    const SizedBox(height: 16),
    Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
      Text('Monthly budget', style: body14w5),
      Amount('₹78,450 of ₹1,05,000', num13Muted),
    ]),
    const SizedBox(height: 8),
    Container(
      height: 8,
      decoration: BoxDecoration(color: sunken, borderRadius: BorderRadius.circular(4)),
      alignment: Alignment.centerLeft,
      child: FractionallySizedBox(widthFactor: .75, child: Container(
        decoration: BoxDecoration(color: warn, borderRadius: BorderRadius.circular(4)),
      )),
    ),
    const SizedBox(height: 6),
    Text('Spending a little fast for the 9th', style: body12Muted),
  ]);
}

Widget legend(Color c, String label, String value) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
  Row(children: [
    Container(width: 8, height: 8, decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(2))),
    const SizedBox(width: 6),
    Text(label, style: body12Muted),
  ]),
  Amount(value, num16),
]);

const insights = [
  (loss, 'SPENDING', 'Eating out is up 32% this month', '₹14,820 so far against ₹11,230 by this date in November.', 'Ask Companion why'),
  (gain, 'SAVING', 'Best savings rate in 6 months', 'You kept 34.6% of income in November, up from a 26% average.', 'See the figures'),
  (faint, 'BILLS', '₹6,420 due this week', 'HDFC card, BESCOM and Airtel are due before Sunday.', "See what's due"),
];

class Insights extends StatefulWidget {
  const Insights({super.key});
  @override
  State<Insights> createState() => _InsightsState();
}

class _InsightsState extends State<Insights> {
  final page = ValueNotifier(0);
  late PageController controller;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    controller = PageController(viewportFraction: 308 / MediaQuery.sizeOf(context).width);
    controller.addListener(() => page.value = (controller.page ?? 0).round());
  }

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(children: [
    // Bleed to the screen edges: undo the column's 16 padding, then start the first card at 16.
    Transform.translate(offset: const Offset(-16, 0), child: SizedBox(
      width: MediaQuery.sizeOf(context).width,
      child: SizedBox(height: 176, child: PageView.builder(
        controller: controller,
        padEnds: false,
        itemCount: insights.length,
        itemBuilder: (_, i) {
          final (dot, kind, title, body, link) = insights[i];
          return Padding(
            padding: EdgeInsets.only(left: i == 0 ? 16 : 0, right: 12),
            child: Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: surface, borderRadius: BorderRadius.circular(16), border: Border.all(color: border)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Container(width: 6, height: 6, decoration: BoxDecoration(color: dot, shape: BoxShape.circle)),
                  const SizedBox(width: 6),
                  Text(kind, style: num11Faint),
                ]),
                const SizedBox(height: 8),
                Text(title, style: body16w6),
                const SizedBox(height: 8),
                Text(body, style: body14Muted),
                const Spacer(),
                Row(children: [Text(link, style: body14w5Brand), const SizedBox(width: 4), const Icon(iChevron, 16, brand)]),
              ]),
            ),
          );
        },
      )),
    )),
    const SizedBox(height: 4),
    ValueListenableBuilder(valueListenable: page, builder: (_, p, _) => Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        for (var i = 0; i < 3; i++) ...[
          if (i > 0) const SizedBox(width: 6),
          Container(width: i == p ? 18 : 6, height: 6,
              decoration: BoxDecoration(color: i == p ? text : border, borderRadius: BorderRadius.circular(3))),
        ],
      ],
    )),
  ]);
}

class CompanionEntry extends StatelessWidget {
  const CompanionEntry({super.key});
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(16),
    decoration: BoxDecoration(color: text, borderRadius: BorderRadius.circular(24)),
    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(children: [
        Container(width: 28, height: 28, alignment: Alignment.center,
            decoration: const BoxDecoration(color: brand, shape: BoxShape.circle),
            child: const Icon(iSparkle, 14, Color(0xFFFFFFFF))),
        const SizedBox(width: 8),
        Text('Ask Companion', style: body14w6Bg),
      ]),
      const SizedBox(height: 12),
      Container(
        height: 44,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        alignment: Alignment.centerLeft,
        decoration: BoxDecoration(
          color: const Color(0x14FFFFFF), borderRadius: BorderRadius.circular(22),
          border: Border.all(color: const Color(0x24FFFFFF)),
        ),
        child: Text('Ask anything about your money…', style: body14Prompt),
      ),
      const SizedBox(height: 10),
      ClipRect(child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        physics: const NeverScrollableScrollPhysics(),
        child: Row(children: [
          for (final (i, s) in const ["Why is eating out up this month?", "What's due this week?"].indexed) ...[
            if (i > 0) const SizedBox(width: 8),
            Container(
              height: 32, alignment: Alignment.center,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              decoration: BoxDecoration(color: const Color(0x1AFFFFFF), borderRadius: BorderRadius.circular(999)),
              child: Text(s, style: body13Bg),
            ),
          ],
        ]),
      )),
    ]),
  );
}

// ───────────────────────────── Transaction row ─────────────────────────────

class TxRow extends StatelessWidget {
  const TxRow(this.initials, this.title, this.meta, this.amount, this.income, {super.key, this.hide = false, this.fill = surface});
  final String initials, title, meta, amount;
  final bool income, hide;
  final Color fill;
  @override
  Widget build(BuildContext context) {
    final style = income ? num16w5Gain : num16w5;
    return Container(
      height: 64, color: fill,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: Row(children: [
        Container(
          width: 40, height: 40, alignment: Alignment.center,
          decoration: BoxDecoration(color: sunken, borderRadius: BorderRadius.circular(12)),
          child: Text(initials, style: body14w6Muted),
        ),
        const SizedBox(width: 12),
        Expanded(child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(title, style: body16w5, maxLines: 1, overflow: TextOverflow.ellipsis),
          Text(meta, style: body14Muted, maxLines: 1),
        ])),
        const SizedBox(width: 12),
        hide ? Amount(amount, style) : Text(amount, style: style),
      ]),
    );
  }
}

// ───────────────────────────── Activity ─────────────────────────────

const rowExtent = 65.0; // 1 rule above + 64 row

class Activity extends StatefulWidget {
  const Activity({super.key});
  @override
  State<Activity> createState() => _ActivityState();
}

class _ActivityState extends State<Activity> {
  int filter = 0;
  String query = '';
  Items items = Items.build(0, '');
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

  void _update(int f, String q) {
    setState(() {
      filter = f;
      query = q;
      items = Items.build(f, q);
    });
    if (scroll.hasClients) scroll.jumpTo(0);
  }

  double extent(int i) {
    final k = items.kind[i];
    return switch (k & 7) {
      kSummary => 62,
      kReviewHeader || kDayHeader => 52,
      _ => rowExtent + ((k & kLast) != 0 ? 1 : 0),
    };
  }

  Widget item(BuildContext context, int i) {
    final k = items.kind[i], kind = k & 7;
    switch (kind) {
      case kSummary:
        return Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(color: sunken, borderRadius: BorderRadius.circular(16)),
            child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              summary('December', '142 payments', num14w5),
              summary('In', '₹1,20,000', num14w5Gain),
              summary('Out', '₹78,450', num14w5),
            ]),
          ),
        );
      case kReviewHeader:
      case kDayHeader:
        final review = kind == kReviewHeader;
        return Padding(
          padding: const EdgeInsets.fromLTRB(20, 24, 20, 8),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(review ? 'To review' : dayLabel(items.ref[i]), style: review ? body14w6Warn : body14w6),
              Text(items.label[i]!, style: num12Faint),
            ],
          ),
        );
      default:
        final t = transactions[items.ref[i]], review = kind == kReviewRow;
        final isFirst = (k & kFirst) != 0, isLast = (k & kLast) != 0;
        final top = isFirst ? const Radius.circular(16) : Radius.zero, bottom = isLast ? const Radius.circular(16) : Radius.zero;
        final inner = isFirst ? const Radius.circular(15) : Radius.zero, innerBottom = isLast ? const Radius.circular(15) : Radius.zero;
        return Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Container(
            padding: EdgeInsets.fromLTRB(1, 1, 1, isLast ? 1 : 0),
            decoration: BoxDecoration(
              color: review ? reviewBorder : border,
              borderRadius: BorderRadius.only(topLeft: top, topRight: top, bottomLeft: bottom, bottomRight: bottom),
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.only(topLeft: inner, topRight: inner, bottomLeft: innerBottom, bottomRight: innerBottom),
              child: TxRow(t.initials, t.merchant, t.meta, t.amount, t.income, fill: review ? reviewFill : surface),
            ),
          ),
        );
    }
  }

  Widget summary(String label, String value, TextStyle style) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [Text(label, style: body12Muted), const SizedBox(height: 2), Text(value, style: style)],
  );

  Widget chip(int i) {
    final on = filter == i;
    return GestureDetector(
      onTap: () => _update(i, query),
      child: Container(
        height: 32,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(
          color: on ? text : surface, borderRadius: BorderRadius.circular(999), border: Border.all(color: on ? text : border),
        ),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          if (i == 3 && !on) ...[
            Container(width: 6, height: 6, decoration: const BoxDecoration(color: brand, shape: BoxShape.circle)),
            const SizedBox(width: 8),
          ],
          Text(filterLabels[i], style: on ? body12w5Bg : body12w5Muted),
        ]),
      ),
    );
  }

  Widget circle(int icon, Color fill, Color fg, bool outline) => Container(
    width: 40, height: 40, alignment: Alignment.center,
    decoration: BoxDecoration(color: fill, shape: BoxShape.circle, border: outline ? Border.all(color: border) : null),
    child: Icon(icon, 20, fg),
  );

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.only(top: MediaQuery.paddingOf(context).top),
    child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
        child: Row(children: [
          Expanded(child: Text('Activity', style: display32)),
          circle(iSettings, surface, text, true),
          const SizedBox(width: 8),
          circle(iExport, surface, text, true),
          const SizedBox(width: 8),
          circle(iPlus, text, bg, false),
        ]),
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
        child: Container(
          height: 48,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          decoration: BoxDecoration(color: surface, borderRadius: BorderRadius.circular(999), border: Border.all(color: border)),
          child: Row(children: [
            const Icon(iSearch, 20, faint),
            const SizedBox(width: 12),
            Expanded(child: TextField(
              controller: search,
              style: body14,
              cursorColor: brand,
              decoration: InputDecoration(hintText: 'Search merchants, notes or amounts', hintStyle: body14Faint, border: InputBorder.none, contentPadding: EdgeInsets.zero),
              onChanged: (q) => _update(filter, q),
            )),
          ]),
        ),
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
        child: Row(children: [chip(0), const SizedBox(width: 8), chip(1), const SizedBox(width: 8), chip(2), const SizedBox(width: 8), chip(3)]),
      ),
      Expanded(child: ListView.builder(
        controller: scroll,
        padding: const EdgeInsets.only(bottom: 32),
        itemCount: items.length,
        // DartNative's ListView has no itemExtentBuilder, so rows size themselves; each item is a fixed-height box.
        itemBuilder: (c, i) => SizedBox(height: extent(i), child: item(c, i)),
      )),
    ]),
  );

  final search = TextEditingController();
  final focus = FocusNode();
}
