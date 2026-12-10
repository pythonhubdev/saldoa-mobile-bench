import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  createListDataSource, List, ScrollView, ScrollViewContent, TapGestureRecognizer, Text, useSafeAreaInsets, View,
  type ListRenderers, type ViewRef,
} from 'nitro-ui-renderer'
import { BARS, chart, FILTERS, filtered, RANGES, SPEND, TRANSACTIONS, type Tx } from './data'

const paper = '#F1EFE7', raised = '#F8F7F1', sunken = '#E6E3D9'
const ink = '#0E0D0B', inkMuted = '#55524A', emerald = '#00724F', white = '#FFFFFF'

type Weight = 'regular' | 'medium' | 'semibold' | 'bold'

/** One-line label, drawn the way NitroUI's docs recommend for text that never wraps. */
function T(props: { size: number; color?: string; weight?: Weight; children: string }) {
  return (
    <Text fontSize={props.size} color={props.color ?? ink} fontWeight={props.weight ?? 'regular'} numberOfLines={1} iosRenderer="core-text">
      {props.children}
    </Text>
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

function Pane({ active, children }: { active: boolean; children: ReactNode }) {
  const ref = useRef<ViewRef>(null)
  useLayoutEffect(() => {
    ref.current?.setHidden(!active)
  }, [active])
  return (
    <View ref={ref} layout={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      {children}
    </View>
  )
}

function Tab({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <View layout={{ flex: 1, height: 56, alignItems: 'center', justifyContent: 'center' }} gestureRecognizers={useTap(onPress)}>
      <T size={14} color={on ? emerald : inkMuted} weight={on ? 'semibold' : 'regular'}>{label}</T>
    </View>
  )
}

export function App() {
  const insets = useSafeAreaInsets()
  const [tab, setTab] = useState(0)
  const [visited, setVisited] = useState(false)
  return (
    <View layout={{ flex: 1, paddingTop: insets.top }} style={{ background: paper }}>
      <View layout={{ flex: 1 }}>
        <Pane active={tab === 0}><Overview /></Pane>
        {visited ? <Pane active={tab === 1}><Activity /></Pane> : null}
      </View>
      <View style={{ background: sunken }} layout={{ height: 1 }} />
      <View layout={{ flexDirection: 'row', paddingBottom: insets.bottom }} style={{ background: raised }}>
        <Tab label="Overview" on={tab === 0} onPress={() => setTab(0)} />
        <Tab label="Activity" on={tab === 1} onPress={() => { setTab(1); setVisited(true) }} />
      </View>
    </View>
  )
}

function Segment({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <View
      layout={{ flex: 1, height: 36, alignItems: 'center', justifyContent: 'center' }}
      style={{ background: on ? emerald : sunken }}
      gestureRecognizers={useTap(onPress)}
    >
      <T size={14} color={on ? white : ink}>{label}</T>
    </View>
  )
}

const Segments = memo(function Segments(props: { labels: string[]; selected: number; onSelect: (i: number) => void }) {
  return (
    <View layout={{ flexDirection: 'row' }}>
      {props.labels.map((label, i) => (
        <Segment key={label} label={label} on={i === props.selected} onPress={() => props.onSelect(i)} />
      ))}
    </View>
  )
})

const TxRow = memo(function TxRow({ tx, inset }: { tx: Tx; inset: number }) {
  return (
    <View layout={{ height: 64 }}>
      <View layout={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: inset }}>
        <View layout={{ width: 36, height: 36, marginRight: 12, alignItems: 'center', justifyContent: 'center' }} style={{ background: sunken }}>
          <T size={15} weight="semibold">{tx.mark}</T>
        </View>
        <View layout={{ flex: 1 }}>
          <T size={15} weight="medium">{tx.merchant}</T>
          <T size={12} color={inkMuted}>{tx.meta}</T>
        </View>
        <T size={15} weight="semibold" color={tx.income ? emerald : ink}>{tx.amount}</T>
      </View>
      <View layout={{ height: 1 }} style={{ background: sunken }} />
    </View>
  )
})

const Overview = memo(function Overview() {
  const [range, setRange] = useState(0)
  useEffect(() => {
    console.log('SALDOABENCH home_ready')
  }, [])
  return (
    <ScrollView layout={{ flex: 1 }} contentInsetAdjustmentBehavior="never">
      <ScrollViewContent layout={{ padding: 20, gap: 24 }}>
        <View>
          <T size={14} color={inkMuted}>Good morning</T>
          <T size={22} weight="semibold">Saldoa</T>
        </View>
        <View>
          <T size={11} color={inkMuted}>NET WORTH</T>
          <T size={40} weight="bold">₹24,86,320</T>
          <T size={14} color={emerald}>+₹42,180 this month</T>
        </View>
        <Segments labels={RANGES} selected={range} onSelect={setRange} />
        <View layout={{ height: 132, flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
          {BARS.map((j) => (
            <View key={j} layout={{ flex: 1, height: chart(range, j) }} style={{ background: j === 47 ? ink : emerald }} />
          ))}
        </View>
        <View layout={{ flexDirection: 'row', gap: 12 }}>
          <Tile label="Income" value="₹1,84,000" />
          <Tile label="Spending" value="₹96,420" />
        </View>
        <View layout={{ gap: 12 }}>
          <T size={16} weight="semibold">Where it went</T>
          {SPEND.map(([name, amount, part]) => (
            <View key={name} layout={{ gap: 6 }}>
              <View layout={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T size={14}>{name}</T>
                <T size={14}>{amount}</T>
              </View>
              <View layout={{ height: 6 }} style={{ background: sunken }}>
                <View layout={{ height: 6, width: part }} style={{ background: emerald }} />
              </View>
            </View>
          ))}
        </View>
        <View>
          <T size={16} weight="semibold">Recent</T>
          {TRANSACTIONS.slice(0, 6).map((tx) => <TxRow key={tx.id} tx={tx} inset={0} />)}
        </View>
      </ScrollViewContent>
    </ScrollView>
  )
})

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <View layout={{ flex: 1, padding: 16 }} style={{ background: raised }}>
      <T size={13} color={inkMuted}>{label}</T>
      <T size={20} weight="semibold">{value}</T>
    </View>
  )
}

type Rows = { tx: Tx }
const renderers: ListRenderers<Rows> = { tx: ({ item }) => <TxRow tx={item.data} inset={20} /> }

function sourceOf(filter: number) {
  const source = createListDataSource<Rows>({ isContentEqualByType: { tx: (a, b) => a.data === b.data } })
  source.replaceData(filtered(filter).map((tx) => ({ type: 'tx' as const, key: String(tx.id), data: tx, height: 64 })))
  return source
}

const Activity = memo(function Activity() {
  const [filter, setFilter] = useState(0)
  // A new source per filter puts the list back at the top, as NitroUI documents.
  const source = useMemo(() => sourceOf(filter), [filter])
  useEffect(() => {
    console.log('SALDOABENCH activity_ready')
  }, [])
  const choose = useCallback((i: number) => setFilter(i), [])
  return (
    <View layout={{ flex: 1 }}>
      <View layout={{ padding: 20 }}>
        <T size={22} weight="semibold">Activity</T>
        <T size={14} color={inkMuted}>{`${source.itemCount} transactions`}</T>
        <View layout={{ height: 16 }} />
        <Segments labels={FILTERS} selected={filter} onSelect={choose} />
      </View>
      <List dataSource={source} renderers={renderers} estimatedItemSize={64} layout={{ flex: 1 }} />
    </View>
  )
})
