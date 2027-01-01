// Saldoa benchmark app (SPEC2.md) in Flutter, v3.
//
// Written to https://docs.flutter.dev/perf/best-practices and
// https://docs.flutter.dev/perf/rendering-performance (see README.md, "v3"):
// const widgets and styles, state localised to the widgets that change, small StatelessWidgets instead of helper
// functions, no Opacity/ClipRRect/saveLayer where a colour or decoration does the job, a lazy ListView.builder with
// every item's extent known up front (itemExtentBuilder), Impeller (the default renderer).
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import 'data.dart';

// Tokens
const bg = Color(0xFFF1EFE7), surface = Color(0xFFF8F7F1), sunken = Color(0xFFE6E3D9), border = Color(0xFFD6D2C6);
const text = Color(0xFF0E0D0B), muted = Color(0xFF55524A), faint = Color(0xFF8D897D);
const brand = Color(0xFF00724F), brandSoft = Color(0xFF7FBFA6), brandWash = Color(0xFFDCEBE3);
const gain = Color(0xFF2F8F3A), gainText = Color(0xFF26762F), gainWash = Color(0xFFE2EFE0);
const loss = Color(0xFFC5392B), warn = Color(0xFFB5872A), warnText = Color(0xFF77580C);
const attention = Color(0xFFF6EBD3), reviewBorder = Color(0xFFE7D3A6), reviewFill = Color(0xFFFBF4E4);
const white = Color(0xFFFFFFFF);

/// BENCH BUILD RULE: the Activity list's own background. Every list item paints its full width opaque, so a fully
/// drawn list shows none of it; any magenta on screen is a blank (not yet drawn) part of the list.
const sentinel = Color(0xFFFF00FF);

// Type, all const: a rebuild allocates no styles. `family size/line-height weight`, tracking in logical pixels.
const _even = TextLeadingDistribution.even;
const w4 = FontWeight.w400, w5 = FontWeight.w500, w6 = FontWeight.w600;
const body12Muted = TextStyle(fontFamily: 'Geist', fontSize: 12, height: 16 / 12, fontWeight: w4, color: muted, leadingDistribution: _even);
const body12Faint = TextStyle(fontFamily: 'Geist', fontSize: 12, height: 16 / 12, fontWeight: w4, color: faint, leadingDistribution: _even);
const body12w5Muted = TextStyle(fontFamily: 'Geist', fontSize: 12, height: 16 / 12, fontWeight: w5, color: muted, leadingDistribution: _even);
const body12w5Faint = TextStyle(fontFamily: 'Geist', fontSize: 12, height: 16 / 12, fontWeight: w5, color: faint, leadingDistribution: _even);
const body12w5Brand = TextStyle(fontFamily: 'Geist', fontSize: 12, height: 16 / 12, fontWeight: w5, color: brand, leadingDistribution: _even);
const body12w5Bg = TextStyle(fontFamily: 'Geist', fontSize: 12, height: 16 / 12, fontWeight: w5, color: bg, leadingDistribution: _even);
const body12Warn = TextStyle(fontFamily: 'Geist', fontSize: 12, height: 16 / 12, fontWeight: w4, color: warnText, leadingDistribution: _even);
const body13Bg = TextStyle(fontFamily: 'Geist', fontSize: 13, height: 16 / 13, fontWeight: w4, color: bg, leadingDistribution: _even);
const body14 = TextStyle(fontFamily: 'Geist', fontSize: 14, height: 20 / 14, fontWeight: w4, color: text, leadingDistribution: _even);
const body14Muted = TextStyle(fontFamily: 'Geist', fontSize: 14, height: 20 / 14, fontWeight: w4, color: muted, leadingDistribution: _even);
const body14Faint = TextStyle(fontFamily: 'Geist', fontSize: 14, height: 20 / 14, fontWeight: w4, color: faint, leadingDistribution: _even);
const body14Prompt = TextStyle(fontFamily: 'Geist', fontSize: 14, height: 20 / 14, fontWeight: w4, color: Color(0xFFA8A59B), leadingDistribution: _even);
const body14w5 = TextStyle(fontFamily: 'Geist', fontSize: 14, height: 20 / 14, fontWeight: w5, color: text, leadingDistribution: _even);
const body14w5Brand = TextStyle(fontFamily: 'Geist', fontSize: 14, height: 20 / 14, fontWeight: w5, color: brand, leadingDistribution: _even);
const body14w6 = TextStyle(fontFamily: 'Geist', fontSize: 14, height: 20 / 14, fontWeight: w6, color: text, leadingDistribution: _even);
const body14w6Muted = TextStyle(fontFamily: 'Geist', fontSize: 14, height: 20 / 14, fontWeight: w6, color: muted, leadingDistribution: _even);
const body14w6Warn = TextStyle(fontFamily: 'Geist', fontSize: 14, height: 20 / 14, fontWeight: w6, color: warnText, leadingDistribution: _even);
const body14w6Bg = TextStyle(fontFamily: 'Geist', fontSize: 14, height: 20 / 14, fontWeight: w6, color: bg, leadingDistribution: _even);
const body16Muted = TextStyle(fontFamily: 'Geist', fontSize: 16, height: 24 / 16, fontWeight: w4, color: muted, leadingDistribution: _even);
const body16w5 = TextStyle(fontFamily: 'Geist', fontSize: 16, height: 24 / 16, fontWeight: w5, color: text, leadingDistribution: _even);
const body16w5OnBrand = TextStyle(fontFamily: 'Geist', fontSize: 16, height: 24 / 16, fontWeight: w5, color: white, leadingDistribution: _even);
const body16w6 = TextStyle(fontFamily: 'Geist', fontSize: 16, height: 24 / 16, fontWeight: w6, color: text, leadingDistribution: _even);
const body18w6 = TextStyle(fontFamily: 'Geist', fontSize: 18, height: 28 / 18, fontWeight: w6, color: text, letterSpacing: -0.18, leadingDistribution: _even);
const body20w5 = TextStyle(fontFamily: 'Geist', fontSize: 20, height: 24 / 20, fontWeight: w5, color: text, letterSpacing: -0.4, leadingDistribution: _even);
const body24w5 = TextStyle(fontFamily: 'Geist', fontSize: 24, height: 32 / 24, fontWeight: w5, color: text, letterSpacing: -0.48, leadingDistribution: _even);
const num11Faint = TextStyle(fontFamily: 'GeistMono', fontSize: 11, height: 16 / 11, fontWeight: w4, color: faint, letterSpacing: 0.66, leadingDistribution: _even);
const num12Faint = TextStyle(fontFamily: 'GeistMono', fontSize: 12, height: 16 / 12, fontWeight: w4, color: faint, leadingDistribution: _even);
const num12Date = TextStyle(fontFamily: 'GeistMono', fontSize: 12, height: 16 / 12, fontWeight: w4, color: faint, letterSpacing: 0.72, leadingDistribution: _even);
const num12w5Gain = TextStyle(fontFamily: 'GeistMono', fontSize: 12, height: 16 / 12, fontWeight: w5, color: gainText, leadingDistribution: _even);
const num13Muted = TextStyle(fontFamily: 'GeistMono', fontSize: 13, height: 16 / 13, fontWeight: w4, color: muted, leadingDistribution: _even);
const num13w6White = TextStyle(fontFamily: 'GeistMono', fontSize: 13, height: 16 / 13, fontWeight: w6, color: white, leadingDistribution: _even);
const num14w5 = TextStyle(fontFamily: 'GeistMono', fontSize: 14, height: 20 / 14, fontWeight: w5, color: text, leadingDistribution: _even);
const num14w5Gain = TextStyle(fontFamily: 'GeistMono', fontSize: 14, height: 20 / 14, fontWeight: w5, color: gainText, leadingDistribution: _even);
const num16 = TextStyle(fontFamily: 'GeistMono', fontSize: 16, height: 24 / 16, fontWeight: w4, color: text, leadingDistribution: _even);
const num16w5 = TextStyle(fontFamily: 'GeistMono', fontSize: 16, height: 24 / 16, fontWeight: w5, color: text, leadingDistribution: _even);
const num16w5Gain = TextStyle(fontFamily: 'GeistMono', fontSize: 16, height: 24 / 16, fontWeight: w5, color: gainText, leadingDistribution: _even);
const num20Faint = TextStyle(fontFamily: 'GeistMono', fontSize: 20, height: 24 / 20, fontWeight: w4, color: faint, leadingDistribution: _even);
const num24Faint = TextStyle(fontFamily: 'GeistMono', fontSize: 24, height: 28 / 24, fontWeight: w4, color: faint, leadingDistribution: _even);
const num32w5 = TextStyle(fontFamily: 'GeistMono', fontSize: 32, height: 40 / 32, fontWeight: w5, color: text, letterSpacing: -0.96, leadingDistribution: _even);
const num40w5 = TextStyle(fontFamily: 'GeistMono', fontSize: 40, height: 48 / 40, fontWeight: w5, color: text, letterSpacing: -1.2, leadingDistribution: _even);
const display32 = TextStyle(fontFamily: 'SourceSerif', fontSize: 32, height: 40 / 32, fontWeight: w4, color: text, letterSpacing: -0.5, leadingDistribution: _even);
const display32Brand = TextStyle(fontFamily: 'SourceSerif', fontSize: 32, height: 40 / 32, fontWeight: w4, color: brand, letterSpacing: -0.5, fontStyle: FontStyle.italic, leadingDistribution: _even);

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
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);
  SystemChrome.setSystemUIOverlayStyle(SystemUiOverlayStyle.dark);
  runApp(const BenchApp());
}

/// Logs a marker once, after the frame that holds the widget has been drawn (the after-paint hook).
void mark(String name) => WidgetsBinding.instance.addPostFrameCallback((_) => debugPrint('SALDOABENCH $name'));

class BenchApp extends StatefulWidget {
  const BenchApp({super.key});
  @override
  State<BenchApp> createState() => _BenchAppState();
}

class _BenchAppState extends State<BenchApp> {
  bool signedIn = false;
  @override
  Widget build(BuildContext context) => WidgetsApp(
    color: brand,
    debugShowCheckedModeBanner: false,
    textStyle: body14,
    builder: (_, _) => ColoredBox(
      color: bg,
      child: signedIn ? const Shell() : Welcome(onLogIn: () => setState(() => signedIn = true)),
    ),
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
  late final AnimationController enter = AnimationController(vsync: this, duration: const Duration(milliseconds: 1400));
  // One curve per delay, made once (not per build).
  late final Animation<double> title = _curve(0), subtitle = _curve(100), chip = _curve(500), actions = _curve(200);

  Animation<double> _curve(int delay) => CurvedAnimation(
    parent: enter,
    curve: Interval(delay / 1400, (delay + 900) / 1400, curve: const Cubic(.3, .7, .3, 1)),
  );

  @override
  void initState() {
    super.initState();
    enter.forward();
    mark('welcome_ready');
  }

  @override
  void dispose() {
    enter.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final pad = MediaQuery.paddingOf(context), size = MediaQuery.sizeOf(context);
    final top = pad.top, usable = size.height - pad.top - pad.bottom;
    final stage = usable >= 780 ? 440.0 : (440 - (780 - usable)).clamp(320, 440).toDouble();
    return Stack(children: [
      Positioned(top: top + 12, left: 24, child: const Row(children: [
        LogoMark(32),
        SizedBox(width: 12),
        Text('Saldoa', style: body24w5),
      ])),
      // The stage is a rounded decoration: nothing inside reaches its edges, so it needs no clip.
      Positioned(top: top + 68, left: 16, right: 16, height: stage, child: DecoratedBox(
        decoration: const BoxDecoration(color: sunken, borderRadius: BorderRadius.all(Radius.circular(24))),
        child: Stack(children: [
          const Positioned.fill(child: Center(child: LogoMark(160))),
          Positioned(left: 16, bottom: 16, child: Rise(animation: chip, child: const StageChip())),
        ]),
      )),
      Positioned(top: top + 68 + stage + 32, left: 24, right: 24, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Rise(animation: title, child: const Text.rich(TextSpan(style: display32, children: [
          TextSpan(text: 'Your money,\n'),
          TextSpan(text: 'one', style: display32Brand),
          TextSpan(text: ' clear picture.'),
        ]))),
        const SizedBox(height: 8),
        Rise(animation: subtitle, child: const Text('Bank accounts, cards, investments and loans, together in one view.', style: body16Muted)),
      ])),
      Positioned(left: 16, right: 16, bottom: pad.bottom + 32, child: Rise(animation: actions, child: Row(children: [
        const Expanded(flex: 14, child: CreateAccountButton()),
        const SizedBox(width: 8),
        Expanded(flex: 10, child: GestureDetector(
          onTap: widget.onLogIn,
          child: Container(
            height: 56, alignment: Alignment.center,
            decoration: BoxDecoration(borderRadius: BorderRadius.circular(999), border: Border.all(color: border)),
            child: const Text('Log in', style: body16w5),
          ),
        )),
      ]))),
    ]);
  }
}

/// Rise 12 and fade in (SPEC2.md, Welcome 5). FadeTransition drives the opacity layer without rebuilding; only the
/// translate rebuilds, and its child is built once (the AnimatedBuilder `child` pattern).
class Rise extends StatelessWidget {
  const Rise({super.key, required this.animation, required this.child});
  final Animation<double> animation;
  final Widget child;
  @override
  Widget build(BuildContext context) => FadeTransition(
    opacity: animation,
    child: AnimatedBuilder(
      animation: animation,
      child: child,
      builder: (_, c) => Transform.translate(offset: Offset(0, 12 * (1 - animation.value)), child: c),
    ),
  );
}

class StageChip extends StatelessWidget {
  const StageChip({super.key});
  @override
  Widget build(BuildContext context) => Container(
    height: 32,
    padding: const EdgeInsets.symmetric(horizontal: 12),
    decoration: BoxDecoration(color: surface, borderRadius: BorderRadius.circular(999), border: Border.all(color: border)),
    child: const Row(mainAxisSize: MainAxisSize.min, children: [
      Dot(6, brand),
      SizedBox(width: 8),
      Text('Bank · Card · Invest · Loan', style: body12w5Muted),
    ]),
  );
}

class CreateAccountButton extends StatelessWidget {
  const CreateAccountButton({super.key});
  @override
  Widget build(BuildContext context) => Container(
    height: 56,
    padding: const EdgeInsets.fromLTRB(24, 0, 8, 0),
    decoration: const BoxDecoration(color: brand, borderRadius: BorderRadius.all(Radius.circular(999))),
    child: Row(children: [
      const Expanded(child: Text('Create account', style: body16w5OnBrand)),
      Container(
        width: 40, height: 40, alignment: Alignment.center,
        decoration: const BoxDecoration(color: surface, shape: BoxShape.circle),
        child: const Icon(iArrowRight, 16, brand),
      ),
    ]),
  );
}

class Dot extends StatelessWidget {
  const Dot(this.size, this.color, {super.key});
  final double size;
  final Color color;
  @override
  Widget build(BuildContext context) => SizedBox(
    width: size, height: size,
    child: DecoratedBox(decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
  );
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
    if (i > 1 || i == tab) return;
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

  @override
  Widget build(BuildContext context) {
    final inset = MediaQuery.paddingOf(context).bottom;
    return Container(
      padding: EdgeInsets.fromLTRB(4, 8, 4, inset > 8 ? inset : 8),
      decoration: const BoxDecoration(color: surface, border: Border(top: BorderSide(color: border))),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Expanded(child: TabItem(index: 0, icon: iHome, label: 'Home', on: active == 0, onTap: onTap)),
        Expanded(child: TabItem(index: 1, icon: iActivity, label: 'Activity', on: active == 1, onTap: onTap)),
        const Expanded(child: CompanionTab()),
        Expanded(child: TabItem(index: 3, icon: iWealth, label: 'Wealth', on: active == 3, onTap: onTap)),
        Expanded(child: TabItem(index: 4, icon: iInsights, label: 'Insights', on: active == 4, onTap: onTap)),
      ]),
    );
  }
}

class TabItem extends StatelessWidget {
  const TabItem({super.key, required this.index, required this.icon, required this.label, required this.on, required this.onTap});
  final int index, icon;
  final String label;
  final bool on;
  final ValueChanged<int> onTap;
  @override
  Widget build(BuildContext context) => GestureDetector(
    behavior: HitTestBehavior.opaque,
    onTap: () => onTap(index),
    child: Column(children: [
      Container(
        width: 56, height: 32, alignment: Alignment.center,
        decoration: on ? const BoxDecoration(color: brandWash, borderRadius: BorderRadius.all(Radius.circular(999))) : null,
        child: Icon(icon, 24, on ? brand : faint),
      ),
      const SizedBox(height: 4),
      Text(label, style: on ? body12w5Brand : body12w5Faint),
    ]),
  );
}

/// The 48 orb sits 20 above the row (its 4 ring 24 above) and takes 24 of layout, then gap 4.
class CompanionTab extends StatelessWidget {
  const CompanionTab({super.key});
  @override
  Widget build(BuildContext context) => Column(children: [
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
    const Text('Companion', style: body12w5Faint),
  ]);
}

// ───────────────────────────── Home ─────────────────────────────

/// Hide amounts: only the amount widgets and the eye button listen, so a toggle rebuilds only them.
final hidden = ValueNotifier(false);
final _digit = RegExp(r'\d');

class Amount extends StatelessWidget {
  const Amount(this.value, this.style, {super.key});
  final String value;
  final TextStyle style;
  @override
  Widget build(BuildContext context) => ValueListenableBuilder(
    valueListenable: hidden,
    builder: (_, on, _) => Text(on ? value.replaceAll(_digit, '•') : value, style: style, maxLines: 1),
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

class Eyebrow extends StatelessWidget {
  const Eyebrow(this.left, this.right, {super.key});
  final String left, right;
  @override
  Widget build(BuildContext context) => Row(
    mainAxisAlignment: MainAxisAlignment.spaceBetween,
    children: [Text(left, style: body14Muted), Text(right, style: num12Faint)],
  );
}

class SectionHeader extends StatelessWidget {
  const SectionHeader(this.title, this.action, {super.key});
  final String title, action;
  @override
  Widget build(BuildContext context) => SizedBox(height: 32, child: Row(
    mainAxisAlignment: MainAxisAlignment.spaceBetween,
    children: [Text(title, style: body18w6), Text(action, style: body14w5Brand)],
  ));
}

class Rule extends StatelessWidget {
  const Rule({super.key});
  @override
  Widget build(BuildContext context) => const SizedBox(height: 1, width: double.infinity, child: ColoredBox(color: border));
}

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
    child: const Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      TopBar(),
      Padding(
        padding: EdgeInsets.fromLTRB(16, 8, 16, 0),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('WEDNESDAY · 9 DECEMBER', style: num12Date),
          SizedBox(height: 4),
          Text.rich(TextSpan(style: display32, children: [
            TextSpan(text: 'Good evening, '),
            TextSpan(text: 'Aarav', style: display32Brand),
            TextSpan(text: '.'),
          ])),
        ]),
      ),
      // The carousel bleeds to the screen edges, so it sits outside the 16-padded column parts.
      Padding(
        padding: EdgeInsets.fromLTRB(16, 24, 16, 0),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          AttentionBar(),
          SizedBox(height: 16),
          NetWorth(),
          SizedBox(height: 16),
          Month(),
          SizedBox(height: 16),
          SectionHeader('What stands out', 'All insights'),
          SizedBox(height: 8),
        ]),
      ),
      Insights(),
      Padding(
        padding: EdgeInsets.fromLTRB(16, 8, 16, 0),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          SectionHeader('Recent', 'See all'),
          SizedBox(height: 8),
          RecentCard(),
          SizedBox(height: 16),
          CompanionEntry(),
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
        const Text('Saldoa', style: body20w5),
        const Spacer(),
        GestureDetector(
          onTap: () => hidden.value = !hidden.value,
          child: ValueListenableBuilder(
            valueListenable: hidden,
            builder: (_, on, _) => Container(
              width: 44, height: 44, alignment: Alignment.center,
              decoration: on ? const BoxDecoration(color: brandWash, shape: BoxShape.circle) : null,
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
            child: const Dot(8, loss),
          )),
        ])),
        const SizedBox(width: 8),
        Container(
          width: 40, height: 40, alignment: Alignment.center,
          decoration: const BoxDecoration(color: text, shape: BoxShape.circle),
          child: const Text('AM', style: body14w6Bg),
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
        child: const Text('3', style: num13w6White),
      ),
      const SizedBox(width: 12),
      const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('3 things need you', style: body14w6Warn),
        Text('HDFC card due in 4 days · 1 bank sync late', style: body12Warn, maxLines: 1, overflow: TextOverflow.ellipsis),
      ])),
      const SizedBox(width: 12),
      const Icon(iChevron, 20, warnText),
    ]),
  );
}

class BigAmount extends StatelessWidget {
  const BigAmount(this.value, this.symbol, this.style, {super.key});
  final String value;
  final TextStyle symbol, style;
  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.baseline,
    textBaseline: TextBaseline.alphabetic,
    children: [Text('₹', style: symbol), const SizedBox(width: 2), Amount(value, style)],
  );
}

class NetWorth extends StatelessWidget {
  const NetWorth({super.key});
  @override
  Widget build(BuildContext context) => Panel(children: [
    const Eyebrow('Net worth', 'Updated 6:02 pm'),
    const SizedBox(height: 6),
    const BigAmount('18,42,300', num24Faint, num40w5),
    const SizedBox(height: 6),
    Row(children: [
      Container(
        height: 24,
        padding: const EdgeInsets.symmetric(horizontal: 8),
        decoration: BoxDecoration(color: gainWash, borderRadius: BorderRadius.circular(8)),
        child: const Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(iTrendUp, 12, gainText),
          SizedBox(width: 4),
          Text('+₹62,140 · 3.5%', style: num12w5Gain),
        ]),
      ),
      const SizedBox(width: 8),
      const Text('since 1 Dec', style: body12Faint),
    ]),
    const SizedBox(height: 12),
    SizedBox(height: 48, child: LayoutBuilder(builder: (_, c) => OverflowBox(
      minWidth: c.maxWidth + 8, maxWidth: c.maxWidth + 8,
      child: const CustomPaint(painter: Sparkline(), size: Size.infinite),
    ))),
    const SizedBox(height: 16),
    const Rule(),
    const SizedBox(height: 14),
    const Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
      Expanded(child: Split('You own', '₹24,08,900')),
      SizedBox(width: 12),
      Expanded(child: Split('You owe', '₹5,66,600')),
      SizedBox(width: 12),
      Row(children: [Text('Wealth', style: body14w5Brand), SizedBox(width: 2), Icon(iChevron, 16, brand)]),
    ]),
  ]);
}

class Split extends StatelessWidget {
  const Split(this.label, this.value, {super.key});
  final String label, value;
  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
    Text(label, style: body12Muted),
    const SizedBox(height: 2),
    Amount(value, num16),
  ]);
}

class Sparkline extends CustomPainter {
  const Sparkline();
  static const xs = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 358];
  static const ys = [40, 37, 38, 32, 33, 28, 30, 24, 25, 18, 16, 12, 8];
  @override
  void paint(Canvas canvas, Size size) {
    final line = Path();
    for (var i = 0; i < xs.length; i++) {
      final x = xs[i] / 358 * size.width, y = ys[i] / 48 * size.height;
      i == 0 ? line.moveTo(x, y) : line.lineTo(x, y);
    }
    final fill = Path.from(line)..lineTo(size.width, size.height)..lineTo(0, size.height)..close();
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
    const Eyebrow('December so far', '22 days left'),
    const SizedBox(height: 10),
    const Text('Left over', style: body12Muted),
    const BigAmount('41,550', num20Faint, num32w5),
    const SizedBox(height: 14),
    const Row(children: [
      Expanded(child: Legend(brand, 'Money in', '₹1,20,000')),
      SizedBox(width: 12),
      Expanded(child: Legend(faint, 'Money out', '₹78,450')),
    ]),
    const SizedBox(height: 16),
    const Rule(),
    const SizedBox(height: 16),
    const Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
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
    const Text('Spending a little fast for the 9th', style: body12Muted),
  ]);
}

class Legend extends StatelessWidget {
  const Legend(this.color, this.label, this.value, {super.key});
  final Color color;
  final String label, value;
  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
    Row(children: [
      SizedBox(width: 8, height: 8, child: DecoratedBox(
        decoration: BoxDecoration(color: color, borderRadius: const BorderRadius.all(Radius.circular(2))),
      )),
      const SizedBox(width: 6),
      Text(label, style: body12Muted),
    ]),
    Amount(value, num16),
  ]);
}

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

/// A horizontal list of 296 cards 12 apart, 16 in from the screen edges, that snaps to each card ([CardSnap]).
/// (v2 used a PageView with viewportFraction inside the 16-padded column, which made the cards 260 wide.)
class _InsightsState extends State<Insights> {
  final page = ValueNotifier(0);
  final controller = ScrollController();

  @override
  void initState() {
    super.initState();
    controller.addListener(() {
      final p = controller.position;
      page.value = p.pixels >= p.maxScrollExtent - 1 ? insights.length - 1 : (p.pixels / 308).round().clamp(0, insights.length - 1);
    });
  }

  @override
  void dispose() {
    controller.dispose();
    page.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(children: [
    SizedBox(
      height: 176,
      child: ListView.builder(
        controller: controller,
        scrollDirection: Axis.horizontal,
        physics: const CardSnap(308),
        padding: const EdgeInsets.only(left: 16, right: 4),
        itemExtent: 308,
        itemCount: insights.length,
        itemBuilder: (_, i) => InsightCard(i),
      ),
    ),
    const SizedBox(height: 4),
    ValueListenableBuilder(valueListenable: page, builder: (_, p, _) => Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        for (var i = 0; i < 3; i++) ...[
          if (i > 0) const SizedBox(width: 6),
          Container(width: i == p ? 18 : 6, height: 6,
              decoration: BoxDecoration(color: i == p ? text : border, borderRadius: const BorderRadius.all(Radius.circular(3)))),
        ],
      ],
    )),
  ]);
}

/// Snaps a fling or drag to the nearest multiple of [extent] (PageScrollPhysics' rule, for items narrower than the
/// viewport).
class CardSnap extends ScrollPhysics {
  const CardSnap(this.extent, {super.parent});
  final double extent;

  @override
  CardSnap applyTo(ScrollPhysics? ancestor) => CardSnap(extent, parent: buildParent(ancestor));

  @override
  Simulation? createBallisticSimulation(ScrollMetrics position, double velocity) {
    if ((velocity <= 0 && position.pixels <= position.minScrollExtent) ||
        (velocity >= 0 && position.pixels >= position.maxScrollExtent)) {
      return super.createBallisticSimulation(position, velocity);
    }
    final tolerance = toleranceFor(position);
    var page = position.pixels / extent;
    if (velocity < -tolerance.velocity) {
      page -= 0.5;
    } else if (velocity > tolerance.velocity) {
      page += 0.5;
    }
    final target = (page.roundToDouble() * extent).clamp(position.minScrollExtent, position.maxScrollExtent);
    if ((target - position.pixels).abs() < tolerance.distance) return null;
    return ScrollSpringSimulation(spring, position.pixels, target, velocity, tolerance: tolerance);
  }
}

class InsightCard extends StatelessWidget {
  const InsightCard(this.i, {super.key});
  final int i;
  @override
  Widget build(BuildContext context) {
    final (dot, kind, title, body, link) = insights[i];
    return Padding(
      padding: const EdgeInsets.only(right: 12),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: surface, borderRadius: BorderRadius.circular(16), border: Border.all(color: border)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [Dot(6, dot), const SizedBox(width: 6), Text(kind, style: num11Faint)]),
          const SizedBox(height: 8),
          Text(title, style: body16w6),
          const SizedBox(height: 8),
          Text(body, style: body14Muted),
          const Spacer(),
          Row(children: [Text(link, style: body14w5Brand), const SizedBox(width: 4), const Icon(iChevron, 16, brand)]),
        ]),
      ),
    );
  }
}

/// Recent: a 1 border drawn as the card's own fill around rows with rounded fills (no clip); the rules between rows
/// are the 1 gaps that let that border colour through.
class RecentCard extends StatelessWidget {
  const RecentCard({super.key});
  @override
  Widget build(BuildContext context) => const DecoratedBox(
    decoration: BoxDecoration(color: border, borderRadius: BorderRadius.all(Radius.circular(16))),
    child: Padding(
      padding: EdgeInsets.all(1),
      child: Column(children: [
        TxRow('SW', 'Swiggy', 'Food and dining · 8:42 pm', '−₹486', false, hide: true, radius: _innerTop),
        SizedBox(height: 1),
        TxRow('AC', 'Salary', 'Acme Labs · 1 Dec', '+₹1,20,000', true, hide: true),
        SizedBox(height: 1),
        TxRow('BB', 'BigBasket', 'Groceries · 7 Dec', '−₹2,318', false, hide: true, radius: _innerBottom),
      ]),
    ),
  );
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
            child: const Icon(iSparkle, 14, white)),
        const SizedBox(width: 8),
        const Text('Ask Companion', style: body14w6Bg),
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
        child: const Text('Ask anything about your money…', style: body14Prompt),
      ),
      const SizedBox(height: 10),
      // The pills are wider than the card: lay them out unconstrained and clip the row (one rectangular clip; no scroll
      // view needed for a row that never scrolls).
      UnconstrainedBox(
        alignment: Alignment.centerLeft,
        constrainedAxis: Axis.vertical,
        clipBehavior: Clip.hardEdge,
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
      ),
    ]),
  );
}

// ───────────────────────────── Transaction row ─────────────────────────────

const _innerTop = BorderRadius.vertical(top: Radius.circular(15));
const _innerBottom = BorderRadius.vertical(bottom: Radius.circular(15));
const _innerBoth = BorderRadius.all(Radius.circular(15));

/// 64 tall. Its fill is a decoration with the card's inner corners, so a card needs no clip.
class TxRow extends StatelessWidget {
  const TxRow(this.initials, this.title, this.meta, this.amount, this.income,
      {super.key, this.hide = false, this.fill = surface, this.radius});
  final String initials, title, meta, amount;
  final bool income, hide;
  final Color fill;
  final BorderRadius? radius;
  @override
  Widget build(BuildContext context) {
    final style = income ? num16w5Gain : num16w5;
    return Container(
      height: 64,
      decoration: BoxDecoration(color: fill, borderRadius: radius),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: Row(children: [
        Container(
          width: 40, height: 40, alignment: Alignment.center,
          decoration: const BoxDecoration(color: sunken, borderRadius: BorderRadius.all(Radius.circular(12))),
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

class Activity extends StatefulWidget {
  const Activity({super.key});
  @override
  State<Activity> createState() => _ActivityState();
}

/// The header (title, search, chips) is built once; a chip or a keystroke changes [filter] and [items], and only the
/// chips row and the list listen to them.
class _ActivityState extends State<Activity> {
  final filter = ValueNotifier(0);
  final items = ValueNotifier(Items.build(0, ''));
  final search = TextEditingController();
  final focus = FocusNode();
  final scroll = ScrollController();

  @override
  void initState() {
    super.initState();
    mark('activity_ready');
  }

  @override
  void dispose() {
    filter.dispose();
    items.dispose();
    search.dispose();
    focus.dispose();
    scroll.dispose();
    super.dispose();
  }

  void _update(int f, String q) {
    filter.value = f;
    items.value = Items.build(f, q);
    if (scroll.hasClients) scroll.jumpTo(0);
  }

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.only(top: MediaQuery.paddingOf(context).top),
    child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      const ActivityTitle(),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
        child: Container(
          height: 48,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          decoration: BoxDecoration(color: surface, borderRadius: BorderRadius.circular(999), border: Border.all(color: border)),
          child: Row(children: [
            const Icon(iSearch, 20, faint),
            const SizedBox(width: 12),
            Expanded(child: Stack(alignment: Alignment.centerLeft, children: [
              ValueListenableBuilder(
                valueListenable: search,
                builder: (_, v, _) => v.text.isEmpty
                    ? const Text('Search merchants, notes or amounts', style: body14Faint, maxLines: 1, overflow: TextOverflow.ellipsis)
                    : const SizedBox.shrink(),
              ),
              EditableText(
                controller: search,
                focusNode: focus,
                style: body14,
                cursorColor: brand,
                backgroundCursorColor: faint,
                onChanged: (q) => _update(filter.value, q),
              ),
            ])),
          ]),
        ),
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
        child: ValueListenableBuilder(
          valueListenable: filter,
          builder: (_, f, _) => Row(children: [
            for (var i = 0; i < 4; i++) ...[
              if (i > 0) const SizedBox(width: 8),
              FilterChip(index: i, on: f == i, onTap: () => _update(i, search.text)),
            ],
          ]),
        ),
      ),
      // BENCH BUILD RULE: the list's own background is the magenta sentinel. It stops one physical pixel short of the
      // list's top and bottom edges: those edges fall between device pixels, and a sentinel drawn to the edge blends
      // into that last half-covered pixel row (a pink seam) even when every item is drawn.
      Expanded(child: Stack(children: [
        Positioned.fill(
          top: 1 / MediaQuery.devicePixelRatioOf(context),
          bottom: 1 / MediaQuery.devicePixelRatioOf(context),
          child: const ColoredBox(color: sentinel),
        ),
        ValueListenableBuilder(
          valueListenable: items,
          builder: (_, list, _) => ActivityList(items: list, controller: scroll),
        ),
      ])),
    ]),
  );
}

class ActivityTitle extends StatelessWidget {
  const ActivityTitle({super.key});
  @override
  Widget build(BuildContext context) => const Padding(
    padding: EdgeInsets.fromLTRB(16, 8, 16, 0),
    child: Row(children: [
      Expanded(child: Text('Activity', style: display32)),
      CircleButton(iSettings, surface, text, true),
      SizedBox(width: 8),
      CircleButton(iExport, surface, text, true),
      SizedBox(width: 8),
      CircleButton(iPlus, text, bg, false),
    ]),
  );
}

class CircleButton extends StatelessWidget {
  const CircleButton(this.icon, this.fill, this.fg, this.outline, {super.key});
  final int icon;
  final Color fill, fg;
  final bool outline;
  @override
  Widget build(BuildContext context) => Container(
    width: 40, height: 40, alignment: Alignment.center,
    decoration: BoxDecoration(color: fill, shape: BoxShape.circle, border: outline ? Border.all(color: border) : null),
    child: Icon(icon, 20, fg),
  );
}

class FilterChip extends StatelessWidget {
  const FilterChip({super.key, required this.index, required this.on, required this.onTap});
  final int index;
  final bool on;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => GestureDetector(
    onTap: onTap,
    child: Container(
      height: 32,
      padding: const EdgeInsets.symmetric(horizontal: 12),
      decoration: BoxDecoration(
        color: on ? text : surface, borderRadius: BorderRadius.circular(999), border: Border.all(color: on ? text : border),
      ),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        if (index == 3 && !on) ...[const Dot(6, brand), const SizedBox(width: 8)],
        Text(filterLabels[index], style: on ? body12w5Bg : body12w5Muted),
      ]),
    ),
  );
}

/// The list: a 16 top spacer, the items, a 32 footer. Every extent is known up front (itemExtentBuilder), so the
/// list never measures a child to find where the next one goes, and a jump to the top is exact.
class ActivityList extends StatelessWidget {
  const ActivityList({super.key, required this.items, required this.controller});
  final Items items;
  final ScrollController controller;

  static const top = 16.0, footer = 32.0;

  double? extent(int i) {
    if (i == 0) return top;
    if (i == items.length + 1) return footer;
    if (i > items.length + 1) return null;
    final k = items.kind[i - 1];
    return switch (k & 7) {
      kSummary => 62,
      kReviewHeader || kDayHeader => 52,
      _ => (k & kLast) != 0 ? 66 : 65,
    };
  }

  @override
  Widget build(BuildContext context) => ListView.builder(
    controller: controller,
    // Not the MediaQuery padding ListView adds by default: the list sits below the header, and its 16 top and 32
    // bottom are items of their own (the sentinel rule).
    padding: EdgeInsets.zero,
    itemCount: items.length + 2,
    itemExtentBuilder: (i, _) => extent(i),
    itemBuilder: (_, i) {
      if (i == 0 || i == items.length + 1) return const Filler();
      final j = i - 1, k = items.kind[j];
      return switch (k & 7) {
        kSummary => const SummaryItem(),
        kReviewHeader => HeaderItem('To review', items.label[j]!, review: true),
        kDayHeader => HeaderItem(dayLabel(items.ref[j]), items.label[j]!),
        _ => RowItem(transactions[items.ref[j]], review: (k & 7) == kReviewRow, first: (k & kFirst) != 0, last: (k & kLast) != 0),
      };
    },
  );
}

/// The list's top 16 and bottom 32, painted bg.
class Filler extends StatelessWidget {
  const Filler({super.key});
  @override
  Widget build(BuildContext context) => const ColoredBox(color: bg);
}

class SummaryItem extends StatelessWidget {
  const SummaryItem({super.key});
  @override
  Widget build(BuildContext context) => const ColoredBox(
    color: bg,
    child: Padding(
      padding: EdgeInsets.symmetric(horizontal: 16),
      child: DecoratedBox(
        decoration: BoxDecoration(color: sunken, borderRadius: BorderRadius.all(Radius.circular(16))),
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            SummaryCell('December', '142 payments', num14w5),
            SummaryCell('In', '₹1,20,000', num14w5Gain),
            SummaryCell('Out', '₹78,450', num14w5),
          ]),
        ),
      ),
    ),
  );
}

class SummaryCell extends StatelessWidget {
  const SummaryCell(this.label, this.value, this.style, {super.key});
  final String label, value;
  final TextStyle style;
  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [Text(label, style: body12Muted), const SizedBox(height: 2), Text(value, style: style)],
  );
}

class HeaderItem extends StatelessWidget {
  const HeaderItem(this.label, this.total, {super.key, this.review = false});
  final String label, total;
  final bool review;
  @override
  Widget build(BuildContext context) => ColoredBox(
    color: bg,
    child: Padding(
      padding: const EdgeInsets.fromLTRB(20, 24, 20, 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.baseline,
        textBaseline: TextBaseline.alphabetic,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [Text(label, style: review ? body14w6Warn : body14w6), Text(total, style: num12Faint)],
      ),
    ),
  );
}

/// One row of a card, full width: bg around the card, then the card's border colour with the outer corners, then the
/// row's fill with the inner corners. The 1 above the row is the rule (or the card's top border on the first row).
class RowItem extends StatelessWidget {
  const RowItem(this.t, {super.key, required this.review, required this.first, required this.last});
  final Tx t;
  final bool review, first, last;

  static const _outer = [
    BorderRadius.zero,
    BorderRadius.vertical(top: Radius.circular(16)),
    BorderRadius.vertical(bottom: Radius.circular(16)),
    BorderRadius.all(Radius.circular(16)),
  ];
  static const _inner = [BorderRadius.zero, _innerTop, _innerBottom, _innerBoth];

  @override
  Widget build(BuildContext context) {
    final corners = (first ? 1 : 0) | (last ? 2 : 0);
    return ColoredBox(
      color: bg,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: DecoratedBox(
          decoration: BoxDecoration(color: review ? reviewBorder : border, borderRadius: _outer[corners]),
          child: Padding(
            padding: EdgeInsets.fromLTRB(1, 1, 1, last ? 1 : 0),
            child: TxRow(t.initials, t.merchant, t.meta, t.amount, t.income,
                fill: review ? reviewFill : surface, radius: corners == 0 ? null : _inner[corners]),
          ),
        ),
      ),
    );
  }
}
