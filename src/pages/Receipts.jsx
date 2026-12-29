import { useMemo, useState } from "react";
import { useApi } from "../api.js";
import { ReceiptModal } from "../Receipt.jsx";
import { Empty, ErrorBox, Icon, Skeleton, Stat, fmt, fmtDate, money } from "../ui.jsx";

const sameDay = (s) => new Date(s).toDateString() === new Date().toDateString();

export default function Receipts() {
  const { data, error, loading } = useApi("/receipts/");
  const [scope, setScope] = useState("today");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);

  const all = data || [];
  const today = useMemo(() => all.filter((r) => sameDay(r.created_at)), [all]);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase().replace(/^№/, "");
    return (scope === "today" ? today : all).filter(
      (r) => !t || String(r.number).includes(t) || r.party_name.toLowerCase().includes(t) || r.cashier.toLowerCase().includes(t),
    );
  }, [all, today, scope, q]);

  const todaySum = today.reduce((s, r) => s + Number(r.total), 0);
  const todayDebt = today.reduce((s, r) => s + Number(r.debt), 0);

  if (loading) return <Skeleton rows={6} />;
  return (
    <>
      <ErrorBox>{error}</ErrorBox>
      <div className="stats">
        <Stat icon="receipt" label="Bugungi cheklar" value={fmt(today.length)} hint="ta sotuv" />
        <Stat icon="wallet" label="Bugungi savdo" value={money(todaySum)} tone="ok" />
        {todayDebt > 0 && <Stat icon="book" label="Qarzga berilgan" value={money(todayDebt)} tone="warn" />}
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="seg" style={{ margin: 0 }}>
            <button className={scope === "today" ? "on" : ""} onClick={() => setScope("today")}>Bugun</button>
            <button className={scope === "all" ? "on" : ""} onClick={() => setScope("all")}>So'nggi 200 ta</button>
          </div>
          <div className="search">
            <Icon name="search" />
            <input placeholder="Chek raqami, mijoz yoki kassir…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>

        {list.length === 0 ? (
          <Empty>{all.length ? "Chek topilmadi" : "Hali sotuv bo'lmagan. Sotuvdan keyin cheklar shu yerda saqlanadi."}</Empty>
        ) : (
          <ul className="rc-list">
            {list.map((r) => (
              <li key={r.id}>
                <button onClick={() => setOpen(r)}>
                  <i className="rc-ic"><Icon name="receipt" size={22} /></i>
                  <span className="rc-info">
                    <b>Chek №{r.number}</b>
                    <small>
                      {fmtDate(r.created_at)}
                      {r.cashier ? ` · ${r.cashier}` : ""}
                      {r.party_name ? ` · ${r.party_name}` : ""}
                      {` · ${r.items.length} ta tovar`}
                    </small>
                  </span>
                  <span className="rc-amt">
                    <b>{money(r.total)}</b>
                    {Number(r.debt) > 0 && <span className="badge warn">Qarz {money(r.debt)}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {open && <ReceiptModal receipt={open} onClose={() => setOpen(null)} />}
    </>
  );
}
