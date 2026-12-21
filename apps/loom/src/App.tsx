// Saldoa benchmark app (SPEC2.md) in React Native.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  Animated, Easing, Image, PixelRatio, type NativeScrollEvent, type NativeSyntheticEvent, Pressable, ScrollView, StatusBar,
  StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import { initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LegendList, type LegendListRef } from '@legendapp/list/react-native';
import { buildItems, dayLabel, FILTERS, HEIGHT, type Item, type ItemType, itemType } from './data';

// Tokens
const bg = '#F1EFE7', surface = '#F8F7F1', sunken = '#E6E3D9', border = '#D6D2C6';
const text = '#0E0D0B', muted = '#55524A', faint = '#8D897D';
const brand = '#00724F', brandSoft = '#7FBFA6', brandWash = '#DCEBE3';
const gain = '#2F8F3A', gainText = '#26762F', gainWash = '#E2EFE0';
const loss = '#C5392B', warn = '#B5872A', warnText = '#77580C';
const attention = '#F6EBD3', reviewBorder = '#E7D3A6', reviewFill = '#FBF4E4';

// Icons (assets/icons.json)
const I = {
  eye: '', bell: '', chevron: '', settings: '', export: '', plus: '',
  search: '', trendUp: '', arrowRight: '', sparkle: '', home: '',
  activity: '', companion: '', wealth: '', insights: '', logoUpper: '', logoLower: '',
};

function Icon({ name, size, color }: { name: keyof typeof I; size: number; color: string }) {
  return <Text style={{ fontFamily: 'SaldoaIcons', fontSize: size, lineHeight: size, color, includeFontPadding: false }}>{I[name]}</Text>;
}

function LogoMark({ size }: { size: number }) {
  return (
    <View>
      <Icon name="logoUpper" size={size} color={brand} />
      <View style={StyleSheet.absoluteFill}><Icon name="logoLower" size={size} color={brandSoft} /></View>
    </View>
  );
}

// Markers: logged after the first commit that holds the content (useEffect runs after the commit is mounted).
// console.info, because the release build strips every other console call (babel.config.js keeps only `info`).
function useMark(name: string) {
  useEffect(() => console.info(`SALDOABENCH ${name}`), [name]);
}

export function App() {
  const [signedIn, setSignedIn] = useState(false);
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar barStyle="dark-content" />
      <View style={s.root}>{signedIn ? <Shell /> : <Welcome onLogIn={() => setSignedIn(true)} />}</View>
    </SafeAreaProvider>
  );
}

// ───────────────────────────── Welcome ─────────────────────────────

function useRise(delay: number) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 900, delay, easing: Easing.bezier(0.3, 0.7, 0.3, 1), useNativeDriver: true }).start();
  }, [v, delay]);
  return { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] };
}

function Welcome({ onLogIn }: { onLogIn: () => void }) {
  useMark('welcome_ready');
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const usable = height - insets.top - insets.bottom;
  const stage = usable >= 780 ? 440 : Math.min(440, Math.max(320, 440 - (780 - usable)));
  const title = useRise(0), subtitle = useRise(100), chip = useRise(500), actions = useRise(200);
  return (
    <View style={s.fill}>
      <View style={[s.row, { position: 'absolute', top: insets.top + 12, left: 24 }]}>
        <LogoMark size={32} />
        <Text style={[t.body24w5, { marginLeft: 12 }]}>Saldoa</Text>
      </View>
      <View style={[s.stage, { top: insets.top + 68, height: stage }]}>
        <View style={[StyleSheet.absoluteFill, s.center]}><LogoMark size={160} /></View>
        <Animated.View style={[s.heroChip, chip]}>
          <View style={s.dot6} />
          <Text style={t.body12w5Muted}>Bank · Card · Invest · Loan</Text>
        </Animated.View>
      </View>
      <View style={{ position: 'absolute', top: insets.top + 68 + stage + 32, left: 24, right: 24 }}>
        <Animated.Text style={[t.display32, title]}>
          Your money,{'\n'}<Text style={t.display32Brand}>one</Text> clear picture.
        </Animated.Text>
        <Animated.Text style={[t.body16Muted, { marginTop: 8 }, subtitle]}>
          Bank accounts, cards, investments and loans, together in one view.
        </Animated.Text>
      </View>
      <Animated.View style={[s.actions, { bottom: insets.bottom + 32 }, actions]}>
        <View style={s.create}>
          <Text style={[t.body16w5OnBrand, s.fill]}>Create account</Text>
          <View style={s.knob}><Icon name="arrowRight" size={16} color={brand} /></View>
        </View>
        <Pressable style={s.login} onPress={onLogIn}>
          <Text style={t.body16w5}>Log in</Text>
        </Pressable>
      </Animated.View>
    </View>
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
    <View style={s.fill}>
      <View style={tab === 0 ? s.fill : s.hidden}><Home /></View>
      {visited ? <View style={tab === 1 ? s.fill : s.hidden}><Activity /></View> : null}
      <TabBar active={tab} onTap={choose} />
    </View>
  );
}

// Fixed heights around the Activity list (SPEC2): title 8+40, search 16+48, filters 12+32+16; tab bar 1+8+32+4+16.
const ACTIVITY_HEADER = 172, TAB_BAR = 61;

const TABS: [keyof typeof I, string][] = [['home', 'Home'], ['activity', 'Activity'], ['companion', 'Companion'], ['wealth', 'Wealth'], ['insights', 'Insights']];

const TabBar = memo(function TabBar({ active, onTap }: { active: number; onTap: (i: number) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.tabBar, { paddingBottom: Math.max(8, insets.bottom) }]}>
      {TABS.map(([icon, label], i) =>
        i === 2 ? (
          <View key={label} style={s.tab}>
            <View style={s.orbSlot}>
              <View style={s.orbRing}><View style={s.orb}><Icon name="companion" size={24} color={bg} /></View></View>
            </View>
            <Text style={[t.body12w5Faint, { marginTop: 4 }]}>{label}</Text>
          </View>
        ) : (
          <Pressable key={label} style={s.tab} onPress={() => onTap(i)}>
            <View style={[s.tabPill, i === active && { backgroundColor: brandWash }]}>
              <Icon name={icon} size={24} color={i === active ? brand : faint} />
            </View>
            <Text style={[i === active ? t.body12w5Brand : t.body12w5Faint, { marginTop: 4 }]}>{label}</Text>
          </Pressable>
        ),
      )}
    </View>
  );
});

// ───────────────────────────── Home ─────────────────────────────

// Hide amounts: a tiny store, so a toggle re-renders only the amounts that read it.
let hidden = false;
const listeners = new Set<() => void>();
const hiddenStore = {
  subscribe: (l: () => void) => (listeners.add(l), () => listeners.delete(l)),
  get: () => hidden,
  toggle: () => { hidden = !hidden; listeners.forEach(l => l()); },
};
const useHidden = () => useSyncExternalStore(hiddenStore.subscribe, hiddenStore.get);

const Amount = memo(function Amount({ value, style }: { value: string; style: object }) {
  const on = useHidden();
  return <Text style={style} numberOfLines={1}>{on ? value.replace(/\d/g, '•') : value}</Text>;
});

function Home() {
  useMark('home_ready');
  const insets = useSafeAreaInsets();
  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 32 }}>
      <TopBar />
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <Text style={t.num12Date}>WEDNESDAY · 9 DECEMBER</Text>
        <Text style={[t.display32, { marginTop: 4 }]}>
          Good evening, <Text style={t.display32Brand}>Aarav</Text>.
        </Text>
      </View>
      <View style={{ paddingHorizontal: 16, paddingTop: 24, gap: 16 }}>
        <AttentionBar />
        <NetWorth />
        <Month />
        <SectionHeader title="What stands out" action="All insights" />
        <View style={{ marginTop: -8 }}><Insights /></View>
        <SectionHeader title="Recent" action="See all" />
        <View style={[s.list, { marginTop: -8 }]}>
          <TxRow initials="SW" title="Swiggy" meta="Food and dining · 8:42 pm" amount="−₹486" income={false} hide />
          <View style={s.rule} />
          <TxRow initials="AC" title="Salary" meta="Acme Labs · 1 Dec" amount="+₹1,20,000" income hide />
          <View style={s.rule} />
          <TxRow initials="BB" title="BigBasket" meta="Groceries · 7 Dec" amount="−₹2,318" income={false} hide />
        </View>
        <CompanionEntry />
      </View>
    </ScrollView>
  );
}

function TopBar() {
  const on = useHidden();
  return (
    <View style={[s.row, { height: 56, paddingHorizontal: 16 }]}>
      <LogoMark size={24} />
      <Text style={[t.body20w5, { marginLeft: 8, flex: 1 }]}>Saldoa</Text>
      <Pressable onPress={hiddenStore.toggle} style={[s.circle44, on && { backgroundColor: brandWash }]}>
        <Icon name="eye" size={20} color={on ? brand : muted} />
      </Pressable>
      <View style={[s.circle40, { marginLeft: 4 }]}>
        <Icon name="bell" size={20} color={muted} />
        <View style={s.badge} />
      </View>
      <View style={[s.circle40, { backgroundColor: text, marginLeft: 8 }]}><Text style={t.body14w6Bg}>AM</Text></View>
    </View>
  );
}

function AttentionBar() {
  return (
    <View style={[s.row, s.attention]}>
      <View style={s.attnCount}><Text style={t.num13w6White}>3</Text></View>
      <View style={{ flex: 1, marginHorizontal: 12 }}>
        <Text style={t.body14w6Warn}>3 things need you</Text>
        <Text style={t.body12Warn} numberOfLines={1}>HDFC card due in 4 days · 1 bank sync late</Text>
      </View>
      <Icon name="chevron" size={20} color={warnText} />
    </View>
  );
}

function Eyebrow({ left, right }: { left: string; right: string }) {
  return (
    <View style={s.between}>
      <Text style={t.body14Muted}>{left}</Text>
      <Text style={t.num12Faint}>{right}</Text>
    </View>
  );
}

function BigAmount({ value, symbol, style }: { value: string; symbol: object; style: object }) {
  return (
    <View style={[s.row, { alignItems: 'baseline' }]}>
      <Text style={[symbol, { marginRight: 2 }]}>₹</Text>
      <Amount value={value} style={style} />
    </View>
  );
}

// Sparkline: React Native has no vector drawing of its own, so this is the bundled image (SPEC2.md, Assets).
function Sparkline() {
  // The wrapper sets the width: an Image without one takes the asset's own (358) instead of stretching.
  return (
    <View style={s.spark}>
      <Image source={require('../assets/sparkline.png')} style={s.sparkImage} resizeMode="stretch" />
    </View>
  );
}

function NetWorth() {
  return (
    <View style={s.panel}>
      <Eyebrow left="Net worth" right="Updated 6:02 pm" />
      <View style={{ marginTop: 6 }}><BigAmount value="18,42,300" symbol={t.num24Faint} style={t.num40w5} /></View>
      <View style={[s.row, { marginTop: 6, gap: 8 }]}>
        <View style={s.trend}>
          <Icon name="trendUp" size={12} color={gainText} />
          <Text style={t.num12w5Gain}>+₹62,140 · 3.5%</Text>
        </View>
        <Text style={t.body12Faint}>since 1 Dec</Text>
      </View>
      <Sparkline />
      <View style={[s.rule, { marginTop: 16 }]} />
      <View style={[s.row, { marginTop: 14, alignItems: 'flex-end', gap: 12 }]}>
        <Split label="You own" value="₹24,08,900" />
        <Split label="You owe" value="₹5,66,600" />
        <View style={s.row}>
          <Text style={t.body14w5Brand}>Wealth</Text>
          <Icon name="chevron" size={16} color={brand} />
        </View>
      </View>
    </View>
  );
}

function Split({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.fill}>
      <Text style={t.body12Muted}>{label}</Text>
      <View style={{ marginTop: 2 }}><Amount value={value} style={t.num16} /></View>
    </View>
  );
}

function Month() {
  return (
    <View style={s.panel}>
      <Eyebrow left="December so far" right="22 days left" />
      <Text style={[t.body12Muted, { marginTop: 10 }]}>Left over</Text>
      <BigAmount value="41,550" symbol={t.num20Faint} style={t.num32w5} />
      <View style={[s.row, { marginTop: 14, gap: 12 }]}>
        <Legend color={brand} label="Money in" value="₹1,20,000" />
        <Legend color={faint} label="Money out" value="₹78,450" />
      </View>
      <View style={[s.rule, { marginTop: 16 }]} />
      <View style={[s.between, { marginTop: 16 }]}>
        <Text style={t.body14w5}>Monthly budget</Text>
        <Amount value="₹78,450 of ₹1,05,000" style={t.num13Muted} />
      </View>
      <View style={s.track}><View style={s.trackFill} /></View>
      <Text style={[t.body12Muted, { marginTop: 6 }]}>Spending a little fast for the 9th</Text>
    </View>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <View style={s.fill}>
      <View style={[s.row, { gap: 6 }]}>
        <View style={[s.legendDot, { backgroundColor: color }]} />
        <Text style={t.body12Muted}>{label}</Text>
      </View>
      <Amount value={value} style={t.num16} />
    </View>
  );
}

function SectionHeader({ title, action }: { title: string; action: string }) {
  return (
    <View style={[s.between, { height: 32 }]}>
      <Text style={t.body18w6}>{title}</Text>
      <Text style={t.body14w5Brand}>{action}</Text>
    </View>
  );
}

const INSIGHTS = [
  [loss, 'SPENDING', 'Eating out is up 32% this month', '₹14,820 so far against ₹11,230 by this date in November.', 'Ask Companion why'],
  [gain, 'SAVING', 'Best savings rate in 6 months', 'You kept 34.6% of income in November, up from a 26% average.', 'See the figures'],
  [faint, 'BILLS', '₹6,420 due this week', 'HDFC card, BESCOM and Airtel are due before Sunday.', "See what's due"],
];

function Insights() {
  const [page, setPage] = useState(0);
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const p = Math.min(2, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / 308)));
    setPage(prev => (prev === p ? prev : p));
  }, []);
  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={308}
        decelerationRate="fast"
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={{ marginHorizontal: -16 }}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
        {INSIGHTS.map(([dot, kind, title, body, link]) => (
          <View key={kind} style={s.insight}>
            <View style={[s.row, { gap: 6 }]}>
              <View style={[s.dot6, { backgroundColor: dot, marginRight: 0 }]} />
              <Text style={t.num11Faint}>{kind}</Text>
            </View>
            <Text style={[t.body16w6, { marginTop: 8 }]}>{title}</Text>
            <Text style={[t.body14Muted, { marginTop: 8 }]}>{body}</Text>
            <View style={[s.row, { marginTop: 'auto', gap: 4 }]}>
              <Text style={t.body14w5Brand}>{link}</Text>
              <Icon name="chevron" size={16} color={brand} />
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={[s.row, { justifyContent: 'center', gap: 6, marginTop: 4 }]}>
        {[0, 1, 2].map(i => <View key={i} style={[s.pageDot, i === page && s.pageDotOn]} />)}
      </View>
    </View>
  );
}

function CompanionEntry() {
  return (
    <View style={s.companion}>
      <View style={[s.row, { gap: 8 }]}>
        <View style={s.cpeOrb}><Icon name="sparkle" size={14} color="#FFFFFF" /></View>
        <Text style={t.body14w6Bg}>Ask Companion</Text>
      </View>
      <View style={s.cpeBox}><Text style={t.body14Prompt}>Ask anything about your money…</Text></View>
      <View style={[s.row, { marginTop: 10, gap: 8, overflow: 'hidden' }]}>
        {['Why is eating out up this month?', "What's due this week?"].map(q => (
          <View key={q} style={s.cpeAsk}><Text style={t.body13Bg} numberOfLines={1}>{q}</Text></View>
        ))}
      </View>
    </View>
  );
}

// ───────────────────────────── Transaction row ─────────────────────────────

const TxRow = memo(function TxRow(p: { initials: string; title: string; meta: string; amount: string; income: boolean; hide?: boolean }) {
  const style = p.income ? t.num16w5Gain : t.num16w5;
  return (
    <View style={s.txRow}>
      <View style={s.initials}><Text style={t.body14w6Muted}>{p.initials}</Text></View>
      <View style={s.txText}>
        <Text style={t.body16w5} numberOfLines={1}>{p.title}</Text>
        <Text style={t.body14Muted} numberOfLines={1}>{p.meta}</Text>
      </View>
      {p.hide ? <Amount value={p.amount} style={style} /> : <Text style={style}>{p.amount}</Text>}
    </View>
  );
});

// ───────────────────────────── Activity ─────────────────────────────

const renderItem = ({ item }: { item: Item }) => {
  switch (item.kind) {
    case 'summary':
      return (
        <View style={s.summaryItem}>
          <View style={s.summary}>
            <SummaryCell label="December" value="142 payments" style={t.num14w5} />
            <SummaryCell label="In" value="₹1,20,000" style={t.num14w5Gain} />
            <SummaryCell label="Out" value="₹78,450" style={t.num14w5} />
          </View>
        </View>
      );
    case 'header':
      return (
        <View style={s.groupHead}>
          <Text style={item.review ? t.body14w6Warn : t.body14w6}>{item.title}</Text>
          <Text style={t.num12Faint}>{item.total}</Text>
        </View>
      );
    default:
      return <CardRow item={item} />;
  }
};

// A card row: a full-width bg item (it covers the 16 insets and the rounded corners' outsides) holding the card slice.
const CardRow = memo(function CardRow({ item }: { item: Extract<Item, { kind: 'row' }> }) {
  const r = 16;
  const { tx } = item;
  return (
    <View style={s.cardItem}>
      <View
        style={[
          s.cardRow,
          { height: item.last ? HEIGHT.rowLast : HEIGHT.row },
          item.review && { borderColor: reviewBorder },
          item.first ? { borderTopWidth: 1, borderTopLeftRadius: r, borderTopRightRadius: r } : { borderTopWidth: 1 },
          item.last && { borderBottomWidth: 1, borderBottomLeftRadius: r, borderBottomRightRadius: r },
          { backgroundColor: item.review ? reviewFill : surface },
        ]}>
        <View style={s.initials}><Text style={t.body14w6Muted}>{tx.initials}</Text></View>
        <View style={s.txText}>
          <Text style={t.body16w5} numberOfLines={1}>{tx.merchant}</Text>
          <Text style={t.body14Muted} numberOfLines={1}>{tx.meta}</Text>
        </View>
        <Text style={tx.income ? t.num16w5Gain : t.num16w5}>{tx.amount}</Text>
      </View>
    </View>
  );
});

// Legend List (docs: legendapp.com/open-source/list/v3/performance): stable keys, one type per fixed height,
// exact sizes so nothing is measured, recycled containers. Rows hold no local state, so nothing resets on recycle.
const keyOf = (it: Item) => it.key;
const typeOf = (it: Item) => itemType(it);
const sizeOf = (_: Item, __: number, type: string | undefined) => HEIGHT[type as ItemType];
const ListFooter = () => <View style={s.listFooter} />;

function SummaryCell({ label, value, style }: { label: string; value: string; style: object }) {
  return (
    <View>
      <Text style={t.body12Muted}>{label}</Text>
      <Text style={[style, { marginTop: 2 }]}>{value}</Text>
    </View>
  );
}

function Activity() {
  useMark('activity_ready');
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  const [filter, setFilter] = useState(0);
  const [query, setQuery] = useState('');
  const items = useMemo(() => buildItems(filter, query), [filter, query]);
  const list = useRef<LegendListRef>(null);
  // First-render hint for the list's viewport: the window less the header above it and the tab bar below it.
  const listSize = useMemo(
    () => ({ width: win.width, height: win.height - insets.top - ACTIVITY_HEADER - (TAB_BAR + Math.max(8, insets.bottom)) }),
    [win.width, win.height, insets.top, insets.bottom],
  );
  // The list's top edge sits on a whole device pixel (the 16 gap above it moves by under one pixel). On a fractional
  // origin, Yoga's pixel rounding leaves 1 px seams between the list's absolutely positioned rows.
  const listTop = insets.top + ACTIVITY_HEADER;
  const filtersBottom = 16 + PixelRatio.roundToNearestPixel(listTop) - listTop;
  const update = useCallback((f: number, q: string) => {
    setFilter(f);
    setQuery(q);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, []);
  return (
    <View style={[s.fill, { paddingTop: insets.top }]}>
      <View style={[s.row, { paddingHorizontal: 16, paddingTop: 8, gap: 8 }]}>
        <Text style={[t.display32, s.fill]}>Activity</Text>
        <View style={[s.circle40, s.outlined]}><Icon name="settings" size={20} color={text} /></View>
        <View style={[s.circle40, s.outlined]}><Icon name="export" size={20} color={text} /></View>
        <View style={[s.circle40, { backgroundColor: text }]}><Icon name="plus" size={20} color={bg} /></View>
      </View>
      <View style={s.search}>
        <Icon name="search" size={20} color={faint} />
        <TextInput
          style={[t.body14, s.fill, { padding: 0 }]}
          placeholder="Search merchants, notes or amounts"
          placeholderTextColor={faint}
          value={query}
          onChangeText={q => update(filter, q)}
          autoCorrect={false}
        />
      </View>
      <View style={[s.row, { paddingHorizontal: 16, paddingTop: 12, paddingBottom: filtersBottom, gap: 8 }]}>
        {FILTERS.map((label, i) => (
          <Pressable key={label} onPress={() => update(i, query)} style={[s.chip, filter === i && s.chipOn]}>
            {i === 3 && filter !== i ? <View style={s.dot6} /> : null}
            <Text style={filter === i ? t.body12w5Bg : t.body12w5Muted}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <LegendList
        ref={list}
        style={s.activityList}
        data={items}
        dataKey={`${filter}|${query}`}
        keyExtractor={keyOf}
        getItemType={typeOf}
        getFixedItemSize={sizeOf}
        estimatedItemSize={HEIGHT.row}
        estimatedListSize={listSize}
        showImmediately
        recycleItems
        renderItem={renderItem}
        ListFooterComponent={ListFooter}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

// ───────────────────────────── Styles ─────────────────────────────

const f = (family: string, size: number, lh: number, color: string, extra: object = {}) =>
  ({ fontFamily: family, fontSize: size, lineHeight: lh, color, includeFontPadding: false, ...extra });
const t = StyleSheet.create({
  body12Muted: f('Geist-Regular', 12, 16, muted), body12Faint: f('Geist-Regular', 12, 16, faint),
  body12w5Muted: f('Geist-Medium', 12, 16, muted), body12w5Faint: f('Geist-Medium', 12, 16, faint),
  body12w5Brand: f('Geist-Medium', 12, 16, brand), body12w5Bg: f('Geist-Medium', 12, 16, bg),
  body12Warn: f('Geist-Regular', 12, 16, warnText), body13Bg: f('Geist-Regular', 13, 16, bg),
  body14: f('Geist-Regular', 14, 20, text), body14Muted: f('Geist-Regular', 14, 20, muted),
  body14Prompt: f('Geist-Regular', 14, 20, '#A8A59B'),
  body14w5: f('Geist-Medium', 14, 20, text), body14w5Brand: f('Geist-Medium', 14, 20, brand),
  body14w6: f('Geist-SemiBold', 14, 20, text), body14w6Muted: f('Geist-SemiBold', 14, 20, muted),
  body14w6Warn: f('Geist-SemiBold', 14, 20, warnText), body14w6Bg: f('Geist-SemiBold', 14, 20, bg),
  body16Muted: f('Geist-Regular', 16, 24, muted), body16w5: f('Geist-Medium', 16, 24, text),
  body16w5OnBrand: f('Geist-Medium', 16, 24, '#FFFFFF'), body16w6: f('Geist-SemiBold', 16, 24, text),
  body18w6: f('Geist-SemiBold', 18, 28, text, { letterSpacing: -0.18 }), body20w5: f('Geist-Medium', 20, 24, text, { letterSpacing: -0.4 }),
  body24w5: f('Geist-Medium', 24, 32, text, { letterSpacing: -0.48 }),
  num11Faint: f('GeistMono-Regular', 11, 16, faint, { letterSpacing: 0.66 }), num12Faint: f('GeistMono-Regular', 12, 16, faint),
  num12Date: f('GeistMono-Regular', 12, 16, faint, { letterSpacing: 0.72 }), num12w5Gain: f('GeistMono-Medium', 12, 16, gainText),
  num13Muted: f('GeistMono-Regular', 13, 16, muted), num13w6White: f('GeistMono-SemiBold', 13, 16, '#FFFFFF'),
  num14w5: f('GeistMono-Medium', 14, 20, text), num14w5Gain: f('GeistMono-Medium', 14, 20, gainText),
  num16: f('GeistMono-Regular', 16, 24, text), num16w5: f('GeistMono-Medium', 16, 24, text), num16w5Gain: f('GeistMono-Medium', 16, 24, gainText),
  num20Faint: f('GeistMono-Regular', 20, 24, faint), num24Faint: f('GeistMono-Regular', 24, 28, faint),
  num32w5: f('GeistMono-Medium', 32, 40, text, { letterSpacing: -0.96 }), num40w5: f('GeistMono-Medium', 40, 48, text, { letterSpacing: -1.2 }),
  display32: f('SourceSerif4Display-Regular', 32, 40, text, { letterSpacing: -0.5 }),
  display32Brand: f('SourceSerif4Display-It', 32, 40, brand, { letterSpacing: -0.5 }),
});

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: bg },
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  hidden: { display: 'none' },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stage: { position: 'absolute', left: 16, right: 16, borderRadius: 24, overflow: 'hidden', backgroundColor: sunken },
  heroChip: { position: 'absolute', left: 16, bottom: 16, height: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: surface, borderWidth: 1, borderColor: border, flexDirection: 'row', alignItems: 'center' },
  dot6: { width: 6, height: 6, borderRadius: 3, backgroundColor: brand, marginRight: 8 },
  actions: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', gap: 8 },
  create: { flex: 1.4, height: 56, borderRadius: 999, backgroundColor: brand, paddingLeft: 24, paddingRight: 8, flexDirection: 'row', alignItems: 'center' },
  knob: { width: 40, height: 40, borderRadius: 20, backgroundColor: surface, alignItems: 'center', justifyContent: 'center' },
  login: { flex: 1, height: 56, borderRadius: 999, borderWidth: 1, borderColor: border, alignItems: 'center', justifyContent: 'center' },
  tabBar: { flexDirection: 'row', paddingTop: 8, paddingHorizontal: 4, backgroundColor: surface, borderTopWidth: 1, borderTopColor: border },
  tab: { flex: 1, alignItems: 'center' },
  // The idle pill paints the tab bar's own colour, so selecting a tab only changes a colour: on Android, React Native
  // 0.89 drew the pill square when a background was added later to a rounded view that had none.
  tabPill: { width: 56, height: 32, borderRadius: 999, backgroundColor: surface, alignItems: 'center', justifyContent: 'center' },
  orbSlot: { width: 56, height: 24 },
  orbRing: { position: 'absolute', top: -24, width: 56, height: 56, borderRadius: 28, backgroundColor: surface, alignItems: 'center', justifyContent: 'center' },
  orb: { width: 48, height: 48, borderRadius: 24, backgroundColor: text, alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 16px rgba(14,13,11,0.18)' },
  circle44: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  circle40: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  outlined: { backgroundColor: surface, borderWidth: 1, borderColor: border },
  badge: { position: 'absolute', top: 6, right: 7, width: 12, height: 12, borderRadius: 6, backgroundColor: loss, borderWidth: 2, borderColor: surface },
  attention: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: attention },
  attnCount: { width: 28, height: 28, borderRadius: 14, backgroundColor: warn, alignItems: 'center', justifyContent: 'center' },
  panel: { padding: 20, borderRadius: 24, backgroundColor: surface, borderWidth: 1, borderColor: border },
  trend: { height: 24, paddingHorizontal: 8, borderRadius: 8, backgroundColor: gainWash, flexDirection: 'row', alignItems: 'center', gap: 4 },
  spark: { height: 48, marginTop: 12, marginHorizontal: -4, alignSelf: 'stretch' },
  sparkImage: { width: '100%', height: 48 },
  rule: { height: 1, backgroundColor: border },
  legendDot: { width: 8, height: 8, borderRadius: 2 },
  track: { height: 8, marginTop: 8, borderRadius: 4, backgroundColor: sunken, overflow: 'hidden' },
  trackFill: { width: '75%', height: 8, borderRadius: 4, backgroundColor: warn },
  insight: { width: 296, height: 176, padding: 16, borderRadius: 16, backgroundColor: surface, borderWidth: 1, borderColor: border },
  pageDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: border },
  pageDotOn: { width: 18, backgroundColor: text },
  list: { borderRadius: 16, borderWidth: 1, borderColor: border, overflow: 'hidden', backgroundColor: surface },
  companion: { padding: 16, borderRadius: 24, backgroundColor: text },
  cpeOrb: { width: 28, height: 28, borderRadius: 14, backgroundColor: brand, alignItems: 'center', justifyContent: 'center' },
  cpeBox: { marginTop: 12, height: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', justifyContent: 'center' },
  cpeAsk: { height: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center' },
  txRow: { height: 64, paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', backgroundColor: surface },
  initials: { width: 40, height: 40, borderRadius: 12, backgroundColor: sunken, alignItems: 'center', justifyContent: 'center' },
  txText: { flex: 1, marginHorizontal: 12 },
  // Bench sentinel: the list's own background is magenta; every item paints its full width opaquely.
  activityList: { flex: 1, backgroundColor: '#FF00FF' },
  listFooter: { height: 32, backgroundColor: bg },
  summaryItem: { height: 62, paddingHorizontal: 16, backgroundColor: bg },
  cardItem: { paddingHorizontal: 16, backgroundColor: bg },
  summary: { height: 62, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: sunken, flexDirection: 'row', justifyContent: 'space-between' },
  groupHead: { height: 52, backgroundColor: bg, paddingTop: 24, paddingHorizontal: 20, paddingBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  cardRow: { paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', borderLeftWidth: 1, borderRightWidth: 1, borderColor: border, overflow: 'hidden' },
  search: { marginHorizontal: 16, marginTop: 16, height: 48, paddingHorizontal: 16, borderRadius: 999, backgroundColor: surface, borderWidth: 1, borderColor: border, flexDirection: 'row', alignItems: 'center', gap: 12 },
  chip: { height: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: surface, borderWidth: 1, borderColor: border, flexDirection: 'row', alignItems: 'center' },
  chipOn: { backgroundColor: text, borderColor: text },
});

export { dayLabel };
