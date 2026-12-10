import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BARS, chart, FILTERS, filtered, RANGES, SPEND, TRANSACTIONS, type Tx } from './data';

const paper = '#F1EFE7', raised = '#F8F7F1', sunken = '#E6E3D9';
const ink = '#0E0D0B', inkMuted = '#55524A', emerald = '#00724F', white = '#FFFFFF';

export function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <Shell />
    </SafeAreaProvider>
  );
}

function Shell() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState(0);
  const [visited, setVisited] = useState(false);
  const choose = (i: number) => {
    setTab(i);
    if (i === 1) setVisited(true);
  };
  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <View style={tab === 0 ? s.fill : s.hidden}>
        <Overview />
      </View>
      {visited ? (
        <View style={tab === 1 ? s.fill : s.hidden}>
          <Activity />
        </View>
      ) : null}
      <View style={[s.bar, { paddingBottom: insets.bottom }]}>
        {['Overview', 'Activity'].map((label, i) => (
          <Pressable key={label} style={s.tab} onPress={() => choose(i)}>
            <Text style={tab === i ? s.tabOn : s.tabOff}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const Segments = memo(function Segments(props: {
  labels: string[];
  selected: number;
  onSelect: (i: number) => void;
}) {
  return (
    <View style={s.row}>
      {props.labels.map((label, i) => (
        <Pressable
          key={label}
          style={[s.segment, { backgroundColor: i === props.selected ? emerald : sunken }]}
          onPress={() => props.onSelect(i)}>
          <Text style={{ fontSize: 14, color: i === props.selected ? white : ink }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
});

const TxRow = memo(function TxRow({ tx, inset }: { tx: Tx; inset: number }) {
  return (
    <View style={[s.tx, { paddingHorizontal: inset }]}>
      <View style={s.mark}>
        <Text style={s.markText}>{tx.mark}</Text>
      </View>
      <View style={s.fill}>
        <Text numberOfLines={1} style={s.merchant}>{tx.merchant}</Text>
        <Text numberOfLines={1} style={s.meta}>{tx.meta}</Text>
      </View>
      <Text style={tx.income ? s.amountIn : s.amountOut}>{tx.amount}</Text>
    </View>
  );
});

const Overview = memo(function Overview() {
  const [range, setRange] = useState(0);
  useEffect(() => {
    console.log('SALDOABENCH home_ready');
  }, []);
  return (
    <ScrollView contentContainerStyle={s.page}>
      <View>
        <Text style={s.muted14}>Good morning</Text>
        <Text style={s.title}>Saldoa</Text>
      </View>
      <View>
        <Text style={s.label}>NET WORTH</Text>
        <Text style={s.worth}>₹24,86,320</Text>
        <Text style={s.gain}>+₹42,180 this month</Text>
      </View>
      <Segments labels={RANGES} selected={range} onSelect={setRange} />
      <View style={s.chart}>
        {BARS.map(j => (
          <View key={j} style={{ flex: 1, height: chart(range, j), backgroundColor: j === 47 ? ink : emerald }} />
        ))}
      </View>
      <View style={s.tiles}>
        {[['Income', '₹1,84,000'], ['Spending', '₹96,420']].map(([label, value]) => (
          <View key={label} style={s.tile}>
            <Text style={s.tileLabel}>{label}</Text>
            <Text style={s.tileValue}>{value}</Text>
          </View>
        ))}
      </View>
      <View style={s.gap12}>
        <Text style={s.heading}>Where it went</Text>
        {SPEND.map(([name, amount, part]) => (
          <View key={name} style={s.gap6}>
            <View style={s.between}>
              <Text style={s.body}>{name}</Text>
              <Text style={s.body}>{amount}</Text>
            </View>
            <View style={s.track}>
              <View style={{ height: 6, width: part, backgroundColor: emerald }} />
            </View>
          </View>
        ))}
      </View>
      <View>
        <Text style={s.heading}>Recent</Text>
        {TRANSACTIONS.slice(0, 6).map(tx => (
          <TxRow key={tx.id} tx={tx} inset={0} />
        ))}
      </View>
    </ScrollView>
  );
});

const keyOf = (tx: Tx) => String(tx.id);
const renderRow = ({ item }: { item: Tx }) => <TxRow tx={item} inset={20} />;
const layoutOf = (_: unknown, index: number) => ({ length: 64, offset: 64 * index, index });

const Activity = memo(function Activity() {
  const [filter, setFilter] = useState(0);
  const rows = useMemo(() => filtered(filter), [filter]);
  const list = useRef<FlatList<Tx>>(null);
  useEffect(() => {
    console.log('SALDOABENCH activity_ready');
  }, []);
  const choose = useCallback((i: number) => {
    setFilter(i);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, []);
  return (
    <View style={s.fill}>
      <View style={s.header}>
        <Text style={s.title}>Activity</Text>
        <Text style={s.muted14}>{rows.length} transactions</Text>
        <View style={s.spacer} />
        <Segments labels={FILTERS} selected={filter} onSelect={choose} />
      </View>
      <FlatList ref={list} data={rows} keyExtractor={keyOf} renderItem={renderRow} getItemLayout={layoutOf} style={s.fill} />
    </View>
  );
});

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: paper },
  fill: { flex: 1 },
  hidden: { display: 'none' },
  bar: { flexDirection: 'row', backgroundColor: raised, borderTopWidth: 1, borderTopColor: sunken },
  tab: { flex: 1, height: 56, alignItems: 'center', justifyContent: 'center' },
  tabOn: { fontSize: 14, fontWeight: '600', color: emerald },
  tabOff: { fontSize: 14, color: inkMuted },
  row: { flexDirection: 'row' },
  segment: { flex: 1, height: 36, alignItems: 'center', justifyContent: 'center' },
  tx: { height: 64, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: sunken },
  mark: { width: 36, height: 36, marginRight: 12, backgroundColor: sunken, alignItems: 'center', justifyContent: 'center' },
  markText: { fontSize: 15, fontWeight: '600', color: ink },
  merchant: { fontSize: 15, fontWeight: '500', color: ink },
  meta: { fontSize: 12, color: inkMuted },
  amountIn: { fontSize: 15, fontWeight: '600', color: emerald },
  amountOut: { fontSize: 15, fontWeight: '600', color: ink },
  page: { padding: 20, gap: 24 },
  muted14: { fontSize: 14, color: inkMuted },
  title: { fontSize: 22, fontWeight: '600', color: ink },
  label: { fontSize: 11, color: inkMuted },
  worth: { fontSize: 40, fontWeight: '700', color: ink },
  gain: { fontSize: 14, color: emerald },
  chart: { height: 132, flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  tiles: { flexDirection: 'row', gap: 12 },
  tile: { flex: 1, backgroundColor: raised, padding: 16 },
  tileLabel: { fontSize: 13, color: inkMuted },
  tileValue: { fontSize: 20, fontWeight: '600', color: ink },
  gap12: { gap: 12 },
  gap6: { gap: 6 },
  heading: { fontSize: 16, fontWeight: '600', color: ink },
  body: { fontSize: 14, color: ink },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { height: 6, backgroundColor: sunken },
  header: { padding: 20 },
  spacer: { height: 16 },
});
