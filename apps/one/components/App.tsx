// Saldoa benchmark app (SPEC2.md) in One: HTML and CSS rendered natively.
import { style, type VirtualListHandle } from 'one'
import * as UI from 'one/ui'
import { Values, useDerive, type RGBA } from 'one/values'
import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import './app.css'
import { buildItems, dayLabel, FILTERS, REVIEW, signed, type Item } from './data'
import { mark } from './mark'

// Tokens
const bg = '#F1EFE7', surface = '#F8F7F1', sunken = '#E6E3D9', border = '#D6D2C6'
const text = '#0E0D0B', muted = '#55524A', faint = '#8D897D'
const brand = '#00724F', brandSoft = '#7FBFA6', brandWash = '#DCEBE3'
const gain = '#2F8F3A', gainText = '#26762F', gainWash = '#E2EFE0'
const loss = '#C5392B', warn = '#B5872A', warnText = '#77580C'
const attention = '#F6EBD3', reviewBorder = '#E7D3A6', reviewFill = '#FBF4E4'
const white = '#FFFFFF'

type CSS = One.CSSProperties
const f = (family: string, size: number, lh: number, color: string, ls = 0): CSS => ({
  fontFamily: family, fontSize: size, lineHeight: `${lh}px`, color, letterSpacing: ls, margin: 0, whiteSpace: 'nowrap',
})
const t = {
  body12Muted: f('Geist', 12, 16, muted), body12Faint: f('Geist', 12, 16, faint),
  body12w5Muted: f('GeistMedium', 12, 16, muted), body12w5Faint: f('GeistMedium', 12, 16, faint),
  body12w5Brand: f('GeistMedium', 12, 16, brand), body12w5Bg: f('GeistMedium', 12, 16, bg),
  body12Warn: f('Geist', 12, 16, warnText), body13Bg: f('Geist', 13, 16, bg),
  body14Muted: f('Geist', 14, 20, muted), body14Prompt: f('Geist', 14, 20, '#A8A59B'),
  body14w5: f('GeistMedium', 14, 20, text), body14w5Brand: f('GeistMedium', 14, 20, brand),
  body14w6: f('GeistSemiBold', 14, 20, text), body14w6Muted: f('GeistSemiBold', 14, 20, muted),
  body14w6Warn: f('GeistSemiBold', 14, 20, warnText), body14w6Bg: f('GeistSemiBold', 14, 20, bg),
  body16Muted: f('Geist', 16, 24, muted), body16w5: f('GeistMedium', 16, 24, text),
  body16w5OnBrand: f('GeistMedium', 16, 24, white), body16w6: f('GeistSemiBold', 16, 24, text),
  body18w6: f('GeistSemiBold', 18, 28, text, -0.18), body20w5: f('GeistMedium', 20, 24, text, -0.4),
  body24w5: f('GeistMedium', 24, 32, text, -0.48),
  num11Faint: f('GeistMono', 11, 16, faint, 0.66), num12Faint: f('GeistMono', 12, 16, faint),
  num12Date: f('GeistMono', 12, 16, faint, 0.72), num12w5Gain: f('GeistMonoMedium', 12, 16, gainText),
  num13Muted: f('GeistMono', 13, 16, muted), num13w6White: f('GeistMonoSemiBold', 13, 16, white),
  num14w5: f('GeistMonoMedium', 14, 20, text), num14w5Gain: f('GeistMonoMedium', 14, 20, gainText),
  num16: f('GeistMono', 16, 24, text), num16w5: f('GeistMonoMedium', 16, 24, text), num16w5Gain: f('GeistMonoMedium', 16, 24, gainText),
  num20Faint: f('GeistMono', 20, 24, faint), num24Faint: f('GeistMono', 24, 28, faint),
  num32w5: f('GeistMonoMedium', 32, 40, text, -0.96), num40w5: f('GeistMonoMedium', 40, 48, text, -1.2),
  display32: f('SourceSerif', 32, 40, text, -0.5), display32Brand: f('SourceSerifItalic', 32, 40, brand, -0.5),
}

// Icons (assets/icons.json)
const I = {
  eye: '', bell: '', chevron: '', settings: '', export: '', plus: '',
  search: '', trendUp: '', arrowRight: '', sparkle: '', home: '',
  activity: '', companion: '', wealth: '', insights: '', logoUpper: '', logoLower: '',
}
function Icon({ name, size, color }: { name: keyof typeof I; size: number; color: string }) {
  return <span style={{ fontFamily: 'SaldoaIcons', fontSize: size, lineHeight: `${size}px`, color, display: 'block' }}>{I[name]}</span>
}
function LogoMark({ size }: { size: number }) {
  return (
    <div style={{ position: 'relative' }}>
      <Icon name="logoUpper" size={size} color={brand} />
      <div style={{ position: 'absolute', top: 0, left: 0 }}><Icon name="logoLower" size={size} color={brandSoft} /></div>
    </div>
  )
}

const row: CSS = { display: 'flex', flexDirection: 'row', alignItems: 'center' }
const between: CSS = { ...row, justifyContent: 'space-between' }
const plain: CSS = { border: 0, padding: 0, margin: 0, backgroundColor: 'transparent' }
const circle = (size: number, fill: string): CSS => ({ ...plain, width: size, height: size, borderRadius: size / 2, backgroundColor: fill, display: 'flex', alignItems: 'center', justifyContent: 'center' })

const useMark = (name: string) => useEffect(() => mark(name), [name])

export default function App() {
  const [signedIn, setSignedIn] = useState(false)
  return (
    <main style={{ display: 'flex', flexDirection: 'column', height: '100vh', margin: 0, backgroundColor: bg, colorScheme: 'light' }}>
      {signedIn ? <Shell /> : <Welcome onLogIn={() => setSignedIn(true)} />}
    </main>
  )
}

// ───────────────────────────── Welcome ─────────────────────────────

const rise = (delay: number): CSS => ({
  animationName: 'rise', animationDuration: '900ms', animationDelay: `${delay}ms`, animationFillMode: 'both',
  animationTimingFunction: 'cubic-bezier(.3,.7,.3,1)',
})

function Welcome({ onLogIn }: { onLogIn: () => void }) {
  useMark('welcome_ready')
  const top = 'env(safe-area-inset-top, 0px)'
  return (
    <section style={{ position: 'relative', flex: 1 }}>
      <div style={{ ...row, position: 'absolute', top: `calc(${top} + 12px)`, left: 24, gap: 12 }}>
        <LogoMark size={32} />
        <p style={t.body24w5}>Saldoa</p>
      </div>
      <div style={{ position: 'absolute', top: `calc(${top} + 68px)`, left: 16, right: 16, height: 440, borderRadius: 24, overflow: 'hidden', backgroundColor: sunken, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LogoMark size={160} />
        <div style={{ ...row, ...rise(500), position: 'absolute', left: 16, bottom: 16, height: 32, boxSizing: 'border-box', paddingLeft: 12, paddingRight: 12, gap: 8, borderRadius: 999, backgroundColor: surface, border: `1px solid ${border}` }}>
          <div style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: brand }} />
          <p style={t.body12w5Muted}>Bank · Card · Invest · Loan</p>
        </div>
      </div>
      <div style={{ position: 'absolute', top: `calc(${top} + 540px)`, left: 24, right: 24 }}>
        <div style={rise(0)}>
          <p style={t.display32}>Your money,</p>
          <p style={t.display32}><span style={t.display32Brand}>one</span> clear picture.</p>
        </div>
        <p style={{ ...t.body16Muted, ...rise(100), whiteSpace: 'normal', marginTop: 8 }}>Bank accounts, cards, investments and loans, together in one view.</p>
      </div>
      <div style={{ ...row, ...rise(200), position: 'absolute', left: 16, right: 16, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 32px)', gap: 8 }}>
        <div style={{ ...row, flex: 1.4, height: 56, boxSizing: 'border-box', paddingLeft: 24, paddingRight: 8, borderRadius: 999, backgroundColor: brand }}>
          <p style={{ ...t.body16w5OnBrand, flex: 1 }}>Create account</p>
          <div style={circle(40, surface)}><Icon name="arrowRight" size={16} color={brand} /></div>
        </div>
        <button type="button" onClick={onLogIn} style={{ ...plain, flex: 1, height: 56, borderRadius: 999, border: `1px solid ${border}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={t.body16w5}>Log in</span>
        </button>
      </div>
    </section>
  )
}

// ───────────────────────────── Shell ─────────────────────────────

function Shell() {
  const [tab, setTab] = useState(0)
  const [visited, setVisited] = useState(false)
  const choose = useCallback((i: number) => {
    if (i > 1) return
    setTab(i)
    if (i === 1) setVisited(true)
  }, [])
  return (
    <>
      <section style={tab === 0 ? fill : hiddenStyle}><Home /></section>
      {visited ? <section style={tab === 1 ? fill : hiddenStyle}><Activity /></section> : null}
      <TabBar active={tab} onTap={choose} />
    </>
  )
}
const fill: CSS = { flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }
const hiddenStyle: CSS = { display: 'none' }

const TABS: [keyof typeof I, string][] = [['home', 'Home'], ['activity', 'Activity'], ['companion', 'Companion'], ['wealth', 'Wealth'], ['insights', 'Insights']]

const TabBar = memo(function TabBar({ active, onTap }: { active: number; onTap: (i: number) => void }) {
  return (
    <nav style={{ display: 'flex', flexDirection: 'row', paddingTop: 8, paddingLeft: 4, paddingRight: 4, paddingBottom: 'max(8px, env(safe-area-inset-bottom, 0px))', backgroundColor: surface, borderTop: `1px solid ${border}` }}>
      {TABS.map(([icon, label], i) =>
        i === 2 ? (
          <div key={label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <div style={{ position: 'relative', width: 56, height: 24 }}>
              <div style={{ ...circle(56, surface), position: 'absolute', top: -24, left: 0 }}>
                <div style={{ ...circle(48, text), boxShadow: '0 6px 16px rgba(14,13,11,0.18)' }}><Icon name="companion" size={24} color={bg} /></div>
              </div>
            </div>
            <p style={t.body12w5Faint}>{label}</p>
          </div>
        ) : (
          <button key={label} type="button" onClick={() => onTap(i)} style={{ ...plain, flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <div style={{ width: 56, height: 32, borderRadius: 999, backgroundColor: i === active ? brandWash : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={icon} size={24} color={i === active ? brand : faint} />
            </div>
            <p style={i === active ? t.body12w5Brand : t.body12w5Faint}>{label}</p>
          </button>
        ),
      )}
    </nav>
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

const Amount = memo(function Amount({ value, s }: { value: string; s: CSS }) {
  const on = useHidden()
  return <p style={s}>{on ? value.replace(/\d/g, '•') : value}</p>
})

const panel: CSS = { padding: 20, borderRadius: 24, backgroundColor: surface, border: `1px solid ${border}` }
const rule = <div style={{ height: 1, backgroundColor: border }} />

function Home() {
  useMark('home_ready')
  return (
    <UI.Scroll style={{ flex: 1 }}>
      <div style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 32 }}>
        <TopBar />
        <div style={{ paddingLeft: 16, paddingRight: 16, paddingTop: 8 }}>
          <p style={t.num12Date}>WEDNESDAY · 9 DECEMBER</p>
          <p style={{ ...t.display32, marginTop: 4 }}>Good evening, <span style={t.display32Brand}>Aarav</span>.</p>
        </div>
        <div style={{ paddingLeft: 16, paddingRight: 16, paddingTop: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <AttentionBar />
          <NetWorth />
          <Month />
          <SectionHeader title="What stands out" action="All insights" />
          <div style={{ marginTop: -8 }}><Insights /></div>
          <SectionHeader title="Recent" action="See all" />
          <div style={{ marginTop: -8, borderRadius: 16, overflow: 'hidden', backgroundColor: surface, border: `1px solid ${border}` }}>
            <TxRow initials="SW" title="Swiggy" meta="Food and dining · 8:42 pm" amount="−₹486" income={false} />
            {rule}
            <TxRow initials="AC" title="Salary" meta="Acme Labs · 1 Dec" amount="+₹1,20,000" income />
            {rule}
            <TxRow initials="BB" title="BigBasket" meta="Groceries · 7 Dec" amount="−₹2,318" income={false} />
          </div>
          <CompanionEntry />
        </div>
      </div>
    </UI.Scroll>
  )
}

function TopBar() {
  const on = useHidden()
  return (
    <header style={{ ...row, height: 56, paddingLeft: 16, paddingRight: 16 }}>
      <LogoMark size={24} />
      <p style={{ ...t.body20w5, marginLeft: 8, flex: 1 }}>Saldoa</p>
      <button type="button" onClick={hiddenStore.toggle} style={circle(44, on ? brandWash : 'transparent')}>
        <Icon name="eye" size={20} color={on ? brand : muted} />
      </button>
      <div style={{ ...circle(40, 'transparent'), position: 'relative', marginLeft: 4 }}>
        <Icon name="bell" size={20} color={muted} />
        <div style={{ position: 'absolute', top: 6, right: 7, width: 8, height: 8, borderRadius: 6, backgroundColor: loss, border: `2px solid ${surface}` }} />
      </div>
      <div style={{ ...circle(40, text), marginLeft: 8 }}><p style={t.body14w6Bg}>AM</p></div>
    </header>
  )
}

function AttentionBar() {
  return (
    <div style={{ ...row, padding: '12px 16px', borderRadius: 16, backgroundColor: attention }}>
      <div style={circle(28, warn)}><p style={t.num13w6White}>3</p></div>
      <div style={{ flex: 1, marginLeft: 12, marginRight: 12, minWidth: 0 }}>
        <p style={t.body14w6Warn}>3 things need you</p>
        <p style={{ ...t.body12Warn, overflow: 'hidden', textOverflow: 'ellipsis' }}>HDFC card due in 4 days · 1 bank sync late</p>
      </div>
      <Icon name="chevron" size={20} color={warnText} />
    </div>
  )
}

function Eyebrow({ left, right }: { left: string; right: string }) {
  return (
    <div style={between}>
      <p style={t.body14Muted}>{left}</p>
      <p style={t.num12Faint}>{right}</p>
    </div>
  )
}

function BigAmount({ value, symbol, s }: { value: string; symbol: CSS; s: CSS }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline', gap: 2 }}>
      <p style={symbol}>₹</p>
      <Amount value={value} s={s} />
    </div>
  )
}

const SPARK = 'M0 40 L30 37 L60 38 L90 32 L120 33 L150 28 L180 30 L210 24 L240 25 L270 18 L300 16 L330 12 L358 8'

function NetWorth() {
  return (
    <div style={panel}>
      <Eyebrow left="Net worth" right="Updated 6:02 pm" />
      <div style={{ marginTop: 6 }}><BigAmount value="18,42,300" symbol={t.num24Faint} s={t.num40w5} /></div>
      <div style={{ ...row, marginTop: 6, gap: 8 }}>
        <div style={{ ...row, height: 24, paddingLeft: 8, paddingRight: 8, gap: 4, borderRadius: 8, backgroundColor: gainWash }}>
          <Icon name="trendUp" size={12} color={gainText} />
          <p style={t.num12w5Gain}>+₹62,140 · 3.5%</p>
        </div>
        <p style={t.body12Faint}>since 1 Dec</p>
      </div>
      <svg viewBox="0 0 358 48" preserveAspectRatio="none" style={{ display: 'block', height: 48, width: 'calc(100% + 8px)', marginTop: 12, marginLeft: -4 }}>
        <defs>
          <linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={gain} stopOpacity={0.16} />
            <stop offset="1" stopColor={gain} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={`${SPARK} L358 48 L0 48 Z`} fill="url(#spark)" />
        <path d={SPARK} fill="none" stroke={gain} strokeWidth={2} strokeLinejoin="round" />
      </svg>
      <div style={{ marginTop: 16 }}>{rule}</div>
      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-end', marginTop: 14, gap: 12 }}>
        <Split label="You own" value="₹24,08,900" />
        <Split label="You owe" value="₹5,66,600" />
        <div style={row}><p style={t.body14w5Brand}>Wealth</p><Icon name="chevron" size={16} color={brand} /></div>
      </div>
    </div>
  )
}

function Split({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ flex: 1 }}>
      <p style={t.body12Muted}>{label}</p>
      <div style={{ marginTop: 2 }}><Amount value={value} s={t.num16} /></div>
    </div>
  )
}

function Month() {
  return (
    <div style={panel}>
      <Eyebrow left="December so far" right="22 days left" />
      <p style={{ ...t.body12Muted, marginTop: 10 }}>Left over</p>
      <BigAmount value="41,550" symbol={t.num20Faint} s={t.num32w5} />
      <div style={{ ...row, marginTop: 14, gap: 12 }}>
        <Legend color={brand} label="Money in" value="₹1,20,000" />
        <Legend color={faint} label="Money out" value="₹78,450" />
      </div>
      <div style={{ marginTop: 16 }}>{rule}</div>
      <div style={{ ...between, marginTop: 16 }}>
        <p style={t.body14w5}>Monthly budget</p>
        <Amount value="₹78,450 of ₹1,05,000" s={t.num13Muted} />
      </div>
      <div style={{ height: 8, marginTop: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: sunken }}>
        <div style={{ width: '75%', height: 8, borderRadius: 4, backgroundColor: warn }} />
      </div>
      <p style={{ ...t.body12Muted, marginTop: 6 }}>Spending a little fast for the 9th</p>
    </div>
  )
}

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div style={{ flex: 1 }}>
      <div style={{ ...row, gap: 6 }}>
        <div style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: color }} />
        <p style={t.body12Muted}>{label}</p>
      </div>
      <Amount value={value} s={t.num16} />
    </div>
  )
}

function SectionHeader({ title, action }: { title: string; action: string }) {
  return (
    <div style={{ ...between, height: 32 }}>
      <p style={t.body18w6}>{title}</p>
      <p style={t.body14w5Brand}>{action}</p>
    </div>
  )
}

const INSIGHTS = [
  [loss, 'SPENDING', 'Eating out is up 32% this month', '₹14,820 so far against ₹11,230 by this date in November.', 'Ask Companion why'],
  [gain, 'SAVING', 'Best savings rate in 6 months', 'You kept 34.6% of income in November, up from a 26% average.', 'See the figures'],
  [faint, 'BILLS', '₹6,420 due this week', 'HDFC card, BESCOM and Airtel are due before Sunday.', "See what's due"],
]

const page = Values.value(0)
const textFill: RGBA = [14 / 255, 13 / 255, 11 / 255, 1], borderFill: RGBA = [214 / 255, 210 / 255, 198 / 255, 1]
function Dot({ i }: { i: number }) {
  const width = useDerive(() => (page.get() === i ? 18 : 6), [i])
  const backgroundColor = useDerive(() => (page.get() === i ? textFill : borderFill), [i])
  return <div style={{ height: 6, borderRadius: 3 }} motion={{ width, backgroundColor }} />
}

function Insights() {
  return (
    <div>
      <UI.Scroll
        axis="x"
        snapOffsets={[0, 308, 616]}
        onScroll={(e) => {
          page.set(Math.min(2, Math.max(0, Math.round(e.offset.x / 308))))
        }}
        style={{ marginLeft: -16, marginRight: -16 }}>
        <div style={{ display: 'flex', flexDirection: 'row', gap: 12, paddingLeft: 16, paddingRight: 16 }}>
          {INSIGHTS.map(([dot, kind, title, body, link]) => (
            <article key={kind} style={{ width: 296, height: 176, flexShrink: 0, boxSizing: 'border-box', padding: 16, borderRadius: 16, backgroundColor: surface, border: `1px solid ${border}`, display: 'flex', flexDirection: 'column' }}>
              <div style={{ ...row, gap: 6 }}>
                <div style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: dot }} />
                <p style={t.num11Faint}>{kind}</p>
              </div>
              <p style={{ ...t.body16w6, marginTop: 8 }}>{title}</p>
              <p style={{ ...t.body14Muted, whiteSpace: 'normal', marginTop: 8 }}>{body}</p>
              <div style={{ ...row, marginTop: 'auto', gap: 4 }}>
                <p style={t.body14w5Brand}>{link}</p>
                <Icon name="chevron" size={16} color={brand} />
              </div>
            </article>
          ))}
        </div>
      </UI.Scroll>
      <div style={{ ...row, justifyContent: 'center', gap: 6, marginTop: 4 }}>
        {[0, 1, 2].map((i) => <Dot key={i} i={i} />)}
      </div>
    </div>
  )
}

function CompanionEntry() {
  return (
    <div style={{ padding: 16, borderRadius: 24, backgroundColor: text }}>
      <div style={{ ...row, gap: 8 }}>
        <div style={circle(28, brand)}><Icon name="sparkle" size={14} color={white} /></div>
        <p style={t.body14w6Bg}>Ask Companion</p>
      </div>
      <div style={{ ...row, marginTop: 12, height: 44, boxSizing: 'border-box', paddingLeft: 16, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)' }}>
        <p style={t.body14Prompt}>Ask anything about your money…</p>
      </div>
      <div style={{ ...row, marginTop: 10, gap: 8, overflow: 'hidden' }}>
        {['Why is eating out up this month?', "What's due this week?"].map((q) => (
          <div key={q} style={{ ...row, height: 32, paddingLeft: 12, paddingRight: 12, flexShrink: 0, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)' }}>
            <p style={t.body13Bg}>{q}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// ───────────────────────────── Transaction row ─────────────────────────────

// List rows use compiled style() classes (One's CSS guide: atomic classes compiled at build time, no style objects
// built per render), since they render on every scroll.
const sx = {
  txRow: style({ display: 'flex', flexDirection: 'row', alignItems: 'center', height: 64, boxSizing: 'border-box', padding: '8px 16px' }),
  avatar: style({ width: 40, height: 40, borderRadius: 12, backgroundColor: sunken, display: 'flex', alignItems: 'center', justifyContent: 'center' }),
  // an Activity row is its own card: 48 of content, 8 padding and the 1 rule make the 65 of the spec
  cardRow: style({ display: 'flex', flexDirection: 'row', alignItems: 'center', height: 48, boxSizing: 'content-box', padding: '8px 16px', backgroundColor: surface, borderLeft: `1px solid ${border}`, borderRight: `1px solid ${border}`, borderTop: `1px solid ${border}` }),
  initials: style({ width: 40, height: 40, borderRadius: 12, backgroundColor: sunken, textAlign: 'center', fontFamily: 'GeistSemiBold', fontSize: 14, lineHeight: '40px', color: muted, margin: 0, whiteSpace: 'nowrap' }),
  title: style({ fontFamily: 'GeistMedium', fontSize: 16, lineHeight: '24px', color: text, margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }),
  meta: style({ fontFamily: 'Geist', fontSize: 14, lineHeight: '20px', color: muted, margin: 0, whiteSpace: 'nowrap' }),
  amount: style({ fontFamily: 'GeistMonoMedium', fontSize: 16, lineHeight: '24px', color: text, margin: 0, whiteSpace: 'nowrap' }),
  gain: style({ color: gainText }),
  txText: style({ flex: 1, minWidth: 0, marginLeft: 12, marginRight: 12 }),
  // Bench build rule: the list paints #FF00FF behind its items; every item paints its full width opaque (bg around
  // the cards), so a fully drawn list shows no magenta.
  inset: style({ backgroundColor: bg, paddingLeft: 16, paddingRight: 16 }),
  summary: style({ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', height: 62, boxSizing: 'border-box', padding: '12px 16px', borderRadius: 16, backgroundColor: sunken }),
  // Header (52 dp) and summary (62 dp) are not whole pixels at 2.2 px/dp (114.4 / 136.4 px). One's VirtualList leaves a
  // 1 px seam of list background below such an item on Android (seen on the Mi and the iQOO, One 3.19-3.25). A hard
  // 1 px shadow in the item's own colour paints that pixel; the next item draws over it wherever there is no seam.
  header: style({ display: 'flex', flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', height: 52, boxSizing: 'border-box', padding: '24px 20px 8px', backgroundColor: bg, boxShadow: `0 1px 0 0 ${bg}` }),
  headerTitle: style({ fontFamily: 'GeistSemiBold', fontSize: 14, lineHeight: '20px', color: text, margin: 0, whiteSpace: 'nowrap' }),
  headerTitleWarn: style({ fontFamily: 'GeistSemiBold', fontSize: 14, lineHeight: '20px', color: warnText, margin: 0, whiteSpace: 'nowrap' }),
  headerTotal: style({ fontFamily: 'GeistMono', fontSize: 12, lineHeight: '16px', color: faint, margin: 0, whiteSpace: 'nowrap' }),
  insetSeam: style({ backgroundColor: bg, paddingLeft: 16, paddingRight: 16, boxShadow: `0 1px 0 0 ${bg}` }),
  footer: style({ height: 32, backgroundColor: bg }),
  review: style({ backgroundColor: reviewFill, borderLeftColor: reviewBorder, borderRightColor: reviewBorder, borderTopColor: reviewBorder, borderBottomColor: reviewBorder }),
  first: style({ borderTopLeftRadius: 16, borderTopRightRadius: 16 }),
  last: style({ borderBottom: `1px solid ${border}`, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 }),
}
const cardStyles = Array.from({ length: 8 }, (_, mask) =>
  style(
    sx.cardRow,
    mask & 1 ? sx.last : undefined,
    mask & 2 ? sx.first : undefined,
    mask & 4 ? sx.review : undefined,
  ),
)
const amountGain = style(sx.amount, sx.gain)
const listFooter = <div {...sx.footer} />
const listStyle: CSS = { flex: 1, backgroundColor: '#FF00FF' }
const ellipsis: CSS = { ...t.body16w5, overflow: 'hidden', textOverflow: 'ellipsis' }

const TxRow = memo(function TxRow(p: { initials: string; title: string; meta: string; amount: string; income: boolean }) {
  const s = p.income ? t.num16w5Gain : t.num16w5
  return (
    <div {...sx.txRow}>
      <div {...sx.avatar}>
        <p style={t.body14w6Muted}>{p.initials}</p>
      </div>
      <div {...sx.txText}>
        <p style={ellipsis}>{p.title}</p>
        <p style={t.body14Muted}>{p.meta}</p>
      </div>
      <Amount value={p.amount} s={s} />
    </div>
  )
})

// ───────────────────────────── Activity ─────────────────────────────

const summaryValue = (s: CSS): CSS => ({ ...s, marginTop: 2 })
const sv = { num14w5: summaryValue(t.num14w5), num14w5Gain: summaryValue(t.num14w5Gain) }

function SummaryCell({ label, value, s }: { label: string; value: string; s: CSS }) {
  return (
    <div>
      <p style={t.body12Muted}>{label}</p>
      <p style={s}>{value}</p>
    </div>
  )
}

const renderItem = (item: Item) => {
  if (item.kind === 'summary') {
    return (
      <div {...sx.insetSeam}>
        <div {...sx.summary}>
          <SummaryCell label="December" value="142 payments" s={sv.num14w5} />
          <SummaryCell label="In" value="₹1,20,000" s={sv.num14w5Gain} />
          <SummaryCell label="Out" value="₹78,450" s={sv.num14w5} />
        </div>
      </div>
    )
  }
  if (item.kind === 'header') {
    const review = item.group === REVIEW
    return (
      <div {...sx.header}>
        <p {...(review ? sx.headerTitleWarn : sx.headerTitle)}>{review ? 'To review' : dayLabel(item.group)}</p>
        <p {...sx.headerTotal}>{review ? item.total : signed(item.total)}</p>
      </div>
    )
  }
  const card = cardStyles[(item.last ? 1 : 0) | (item.first ? 2 : 0) | (item.review ? 4 : 0)]
  return (
    <div {...sx.inset}>
      <div {...card}>
        <p {...sx.initials}>{item.tx.initials}</p>
        <div {...sx.txText}>
          <p {...sx.title}>{item.tx.merchant}</p>
          <p {...sx.meta}>{item.tx.meta}</p>
        </div>
        <p {...(item.tx.income ? amountGain : sx.amount)}>{item.tx.amount}</p>
      </div>
    </div>
  )
}
const keyOf = (it: Item) => it.key
const kindOf = (it: Item) => it.kind

function Chip({ i, on, onTap }: { i: number; on: boolean; onTap: (i: number) => void }) {
  return (
    <button type="button" onClick={() => onTap(i)} style={{ ...plain, ...row, height: 32, boxSizing: 'border-box', paddingLeft: 12, paddingRight: 12, gap: 8, borderRadius: 999, backgroundColor: on ? text : surface, border: `1px solid ${on ? text : border}` }}>
      {i === 3 && !on ? <div style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: brand }} /> : null}
      <span style={on ? t.body12w5Bg : t.body12w5Muted}>{FILTERS[i]}</span>
    </button>
  )
}

const Activity = memo(function Activity() {
  useMark('activity_ready')
  const [filter, setFilter] = useState(0)
  const [query, setQuery] = useState('')
  const items = useMemo(() => buildItems(filter, query), [filter, query])
  const list = useRef<VirtualListHandle>(null)
  const update = useCallback((nf: number, q: string) => {
    setFilter(nf)
    setQuery(q)
    list.current?.scrollTo({ y: 0, animated: false })
  }, [])
  const outline = (name: keyof typeof I) => (
    <div style={{ ...circle(40, surface), border: `1px solid ${border}`, boxSizing: 'border-box' }}><Icon name={name} size={20} color={text} /></div>
  )
  return (
    <div style={{ ...fill, paddingTop: 'env(safe-area-inset-top, 0px)' }}>
      <header style={{ ...row, paddingLeft: 16, paddingRight: 16, paddingTop: 8, gap: 8 }}>
        <p style={{ ...t.display32, flex: 1 }}>Activity</p>
        {outline('settings')}
        {outline('export')}
        <div style={circle(40, text)}><Icon name="plus" size={20} color={bg} /></div>
      </header>
      <div style={{ ...row, marginLeft: 16, marginRight: 16, marginTop: 16, height: 48, boxSizing: 'border-box', paddingLeft: 16, paddingRight: 16, gap: 12, borderRadius: 999, backgroundColor: surface, border: `1px solid ${border}` }}>
        <Icon name="search" size={20} color={faint} />
        <input
          value={query}
          placeholder="Search merchants, notes or amounts"
          onChange={(e: { target: { value: string } }) => update(filter, e.target.value)}
          style={{ ...plain, flex: 1, fontFamily: 'Geist', fontSize: 14, color: text }}
        />
      </div>
      <div style={{ ...row, padding: '12px 16px 16px', gap: 8 }}>
        {[0, 1, 2, 3].map((i) => <Chip key={i} i={i} on={filter === i} onTap={(n) => update(n, query)} />)}
      </div>
      <UI.VirtualList ref={list} items={items} itemKey={keyOf} itemType={kindOf} renderItem={renderItem} estimatedRowHeight={65} footer={listFooter} style={listStyle} />
    </div>
  )
})
