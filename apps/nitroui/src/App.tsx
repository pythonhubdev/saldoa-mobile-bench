// Saldoa benchmark app (SPEC2.md) in NitroUI.
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import {
  AnimationCurve, Image, ListDataSource, List, ScrollView, ScrollViewContent, TapGestureRecognizer, Text, TextInput,
  useSafeAreaInsets, View, type FontAsset, type ListItem, type ListRenderers, type ViewRef,
} from 'nitro-ui-renderer'
import { buildItems, FILTERS, type Item } from './data'
import sparkline from '../assets/sparkline.png'
import GeistRegular from '../assets/fonts/Geist-Regular.ttf'
import GeistMedium from '../assets/fonts/Geist-Medium.ttf'
import GeistSemiBold from '../assets/fonts/Geist-SemiBold.ttf'
import MonoRegular from '../assets/fonts/GeistMono-Regular.ttf'
import MonoMedium from '../assets/fonts/GeistMono-Medium.ttf'
import MonoSemiBold from '../assets/fonts/GeistMono-SemiBold.ttf'
import SerifRegular from '../assets/fonts/SourceSerif4Display-Regular.ttf'
import SerifItalic from '../assets/fonts/SourceSerif4Display-It.ttf'
import Icons from '../assets/fonts/SaldoaIcons.ttf'

// Tokens
const bg = '#F1EFE7', surface = '#F8F7F1', sunken = '#E6E3D9', border = '#D6D2C6'
const text = '#0E0D0B', muted = '#55524A', faint = '#8D897D'
const brand = '#00724F', brandSoft = '#7FBFA6', brandWash = '#DCEBE3'
const gain = '#2F8F3A', gainText = '#26762F', gainWash = '#E2EFE0'
const loss = '#C5392B', warn = '#B5872A', warnText = '#77580C'
const attention = '#F6EBD3', reviewBorder = '#E7D3A6', reviewFill = '#FBF4E4'
const white = '#FFFFFF'

// Type. NitroUI's Text has no letter spacing, so the design's tracking is left out (README).
type TS = { font: FontAsset; size: number; lh: number; color: string }
const ts = (font: FontAsset, size: number, lh: number, color: string): TS => ({ font, size, lh, color })
const t = {
  body12Muted: ts(GeistRegular, 12, 16, muted), body12Faint: ts(GeistRegular, 12, 16, faint),
  body12w5Muted: ts(GeistMedium, 12, 16, muted), body12w5Faint: ts(GeistMedium, 12, 16, faint),
  body12w5Brand: ts(GeistMedium, 12, 16, brand), body12w5Bg: ts(GeistMedium, 12, 16, bg),
  body12Warn: ts(GeistRegular, 12, 16, warnText), body13Bg: ts(GeistRegular, 13, 16, bg),
  body14Muted: ts(GeistRegular, 14, 20, muted), body14Prompt: ts(GeistRegular, 14, 20, '#A8A59B'),
  body14w5: ts(GeistMedium, 14, 20, text), body14w5Brand: ts(GeistMedium, 14, 20, brand),
  body14w6: ts(GeistSemiBold, 14, 20, text), body14w6Muted: ts(GeistSemiBold, 14, 20, muted),
  body14w6Warn: ts(GeistSemiBold, 14, 20, warnText), body14w6Bg: ts(GeistSemiBold, 14, 20, bg),
  body16Muted: ts(GeistRegular, 16, 24, muted), body16w5: ts(GeistMedium, 16, 24, text),
  body16w5OnBrand: ts(GeistMedium, 16, 24, white), body16w6: ts(GeistSemiBold, 16, 24, text),
  body18w6: ts(GeistSemiBold, 18, 28, text), body20w5: ts(GeistMedium, 20, 24, text), body24w5: ts(GeistMedium, 24, 32, text),
  num11Faint: ts(MonoRegular, 11, 16, faint), num12Faint: ts(MonoRegular, 12, 16, faint), num12w5Gain: ts(MonoMedium, 12, 16, gainText),
  num13Muted: ts(MonoRegular, 13, 16, muted), num13w6White: ts(MonoSemiBold, 13, 16, white),
  num14w5: ts(MonoMedium, 14, 20, text), num14w5Gain: ts(MonoMedium, 14, 20, gainText),
  num16: ts(MonoRegular, 16, 24, text), num16w5: ts(MonoMedium, 16, 24, text), num16w5Gain: ts(MonoMedium, 16, 24, gainText),
  num20Faint: ts(MonoRegular, 20, 24, faint), num24Faint: ts(MonoRegular, 24, 28, faint),
  num32w5: ts(MonoMedium, 32, 40, text), num40w5: ts(MonoMedium, 40, 48, text),
  display32: ts(SerifRegular, 32, 40, text), display32Brand: ts(SerifItalic, 32, 40, brand),
}

/** One line of text in a style; wrap allows more lines. */
function L({ s, children, wrap, layout }: { s: TS; children: string; wrap?: boolean; layout?: object }) {
  return wrap ? (
    <Text font={s.font} fontSize={s.size} lineHeight={s.lh} color={s.color} iosRenderer="label" layout={layout}>{children}</Text>
  ) : (
    <Text font={s.font} fontSize={s.size} lineHeight={s.lh} color={s.color} numberOfLines={1} iosRenderer="core-text" layout={layout}>{children}</Text>
  )
}

// Icons (assets/icons.json)
const I = {
  eye: '', bell: '', chevron: '', settings: '', export: '', plus: '',
  search: '', trendUp: '', arrowRight: '', sparkle: '', home: '',
  activity: '', companion: '', wealth: '', insights: '', logoUpper: '', logoLower: '',
}
function Icon({ name, size, color }: { name: keyof typeof I; size: number; color: string }) {
  return <Text font={Icons} fontSize={size} lineHeight={size} color={color} numberOfLines={1} iosRenderer="core-text">{I[name]}</Text>
}
function LogoMark({ size }: { size: number }) {
  return (
    <View>
      <Icon name="logoUpper" size={size} color={brand} />
      {/* An explicit width: at 32, NitroUI 0.7.0 measured the overlay's line too narrow and ellipsized the glyph. */}
      <View layout={{ position: 'absolute', top: 0, left: 0, width: size * 2 }}><Icon name="logoLower" size={size} color={brandSoft} /></View>
    </View>
  )
}

function useTap(onTap: () => void) {
  const latest = useRef(onTap)
  useLayoutEffect(() => {
    latest.current = onTap
  })
  return useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = () => latest.current()
    return [tap]
  }, [])
}

const useMark = (name: string) => useEffect(() => console.log(`SALDOABENCH ${name}`), [name])

export function App() {
  const [signedIn, setSignedIn] = useState(false)
  return (
    <View layout={{ flex: 1 }} style={{ background: bg }}>
      {signedIn ? <Shell /> : <Welcome onLogIn={() => setSignedIn(true)} />}
    </View>
  )
}

// ───────────────────────────── Welcome ─────────────────────────────

/** Rise 12 and fade in over 900 ms after a delay. NitroUI's curves are fixed, so this uses ease-out (README). */
function Rise({ delay, children, layout }: { delay: number; children: ReactNode; layout?: object }) {
  const ref = useRef<ViewRef>(null)
  useLayoutEffect(() => {
    const v = ref.current
    if (!v) return
    v.opacity = 0
    v.setTranslation(0, 12, 0)
    v.animate(0.9, AnimationCurve.EaseOut, () => {
      v.opacity = 1
      v.setTranslation(0, 0, 0)
    }).startAnimation(delay / 1000)
  }, [delay])
  return <View ref={ref} layout={layout}>{children}</View>
}

function Welcome({ onLogIn }: { onLogIn: () => void }) {
  useMark('welcome_ready')
  const insets = useSafeAreaInsets()
  const stage = 440
  const logIn = useTap(onLogIn)
  return (
    <View layout={{ flex: 1 }}>
      <View layout={{ position: 'absolute', top: insets.top + 12, left: 24, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <LogoMark size={32} />
        <L s={t.body24w5}>Saldoa</L>
      </View>
      <View layout={{ position: 'absolute', top: insets.top + 68, left: 16, right: 16, height: stage, overflow: 'hidden' }} style={{ cornerRadius: 24, background: sunken }}>
        <View layout={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}><LogoMark size={160} /></View>
        <Rise delay={500} layout={{ position: 'absolute', left: 16, bottom: 16 }}>
          <View layout={{ height: 32, paddingHorizontal: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }} style={{ background: surface, borderColor: border, cornerRadius: 16 }}>
            <View layout={{ width: 6, height: 6 }} style={{ background: brand, cornerRadius: 3 }} />
            <L s={t.body12w5Muted}>Bank · Card · Invest · Loan</L>
          </View>
        </Rise>
      </View>
      <View layout={{ position: 'absolute', top: insets.top + 68 + stage + 32, left: 24, right: 24 }}>
        <Rise delay={0}>
          <L s={t.display32}>Your money,</L>
          <View layout={{ flexDirection: 'row' }}>
            <L s={t.display32Brand}>one</L>
            <L s={t.display32}> clear picture.</L>
          </View>
        </Rise>
        <Rise delay={100} layout={{ marginTop: 8 }}>
          <L s={t.body16Muted} wrap>Bank accounts, cards, investments and loans, together in one view.</L>
        </Rise>
      </View>
      <Rise delay={200} layout={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 32 }}>
        <View layout={{ flexDirection: 'row', gap: 8 }}>
          <View layout={{ flex: 1.4, height: 56, paddingLeft: 24, paddingRight: 8, flexDirection: 'row', alignItems: 'center' }} style={{ background: brand, cornerRadius: 28 }}>
            <L s={t.body16w5OnBrand} layout={{ flex: 1 }}>Create account</L>
            <View layout={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }} style={{ background: surface, cornerRadius: 20 }}>
              <Icon name="arrowRight" size={16} color={brand} />
            </View>
          </View>
          <View layout={{ flex: 1, height: 56, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }} style={{ borderColor: border, cornerRadius: 28 }} gestureRecognizers={logIn}>
            <L s={t.body16w5}>Log in</L>
          </View>
        </View>
      </Rise>
    </View>
  )
}

// ───────────────────────────── Shell ─────────────────────────────

function Pane({ active, children }: { active: boolean; children: ReactNode }) {
  const ref = useRef<ViewRef>(null)
  useLayoutEffect(() => {
    ref.current?.setHidden(!active)
  }, [active])
  return <View ref={ref} layout={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>{children}</View>
}

function Shell() {
  const [tab, setTab] = useState(0)
  const [visited, setVisited] = useState(false)
  const choose = useCallback((i: number) => {
    if (i > 1) return
    setTab(i)
    if (i === 1) setVisited(true)
  }, [])
  return (
    <View layout={{ flex: 1 }}>
      <View layout={{ flex: 1 }}>
        <Pane active={tab === 0}><Home /></Pane>
        {visited ? <Pane active={tab === 1}><Activity /></Pane> : null}
      </View>
      <TabBar active={tab} onTap={choose} />
    </View>
  )
}

const TABS: [keyof typeof I, string][] = [['home', 'Home'], ['activity', 'Activity'], ['companion', 'Companion'], ['wealth', 'Wealth'], ['insights', 'Insights']]

function TabItem({ i, icon, label, on, onTap }: { i: number; icon: keyof typeof I; label: string; on: boolean; onTap: (i: number) => void }) {
  const tap = useTap(() => onTap(i))
  return (
    <View layout={{ flex: 1, alignItems: 'center', gap: 4 }} gestureRecognizers={tap}>
      <View layout={{ width: 56, height: 32, alignItems: 'center', justifyContent: 'center' }} style={{ background: on ? brandWash : 'transparent', cornerRadius: 16 }}>
        <Icon name={icon} size={24} color={on ? brand : faint} />
      </View>
      <L s={on ? t.body12w5Brand : t.body12w5Faint}>{label}</L>
    </View>
  )
}

const TabBar = memo(function TabBar({ active, onTap }: { active: number; onTap: (i: number) => void }) {
  const insets = useSafeAreaInsets()
  return (
    <View layout={{ flexDirection: 'row', paddingTop: 8, paddingHorizontal: 4, paddingBottom: Math.max(8, insets.bottom) }} style={{ background: surface }}>
      <View layout={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1 }} style={{ background: border }} />
      {TABS.map(([icon, label], i) =>
        i === 2 ? (
          <View key={label} layout={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <View layout={{ width: 56, height: 24 }}>
              <View layout={{ position: 'absolute', top: -24, left: 0, width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }} style={{ background: surface, cornerRadius: 28 }}>
                <View layout={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }} style={{ background: text, cornerRadius: 24, boxShadow: [{ offsetX: 0, offsetY: 6, blurRadius: 16, color: 'rgba(14,13,11,0.18)' }] }}>
                  <Icon name="companion" size={24} color={bg} />
                </View>
              </View>
            </View>
            <L s={t.body12w5Faint}>{label}</L>
          </View>
        ) : (
          <TabItem key={label} i={i} icon={icon} label={label} on={i === active} onTap={onTap} />
        ),
      )}
    </View>
  )
})

// ───────────────────────────── Home ─────────────────────────────

let hidden = false
const listeners = new Set<() => void>()
const hiddenStore = {
  subscribe: (l: () => void) => (listeners.add(l), () => listeners.delete(l)),
  get: () => hidden,
  toggle: () => { hidden = !hidden; listeners.forEach((l) => l()) },
}
const useHidden = () => useSyncExternalStore(hiddenStore.subscribe, hiddenStore.get)

const Amount = memo(function Amount({ value, s }: { value: string; s: TS }) {
  const on = useHidden()
  return <L s={s}>{on ? value.replace(/\d/g, '•') : value}</L>
})

const panel = { padding: 20, borderWidth: 1 }
const panelStyle = { background: surface, borderColor: border, cornerRadius: 24 }
const rule = <View layout={{ height: 1 }} style={{ background: border }} />

function Home() {
  useMark('home_ready')
  const insets = useSafeAreaInsets()
  return (
    <ScrollView layout={{ flex: 1 }} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false}>
      <ScrollViewContent layout={{ paddingTop: insets.top, paddingBottom: 32 }}>
        <TopBar />
        <View layout={{ paddingHorizontal: 16, paddingTop: 8, gap: 4 }}>
          <L s={t.num12Faint}>WEDNESDAY · 9 DECEMBER</L>
          <View layout={{ flexDirection: 'row' }}>
            <L s={t.display32}>Good evening, </L>
            <L s={t.display32Brand}>Aarav</L>
            <L s={t.display32}>.</L>
          </View>
        </View>
        <View layout={{ paddingHorizontal: 16, paddingTop: 24, gap: 16 }}>
          <AttentionBar />
          <NetWorth />
          <Month />
          <SectionHeader title="What stands out" action="All insights" />
          <View layout={{ marginTop: -8 }}><Insights /></View>
          <SectionHeader title="Recent" action="See all" />
          <View layout={{ marginTop: -8, borderWidth: 1, overflow: 'hidden' }} style={{ background: surface, borderColor: border, cornerRadius: 16 }}>
            <TxRow initials="SW" title="Swiggy" meta="Food and dining · 8:42 pm" amount="−₹486" income={false} hide />
            {rule}
            <TxRow initials="AC" title="Salary" meta="Acme Labs · 1 Dec" amount="+₹1,20,000" income hide />
            {rule}
            <TxRow initials="BB" title="BigBasket" meta="Groceries · 7 Dec" amount="−₹2,318" income={false} hide />
          </View>
          <CompanionEntry />
        </View>
      </ScrollViewContent>
    </ScrollView>
  )
}

function TopBar() {
  const on = useHidden()
  const tap = useTap(hiddenStore.toggle)
  return (
    <View layout={{ height: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}>
      <LogoMark size={24} />
      <L s={t.body20w5} layout={{ marginLeft: 8, flex: 1 }}>Saldoa</L>
      <View layout={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} style={{ background: on ? brandWash : 'transparent', cornerRadius: 22 }} gestureRecognizers={tap}>
        <Icon name="eye" size={20} color={on ? brand : muted} />
      </View>
      <View layout={{ width: 40, height: 40, marginLeft: 4, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="bell" size={20} color={muted} />
        <View layout={{ position: 'absolute', top: 6, right: 7, width: 12, height: 12, borderWidth: 2 }} style={{ background: loss, borderColor: surface, cornerRadius: 6 }} />
      </View>
      <View layout={{ width: 40, height: 40, marginLeft: 8, alignItems: 'center', justifyContent: 'center' }} style={{ background: text, cornerRadius: 20 }}>
        <L s={t.body14w6Bg}>AM</L>
      </View>
    </View>
  )
}

function AttentionBar() {
  return (
    <View layout={{ paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center' }} style={{ background: attention, cornerRadius: 16 }}>
      <View layout={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }} style={{ background: warn, cornerRadius: 14 }}>
        <L s={t.num13w6White}>3</L>
      </View>
      <View layout={{ flex: 1, marginHorizontal: 12 }}>
        <L s={t.body14w6Warn}>3 things need you</L>
        <L s={t.body12Warn}>HDFC card due in 4 days · 1 bank sync late</L>
      </View>
      <Icon name="chevron" size={20} color={warnText} />
    </View>
  )
}

function Eyebrow({ left, right }: { left: string; right: string }) {
  return (
    <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <L s={t.body14Muted}>{left}</L>
      <L s={t.num12Faint}>{right}</L>
    </View>
  )
}

function BigAmount({ value, symbol, s }: { value: string; symbol: TS; s: TS }) {
  return (
    <View layout={{ flexDirection: 'row', alignItems: 'baseline', gap: 2 }}>
      <L s={symbol}>₹</L>
      <Amount value={value} s={s} />
    </View>
  )
}

function NetWorth() {
  return (
    <View layout={panel} style={panelStyle}>
      <Eyebrow left="Net worth" right="Updated 6:02 pm" />
      <View layout={{ marginTop: 6 }}><BigAmount value="18,42,300" symbol={t.num24Faint} s={t.num40w5} /></View>
      <View layout={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View layout={{ height: 24, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 4 }} style={{ background: gainWash, cornerRadius: 8 }}>
          <Icon name="trendUp" size={12} color={gainText} />
          <L s={t.num12w5Gain}>+₹62,140 · 3.5%</L>
        </View>
        <L s={t.body12Faint}>since 1 Dec</L>
      </View>
      {/* NitroUI has no vector drawing, so the sparkline is the bundled image (SPEC2.md, Assets). */}
      <Image image={sparkline} resizeMode="stretch" layout={{ height: 48, marginTop: 12, marginHorizontal: -4 }} />
      <View layout={{ marginTop: 16 }}>{rule}</View>
      <View layout={{ marginTop: 14, flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
        <Split label="You own" value="₹24,08,900" />
        <Split label="You owe" value="₹5,66,600" />
        <View layout={{ flexDirection: 'row', alignItems: 'center' }}>
          <L s={t.body14w5Brand}>Wealth</L>
          <Icon name="chevron" size={16} color={brand} />
        </View>
      </View>
    </View>
  )
}

function Split({ label, value }: { label: string; value: string }) {
  return (
    <View layout={{ flex: 1, gap: 2 }}>
      <L s={t.body12Muted}>{label}</L>
      <Amount value={value} s={t.num16} />
    </View>
  )
}

function Month() {
  return (
    <View layout={panel} style={panelStyle}>
      <Eyebrow left="December so far" right="22 days left" />
      <L s={t.body12Muted} layout={{ marginTop: 10 }}>Left over</L>
      <BigAmount value="41,550" symbol={t.num20Faint} s={t.num32w5} />
      <View layout={{ marginTop: 14, flexDirection: 'row', gap: 12 }}>
        <Legend color={brand} label="Money in" value="₹1,20,000" />
        <Legend color={faint} label="Money out" value="₹78,450" />
      </View>
      <View layout={{ marginTop: 16 }}>{rule}</View>
      <View layout={{ marginTop: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <L s={t.body14w5}>Monthly budget</L>
        <Amount value="₹78,450 of ₹1,05,000" s={t.num13Muted} />
      </View>
      <View layout={{ height: 8, marginTop: 8, overflow: 'hidden' }} style={{ background: sunken, cornerRadius: 4 }}>
        <View layout={{ width: '75%', height: 8 }} style={{ background: warn, cornerRadius: 4 }} />
      </View>
      <L s={t.body12Muted} layout={{ marginTop: 6 }}>Spending a little fast for the 9th</L>
    </View>
  )
}

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <View layout={{ flex: 1 }}>
      <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View layout={{ width: 8, height: 8 }} style={{ background: color, cornerRadius: 2 }} />
        <L s={t.body12Muted}>{label}</L>
      </View>
      <Amount value={value} s={t.num16} />
    </View>
  )
}

function SectionHeader({ title, action }: { title: string; action: string }) {
  return (
    <View layout={{ height: 32, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <L s={t.body18w6}>{title}</L>
      <L s={t.body14w5Brand}>{action}</L>
    </View>
  )
}

type InsightData = { dot: string; kind: string; title: string; body: string; link: string }
const INSIGHTS: InsightData[] = [
  { dot: loss, kind: 'SPENDING', title: 'Eating out is up 32% this month', body: '₹14,820 so far against ₹11,230 by this date in November.', link: 'Ask Companion why' },
  { dot: gain, kind: 'SAVING', title: 'Best savings rate in 6 months', body: 'You kept 34.6% of income in November, up from a 26% average.', link: 'See the figures' },
  { dot: faint, kind: 'BILLS', title: '₹6,420 due this week', body: 'HDFC card, BESCOM and Airtel are due before Sunday.', link: "See what's due" },
]

const insightRenderers: ListRenderers<{ card: InsightData }> = {
  card: ({ item, index }) => (
    <View layout={{ width: 308, height: 176, paddingLeft: index === 0 ? 16 : 0, paddingRight: index === 2 ? 16 : 12 }}>
      <View layout={{ flex: 1, padding: 16, borderWidth: 1 }} style={{ background: surface, borderColor: border, cornerRadius: 16 }}>
        <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View layout={{ width: 6, height: 6 }} style={{ background: item.data.dot, cornerRadius: 3 }} />
          <L s={t.num11Faint}>{item.data.kind}</L>
        </View>
        <L s={t.body16w6} layout={{ marginTop: 8 }}>{item.data.title}</L>
        <L s={t.body14Muted} wrap layout={{ marginTop: 8 }}>{item.data.body}</L>
        <View layout={{ marginTop: 'auto', flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <L s={t.body14w5Brand}>{item.data.link}</L>
          <Icon name="chevron" size={16} color={brand} />
        </View>
      </View>
    </View>
  ),
}

/** A horizontal List: NitroUI's ScrollView scrolls vertically only and has no paging, so cards do not snap (README). */
function Insights() {
  const [page, setPage] = useState(0)
  const [source] = useState(() => {
    const s = new ListDataSource<{ card: InsightData }>()
    s.replaceData(INSIGHTS.map((d, i) => ({ type: 'card' as const, key: d.kind, data: d, width: i === 0 ? 324 : i === 2 ? 312 : 308 })))
    return s
  })
  return (
    <View>
      <List
        horizontal
        dataSource={source}
        renderers={insightRenderers}
        estimatedItemSize={308}
        showsHorizontalScrollIndicator={false}
        onScroll={(e) => {
          const p = Math.min(2, Math.max(0, Math.round(e.contentOffset.x / 308)))
          setPage((prev) => (prev === p ? prev : p))
        }}
        layout={{ height: 176, flex: 0, marginHorizontal: -16 }}
      />
      <View layout={{ marginTop: 4, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
        {[0, 1, 2].map((i) => (
          <View key={i} layout={{ width: i === page ? 18 : 6, height: 6 }} style={{ background: i === page ? text : border, cornerRadius: 3 }} />
        ))}
      </View>
    </View>
  )
}

function CompanionEntry() {
  return (
    <View layout={{ padding: 16 }} style={{ background: text, cornerRadius: 24 }}>
      <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View layout={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }} style={{ background: brand, cornerRadius: 14 }}>
          <Icon name="sparkle" size={14} color={white} />
        </View>
        <L s={t.body14w6Bg}>Ask Companion</L>
      </View>
      <View layout={{ marginTop: 12, height: 44, paddingHorizontal: 16, borderWidth: 1, justifyContent: 'center' }} style={{ background: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.14)', cornerRadius: 22 }}>
        <L s={t.body14Prompt}>Ask anything about your money…</L>
      </View>
      <View layout={{ marginTop: 10, flexDirection: 'row', gap: 8, overflow: 'hidden' }}>
        {['Why is eating out up this month?', "What's due this week?"].map((q) => (
          <View key={q} layout={{ height: 32, paddingHorizontal: 12, justifyContent: 'center', flexShrink: 0 }} style={{ background: 'rgba(255,255,255,0.1)', cornerRadius: 16 }}>
            <L s={t.body13Bg}>{q}</L>
          </View>
        ))}
      </View>
    </View>
  )
}

// ───────────────────────────── Transaction row ─────────────────────────────

const TxRow = memo(function TxRow(p: { initials: string; title: string; meta: string; amount: string; income: boolean; hide?: boolean }) {
  const s = p.income ? t.num16w5Gain : t.num16w5
  return (
    <View layout={{ height: 64, paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center' }}>
      <View layout={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }} style={{ background: sunken, cornerRadius: 12 }}>
        <L s={t.body14w6Muted}>{p.initials}</L>
      </View>
      <View layout={{ flex: 1, marginHorizontal: 12 }}>
        <L s={t.body16w5}>{p.title}</L>
        <L s={t.body14Muted}>{p.meta}</L>
      </View>
      {p.hide ? <Amount value={p.amount} s={s} /> : <L s={s}>{p.amount}</L>}
    </View>
  )
})

// ───────────────────────────── Activity ─────────────────────────────

type Rows = {
  summary: null
  footer: null
  header: Extract<Item, { kind: 'header' }>
  row: Extract<Item, { kind: 'row' }>
}

function SummaryCell({ label, value, s }: { label: string; value: string; s: TS }) {
  return (
    <View layout={{ gap: 2 }}>
      <L s={t.body12Muted}>{label}</L>
      <L s={s}>{value}</L>
    </View>
  )
}

// Bench build rule: the list paints #FF00FF behind its items, and every item paints its full width opaque
// (bg around the cards), so a fully drawn list shows no magenta.
const fill = { background: bg }

const listRenderers: ListRenderers<Rows> = {
  summary: () => (
    <View layout={{ height: 62, paddingHorizontal: 16 }} style={fill}>
      <View layout={{ flex: 1, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between' }} style={{ background: sunken, cornerRadius: 16 }}>
        <SummaryCell label="December" value="142 payments" s={t.num14w5} />
        <SummaryCell label="In" value="₹1,20,000" s={t.num14w5Gain} />
        <SummaryCell label="Out" value="₹78,450" s={t.num14w5} />
      </View>
    </View>
  ),
  footer: () => <View layout={{ height: 32 }} style={fill} />,
  header: ({ item }) => (
    <View layout={{ height: 52, paddingTop: 24, paddingHorizontal: 20, paddingBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }} style={fill}>
      <L s={item.data.review ? t.body14w6Warn : t.body14w6}>{item.data.title}</L>
      <L s={t.num12Faint}>{item.data.total}</L>
    </View>
  ),
  row: ({ item }) => {
    const r = item.data
    const top = r.first ? ['topLeft', 'topRight'] : []
    const bottom = r.last ? ['bottomLeft', 'bottomRight'] : []
    const corners = [...top, ...bottom] as ('topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight')[]
    return (
      <View layout={{ paddingHorizontal: 16 }} style={fill}>
      <View layout={{ paddingTop: 1, paddingHorizontal: 1, paddingBottom: r.last ? 1 : 0 }} style={{ background: r.review ? reviewBorder : border, cornerRadius: corners.length ? 16 : 0, maskedCorners: corners.length ? corners : undefined }}>
        <View style={{ background: r.review ? reviewFill : surface, cornerRadius: corners.length ? 15 : 0, maskedCorners: corners.length ? corners : undefined }}>
          <TxRow initials={r.tx.initials} title={r.tx.merchant} meta={r.tx.meta} amount={r.tx.amount} income={r.tx.income} />
        </View>
      </View>
      </View>
    )
  },
}

function sourceOf(filter: number, query: string) {
  const source = new ListDataSource<Rows>({
    isContentEqualByType: { summary: () => true, footer: () => true, header: (a, b) => a.data === b.data, row: (a, b) => a.data === b.data },
  })
  const items: ListItem<Rows>[] = buildItems(filter, query).map((it): ListItem<Rows> =>
      it.kind === 'summary'
        ? { type: 'summary' as const, key: it.key, data: null, height: 62 }
        : it.kind === 'header'
          ? { type: 'header' as const, key: it.key, data: it, height: 52 }
          : { type: 'row' as const, key: it.key, data: it, height: it.last ? 66 : 65 },
    )
  items.push({ type: 'footer', key: 'footer', data: null, height: 32 })
  source.replaceData(items)
  return source
}

function Chip({ i, on, onTap }: { i: number; on: boolean; onTap: (i: number) => void }) {
  const tap = useTap(() => onTap(i))
  return (
    <View layout={{ height: 32, paddingHorizontal: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }} style={{ background: on ? text : surface, borderColor: on ? text : border, cornerRadius: 16 }} gestureRecognizers={tap}>
      {i === 3 && !on ? <View layout={{ width: 6, height: 6 }} style={{ background: brand, cornerRadius: 3 }} /> : null}
      <L s={on ? t.body12w5Bg : t.body12w5Muted}>{FILTERS[i]}</L>
    </View>
  )
}

function Circle({ name, fill, fg, outline }: { name: keyof typeof I; fill: string; fg: string; outline: boolean }) {
  return (
    <View layout={{ width: 40, height: 40, borderWidth: outline ? 1 : 0, alignItems: 'center', justifyContent: 'center' }} style={{ background: fill, borderColor: border, cornerRadius: 20 }}>
      <Icon name={name} size={20} color={fg} />
    </View>
  )
}

const Activity = memo(function Activity() {
  useMark('activity_ready')
  const insets = useSafeAreaInsets()
  const [filter, setFilter] = useState(0)
  const [query, setQuery] = useState('')
  // A new source per filter or query puts the list back at the top, as NitroUI documents.
  const source = useMemo(() => sourceOf(filter, query), [filter, query])
  return (
    <View layout={{ flex: 1, paddingTop: insets.top }}>
      <View layout={{ paddingHorizontal: 16, paddingTop: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <L s={t.display32} layout={{ flex: 1 }}>Activity</L>
        <Circle name="settings" fill={surface} fg={text} outline />
        <Circle name="export" fill={surface} fg={text} outline />
        <Circle name="plus" fill={text} fg={bg} outline={false} />
      </View>
      <View layout={{ marginHorizontal: 16, marginTop: 16, height: 48, paddingHorizontal: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }} style={{ background: surface, borderColor: border, cornerRadius: 24 }}>
        <Icon name="search" size={20} color={faint} />
        {/* NitroUI's TextInput takes no font or colour props, so it draws in the platform's default face (README). */}
        <TextInput layout={{ flex: 1 }} placeholder="Search merchants, notes or amounts" onTextChanged={(c) => setQuery(c.text)} />
      </View>
      <View layout={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, flexDirection: 'row', gap: 8 }}>
        {[0, 1, 2, 3].map((i) => <Chip key={i} i={i} on={filter === i} onTap={setFilter} />)}
      </View>
      <List dataSource={source} renderers={listRenderers} estimatedItemSize={65} layout={{ flex: 1 }} style={{ background: '#FF00FF' }} showsVerticalScrollIndicator={false} />
    </View>
  )
})
