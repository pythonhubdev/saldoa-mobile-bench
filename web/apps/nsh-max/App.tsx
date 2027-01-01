// Saldoa benchmark app (SPEC2.md) in NSH (TypeScript), max build: Welcome is the entry; the signed-in screens are a chunk.
import { mount, safeArea, signal, Text, View, windowSize, type ViewStyle } from "nsh";
import { Icon, LogoMark, bg, border, brand, circle, mark, outlined, row, sunken, surface, base as t } from "./ui";

function App() {
  const signedIn = signal(false);
  const screens = signal<typeof import("./Screens") | null>(null);
  // The signed-in screens, and the fonts only they use, download as soon as Welcome has drawn its first frame.
  requestAnimationFrame(() => setTimeout(() => void import("./Screens").then((m) => screens.set(m)), 0));
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      {signedIn() && screens() ? <SignedIn screens={screens()!} /> : <Welcome onLogIn={() => signedIn.set(true)} />}
    </View>
  );
}

function SignedIn(p: { screens: typeof import("./Screens") }) {
  const Shell = p.screens.Shell;
  return <Shell />;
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

mount(App);
