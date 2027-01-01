// Shared by Welcome and the signed-in screens: tokens, the fonts Welcome shows, icons, the bench marker.
import { effect, Text, View, type TextStyle, type ViewStyle } from "nsh";
import GeistRegular from "./fonts/Geist-Regular.ttf";
import GeistMedium from "./fonts/Geist-Medium.ttf";
import SerifRegular from "./fonts/SourceSerif4Display-Regular.ttf";
import SerifItalic from "./fonts/SourceSerif4Display-It.ttf";
import Icons from "./fonts/SaldoaIcons.ttf";

// Tokens
export const bg = "#F1EFE7", surface = "#F8F7F1", sunken = "#E6E3D9", border = "#D6D2C6";
export const text = "#0E0D0B", muted = "#55524A", faint = "#8D897D";
export const brand = "#00724F", brandSoft = "#7FBFA6", brandWash = "#DCEBE3";
export const gain = "#2F8F3A", gainText = "#26762F", gainWash = "#E2EFE0";
export const loss = "#C5392B", warn = "#B5872A", warnText = "#77580C";
export const attention = "#F6EBD3", reviewBorder = "#E7D3A6", reviewFill = "#FBF4E4";

export const f = (family: string, weight: number, size: number, lh: number, color: string, extra: TextStyle = {}): TextStyle =>
  ({ fontFamily: family, fontWeight: weight, fontSize: size, lineHeight: lh, color, ...extra });
export const base = {
  body12Muted: f(GeistRegular, 400, 12, 16, muted),
  body12Faint: f(GeistRegular, 400, 12, 16, faint),
  body12w5Muted: f(GeistMedium, 500, 12, 16, muted),
  body12w5Faint: f(GeistMedium, 500, 12, 16, faint),
  body12w5Brand: f(GeistMedium, 500, 12, 16, brand),
  body12w5Bg: f(GeistMedium, 500, 12, 16, bg),
  body12Warn: f(GeistRegular, 400, 12, 16, warnText, { numberOfLines: 1 }),
  body13Bg: f(GeistRegular, 400, 13, 16, bg, { numberOfLines: 1 }),
  body14: f(GeistRegular, 400, 14, 20, text),
  body14Muted: f(GeistRegular, 400, 14, 20, muted),
  body14Prompt: f(GeistRegular, 400, 14, 20, "#A8A59B"),
  body14w5: f(GeistMedium, 500, 14, 20, text),
  body14w5Brand: f(GeistMedium, 500, 14, 20, brand),
  body16Muted: f(GeistRegular, 400, 16, 24, muted),
  body16w5: f(GeistMedium, 500, 16, 24, text),
  body16w5OnBrand: f(GeistMedium, 500, 16, 24, "#FFFFFF"),
  body20w5: f(GeistMedium, 500, 20, 24, text, { letterSpacing: -0.4 }),
  body24w5: f(GeistMedium, 500, 24, 32, text, { letterSpacing: -0.48 }),
  display32: f(SerifRegular, 400, 32, 40, text, { letterSpacing: -0.5 }),
  display32Brand: f(SerifItalic, 400, 32, 40, brand, { letterSpacing: -0.5, fontStyle: "italic" }),
};


export const row: ViewStyle = { flexDirection: "row", alignItems: "center" };
export const between: ViewStyle = { flexDirection: "row", alignItems: "center", justifyContent: "space-between" };
export const fill: ViewStyle = { flex: 1 };
export const circle = (d: number, color = "transparent"): ViewStyle =>
  ({ width: d, height: d, borderRadius: d / 2, backgroundColor: color, alignItems: "center", justifyContent: "center" });
export const outlined: ViewStyle = { backgroundColor: surface, borderWidth: 1, borderColor: border };
export const rule: ViewStyle = { height: 1, backgroundColor: border };

// Icons (assets/icons.json)
export const I = {
  eye: "", bell: "", chevron: "", settings: "", export: "", plus: "",
  search: "", trendUp: "", arrowRight: "", sparkle: "", home: "",
  activity: "", companion: "", wealth: "", insights: "", logoUpper: "", logoLower: "",
};
export type IconName = keyof typeof I;

export function Icon(p: { name: IconName; size: number; color: string }) {
  return <Text style={{ fontFamily: Icons, fontSize: p.size, lineHeight: p.size, color: p.color }}>{I[p.name]}</Text>;
}

export function LogoMark(p: { size: number }) {
  return (
    <View>
      <Icon name="logoUpper" size={p.size} color={brand} />
      <View style={{ position: "absolute", top: 0, left: 0 }}><Icon name="logoLower" size={p.size} color={brandSoft} /></View>
    </View>
  );
}

/** Logs a marker once, after the elements made in this pass exist. */
export function mark(name: string) {
  let done = false;
  effect(() => {
    if (done) return;
    done = true;
    console.log(`SALDOABENCH ${name}`);
  });
}

