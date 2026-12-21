// Saldoa benchmark app (SPEC2.md) in ReactLynx. Structure follows apps/reactnative/src/App.tsx.
import { createContext, memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from '@lynx-js/react';
import type { NodesRef } from '@lynx-js/types';

import { buildItems, FILTERS, type Item } from './data.js';

// Tokens
const bg = '#F1EFE7', surface = '#F8F7F1', border = '#D6D2C6';
const text = '#0E0D0B', muted = '#55524A', faint = '#8D897D';
const brand = '#00724F', brandSoft = '#7FBFA6';
const gain = '#2F8F3A', gainText = '#26762F';
const loss = '#C5392B', warnText = '#77580C';

// Host-provided environment (MainActivity.insetsDp), in Lynx px (= dp).
interface Env { safeTop: number; safeBottom: number; screenHeight: number; screenWidth: number }
const env = (): Env => lynx.__globalProps as unknown as Env;

// Icons (assets/icons.json), drawn as text in the SaldoaIcons font.
const I = {
  eye: '\uE000', bell: '\uE001', chevron: '\uE002', settings: '\uE003', export: '\uE004', plus: '\uE005',
  search: '\uE006', trendUp: '\uE007', arrowRight: '\uE008', sparkle: '\uE009', home: '\uE00A',
  activity: '\uE00B', companion: '\uE00C', wealth: '\uE00D', insights: '\uE00E', logoUpper: '\uE00F', logoLower: '\uE010',
};
type IconName = keyof typeof I;

function Icon({ name, size, color }: { name: IconName; size: number; color: string }) {
  return (
    <text className="icon" style={{ fontSize: `${size}px`, lineHeight: `${size}px`, color }}>{I[name]}</text>
  );
}

function LogoMark({ size }: { size: number }) {
  return (
    <view>
      <Icon name="logoUpper" size={size} color={brand} />
      <view className="abs-fill"><Icon name="logoLower" size={size} color={brandSoft} /></view>
    </view>
  );
}

export function App() {
  const [signedIn, setSignedIn] = useState(false);
  const logIn = useCallback(() => setSignedIn(true), []);
  return <view className="root">{signedIn ? <Shell /> : <Welcome onLogIn={logIn} />}</view>;
}

// ───────────────────────────── Welcome ─────────────────────────────

function Welcome({ onLogIn }: { onLogIn: () => void }) {
  const { safeTop, safeBottom, screenHeight } = env();
  const usable = screenHeight - safeTop - safeBottom;
  const stage = usable >= 780 ? 440 : Math.min(440, Math.max(320, 440 - (780 - usable)));
  return (
    // __lynx_timing_flag: the marker pipeline (MainActivity.Markers).
    <view className="fill" __lynx_timing_flag="welcome_ready">
      <view className="row" style={{ position: 'absolute', top: `${safeTop + 12}px`, left: '24px' }}>
        <LogoMark size={32} />
        <text className="body24w5" style={{ marginLeft: '12px' }}>Saldoa</text>
      </view>
      <view className="stage" style={{ top: `${safeTop + 68}px`, height: `${stage}px` }}>
        <view className="abs-fill center"><LogoMark size={160} /></view>
        <view className="hero-chip rise rise-500">
          <view className="dot6" />
          <text className="body12w5Muted">Bank · Card · Invest · Loan</text>
        </view>
      </view>
      <view style={{ position: 'absolute', top: `${safeTop + 68 + stage + 32}px`, left: '24px', right: '24px' }}>
        <text className="display32 rise rise-0">
          Your money,{'\n'}<text className="display32Brand">one</text> clear picture.
        </text>
        <text className="body16Muted rise rise-100" style={{ marginTop: '8px' }}>
          Bank accounts, cards, investments and loans, together in one view.
        </text>
      </view>
      <view className="actions rise rise-200" style={{ bottom: `${safeBottom + 32}px` }}>
        <view className="create">
          <text className="body16w5OnBrand fill">Create account</text>
          <view className="knob"><Icon name="arrowRight" size={16} color={brand} /></view>
        </view>
        <view className="login" bindtap={onLogIn}>
          <text className="body16w5">Log in</text>
        </view>
      </view>
    </view>
  );
}

// ───────────────────────────── Shell ─────────────────────────────

function Shell() {
  const [tab, setTab] = useState(0);
  const [visited, setVisited] = useState(false);
  const choose = useCallback((i: number) => {
    if (i > 1) return;
    setTab(i);
    if (i === 1) setVisited(true);
  }, []);
  return (
    <view className="fill column">
      <view className={tab === 0 ? 'fill' : 'hidden'}><Home /></view>
      {visited ? <view className={tab === 1 ? 'fill' : 'hidden'}><Activity /></view> : null}
      <TabBar active={tab} onTap={choose} />
    </view>
  );
}

const TABS: [IconName, string][] = [['home', 'Home'], ['activity', 'Activity'], ['companion', 'Companion'], ['wealth', 'Wealth'], ['insights', 'Insights']];

const TabBar = memo(function TabBar({ active, onTap }: { active: number; onTap: (i: number) => void }) {
  return (
    <view className="tab-bar" style={{ paddingBottom: `${Math.max(8, env().safeBottom)}px` }}>
      {TABS.map(([icon, label], i) =>
        i === 2 ? (
          <view key={label} className="tab">
            <view className="orb-slot">
              <view className="orb-ring"><view className="orb"><Icon name="companion" size={24} color={bg} /></view></view>
            </view>
            <text className="body12w5Faint" style={{ marginTop: '4px' }}>{label}</text>
          </view>
        ) : (
          <view key={label} className="tab" bindtap={() => onTap(i)}>
            <view className={i === active ? 'tab-pill tab-pill-on' : 'tab-pill'}>
              <Icon name={icon} size={24} color={i === active ? brand : faint} />
            </view>
            <text className={i === active ? 'body12w5Brand' : 'body12w5Faint'} style={{ marginTop: '4px' }}>{label}</text>
          </view>
        ),
      )}
    </view>
  );
});

// ───────────────────────────── Home ─────────────────────────────

// Hide amounts: a context, so a toggle re-renders only the amounts (and the eye button) that read it.
const Hidden = createContext(false);
const ToggleHidden = createContext<() => void>(() => {});

const Amount = memo(function Amount({ value, className }: { value: string; className: string }) {
  const on = useContext(Hidden);
  return <text className={className} text-maxline="1">{on ? value.replace(/\d/g, '•') : value}</text>;
});

function Home() {
  const [hidden, setHidden] = useState(false);
  const toggle = useCallback(() => setHidden(h => !h), []);
  return (
    <Hidden.Provider value={hidden}>
      <ToggleHidden.Provider value={toggle}>
        <scroll-view className="fill" scroll-orientation="vertical" __lynx_timing_flag="home_ready">
          <view style={{ paddingTop: `${env().safeTop}px`, paddingBottom: '32px' }}>
            <TopBar />
            <view className="column" style={{ paddingLeft: '16px', paddingRight: '16px', paddingTop: '8px' }}>
              <text className="num12Date">WEDNESDAY · 9 DECEMBER</text>
              <text className="display32" style={{ marginTop: '4px' }}>
                Good evening, <text className="display32Brand">Aarav</text>.
              </text>
            </view>
            <view className="column" style={{ paddingLeft: '16px', paddingRight: '16px', paddingTop: '24px' }}>
              <AttentionBar />
              <NetWorth />
              <Month />
              <view style={{ marginTop: '16px' }}><SectionHeader title="What stands out" action="All insights" /></view>
              <view style={{ marginTop: '8px' }}><Insights /></view>
              <view style={{ marginTop: '16px' }}><SectionHeader title="Recent" action="See all" /></view>
              <view className="list-card" style={{ marginTop: '8px' }}>
                <TxRow initials="SW" title="Swiggy" meta="Food and dining · 8:42 pm" amount="−₹486" income={false} hide />
                <view className="rule" />
                <TxRow initials="AC" title="Salary" meta="Acme Labs · 1 Dec" amount="+₹1,20,000" income hide />
                <view className="rule" />
                <TxRow initials="BB" title="BigBasket" meta="Groceries · 7 Dec" amount="−₹2,318" income={false} hide />
              </view>
              <CompanionEntry />
            </view>
          </view>
        </scroll-view>
      </ToggleHidden.Provider>
    </Hidden.Provider>
  );
}

function TopBar() {
  const on = useContext(Hidden);
  const toggle = useContext(ToggleHidden);
  return (
    <view className="row" style={{ height: '56px', paddingLeft: '16px', paddingRight: '16px' }}>
      <LogoMark size={24} />
      <text className="body20w5 fill" style={{ marginLeft: '8px' }}>Saldoa</text>
      <view className={on ? 'circle44 circle44-on' : 'circle44'} bindtap={toggle}>
        <Icon name="eye" size={20} color={on ? brand : muted} />
      </view>
      <view className="circle40" style={{ marginLeft: '4px' }}>
        <Icon name="bell" size={20} color={muted} />
        <view className="badge" />
      </view>
      <view className="circle40 avatar" style={{ marginLeft: '8px' }}><text className="body14w6Bg">AM</text></view>
    </view>
  );
}

function AttentionBar() {
  return (
    <view className="row attention">
      <view className="attn-count"><text className="num13w6White">3</text></view>
      <view className="column fill" style={{ marginLeft: '12px', marginRight: '12px' }}>
        <text className="body14w6Warn">3 things need you</text>
        <text className="body12Warn" text-maxline="1">HDFC card due in 4 days · 1 bank sync late</text>
      </view>
      <Icon name="chevron" size={20} color={warnText} />
    </view>
  );
}

function Eyebrow({ left, right }: { left: string; right: string }) {
  return (
    <view className="between">
      <text className="body14Muted">{left}</text>
      <text className="num12Faint">{right}</text>
    </view>
  );
}

function BigAmount({ value, symbol, className }: { value: string; symbol: string; className: string }) {
  return (
    <view className="row-baseline">
      <text className={symbol} style={{ marginRight: '2px' }}>₹</text>
      <Amount value={value} className={className} />
    </view>
  );
}

// Sparkline: Lynx's own <svg> element (XElement, servalsvg): path + vertical gradient fill (SPEC2, Assets).
// Drawn at its real size (the panel's content width + 8), so the 2 px line is not stretched.
const SPARK = [[0, 40], [30, 37], [60, 38], [90, 32], [120, 33], [150, 28], [180, 30], [210, 24], [240, 25], [270, 18], [300, 16], [330, 12], [358, 8]];
function sparkSvg(w: number): string {
  const pts = SPARK.map(([x, y]) => `${((x * w) / 358).toFixed(2)},${y}`);
  const line = `M${pts.join(' L')}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="48" viewBox="0 0 ${w} 48">`
    + `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="48" gradientUnits="userSpaceOnUse">`
    + `<stop offset="0" stop-color="${gain}" stop-opacity="0.16"/><stop offset="1" stop-color="${gain}" stop-opacity="0"/>`
    + `</linearGradient></defs>`
    + `<path d="${line} L${w},48 L0,48 Z" fill="url(#g)"/>`
    + `<path d="${line}" fill="none" stroke="${gain}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
    + `</svg>`;
}

function Sparkline() {
  // Panel content = screen - 2*16 (column) - 2*1 (border) - 2*20 (padding); the line bleeds 4 on each side.
  const w = Math.round((env().screenWidth - 74 + 8) * 100) / 100;
  const content = useMemo(() => sparkSvg(w), [w]);
  return <svg content={content} style={{ width: `${w}px`, height: '48px', marginTop: '12px', marginLeft: '-4px' }} />;
}

function NetWorth() {
  return (
    <view className="panel" style={{ marginTop: '16px' }}>
      <Eyebrow left="Net worth" right="Updated 6:02 pm" />
      <view style={{ marginTop: '6px' }}><BigAmount value="18,42,300" symbol="num24Faint" className="num40w5" /></view>
      <view className="row" style={{ marginTop: '6px' }}>
        <view className="trend">
          <Icon name="trendUp" size={12} color={gainText} />
          <text className="num12w5Gain" style={{ marginLeft: '4px' }}>+₹62,140 · 3.5%</text>
        </view>
        <text className="body12Faint" style={{ marginLeft: '8px' }}>since 1 Dec</text>
      </view>
      <Sparkline />
      <view className="rule" style={{ marginTop: '16px' }} />
      <view className="row-end" style={{ marginTop: '14px' }}>
        <Split label="You own" value="₹24,08,900" />
        <Split label="You owe" value="₹5,66,600" />
        <view className="row" style={{ marginLeft: '12px' }}>
          <text className="body14w5Brand">Wealth</text>
          <Icon name="chevron" size={16} color={brand} />
        </view>
      </view>
    </view>
  );
}

function Split({ label, value }: { label: string; value: string }) {
  return (
    <view className="column fill split">
      <text className="body12Muted">{label}</text>
      <view style={{ marginTop: '2px' }}><Amount value={value} className="num16" /></view>
    </view>
  );
}

function Month() {
  return (
    <view className="panel" style={{ marginTop: '16px' }}>
      <Eyebrow left="December so far" right="22 days left" />
      <text className="body12Muted" style={{ marginTop: '10px' }}>Left over</text>
      <BigAmount value="41,550" symbol="num20Faint" className="num32w5" />
      <view className="row" style={{ marginTop: '14px' }}>
        <Legend color={brand} label="Money in" value="₹1,20,000" />
        <view style={{ width: '12px' }} />
        <Legend color={faint} label="Money out" value="₹78,450" />
      </view>
      <view className="rule" style={{ marginTop: '16px' }} />
      <view className="between" style={{ marginTop: '16px' }}>
        <text className="body14w5">Monthly budget</text>
        <Amount value="₹78,450 of ₹1,05,000" className="num13Muted" />
      </view>
      <view className="track"><view className="track-fill" /></view>
      <text className="body12Muted" style={{ marginTop: '6px' }}>Spending a little fast for the 9th</text>
    </view>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <view className="column fill">
      <view className="row">
        <view className="legend-dot" style={{ backgroundColor: color }} />
        <text className="body12Muted" style={{ marginLeft: '6px' }}>{label}</text>
      </view>
      <Amount value={value} className="num16" />
    </view>
  );
}

function SectionHeader({ title, action }: { title: string; action: string }) {
  return (
    <view className="between" style={{ height: '32px' }}>
      <text className="body18w6">{title}</text>
      <text className="body14w5Brand">{action}</text>
    </view>
  );
}

const INSIGHTS = [
  [loss, 'SPENDING', 'Eating out is up 32% this month', '₹14,820 so far against ₹11,230 by this date in November.', 'Ask Companion why'],
  [gain, 'SAVING', 'Best savings rate in 6 months', 'You kept 34.6% of income in November, up from a 26% average.', 'See the figures'],
  [faint, 'BILLS', '₹6,420 due this week', 'HDFC card, BESCOM and Airtel are due before Sunday.', "See what's due"],
];

// Insights pager: a horizontal <list> with item-snap (Lynx's paginated scrolling), 296 cards, 12 gap, 16 insets.
// The page dot follows the `snap` event, which reports the page the list is about to settle on.
function Insights() {
  const [page, setPage] = useState(0);
  const onSnap = useCallback((e: { detail: { position: number } }) => {
    const p = Math.min(2, Math.max(0, e.detail.position));
    setPage(prev => (prev === p ? prev : p));
  }, []);
  return (
    <view className="column">
      <list
        className="insights"
        scroll-orientation="horizontal"
        list-type="single"
        span-count={1}
        item-snap={{ factor: 0, offset: -16 }}
        scroll-bar-enable={false}
        bindsnap={onSnap}
      >
        {INSIGHTS.map(([dot, kind, title, body, link]) => (
          <list-item key={kind} item-key={kind} className="insight-item">
            <view className="insight">
              <view className="row">
                <view className="dot6" style={{ backgroundColor: dot, marginRight: '6px' }} />
                <text className="num11Faint">{kind}</text>
              </view>
              <text className="body16w6" style={{ marginTop: '8px' }}>{title}</text>
              <text className="body14Muted" style={{ marginTop: '8px' }}>{body}</text>
              <view className="fill" />
              <view className="row">
                <text className="body14w5Brand" style={{ marginRight: '4px' }}>{link}</text>
                <Icon name="chevron" size={16} color={brand} />
              </view>
            </view>
          </list-item>
        ))}
      </list>
      <view className="row-center" style={{ marginTop: '4px' }}>
        {[0, 1, 2].map(i => <view key={i} className={i === page ? 'page-dot page-dot-on' : 'page-dot'} style={i ? { marginLeft: '6px' } : undefined} />)}
      </view>
    </view>
  );
}

function CompanionEntry() {
  return (
    <view className="companion" style={{ marginTop: '16px' }}>
      <view className="row">
        <view className="cpe-orb"><Icon name="sparkle" size={14} color="#FFFFFF" /></view>
        <text className="body14w6Bg" style={{ marginLeft: '8px' }}>Ask Companion</text>
      </view>
      <view className="cpe-box"><text className="body14Prompt">Ask anything about your money…</text></view>
      <view className="row clip" style={{ marginTop: '10px' }}>
        {['Why is eating out up this month?', "What's due this week?"].map((q, i) => (
          <view key={q} className="cpe-ask" style={i ? { marginLeft: '8px' } : undefined}>
            <text className="body13Bg" text-maxline="1">{q}</text>
          </view>
        ))}
      </view>
    </view>
  );
}

// ───────────────────────────── Transaction row ─────────────────────────────

const TxRow = memo(function TxRow(p: { initials: string; title: string; meta: string; amount: string; income: boolean; hide?: boolean }) {
  const cls = p.income ? 'num16w5Gain' : 'num16w5';
  return (
    <view className="tx-row">
      <view className="initials"><text className="body14w6Muted">{p.initials}</text></view>
      <view className="tx-text">
        <text className="body16w5" text-maxline="1">{p.title}</text>
        <text className="body14Muted" text-maxline="1">{p.meta}</text>
      </view>
      {p.hide ? <Amount value={p.amount} className={cls} /> : <text className={cls}>{p.amount}</text>}
    </view>
  );
});

// ───────────────────────────── Activity ─────────────────────────────

// Item heights in Lynx px (= dp; Lynx multiplies estimated-main-axis-size-px by its px -> layout-unit scale).
const SIZE = { summary: 62, header: 52, row: 65, last: 66, footer: 32 };

// Items are written inline in each <list-item> (no component per item): ReactLynx then compiles each kind to one
// snapshot with a few dynamic slots, which keeps the background diff of ~11,700 items as cheap as it can be.
// Each item's outer view paints the screen background across the full width (side insets and the rounded
// corners' outsides); the inner view is the card slice with its own fill and borders.
function renderItem(it: Item) {
  switch (it.kind) {
    case 'summary':
      return (
        <list-item key={it.key} item-key={it.key} reuse-identifier="summary" estimated-main-axis-size-px={SIZE.summary}>
          <view className="item-bg item-summary">
            <view className="summary">
              <view className="column">
                <text className="body12Muted">December</text>
                <text className="num14w5 mt2">142 payments</text>
              </view>
              <view className="column">
                <text className="body12Muted">In</text>
                <text className="num14w5Gain mt2">₹1,20,000</text>
              </view>
              <view className="column">
                <text className="body12Muted">Out</text>
                <text className="num14w5 mt2">₹78,450</text>
              </view>
            </view>
          </view>
        </list-item>
      );
    case 'header':
      return (
        <list-item key={it.key} item-key={it.key} reuse-identifier="header" estimated-main-axis-size-px={SIZE.header}>
          <view className="item-bg group-head">
            <text className={it.review ? 'body14w6Warn' : 'body14w6'}>{it.title}</text>
            <text className="num12Faint">{it.total}</text>
          </view>
        </list-item>
      );
    default: {
      const t = it.tx;
      return (
        <list-item
          key={it.key}
          item-key={it.key}
          reuse-identifier={it.review ? 'review-row' : 'row'}
          estimated-main-axis-size-px={it.last ? SIZE.last : SIZE.row}
        >
          <view className={it.last ? 'item-bg item-row-last' : 'item-bg item-row'}>
            <view className={`card-row${it.review ? ' card-row-review' : ''}${it.first ? ' card-first' : ''}${it.last ? ' card-last' : ''}`}>
              <view className="tx-row">
                <view className="initials"><text className="body14w6Muted">{t.initials}</text></view>
                <view className="tx-text">
                  <text className="body16w5" text-maxline="1">{t.merchant}</text>
                  <text className="body14Muted" text-maxline="1">{t.meta}</text>
                </view>
                <text className={t.income ? 'num16w5Gain' : 'num16w5'}>{t.amount}</text>
              </view>
            </view>
          </view>
        </list-item>
      );
    }
  }
}

function Activity() {
  const { safeTop, screenHeight } = env();
  const [filter, setFilter] = useState(0);
  const [query, setQuery] = useState('');
  const items = useMemo(() => buildItems(filter, query), [filter, query]);
  const children = useMemo(() => items.map(renderItem), [items]);
  const list = useRef<NodesRef>(null);
  const first = useRef(true);
  // One screen of rows (lynxjs.org list docs: preload-buffer-count, recommended = nodes that fill one screen).
  const preload = Math.ceil(screenHeight / SIZE.row);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    list.current?.invoke({ method: 'scrollToPosition', params: { position: 0, alignTo: 'top', smooth: false } }).exec();
  }, [items]);
  return (
    <view className="fill column" style={{ paddingTop: `${safeTop}px` }} __lynx_timing_flag="activity_ready">
      <view className="row" style={{ paddingLeft: '16px', paddingRight: '16px', paddingTop: '8px' }}>
        <text className="display32 fill">Activity</text>
        <view className="circle40 outlined"><Icon name="settings" size={20} color={text} /></view>
        <view className="circle40 outlined" style={{ marginLeft: '8px' }}><Icon name="export" size={20} color={text} /></view>
        <view className="circle40 avatar" style={{ marginLeft: '8px' }}><Icon name="plus" size={20} color={bg} /></view>
      </view>
      <view className="search">
        <Icon name="search" size={20} color={faint} />
        <input
          className="search-input"
          placeholder="Search merchants, notes or amounts"
          placeholder-color={faint}
          placeholder-font-family="Geist-Regular"
          placeholder-font-size="14px"
          bindinput={(e: { detail: { value: string } }) => setQuery(e.detail.value)}
        />
      </view>
      <view className="row" style={{ paddingLeft: '16px', paddingRight: '16px', paddingTop: '12px', paddingBottom: '16px' }}>
        {FILTERS.map((label, i) => (
          <view
            key={label}
            className={filter === i ? 'chip chip-on' : 'chip'}
            style={i ? { marginLeft: '8px' } : undefined}
            bindtap={() => setFilter(i)}
          >
            {i === 3 && filter !== i ? <view className="dot6" /> : null}
            <text className={filter === i ? 'body12w5Bg' : 'body12w5Muted'}>{label}</text>
          </view>
        ))}
      </view>
      {/* BENCH BUILD RULE: the list's own background is #FF00FF (.activity-list); every item paints itself. */}
      <list
        ref={list}
        className="activity-list"
        scroll-orientation="vertical"
        list-type="single"
        span-count={1}
        preload-buffer-count={preload}
      >
        {children}
        <list-item key="footer" item-key="footer" reuse-identifier="footer" estimated-main-axis-size-px={SIZE.footer}>
          <view className="item-bg item-footer" />
        </list-item>
      </list>
    </view>
  );
}
