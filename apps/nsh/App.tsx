// Saldoa benchmark app (SPEC2.md) in NSH (TypeScript).
import { Canvas, computed, effect, List, mount, safeArea, Scroll, signal, Text, View, windowSize, type ListRef, type TextStyle, type ViewStyle } from "nsh";
import { Input } from "nsh/base";
import { buildItems, FILTERS, type Item } from "./data";
import GeistRegular from "./fonts/Geist-Regular.ttf";
import GeistMedium from "./fonts/Geist-Medium.ttf";
import GeistSemiBold from "./fonts/Geist-SemiBold.ttf";
import MonoRegular from "./fonts/GeistMono-Regular.ttf";
import MonoMedium from "./fonts/GeistMono-Medium.ttf";
import MonoSemiBold from "./fonts/GeistMono-SemiBold.ttf";
import SerifRegular from "./fonts/SourceSerif4Display-Regular.ttf";
import SerifItalic from "./fonts/SourceSerif4Display-It.ttf";
import Icons from "./fonts/SaldoaIcons.ttf";

// Tokens
const bg = "#F1EFE7", surface = "#F8F7F1", sunken = "#E6E3D9", border = "#D6D2C6";
const text = "#0E0D0B", muted = "#55524A", faint = "#8D897D";
const brand = "#00724F", brandSoft = "#7FBFA6", brandWash = "#DCEBE3";
const gain = "#2F8F3A", gainText = "#26762F", gainWash = "#E2EFE0";
const loss = "#C5392B", warn = "#B5872A", warnText = "#77580C";
const attention = "#F6EBD3", reviewBorder = "#E7D3A6", reviewFill = "#FBF4E4";

const f = (family: string, weight: number, size: number, lh: number, color: string, extra: TextStyle = {}): TextStyle =>
  ({ fontFamily: family, fontWeight: weight, fontSize: size, lineHeight: lh, color, ...extra });
const t = {
  body12Muted: f(GeistRegular, 400, 12, 16, muted), body12Faint: f(GeistRegular, 400, 12, 16, faint),
  body12w5Muted: f(GeistMedium, 500, 12, 16, muted), body12w5Faint: f(GeistMedium, 500, 12, 16, faint),
  body12w5Brand: f(GeistMedium, 500, 12, 16, brand), body12w5Bg: f(GeistMedium, 500, 12, 16, bg),
  body12Warn: f(GeistRegular, 400, 12, 16, warnText, { numberOfLines: 1 }), body13Bg: f(GeistRegular, 400, 13, 16, bg, { numberOfLines: 1 }),
  body14: f(GeistRegular, 400, 14, 20, text), body14Muted: f(GeistRegular, 400, 14, 20, muted),
  body14Prompt: f(GeistRegular, 400, 14, 20, "#A8A59B"),
  body14w5: f(GeistMedium, 500, 14, 20, text), body14w5Brand: f(GeistMedium, 500, 14, 20, brand),
  body14w6: f(GeistSemiBold, 600, 14, 20, text), body14w6Muted: f(GeistSemiBold, 600, 14, 20, muted),
  body14w6Warn: f(GeistSemiBold, 600, 14, 20, warnText), body14w6Bg: f(GeistSemiBold, 600, 14, 20, bg),
  body16Muted: f(GeistRegular, 400, 16, 24, muted), body16w5: f(GeistMedium, 500, 16, 24, text),
  body16w5OnBrand: f(GeistMedium, 500, 16, 24, "#FFFFFF"), body16w6: f(GeistSemiBold, 600, 16, 24, text),
  body18w6: f(GeistSemiBold, 600, 18, 28, text, { letterSpacing: -0.18 }), body20w5: f(GeistMedium, 500, 20, 24, text, { letterSpacing: -0.4 }),
  body24w5: f(GeistMedium, 500, 24, 32, text, { letterSpacing: -0.48 }),
  num11Faint: f(MonoRegular, 400, 11, 16, faint, { letterSpacing: 0.66 }), num12Faint: f(MonoRegular, 400, 12, 16, faint),
  num12Date: f(MonoRegular, 400, 12, 16, faint, { letterSpacing: 0.72 }), num12w5Gain: f(MonoMedium, 500, 12, 16, gainText),
  num13Muted: f(MonoRegular, 400, 13, 16, muted), num13w6White: f(MonoSemiBold, 600, 13, 16, "#FFFFFF"),
  num14w5: f(MonoMedium, 500, 14, 20, text), num14w5Gain: f(MonoMedium, 500, 14, 20, gainText),
  num16: f(MonoRegular, 400, 16, 24, text), num16w5: f(MonoMedium, 500, 16, 24, text), num16w5Gain: f(MonoMedium, 500, 16, 24, gainText),
  num20Faint: f(MonoRegular, 400, 20, 24, faint), num24Faint: f(MonoRegular, 400, 24, 28, faint),
  num32w5: f(MonoMedium, 500, 32, 40, text, { letterSpacing: -0.96 }), num40w5: f(MonoMedium, 500, 40, 48, text, { letterSpacing: -1.2 }),
  display32: f(SerifRegular, 400, 32, 40, text, { letterSpacing: -0.5 }),
  display32Brand: f(SerifItalic, 400, 32, 40, brand, { letterSpacing: -0.5, fontStyle: "italic" }),
};

const row: ViewStyle = { flexDirection: "row", alignItems: "center" };
const between: ViewStyle = { flexDirection: "row", alignItems: "center", justifyContent: "space-between" };
const fill: ViewStyle = { flex: 1 };
const circle = (d: number, color = "transparent"): ViewStyle =>
  ({ width: d, height: d, borderRadius: d / 2, backgroundColor: color, alignItems: "center", justifyContent: "center" });
const outlined: ViewStyle = { backgroundColor: surface, borderWidth: 1, borderColor: border };
const rule: ViewStyle = { height: 1, backgroundColor: border };

// Icons (assets/icons.json)
const I = {
  eye: "", bell: "", chevron: "", settings: "", export: "", plus: "",
  search: "", trendUp: "", arrowRight: "", sparkle: "", home: "",
  activity: "", companion: "", wealth: "", insights: "", logoUpper: "", logoLower: "",
};
type IconName = keyof typeof I;

function Icon(p: { name: IconName; size: number; color: string }) {
  return <Text style={{ fontFamily: Icons, fontSize: p.size, lineHeight: p.size, color: p.color }}>{I[p.name]}</Text>;
}

function LogoMark(p: { size: number }) {
  return (
    <View>
      <Icon name="logoUpper" size={p.size} color={brand} />
      <View style={{ position: "absolute", top: 0, left: 0 }}><Icon name="logoLower" size={p.size} color={brandSoft} /></View>
    </View>
  );
}

/** Logs a marker once, after the elements made in this pass exist. */
function mark(name: string) {
  let done = false;
  effect(() => {
    if (done) return;
    done = true;
    console.log(`SALDOABENCH ${name}`);
  });
}

function App() {
  const signedIn = signal(false);
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <If when={!signedIn()} else={<Shell />}>
        <Welcome onLogIn={() => signedIn.set(true)} />
      </If>
    </View>
  );
}

// ───────────────────────────── Welcome ─────────────────────────────

/** Rise in: opacity 0 to 1 and 12 down to 0 over 900 ms, cubic-bezier(.3,.7,.3,1), after `delay`. */
function rise(shown: () => boolean, delay: number): ViewStyle {
  return {
    opacity: shown() ? 1 : 0,
    transform: shown() ? "translateY(0px)" : "translateY(12px)",
    transitionProperty: "opacity, transform",
    transitionDuration: 900,
    transitionDelay: delay,
    transitionTimingFunction: "cubic-bezier(0.3, 0.7, 0.3, 1)",
  };
}

function Welcome(p: { onLogIn: () => void }) {
  mark("welcome_ready");
  const shown = signal(false);
  requestAnimationFrame(() => shown.set(true));
  const top = () => safeArea().top;
  const stage = () => {
    const usable = windowSize().height - safeArea().top - safeArea().bottom;
    return usable >= 780 ? 440 : Math.min(440, Math.max(320, 440 - (780 - usable)));
  };
  return (
    <View style={{ flex: 1 }}>
      <View style={{ ...row, position: "absolute", top: top() + 12, left: 24 }}>
        <LogoMark size={32} />
        <Text style={{ ...t.body24w5, marginLeft: 12 }}>Saldoa</Text>
      </View>
      <View style={{ position: "absolute", left: 16, right: 16, top: top() + 68, height: stage(), borderRadius: 24, overflow: "hidden", backgroundColor: sunken }}>
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
          <LogoMark size={160} />
        </View>
        <View style={{ ...row, position: "absolute", left: 16, bottom: 16, height: 32, paddingHorizontal: 12, borderRadius: 999, ...outlined, ...rise(shown, 500) }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: brand, marginRight: 8 }} />
          <Text style={t.body12w5Muted}>Bank · Card · Invest · Loan</Text>
        </View>
      </View>
      <View style={{ position: "absolute", top: top() + 68 + stage() + 32, left: 24, right: 24 }}>
        <View style={rise(shown, 0)}>
          <Text style={t.display32}>Your money,{"\n"}<Text style={t.display32Brand}>one</Text> clear picture.</Text>
        </View>
        <View style={{ marginTop: 8, ...rise(shown, 100) }}>
          <Text style={t.body16Muted}>Bank accounts, cards, investments and loans, together in one view.</Text>
        </View>
      </View>
      <View style={{ position: "absolute", left: 16, right: 16, bottom: safeArea().bottom + 32, flexDirection: "row", gap: 8, ...rise(shown, 200) }}>
        <View style={{ ...row, flex: 1.4, height: 56, borderRadius: 999, backgroundColor: brand, paddingLeft: 24, paddingRight: 8 }}>
          <Text style={{ ...t.body16w5OnBrand, flex: 1 }}>Create account</Text>
          <View style={circle(40, surface)}><Icon name="arrowRight" size={16} color={brand} /></View>
        </View>
        <View style={{ flex: 1, height: 56, borderRadius: 999, borderWidth: 1, borderColor: border, alignItems: "center", justifyContent: "center" }} onPress={p.onLogIn}>
          <Text style={t.body16w5}>Log in</Text>
        </View>
      </View>
    </View>
  );
}

// ───────────────────────────── Shell ─────────────────────────────

const TABS: [IconName, string][] = [["home", "Home"], ["activity", "Activity"], ["companion", "Companion"], ["wealth", "Wealth"], ["insights", "Insights"]];

function Shell() {
  const tab = signal(0);
  const visited = signal(false);
  const choose = (i: number) => {
    if (i > 1) return;
    tab.set(i);
    if (i === 1) visited.set(true);
  };
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1, display: tab() === 0 ? "flex" : "none" }}><Home /></View>
      <If when={visited()}>
        <View style={{ flex: 1, display: tab() === 1 ? "flex" : "none" }}><Activity /></View>
      </If>
      <View style={{ flexDirection: "row", paddingTop: 8, paddingHorizontal: 4, paddingBottom: Math.max(8, safeArea().bottom), backgroundColor: surface, borderTopWidth: 1, borderColor: border }}>
        <Each of={TABS}>
          {(tb, i) =>
            i() === 2 ? (
              <View style={{ flex: 1, alignItems: "center" }}>
                <View style={{ width: 56, height: 24 }}>
                  <View style={{ ...circle(56, surface), position: "absolute", top: -24 }}>
                    <View style={{ ...circle(48, text), boxShadow: "0 6px 16px rgba(14,13,11,0.18)" }}><Icon name="companion" size={24} color={bg} /></View>
                  </View>
                </View>
                <Text style={{ ...t.body12w5Faint, marginTop: 4 }}>{tb()[1]}</Text>
              </View>
            ) : (
              <View style={{ flex: 1, alignItems: "center" }} onPress={() => choose(i())}>
                <View style={{ width: 56, height: 32, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: tab() === i() ? brandWash : "transparent" }}>
                  <Icon name={tb()[0]} size={24} color={tab() === i() ? brand : faint} />
                </View>
                <Text style={{ ...(tab() === i() ? t.body12w5Brand : t.body12w5Faint), marginTop: 4 }}>{tb()[1]}</Text>
              </View>
            )
          }
        </Each>
      </View>
    </View>
  );
}

// ───────────────────────────── Home ─────────────────────────────

// Hide amounts: one signal; only the texts that read it update.
const hidden = signal(false);
const mask = (v: string) => (hidden() ? v.replace(/\d/g, "•") : v);

function Amount(p: { value: string; style: TextStyle }) {
  return <Text style={{ ...p.style, numberOfLines: 1 }}>{mask(p.value)}</Text>;
}

function Home() {
  mark("home_ready");
  return (
    <Scroll style={{ flex: 1 }} contentStyle={{ paddingTop: safeArea().top, paddingBottom: 32 }}>
      <TopBar />
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <Text style={t.num12Date}>WEDNESDAY · 9 DECEMBER</Text>
        <Text style={{ ...t.display32, marginTop: 4 }}>Good evening, <Text style={t.display32Brand}>Aarav</Text>.</Text>
      </View>
      <View style={{ paddingHorizontal: 16, paddingTop: 24, gap: 16 }}>
        <AttentionBar />
        <NetWorth />
        <Month />
        <SectionHeader title="What stands out" action="All insights" />
        <View style={{ marginTop: -8 }}><Insights /></View>
        <SectionHeader title="Recent" action="See all" />
        <View style={{ marginTop: -8, borderRadius: 16, borderWidth: 1, borderColor: border, overflow: "hidden", backgroundColor: surface }}>
          <TxRow initials="SW" title="Swiggy" meta="Food and dining · 8:42 pm" amount="−₹486" income={false} hide />
          <View style={rule} />
          <TxRow initials="AC" title="Salary" meta="Acme Labs · 1 Dec" amount="+₹1,20,000" income hide />
          <View style={rule} />
          <TxRow initials="BB" title="BigBasket" meta="Groceries · 7 Dec" amount="−₹2,318" income={false} hide />
        </View>
        <CompanionEntry />
      </View>
    </Scroll>
  );
}

function TopBar() {
  return (
    <View style={{ ...row, height: 56, paddingHorizontal: 16 }}>
      <LogoMark size={24} />
      <Text style={{ ...t.body20w5, marginLeft: 8, flex: 1 }}>Saldoa</Text>
      <View style={circle(44, hidden() ? brandWash : "transparent")} onPress={() => hidden.set(!hidden())}>
        <Icon name="eye" size={20} color={hidden() ? brand : muted} />
      </View>
      <View style={{ ...circle(40), marginLeft: 4 }}>
        <Icon name="bell" size={20} color={muted} />
        <View style={{ position: "absolute", top: 6, right: 7, width: 12, height: 12, borderRadius: 6, backgroundColor: loss, borderWidth: 2, borderColor: surface }} />
      </View>
      <View style={{ ...circle(40, text), marginLeft: 8 }}><Text style={t.body14w6Bg}>AM</Text></View>
    </View>
  );
}

function AttentionBar() {
  return (
    <View style={{ ...row, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: attention }}>
      <View style={circle(28, warn)}><Text style={t.num13w6White}>3</Text></View>
      <View style={{ flex: 1, marginHorizontal: 12 }}>
        <Text style={t.body14w6Warn}>3 things need you</Text>
        <Text style={t.body12Warn}>HDFC card due in 4 days · 1 bank sync late</Text>
      </View>
      <Icon name="chevron" size={20} color={warnText} />
    </View>
  );
}

function Eyebrow(p: { left: string; right: string }) {
  return (
    <View style={between}>
      <Text style={t.body14Muted}>{p.left}</Text>
      <Text style={t.num12Faint}>{p.right}</Text>
    </View>
  );
}

function BigAmount(p: { value: string; symbol: TextStyle; style: TextStyle }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "baseline" }}>
      <Text style={{ ...p.symbol, marginRight: 2 }}>₹</Text>
      <Amount value={p.value} style={p.style} />
    </View>
  );
}

const SPARK: [number, number][] = [[0, 40], [30, 37], [60, 38], [90, 32], [120, 33], [150, 28], [180, 30], [210, 24], [240, 25], [270, 18], [300, 16], [330, 12], [358, 8]];

function Sparkline() {
  return (
    <Canvas
      style={{ height: 48, marginTop: 12, marginHorizontal: -4 }}
      draw={(cx, size) => {
        const sx = size.width / 358, sy = size.height / 48;
        const trace = () => {
          cx.beginPath();
          SPARK.forEach(([x, y], i) => (i === 0 ? cx.moveTo(x * sx, y * sy) : cx.lineTo(x * sx, y * sy)));
        };
        const g = cx.createLinearGradient(0, 0, 0, size.height);
        g.addColorStop(0, "rgba(47,143,58,0.16)");
        g.addColorStop(1, "rgba(47,143,58,0)");
        trace();
        cx.lineTo(size.width, size.height);
        cx.lineTo(0, size.height);
        cx.closePath();
        cx.fillStyle = g;
        cx.fill();
        trace();
        cx.strokeStyle = gain;
        cx.lineWidth = 2;
        cx.lineJoin = "round";
        cx.stroke();
      }}
    />
  );
}

function NetWorth() {
  return (
    <View style={{ padding: 20, borderRadius: 24, ...outlined }}>
      <Eyebrow left="Net worth" right="Updated 6:02 pm" />
      <View style={{ marginTop: 6 }}><BigAmount value="18,42,300" symbol={t.num24Faint} style={t.num40w5} /></View>
      <View style={{ ...row, marginTop: 6, gap: 8 }}>
        <View style={{ ...row, height: 24, paddingHorizontal: 8, borderRadius: 8, backgroundColor: gainWash, gap: 4 }}>
          <Icon name="trendUp" size={12} color={gainText} />
          <Text style={t.num12w5Gain}>+₹62,140 · 3.5%</Text>
        </View>
        <Text style={t.body12Faint}>since 1 Dec</Text>
      </View>
      <Sparkline />
      <View style={{ ...rule, marginTop: 16 }} />
      <View style={{ ...row, marginTop: 14, alignItems: "flex-end", gap: 12 }}>
        <Split label="You own" value="₹24,08,900" />
        <Split label="You owe" value="₹5,66,600" />
        <View style={row}>
          <Text style={t.body14w5Brand}>Wealth</Text>
          <Icon name="chevron" size={16} color={brand} />
        </View>
      </View>
    </View>
  );
}

function Split(p: { label: string; value: string }) {
  return (
    <View style={fill}>
      <Text style={t.body12Muted}>{p.label}</Text>
      <View style={{ marginTop: 2 }}><Amount value={p.value} style={t.num16} /></View>
    </View>
  );
}

function Month() {
  return (
    <View style={{ padding: 20, borderRadius: 24, ...outlined }}>
      <Eyebrow left="December so far" right="22 days left" />
      <Text style={{ ...t.body12Muted, marginTop: 10 }}>Left over</Text>
      <BigAmount value="41,550" symbol={t.num20Faint} style={t.num32w5} />
      <View style={{ ...row, marginTop: 14, gap: 12 }}>
        <Legend color={brand} label="Money in" value="₹1,20,000" />
        <Legend color={faint} label="Money out" value="₹78,450" />
      </View>
      <View style={{ ...rule, marginTop: 16 }} />
      <View style={{ ...between, marginTop: 16 }}>
        <Text style={t.body14w5}>Monthly budget</Text>
        <Amount value="₹78,450 of ₹1,05,000" style={t.num13Muted} />
      </View>
      <View style={{ height: 8, marginTop: 8, borderRadius: 4, backgroundColor: sunken, overflow: "hidden" }}>
        <View style={{ width: "75%", height: 8, borderRadius: 4, backgroundColor: warn }} />
      </View>
      <Text style={{ ...t.body12Muted, marginTop: 6 }}>Spending a little fast for the 9th</Text>
    </View>
  );
}

function Legend(p: { color: string; label: string; value: string }) {
  return (
    <View style={fill}>
      <View style={{ ...row, gap: 6 }}>
        <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: p.color }} />
        <Text style={t.body12Muted}>{p.label}</Text>
      </View>
      <Amount value={p.value} style={t.num16} />
    </View>
  );
}

function SectionHeader(p: { title: string; action: string }) {
  return (
    <View style={{ ...between, height: 32 }}>
      <Text style={t.body18w6}>{p.title}</Text>
      <Text style={t.body14w5Brand}>{p.action}</Text>
    </View>
  );
}

const INSIGHTS = [
  [loss, "SPENDING", "Eating out is up 32% this month", "₹14,820 so far against ₹11,230 by this date in November.", "Ask Companion why"],
  [gain, "SAVING", "Best savings rate in 6 months", "You kept 34.6% of income in November, up from a 26% average.", "See the figures"],
  [faint, "BILLS", "₹6,420 due this week", "HDFC card, BESCOM and Airtel are due before Sunday.", "See what's due"],
];

function Insights() {
  const page = signal(0);
  return (
    <View>
      <Scroll
        horizontal
        scrollbar={false}
        snapToInterval={308}
        decelerationRate="fast"
        onScroll={(e) => {
          const p = Math.min(2, Math.max(0, Math.round(e.offset.x / 308)));
          if (p !== page()) page.set(p);
        }}
        style={{ marginHorizontal: -16 }}
        contentStyle={{ paddingHorizontal: 16, gap: 12, flexDirection: "row" }}>
        <Each of={INSIGHTS}>
          {(it) => (
            <View style={{ width: 296, height: 176, padding: 16, borderRadius: 16, ...outlined }}>
              <View style={{ ...row, gap: 6 }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: it()[0] }} />
                <Text style={t.num11Faint}>{it()[1]}</Text>
              </View>
              <Text style={{ ...t.body16w6, marginTop: 8 }}>{it()[2]}</Text>
              <Text style={{ ...t.body14Muted, marginTop: 8 }}>{it()[3]}</Text>
              <View style={{ ...row, marginTop: "auto", gap: 4 }}>
                <Text style={t.body14w5Brand}>{it()[4]}</Text>
                <Icon name="chevron" size={16} color={brand} />
              </View>
            </View>
          )}
        </Each>
      </Scroll>
      <View style={{ ...row, justifyContent: "center", gap: 6, marginTop: 4 }}>
        <Each of={[0, 1, 2]}>
          {(i) => <View style={{ width: i() === page() ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i() === page() ? text : border }} />}
        </Each>
      </View>
    </View>
  );
}

function CompanionEntry() {
  return (
    <View style={{ padding: 16, borderRadius: 24, backgroundColor: text }}>
      <View style={{ ...row, gap: 8 }}>
        <View style={circle(28, brand)}><Icon name="sparkle" size={14} color="#FFFFFF" /></View>
        <Text style={t.body14w6Bg}>Ask Companion</Text>
      </View>
      <View style={{ marginTop: 12, height: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)", justifyContent: "center" }}>
        <Text style={t.body14Prompt}>Ask anything about your money…</Text>
      </View>
      <View style={{ ...row, marginTop: 10, gap: 8, overflow: "hidden" }}>
        <Each of={["Why is eating out up this month?", "What's due this week?"]}>
          {(q) => (
            <View style={{ height: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.1)", justifyContent: "center" }}>
              <Text style={t.body13Bg}>{q()}</Text>
            </View>
          )}
        </Each>
      </View>
    </View>
  );
}

// ───────────────────────────── Transaction row ─────────────────────────────

function TxRow(p: { initials: string; title: string; meta: string; amount: string; income: boolean; hide?: boolean; fill?: string }) {
  const style = () => (p.income ? t.num16w5Gain : t.num16w5);
  return (
    <View style={{ ...row, height: 64, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: p.fill ?? surface }}>
      <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: sunken, alignItems: "center", justifyContent: "center" }}>
        <Text style={t.body14w6Muted}>{p.initials}</Text>
      </View>
      <View style={{ flex: 1, marginHorizontal: 12 }}>
        <Text style={{ ...t.body16w5, numberOfLines: 1 }}>{p.title}</Text>
        <Text style={{ ...t.body14Muted, numberOfLines: 1 }}>{p.meta}</Text>
      </View>
      <Text style={style()}>{p.hide ? mask(p.amount) : p.amount}</Text>
    </View>
  );
}

// ───────────────────────────── Activity ─────────────────────────────

function Cell(p: { label: string; value: string; style: TextStyle }) {
  return (
    <View>
      <Text style={t.body12Muted}>{p.label}</Text>
      <Text style={{ ...p.style, marginTop: 2 }}>{p.value}</Text>
    </View>
  );
}

/** One list item. Cells are recycled, so everything reads `item()`; the branch is made again only when the item's
 * kind changes (a `computed` of the kind, as nsh.dev/docs/lists "Branch on the kind of a row inside the row" says).
 * Bench build (blank detection): every item paints its full width opaque (bg around the card, the card inside), so
 * only rows not yet drawn show the list's magenta background. */
function ItemView(p: { item: () => Item }) {
  const r = 16;
  const kind = computed(() => p.item().kind);
  const header = () => p.item() as Extract<Item, { kind: "header" }>;
  const it = () => p.item() as Extract<Item, { kind: "row" }>;
  return (
    <View style={{ backgroundColor: bg }}>
      {kind() === "summary" ? (
        <View style={{ paddingHorizontal: 16 }}>
          <View style={{ height: 62, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: sunken, flexDirection: "row", justifyContent: "space-between" }}>
            <Cell label="December" value="142 payments" style={t.num14w5} />
            <Cell label="In" value="₹1,20,000" style={t.num14w5Gain} />
            <Cell label="Out" value="₹78,450" style={t.num14w5} />
          </View>
        </View>
      ) : kind() === "header" ? (
        <View style={{ height: 52, paddingTop: 24, paddingHorizontal: 20, paddingBottom: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
          <Text style={header().review ? t.body14w6Warn : t.body14w6}>{header().title}</Text>
          <Text style={t.num12Faint}>{header().total}</Text>
        </View>
      ) : (
        <View style={{ paddingHorizontal: 16 }}>
          <View style={{
            borderLeftWidth: 1, borderRightWidth: 1, borderTopWidth: 1, borderBottomWidth: it().last ? 1 : 0,
            borderColor: it().review ? reviewBorder : border, overflow: "hidden", backgroundColor: it().review ? reviewFill : surface,
            borderTopLeftRadius: it().first ? r : 0, borderTopRightRadius: it().first ? r : 0,
            borderBottomLeftRadius: it().last ? r : 0, borderBottomRightRadius: it().last ? r : 0,
          }}>
            <TxRow initials={it().tx.initials} title={it().tx.merchant} meta={it().tx.meta} amount={it().tx.amount} income={it().tx.income} fill="transparent" />
          </View>
        </View>
      )}
    </View>
  );
}

function Activity() {
  mark("activity_ready");
  const filter = signal(0);
  const query = signal("");
  const items = computed(() => buildItems(filter(), query()));
  let list: ListRef | undefined;
  const update = (f: number, q: string) => {
    filter.set(f);
    query.set(q);
    list?.scrollToOffset({ offset: 0, animated: false });
  };
  return (
    <View style={{ flex: 1, paddingTop: safeArea().top }}>
      <View style={{ ...row, paddingHorizontal: 16, paddingTop: 8, gap: 8 }}>
        <Text style={{ ...t.display32, flex: 1 }}>Activity</Text>
        <View style={{ ...circle(40), ...outlined }}><Icon name="settings" size={20} color={text} /></View>
        <View style={{ ...circle(40), ...outlined }}><Icon name="export" size={20} color={text} /></View>
        <View style={circle(40, text)}><Icon name="plus" size={20} color={bg} /></View>
      </View>
      <View style={{ ...row, marginHorizontal: 16, marginTop: 16, height: 48, paddingHorizontal: 16, borderRadius: 999, ...outlined, gap: 12 }}>
        <Icon name="search" size={20} color={faint} />
        <Input
          style={{ ...t.body14, flex: 1, padding: 0 }}
          placeholder="Search merchants, notes or amounts"
          value={query()}
          onChange={(e) => update(filter(), e.value)}
        />
      </View>
      <View style={{ ...row, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, gap: 8 }}>
        <Each of={FILTERS}>
          {(label, i) => (
            <View
              onPress={() => update(i(), query())}
              style={{ ...row, height: 32, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, backgroundColor: filter() === i() ? text : surface, borderColor: filter() === i() ? text : border }}>
              <If when={i() === 3 && filter() !== i()}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: brand, marginRight: 8 }} />
              </If>
              <Text style={filter() === i() ? t.body12w5Bg : t.body12w5Muted}>{label()}</Text>
            </View>
          )}
        </Each>
      </View>
      <List
        ref={(node) => (list = node)}
        each={items()}
        keyExtractor={(it) => it.key}
        estimatedItemSize={65}
        style={{ flex: 1, backgroundColor: "#FF00FF" /* bench sentinel: shows only where no item has drawn */ }}
        footer={<View style={{ height: 32, backgroundColor: bg }} />}>
        {(item) => <ItemView item={item} />}
      </List>
    </View>
  );
}

mount(App);
