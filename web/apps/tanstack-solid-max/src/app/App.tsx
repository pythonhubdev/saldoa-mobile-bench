// Saldoa benchmark app (SPEC2.md) in TanStack Start with Solid 2. Components run once; only the `{...()}` reads below ever
// run again. Everything else is static HTML that Solid's compiler puts into templates and clones.
import { createSignal, For, lazy, onSettled, Show } from 'solid-js'
import { mark } from './mark'

// Its own file, fetched as soon as Welcome works, so the first visit does not wait for the list's code.
const Activity = lazy(() => import('./Activity'))

export default function App() {
  const [signedIn, setSignedIn] = createSignal(false)
  return (
    <main class="app">
      <Show when={signedIn()} fallback={<Welcome onLogIn={() => setSignedIn(true)} />}>
        <Shell />
      </Show>
    </main>
  )
}

// ───────────────────────────── Welcome ─────────────────────────────

function Welcome(props: { onLogIn: () => void }) {
  onSettled(() => { mark('welcome_ready'); void Activity.preload() })
  return (
    <section style="position:relative;flex:1">
      <div class="row" style="position:absolute;top:calc(env(safe-area-inset-top, 0px) + 12px);left:24px;gap:12px">
        <div class="mark" style="font-size:32px">
          <span class="i" style="color:#00724F">&#xE00F;</span><span class="i" style="color:#7FBFA6">&#xE010;</span>
        </div>
        <p class="body24w5">Saldoa</p>
      </div>
      <div class="center" style="position:absolute;top:calc(env(safe-area-inset-top, 0px) + 68px);left:16px;right:16px;height:440px;border-radius:24px;overflow:hidden;background-color:#E6E3D9">
        <div class="mark" style="font-size:160px">
          <span class="i" style="color:#00724F">&#xE00F;</span><span class="i" style="color:#7FBFA6">&#xE010;</span>
        </div>
        <div class="row rise" style="animation-delay:500ms;position:absolute;left:16px;bottom:16px;height:32px;box-sizing:border-box;padding:0 12px;gap:8px;border-radius:999px;background-color:#F8F7F1;border:1px solid #D6D2C6">
          <div style="width:6px;height:6px;border-radius:3px;background-color:#00724F" />
          <p class="body12w5Muted">Bank · Card · Invest · Loan</p>
        </div>
      </div>
      <div style="position:absolute;top:calc(env(safe-area-inset-top, 0px) + 540px);left:24px;right:24px">
        <div class="rise">
          <p class="display32">Your money,</p>
          <p class="display32"><span class="display32Brand">one</span> clear picture.</p>
        </div>
        <p class="body16Muted wrap rise" style="animation-delay:100ms;margin-top:8px">Bank accounts, cards, investments and loans, together in one view.</p>
      </div>
      <div class="row rise" style="animation-delay:200ms;position:absolute;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom, 0px) + 32px);gap:8px">
        <div class="row" style="flex:1.4;height:56px;box-sizing:border-box;padding:0 8px 0 24px;border-radius:999px;background-color:#00724F">
          <p class="body16w5OnBrand" style="flex:1">Create account</p>
          <div class="center" style="width:40px;height:40px;border-radius:20px;background-color:#F8F7F1"><span class="i" style="font-size:16px;color:#00724F">&#xE008;</span></div>
        </div>
        <button type="button" class="center" onClick={() => props.onLogIn()} style="flex:1;height:56px;border-radius:999px;border:1px solid #D6D2C6">
          <span class="body16w5">Log in</span>
        </button>
      </div>
    </section>
  )
}

// ───────────────────────────── Shell ─────────────────────────────

function Shell() {
  const [tab, setTab] = createSignal(0)
  const [visited, setVisited] = createSignal(false)
  const openActivity = () => { setTab(1); setVisited(true) }
  return (
    <>
      <section class="screen" hidden={tab() !== 0}><Home /></section>
      <Show when={visited()}>
        <section class="screen" hidden={tab() !== 1}><Activity /></section>
      </Show>
      <nav class="tabs">
        <button type="button" class={tab() === 0 ? 'tab on' : 'tab'} onClick={() => setTab(0)}>
          <div class="pill center"><span class="i">&#xE00A;</span></div><p class="body12w5Faint">Home</p>
        </button>
        <button type="button" class={tab() === 1 ? 'tab on' : 'tab'} onClick={openActivity}>
          <div class="pill center"><span class="i">&#xE00B;</span></div><p class="body12w5Faint">Activity</p>
        </button>
        <div class="tab">
          <div style="position:relative;width:56px;height:24px">
            <div class="center" style="position:absolute;top:-24px;left:0;width:56px;height:56px;border-radius:28px;background-color:#F8F7F1">
              <div class="center" style="width:48px;height:48px;border-radius:24px;background-color:#0E0D0B;box-shadow:0 6px 16px rgba(14,13,11,0.18)"><span class="i" style="font-size:24px;color:#F1EFE7">&#xE00C;</span></div>
            </div>
          </div>
          <p class="body12w5Faint">Companion</p>
        </div>
        <button type="button" class="tab"><div class="pill center"><span class="i">&#xE00D;</span></div><p class="body12w5Faint">Wealth</p></button>
        <button type="button" class="tab"><div class="pill center"><span class="i">&#xE00E;</span></div><p class="body12w5Faint">Insights</p></button>
      </nav>
    </>
  )
}

// ───────────────────────────── Home ─────────────────────────────

// Changes only in a tap handler, so the prerender never touches it.
const [hidden, setHidden] = createSignal(false)

function Amount(props: { value: string; class: string }) {
  return <p class={props.class}>{hidden() ? props.value.replace(/\d/g, '•') : props.value}</p>
}

const SPARK = 'M0 40 L30 37 L60 38 L90 32 L120 33 L150 28 L180 30 L210 24 L240 25 L270 18 L300 16 L330 12 L358 8'

function Home() {
  onSettled(() => mark('home_ready'))
  return (
    <div style="flex:1;min-height:0;overflow-y:auto">
      <div style="padding-top:env(safe-area-inset-top, 0px);padding-bottom:32px">
        <header class="row" style="height:56px;padding:0 16px">
          <div class="mark" style="font-size:24px">
            <span class="i" style="color:#00724F">&#xE00F;</span><span class="i" style="color:#7FBFA6">&#xE010;</span>
          </div>
          <p class="body20w5" style="margin-left:8px;flex:1">Saldoa</p>
          <button type="button" class={hidden() ? 'eye center on' : 'eye center'} onClick={() => setHidden((v) => !v)}><span class="i">&#xE000;</span></button>
          <div class="center" style="width:40px;height:40px;position:relative;margin-left:4px">
            <span class="i" style="font-size:20px;color:#55524A">&#xE001;</span>
            <div style="position:absolute;top:6px;right:7px;width:8px;height:8px;border-radius:6px;background-color:#C5392B;border:2px solid #F8F7F1" />
          </div>
          <div class="center" style="width:40px;height:40px;border-radius:20px;background-color:#0E0D0B;margin-left:8px"><p class="body14w6Bg">AM</p></div>
        </header>
        <div style="padding:8px 16px 0">
          <p class="num12Date">WEDNESDAY · 9 DECEMBER</p>
          <p class="display32" style="margin-top:4px">Good evening, <span class="display32Brand">Aarav</span>.</p>
        </div>
        <div style="padding:24px 16px 0;display:flex;flex-direction:column;gap:16px">
          <div class="row" style="padding:12px 16px;border-radius:16px;background-color:#F6EBD3">
            <div class="center" style="width:28px;height:28px;border-radius:14px;background-color:#B5872A"><p class="num13w6White">3</p></div>
            <div style="flex:1;margin:0 12px;min-width:0">
              <p class="body14w6Warn">3 things need you</p>
              <p class="body12Warn ell">HDFC card due in 4 days · 1 bank sync late</p>
            </div>
            <span class="i" style="font-size:20px;color:#77580C">&#xE002;</span>
          </div>

          <div class="panel">
            <div class="between"><p class="body14Muted">Net worth</p><p class="num12Faint">Updated 6:02 pm</p></div>
            <div style="margin-top:6px;display:flex;align-items:baseline;gap:2px"><p class="num24Faint">₹</p><Amount value="18,42,300" class="num40w5" /></div>
            <div class="row" style="margin-top:6px;gap:8px">
              <div class="row" style="height:24px;padding:0 8px;gap:4px;border-radius:8px;background-color:#E2EFE0">
                <span class="i" style="font-size:12px;color:#26762F">&#xE007;</span>
                <p class="num12w5Gain">+₹62,140 · 3.5%</p>
              </div>
              <p class="body12Faint">since 1 Dec</p>
            </div>
            <svg viewBox="0 0 358 48" preserveAspectRatio="none" style="display:block;height:48px;width:calc(100% + 8px);margin-top:12px;margin-left:-4px">
              <defs>
                <linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="#2F8F3A" stop-opacity="0.16" />
                  <stop offset="1" stop-color="#2F8F3A" stop-opacity="0" />
                </linearGradient>
              </defs>
              <path d={`${SPARK} L358 48 L0 48 Z`} fill="url(#spark)" />
              <path d={SPARK} fill="none" stroke="#2F8F3A" stroke-width="2" stroke-linejoin="round" />
            </svg>
            <div class="rule" style="margin-top:16px" />
            <div style="display:flex;align-items:flex-end;margin-top:14px;gap:12px">
              <div style="flex:1"><p class="body12Muted" style="margin-bottom:2px">You own</p><Amount value="₹24,08,900" class="num16" /></div>
              <div style="flex:1"><p class="body12Muted" style="margin-bottom:2px">You owe</p><Amount value="₹5,66,600" class="num16" /></div>
              <div class="row"><p class="body14w5Brand">Wealth</p><span class="i" style="font-size:16px;color:#00724F">&#xE002;</span></div>
            </div>
          </div>

          <div class="panel">
            <div class="between"><p class="body14Muted">December so far</p><p class="num12Faint">22 days left</p></div>
            <p class="body12Muted" style="margin-top:10px">Left over</p>
            <div style="display:flex;align-items:baseline;gap:2px"><p class="num20Faint">₹</p><Amount value="41,550" class="num32w5" /></div>
            <div class="row" style="margin-top:14px;gap:12px">
              <div style="flex:1">
                <div class="row" style="gap:6px"><div style="width:8px;height:8px;border-radius:2px;background-color:#00724F" /><p class="body12Muted">Money in</p></div>
                <Amount value="₹1,20,000" class="num16" />
              </div>
              <div style="flex:1">
                <div class="row" style="gap:6px"><div style="width:8px;height:8px;border-radius:2px;background-color:#8D897D" /><p class="body12Muted">Money out</p></div>
                <Amount value="₹78,450" class="num16" />
              </div>
            </div>
            <div class="rule" style="margin-top:16px" />
            <div class="between" style="margin-top:16px"><p class="body14w5">Monthly budget</p><Amount value="₹78,450 of ₹1,05,000" class="num13Muted" /></div>
            <div style="height:8px;margin-top:8px;border-radius:4px;overflow:hidden;background-color:#E6E3D9"><div style="width:75%;height:8px;border-radius:4px;background-color:#B5872A" /></div>
            <p class="body12Muted" style="margin-top:6px">Spending a little fast for the 9th</p>
          </div>

          <div class="between" style="height:32px"><p class="body18w6">What stands out</p><p class="body14w5Brand">All insights</p></div>
          <div style="margin-top:-8px"><Insights /></div>

          <div class="between" style="height:32px"><p class="body18w6">Recent</p><p class="body14w5Brand">See all</p></div>
          <div style="margin-top:-8px;border-radius:16px;overflow:hidden;background-color:#F8F7F1;border:1px solid #D6D2C6">
            <div class="tx">
              <p class="avatar body14w6Muted">SW</p>
              <div class="txText"><p class="body16w5 ell">Swiggy</p><p class="body14Muted">Food and dining · 8:42 pm</p></div>
              <Amount value="−₹486" class="num16w5" />
            </div>
            <div class="rule" />
            <div class="tx">
              <p class="avatar body14w6Muted">AC</p>
              <div class="txText"><p class="body16w5 ell">Salary</p><p class="body14Muted">Acme Labs · 1 Dec</p></div>
              <Amount value="+₹1,20,000" class="num16w5Gain" />
            </div>
            <div class="rule" />
            <div class="tx">
              <p class="avatar body14w6Muted">BB</p>
              <div class="txText"><p class="body16w5 ell">BigBasket</p><p class="body14Muted">Groceries · 7 Dec</p></div>
              <Amount value="−₹2,318" class="num16w5" />
            </div>
          </div>

          <div style="padding:16px;border-radius:24px;background-color:#0E0D0B">
            <div class="row" style="gap:8px">
              <div class="center" style="width:28px;height:28px;border-radius:14px;background-color:#00724F"><span class="i" style="font-size:14px;color:#FFFFFF">&#xE009;</span></div>
              <p class="body14w6Bg">Ask Companion</p>
            </div>
            <div class="row" style="margin-top:12px;height:44px;box-sizing:border-box;padding-left:16px;border-radius:22px;background-color:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14)">
              <p class="body14Prompt">Ask anything about your money…</p>
            </div>
            <div class="row" style="margin-top:10px;gap:8px;overflow:hidden">
              <div class="row" style="height:32px;padding:0 12px;flex-shrink:0;border-radius:999px;background-color:rgba(255,255,255,0.1)"><p class="body13Bg">Why is eating out up this month?</p></div>
              <div class="row" style="height:32px;padding:0 12px;flex-shrink:0;border-radius:999px;background-color:rgba(255,255,255,0.1)"><p class="body13Bg">What's due this week?</p></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const INSIGHTS = [
  ['background-color:#C5392B', 'SPENDING', 'Eating out is up 32% this month', '₹14,820 so far against ₹11,230 by this date in November.', 'Ask Companion why'],
  ['background-color:#2F8F3A', 'SAVING', 'Best savings rate in 6 months', 'You kept 34.6% of income in November, up from a 26% average.', 'See the figures'],
  ['background-color:#8D897D', 'BILLS', '₹6,420 due this week', 'HDFC card, BESCOM and Airtel are due before Sunday.', "See what's due"],
]

function Insights() {
  const [page, setPage] = createSignal(0)
  return (
    <>
      <div class="pager" onScroll={(e) => setPage(Math.min(2, Math.max(0, Math.round(e.currentTarget.scrollLeft / 308))))}>
        <div style="display:flex;gap:12px;padding:0 16px">
          <For each={INSIGHTS}>
            {([dot, kind, title, body, link]) => (
              <article style="scroll-snap-align:start;width:296px;height:176px;flex-shrink:0;box-sizing:border-box;padding:16px;border-radius:16px;background-color:#F8F7F1;border:1px solid #D6D2C6;display:flex;flex-direction:column">
                <div class="row" style="gap:6px"><div class="dot" style={dot} /><p class="num11Faint">{kind}</p></div>
                <p class="body16w6" style="margin-top:8px">{title}</p>
                <p class="body14Muted wrap" style="margin-top:8px">{body}</p>
                <div class="row" style="margin-top:auto;gap:4px"><p class="body14w5Brand">{link}</p><span class="i" style="font-size:16px;color:#00724F">&#xE002;</span></div>
              </article>
            )}
          </For>
        </div>
      </div>
      <div class="center" style="gap:6px;margin-top:4px">
        <div class={page() === 0 ? 'dot on' : 'dot'} />
        <div class={page() === 1 ? 'dot on' : 'dot'} />
        <div class={page() === 2 ? 'dot on' : 'dot'} />
      </div>
    </>
  )
}
