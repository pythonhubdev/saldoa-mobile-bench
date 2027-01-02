// TanStack Virtual for Solid 2. @tanstack/solid-virtual only supports Solid 1, so this drives TanStack's own
// framework-free core (@tanstack/virtual-core) and hands the result to Solid as signals.
//
// Rows are recycled: each kind of item (row, header) has a small pool of mounted slots, and the n-th row always uses slot
// n % pool size. Scrolling by one row changes one slot's signal, so Solid updates that row's few texts in place; nothing
// is created, removed or compared.
import { elementScroll, observeElementOffset, observeElementRect, Virtualizer } from '@tanstack/virtual-core'
import { createSignal, type Accessor } from 'solid-js'
import { buildItems, itemHeight, type Item } from './data'

export type RowItem = Extract<Item, { kind: 'row' }>
export type HeaderItem = Extract<Item, { kind: 'header' }>
export type Placed<T> = { item: T; y: number }

const OVERSCAN = 10 // 4 left 19 blank fling frames, 10 left 4, 16 no fewer
const PARKED = -9999 // above the list, where nothing can scroll to it
const samePlace = (a: Placed<unknown>, b: Placed<unknown>) => a.item === b.item && a.y === b.y

function createPool<T>() {
  const slots: { at: Accessor<Placed<T>>; put: (p: Placed<T>) => void }[] = []
  const [size, setSize] = createSignal(0)
  return {
    size,
    at: (i: number) => slots[i].at,
    /** Shows `placed`, whose first entry is the `first`-th item of this kind. `fresh`: the list itself changed. */
    show(placed: Placed<T>[], first: number, fresh: boolean) {
      if (placed.length > slots.length) {
        while (slots.length < placed.length + 2) {
          const [at, set] = createSignal<Placed<T>>({ item: placed[0].item, y: PARKED }, { equals: samePlace })
          slots.push({ at, put: (p) => set(() => p) })
        }
        setSize(slots.length)
      }
      const n = slots.length
      for (let i = 0; i < placed.length; i++) slots[(first + i) % n].put(placed[i])
      // After a scroll, an unused slot still shows the right item at the right place. After a filter it does not.
      if (fresh) for (let i = placed.length; i < n; i++) { const s = slots[(first + i) % n]; s.put({ item: s.at().item, y: PARKED }) }
    },
  }
}

export function createActivityList(element: () => HTMLElement) {
  const rows = createPool<RowItem>(), headers = createPool<HeaderItem>()
  let items: Item[], ordinal: Int32Array
  const [height, setHeight] = createSignal(0)
  const [summary, setSummary] = createSignal(true)

  const show = (fresh: boolean) => {
    const r: Placed<RowItem>[] = [], h: Placed<HeaderItem>[] = []
    let firstRow = 0, firstHeader = 0
    for (const v of virtual.getVirtualItems()) {
      const item = items[v.index]
      if (item.kind === 'row') { if (!r.length) firstRow = ordinal[v.index]; r.push({ item, y: v.start }) }
      else if (item.kind === 'header') { if (!h.length) firstHeader = ordinal[v.index]; h.push({ item, y: v.start }) }
    }
    rows.show(r, firstRow, fresh)
    headers.show(h, firstHeader, fresh)
  }
  const options = () => ({
    count: items.length,
    getScrollElement: element,
    estimateSize: (i: number) => itemHeight(items[i]),
    getItemKey: (i: number) => items[i].key,
    overscan: OVERSCAN,
    paddingEnd: 32,
    observeElementRect,
    observeElementOffset,
    scrollToFn: elementScroll,
    onChange: () => show(false),
  })
  const load = (filter: number, query: string) => {
    items = buildItems(filter, query)
    ordinal = new Int32Array(items.length)
    let r = 0, h = 0
    for (let i = 0; i < items.length; i++) ordinal[i] = items[i].kind === 'row' ? r++ : items[i].kind === 'header' ? h++ : 0
  }
  load(0, '')
  const virtual = new Virtualizer<HTMLElement, Element>(options())

  return {
    rows, headers, height, summary,
    /** Call once the scroll element is in the page; returns the cleanup. */
    mount() {
      const stop = virtual._didMount()
      virtual._willUpdate()
      setHeight(virtual.getTotalSize())
      show(true)
      return stop
    },
    filter(filter: number, query: string) {
      load(filter, query)
      element().scrollTop = 0
      virtual.scrollOffset = 0
      virtual.setOptions(options())
      setSummary(items[0]?.kind === 'summary')
      setHeight(virtual.getTotalSize())
      show(true)
    },
  }
}
