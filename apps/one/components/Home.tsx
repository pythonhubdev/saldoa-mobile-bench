import type { VirtualListHandle } from 'one'
import * as UI from 'one/ui'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BARS, chart, FILTERS, filtered, RANGES, SPEND, TRANSACTIONS, type Tx } from './data'

const paper = '#F1EFE7', raised = '#F8F7F1', sunken = '#E6E3D9'
const ink = '#0E0D0B', inkMuted = '#55524A', emerald = '#00724F', white = '#FFFFFF'

export default function Home() {
  const [tab, setTab] = useState(0)
  const [visited, setVisited] = useState(false)
  const choose = (i: number) => {
    setTab(i)
    if (i === 1) setVisited(true)
  }
  return (
    <main style={s.root}>
      <section style={tab === 0 ? s.screen : s.hidden}>
        <Overview />
      </section>
      {visited ? (
        <section style={tab === 1 ? s.screen : s.hidden}>
          <Activity />
        </section>
      ) : null}
      <nav style={s.bar}>
        {['Overview', 'Activity'].map((label, i) => (
          <button key={label} type="button" style={tab === i ? s.tabOn : s.tabOff} onClick={() => choose(i)}>
            {label}
          </button>
        ))}
      </nav>
    </main>
  )
}

const Segments = memo(function Segments(props: {
  labels: string[]
  selected: number
  onSelect: (i: number) => void
}) {
  return (
    <div style={s.row}>
      {props.labels.map((label, i) => (
        <button
          key={label}
          type="button"
          style={i === props.selected ? s.segmentOn : s.segmentOff}
          onClick={() => props.onSelect(i)}
        >
          {label}
        </button>
      ))}
    </div>
  )
})

const TxRow = memo(function TxRow({ tx, inset }: { tx: Tx; inset: number }) {
  return (
    <div style={inset ? s.txInset : s.tx}>
      <div style={s.mark}>{tx.mark}</div>
      <div style={s.names}>
        <div style={s.merchant}>{tx.merchant}</div>
        <div style={s.meta}>{tx.meta}</div>
      </div>
      <div style={tx.income ? s.amountIn : s.amountOut}>{tx.amount}</div>
    </div>
  )
})

const Overview = memo(function Overview() {
  const [range, setRange] = useState(0)
  useEffect(() => {
    console.log('SALDOABENCH home_ready')
  }, [])
  return (
    <UI.Scroll style={s.fill}>
      <div style={s.page}>
        <div>
          <div style={s.muted14}>Good morning</div>
          <div style={s.title}>Saldoa</div>
        </div>
        <div>
          <div style={s.label}>NET WORTH</div>
          <div style={s.worth}>₹24,86,320</div>
          <div style={s.gain}>+₹42,180 this month</div>
        </div>
        <Segments labels={RANGES} selected={range} onSelect={setRange} />
        <div style={s.chart}>
          {BARS.map((j) => (
            <div key={j} style={{ flex: 1, height: chart(range, j), backgroundColor: j === 47 ? ink : emerald }} />
          ))}
        </div>
        <div style={s.tiles}>
          {[['Income', '₹1,84,000'], ['Spending', '₹96,420']].map(([label, value]) => (
            <div key={label} style={s.tile}>
              <div style={s.tileLabel}>{label}</div>
              <div style={s.tileValue}>{value}</div>
            </div>
          ))}
        </div>
        <div style={s.gap12}>
          <div style={s.heading}>Where it went</div>
          {SPEND.map(([name, amount, part]) => (
            <div key={name} style={s.gap6}>
              <div style={s.between}>
                <div>{name}</div>
                <div>{amount}</div>
              </div>
              <div style={s.track}>
                <div style={{ height: 6, width: part, backgroundColor: emerald }} />
              </div>
            </div>
          ))}
        </div>
        <div>
          <div style={s.heading}>Recent</div>
          {TRANSACTIONS.slice(0, 6).map((tx) => (
            <TxRow key={tx.id} tx={tx} inset={0} />
          ))}
        </div>
      </div>
    </UI.Scroll>
  )
})

const keyOf = (tx: Tx) => String(tx.id)
const renderRow = (tx: Tx) => <TxRow tx={tx} inset={20} />

const Activity = memo(function Activity() {
  const [filter, setFilter] = useState(0)
  const rows = useMemo(() => filtered(filter), [filter])
  const list = useRef<VirtualListHandle>(null)
  useEffect(() => {
    console.log('SALDOABENCH activity_ready')
  }, [])
  const choose = useCallback((i: number) => {
    setFilter(i)
    list.current?.scrollTo({ y: 0, animated: false })
  }, [])
  return (
    <div style={s.screen}>
      <header style={s.header}>
        <div style={s.title}>Activity</div>
        <div style={s.muted14}>{rows.length} transactions</div>
        <div style={s.spacer} />
        <Segments labels={FILTERS} selected={filter} onSelect={choose} />
      </header>
      <UI.VirtualList
        ref={list}
        items={rows}
        itemKey={keyOf}
        renderItem={renderRow}
        estimatedRowHeight={64}
        style={s.fill}
      />
    </div>
  )
})

const plain = { display: 'flex', alignItems: 'center', justifyContent: 'center', border: 0, padding: 0, margin: 0, borderRadius: 0, fontFamily: 'inherit', fontSize: 14 } as const
const tx = {
  height: 64, boxSizing: 'border-box', display: 'flex', flexDirection: 'row', alignItems: 'center',
  borderBottomWidth: 1, borderBottomStyle: 'solid', borderBottomColor: sunken,
} as const
const amount = { fontSize: 15, fontWeight: 600 } as const
const tab = { ...plain, flex: 1, height: 56, backgroundColor: 'transparent' } as const
const segment = { ...plain, flex: 1, height: 36 } as const

const s = {
  root: {
    display: 'flex', flexDirection: 'column', height: '100vh', boxSizing: 'border-box', margin: 0,
    paddingTop: 'env(safe-area-inset-top, 0px)', backgroundColor: paper, color: ink, fontFamily: 'system-ui',
    colorScheme: 'light',
  },
  screen: { display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 },
  hidden: { display: 'none' },
  fill: { flex: 1, minHeight: 0 },
  bar: {
    display: 'flex', flexDirection: 'row', backgroundColor: raised, borderTopWidth: 1, borderTopStyle: 'solid',
    borderTopColor: sunken, paddingBottom: 'env(safe-area-inset-bottom, 0px)',
  },
  tabOn: { ...tab, fontWeight: 600, color: emerald },
  tabOff: { ...tab, fontWeight: 400, color: inkMuted },
  row: { display: 'flex', flexDirection: 'row' },
  segmentOn: { ...segment, backgroundColor: emerald, color: white },
  segmentOff: { ...segment, backgroundColor: sunken, color: ink },
  tx,
  txInset: { ...tx, paddingLeft: 20, paddingRight: 20 },
  mark: {
    width: 36, height: 36, marginRight: 12, backgroundColor: sunken, display: 'flex', alignItems: 'center',
    justifyContent: 'center', fontSize: 15, fontWeight: 600,
  },
  names: { flex: 1, minWidth: 0 },
  merchant: { fontSize: 15, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden' },
  meta: { fontSize: 12, color: inkMuted, whiteSpace: 'nowrap', overflow: 'hidden' },
  amountIn: { ...amount, color: emerald },
  amountOut: { ...amount, color: ink },
  page: { display: 'flex', flexDirection: 'column', padding: 20, gap: 24 },
  muted14: { fontSize: 14, color: inkMuted },
  title: { fontSize: 22, fontWeight: 600 },
  label: { fontSize: 11, color: inkMuted },
  worth: { fontSize: 40, fontWeight: 700 },
  gain: { fontSize: 14, color: emerald },
  chart: { height: 132, display: 'flex', flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  tiles: { display: 'flex', flexDirection: 'row', gap: 12 },
  tile: { flex: 1, backgroundColor: raised, padding: 16 },
  tileLabel: { fontSize: 13, color: inkMuted },
  tileValue: { fontSize: 20, fontWeight: 600 },
  gap12: { display: 'flex', flexDirection: 'column', gap: 12 },
  gap6: { display: 'flex', flexDirection: 'column', gap: 6 },
  heading: { fontSize: 16, fontWeight: 600 },
  between: { display: 'flex', flexDirection: 'row', justifyContent: 'space-between', fontSize: 14 },
  track: { height: 6, backgroundColor: sunken },
  header: { padding: 20 },
  spacer: { height: 16 },
} satisfies Record<string, One.CSSProperties>
