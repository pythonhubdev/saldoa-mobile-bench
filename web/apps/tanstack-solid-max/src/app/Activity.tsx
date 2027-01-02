// Activity: title, search, filters and the 10,000-row list.
import { createSignal, onSettled, Repeat, type Accessor } from 'solid-js'
import { FILTERS } from './data'
import { createActivityList, type HeaderItem, type Placed, type RowItem } from './list'
import { mark } from './mark'


const cardClass = (it: RowItem) => `card${it.last ? ' last' : ''}${it.first ? ' first' : ''}${it.review ? ' review' : ''}`

function Row(props: { at: Accessor<Placed<RowItem>> }) {
  const tx = () => props.at().item.tx
  return (
    <div class="slot inset" style={{ transform: `translateY(${props.at().y}px)` }}>
      <div class={cardClass(props.at().item)}>
        <p class="avatar body14w6Muted">{tx().initials}</p>
        <div class="txText"><p class="body16w5 ell">{tx().merchant}</p><p class="body14Muted">{tx().meta}</p></div>
        <p class={tx().income ? 'num16w5Gain' : 'num16w5'}>{tx().amount}</p>
      </div>
    </div>
  )
}

function Header(props: { at: Accessor<Placed<HeaderItem>> }) {
  return (
    <div class="slot header" style={{ transform: `translateY(${props.at().y}px)` }}>
      <p class={props.at().item.review ? 'body14w6Warn' : 'body14w6'}>{props.at().item.title}</p>
      <p class="num12Faint">{props.at().item.total}</p>
    </div>
  )
}

export default function Activity() {
  const [filter, setFilter] = createSignal(0)
  const [query, setQuery] = createSignal('')
  let scroller!: HTMLDivElement
  const list = createActivityList(() => scroller)
  onSettled(() => {
    const stop = list.mount()
    mark('activity_ready')
    return stop
  })
  const update = (f: number, q: string) => { setFilter(f); setQuery(q); list.filter(f, q) }
  return (
    <div class="screen" style="padding-top:env(safe-area-inset-top, 0px)">
      <header class="row" style="padding:8px 16px 0;gap:8px">
        <p class="display32" style="flex:1">Activity</p>
        <div class="center" style="width:40px;height:40px;border-radius:20px;background-color:#F8F7F1;border:1px solid #D6D2C6;box-sizing:border-box"><span class="i" style="font-size:20px;color:#0E0D0B">&#xE003;</span></div>
        <div class="center" style="width:40px;height:40px;border-radius:20px;background-color:#F8F7F1;border:1px solid #D6D2C6;box-sizing:border-box"><span class="i" style="font-size:20px;color:#0E0D0B">&#xE004;</span></div>
        <div class="center" style="width:40px;height:40px;border-radius:20px;background-color:#0E0D0B"><span class="i" style="font-size:20px;color:#F1EFE7">&#xE005;</span></div>
      </header>
      <div class="row" style="margin:16px 16px 0;height:48px;box-sizing:border-box;padding:0 16px;gap:12px;border-radius:999px;background-color:#F8F7F1;border:1px solid #D6D2C6">
        <span class="i" style="font-size:20px;color:#8D897D">&#xE006;</span>
        <input
          value={query()}
          placeholder="Search merchants, notes or amounts"
          onInput={(e) => update(filter(), e.currentTarget.value)}
          style="border:0;padding:0;margin:0;background-color:transparent;flex:1;min-width:0;outline:none;font-family:Geist;font-size:14px;color:#0E0D0B"
        />
      </div>
      <div class="row" style="padding:12px 16px 16px;gap:8px">
        <Repeat count={4}>
          {(i) => (
            <button type="button" class={filter() === i ? 'chip on' : 'chip'} onClick={() => update(i, query())}>
              {i === 3 ? <i /> : null}
              <span class="body12w5Muted">{FILTERS[i]}</span>
            </button>
          )}
        </Repeat>
      </div>
      <div ref={scroller} class="list">
        <div style={{ height: `${list.height()}px`, position: 'relative' }}>
          <div class="slot inset" hidden={!list.summary()}>
            <div class="summary">
              <div><p class="body12Muted" style="margin-bottom:2px">December</p><p class="num14w5">142 payments</p></div>
              <div><p class="body12Muted" style="margin-bottom:2px">In</p><p class="num14w5Gain">₹1,20,000</p></div>
              <div><p class="body12Muted" style="margin-bottom:2px">Out</p><p class="num14w5">₹78,450</p></div>
            </div>
          </div>
          <Repeat count={list.headers.size()}>{(i) => <Header at={list.headers.at(i)} />}</Repeat>
          <Repeat count={list.rows.size()}>{(i) => <Row at={list.rows.at(i)} />}</Repeat>
          <div class="footer" style={{ top: `${list.height() - 32}px` }} />
        </div>
      </div>
    </div>
  )
}
