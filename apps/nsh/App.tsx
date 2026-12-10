import { computed, effect, List, mount, Scroll, signal, Text, View, type ListRef } from "nsh";
import { BARS, chart, FILTERS, filtered, RANGES, SPEND, TRANSACTIONS, type Tx } from "./data";

const paper = "#F1EFE7", raised = "#F8F7F1", sunken = "#E6E3D9";
const ink = "#0E0D0B", inkMuted = "#55524A", emerald = "#00724F", white = "#FFFFFF";

/** Logs a marker once, after the elements made in this pass exist. */
const mark = (name: string) => {
  let done = false;
  effect(() => {
    if (done) return;
    done = true;
    console.log(`SALDOABENCH ${name}`);
  });
};

function App() {
  const tab = signal(0);
  const visited = signal(false);
  return (
    <View style={{ flex: 1, backgroundColor: paper, paddingTop: "env(safe-area-inset-top)" }}>
      <View style={{ flex: 1, display: tab() === 0 ? "flex" : "none", flexDirection: "column" }}>
        <Overview />
      </View>
      <If when={visited()}>
        <View style={{ flex: 1, display: tab() === 1 ? "flex" : "none", flexDirection: "column" }}>
          <Activity />
        </View>
      </If>
      <View style={{ flexDirection: "row", backgroundColor: raised, borderTopWidth: 1, borderColor: sunken, paddingBottom: "env(safe-area-inset-bottom)" }}>
        <Each of={["Overview", "Activity"]}>
          {(label, i) => (
            <View
              style={{ flex: 1, height: 56, alignItems: "center", justifyContent: "center" }}
              onPress={() => {
                tab.set(i());
                if (i() === 1) visited.set(true);
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: tab() === i() ? "600" : "400", color: tab() === i() ? emerald : inkMuted }}>{label()}</Text>
            </View>
          )}
        </Each>
      </View>
    </View>
  );
}

function Segments(props: { labels: string[]; selected: number; onSelect: (i: number) => void }) {
  return (
    <View style={{ flexDirection: "row" }}>
      <Each of={props.labels}>
        {(label, i) => (
          <View
            style={{ flex: 1, height: 36, alignItems: "center", justifyContent: "center", backgroundColor: props.selected === i() ? emerald : sunken }}
            onPress={() => props.onSelect(i())}
          >
            <Text style={{ fontSize: 14, color: props.selected === i() ? white : ink }}>{label()}</Text>
          </View>
        )}
      </Each>
    </View>
  );
}

function TxRow(props: { tx: Tx; inset: number }) {
  return (
    <View style={{ height: 64, flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderColor: sunken, paddingHorizontal: props.inset }}>
      <View style={{ width: 36, height: 36, marginRight: 12, backgroundColor: sunken, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: 15, fontWeight: "600", color: ink }}>{props.tx.mark}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: "500", color: ink }}>{props.tx.merchant}</Text>
        <Text numberOfLines={1} style={{ fontSize: 12, color: inkMuted }}>{props.tx.meta}</Text>
      </View>
      <Text style={{ fontSize: 15, fontWeight: "600", color: props.tx.income ? emerald : ink }}>{props.tx.amount}</Text>
    </View>
  );
}

function Overview() {
  const range = signal(0);
  mark("home_ready");
  return (
    <Scroll style={{ flex: 1 }}>
      <View style={{ padding: 20, gap: 24 }}>
        <View>
          <Text style={{ fontSize: 14, color: inkMuted }}>Good morning</Text>
          <Text style={{ fontSize: 22, fontWeight: "600", color: ink }}>Saldoa</Text>
        </View>
        <View>
          <Text style={{ fontSize: 11, color: inkMuted }}>NET WORTH</Text>
          <Text style={{ fontSize: 40, fontWeight: "700", color: ink }}>₹24,86,320</Text>
          <Text style={{ fontSize: 14, color: emerald }}>+₹42,180 this month</Text>
        </View>
        <Segments labels={RANGES} selected={range()} onSelect={range.set} />
        <View style={{ height: 132, flexDirection: "row", alignItems: "flex-end", gap: 2 }}>
          <Each of={BARS}>
            {(j) => <View style={{ flex: 1, height: chart(range(), j()), backgroundColor: j() === 47 ? ink : emerald }} />}
          </Each>
        </View>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Tile label="Income" value="₹1,84,000" />
          <Tile label="Spending" value="₹96,420" />
        </View>
        <View style={{ gap: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: "600", color: ink }}>Where it went</Text>
          <Each of={SPEND}>
            {(row) => (
              <View style={{ gap: 6 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ fontSize: 14, color: ink }}>{row()[0]}</Text>
                  <Text style={{ fontSize: 14, color: ink }}>{row()[1]}</Text>
                </View>
                <View style={{ height: 6, backgroundColor: sunken }}>
                  <View style={{ height: 6, width: row()[2], backgroundColor: emerald }} />
                </View>
              </View>
            )}
          </Each>
        </View>
        <View>
          <Text style={{ fontSize: 16, fontWeight: "600", color: ink }}>Recent</Text>
          <Each of={TRANSACTIONS.slice(0, 6)}>{(tx) => <TxRow tx={tx()} inset={0} />}</Each>
        </View>
      </View>
    </Scroll>
  );
}

function Tile(props: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, padding: 16, backgroundColor: raised }}>
      <Text style={{ fontSize: 13, color: inkMuted }}>{props.label}</Text>
      <Text style={{ fontSize: 20, fontWeight: "600", color: ink }}>{props.value}</Text>
    </View>
  );
}

function Activity() {
  const filter = signal(0);
  const rows = computed(() => filtered(filter()));
  let list: ListRef | undefined;
  mark("activity_ready");
  const choose = (i: number) => {
    filter.set(i);
    list?.scrollToOffset({ offset: 0, animated: false });
  };
  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 20 }}>
        <Text style={{ fontSize: 22, fontWeight: "600", color: ink }}>Activity</Text>
        <Text style={{ fontSize: 14, color: inkMuted }}>{rows().length} transactions</Text>
        <View style={{ height: 16 }} />
        <Segments labels={FILTERS} selected={filter()} onSelect={choose} />
      </View>
      <List ref={(node) => (list = node)} each={rows()} estimatedItemSize={64} style={{ flex: 1 }}>
        {(tx) => <TxRow tx={tx()} inset={20} />}
      </List>
    </View>
  );
}

mount(App);
