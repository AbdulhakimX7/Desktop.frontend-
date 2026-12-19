import { useState } from "react";
import { useApi } from "../api.js";
import { Empty, ErrorBox, Skeleton, Stat, fmt, money } from "../ui.jsx";

function Chart({ series }) {
  const max = Math.max(1, ...series.map((s) => Math.max(s.revenue, 0)));
  return (
    <div className="chart" role="img" aria-label="Kunlik savdo grafigi">
      {series.map((s) => (
        <div key={s.date} className="col" title={`${s.date}: savdo ${money(s.revenue)}, foyda ${money(s.profit)}`}>
          <div className="bars">
            <i className="rev" style={{ height: `${Math.max(2, (Math.max(s.revenue, 0) / max) * 100)}%` }} />
            <i className="prof" style={{ height: `${Math.max(2, (Math.max(s.profit, 0) / max) * 100)}%` }} />
          </div>
          <small>{s.date.slice(8)}</small>
        </div>
      ))}
    </div>
  );
}

function Rank({ title, items, empty }) {
  return (
    <div className="card">
      <h2>{title}</h2>
      {items.length === 0 ? <Empty>{empty}</Empty> : (
        <ol className="rank">
          {items.map((r, i) => (
            <li key={r.name + i}><span>{r.name}</span><b>{fmt(r.qty)} {r.unit}</b></li>
          ))}
        </ol>
      )}
    </div>
  );
}

export default function Reports() {
  const [days, setDays] = useState(7);
  const { data: r, error, loading } = useApi(`/reports/?days=${days}`);
  return (
    <>
      <ErrorBox>{error}</ErrorBox>
      <div className="seg">
        {[7, 30, 90].map((d) => (
          <button key={d} className={days === d ? "on" : ""} onClick={() => setDays(d)}>{d} kun</button>
        ))}
      </div>
      {loading || !r ? <Skeleton rows={6} /> : (
        <>
          <section className="stats">
            <Stat icon="wallet" label="Bugungi savdo" value={money(r.today.revenue)} />
            <Stat icon="trend" label="Bugungi foyda" value={money(r.today.profit)} tone="ok" />
            <Stat icon="chart" label={`${days} kunlik savdo`} value={money(r.period.revenue)} />
            <Stat icon="trend" label={`${days} kunlik foyda`} value={money(r.period.profit)} tone="ok" />
            <Stat icon="home" label="Ombor qiymati" value={money(r.stock.cost)} hint={`sotuv narxida ${money(r.stock.retail)}`} />
            <Stat icon="book" label="Mijozlar qarzi" value={money(r.debts.receivable)} tone="warn" />
            <Stat icon="users" label="Biz qarzmiz" value={money(r.debts.payable)} />
          </section>
          <div className="card">
            <h2>Kunlik savdo va foyda</h2>
            <div className="legend"><span><i className="rev" /> Savdo</span><span><i className="prof" /> Foyda</span></div>
            <Chart series={r.series} />
          </div>
          <section className="grid2">
            <Rank title="Eng ko'p sotilgan" items={r.top} empty="Bu davrda sotuv bo'lmagan" />
            <Rank title="Eng kam sotilgan" items={r.least} empty="Tovar yo'q" />
          </section>
        </>
      )}
    </>
  );
}
