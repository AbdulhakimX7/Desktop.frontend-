import { useEffect, useState } from "react";
import { useApi } from "../api.js";
import { Empty, ErrorBox, Icon, KIND_NAMES, Skeleton, Stat, fmt, fmtDate, money, stockStatus } from "../ui.jsx";

// Raqam 0 dan qiymatgacha silliq sanaladi
function CountUp({ value, format }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const to = Number(value) || 0;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setV(to); return; }
    let raf, t0;
    const step = (t) => {
      t0 = t0 ?? t;
      const k = Math.min(1, (t - t0) / 900);
      setV(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{format(Math.round(v))}</>;
}

// Hero ichidagi 7 kunlik mini grafik
function Spark({ series }) {
  const v = (series || []).map((x) => Math.max(0, Number(x.revenue) || 0));
  if (v.length < 2) return null;
  const max = Math.max(1, ...v), W = 220, H = 56;
  const pts = v.map((y, i) => [(i / (v.length - 1)) * W, H - 6 - (y / max) * (H - 14)]);
  const d = pts.map((q, i) => `${i ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Oxirgi 7 kunlik savdo">
      <path d={`${d} L${W} ${H} L0 ${H} Z`} className="spark-fill" />
      <path d={d} className="spark-line" />
      <circle cx={last[0]} cy={last[1]} r="4.5" className="spark-dot" />
    </svg>
  );
}

export function MoveList({ items, empty }) {
  if (!items?.length) return <Empty>{empty}</Empty>;
  return (
    <ul className="moves">
      {items.map((m) => {
        // inventarizatsiyada miqdor ishorali: + ortiq chiqdi, − kam chiqdi
        const plus = m.kind === "in" || m.kind === "return" || (m.kind === "stocktake" && Number(m.amount) > 0);
        return (
          <li key={m.id}>
            <span className={`dot ${plus ? "in" : "out"}`}>{plus ? "↓" : "↑"}</span>
            <div>
              <b>{m.product_name}</b>
              <small>
                {KIND_NAMES[m.kind]}{m.party_name ? ` · ${m.party_name}` : ""}{m.note ? ` · ${m.note}` : ""} · {fmtDate(m.created_at)}
              </small>
            </div>
            <em className={plus ? "in" : "out"}>{plus ? "+" : "−"}{fmt(Math.abs(Number(m.amount)))} {m.unit}</em>
          </li>
        );
      })}
    </ul>
  );
}

export default function Dashboard({ user, go }) {
  const isAdmin = user.role === "admin";
  const staff = user.role !== "seller";
  const { data: products, error, loading } = useApi("/products/");
  const { data: report } = useApi("/reports/?days=7", isAdmin);
  const { data: moves } = useApi("/movements/", staff);

  if (loading) return <Skeleton rows={6} />;
  const list = products || [];
  const out = list.filter((p) => Number(p.quantity) <= 0);
  const low = list.filter((p) => Number(p.quantity) > 0 && Number(p.quantity) <= Number(p.min_quantity));
  const okCount = list.length - out.length - low.length;
  const attention = [...out, ...low].slice(0, 8);
  const stockValue = list.reduce((s, p) => s + Number(p.quantity) * Number(p.buy_price || 0), 0);
  const share = (n) => `${list.length ? (n / list.length) * 100 : 0}%`;

  const hero = isAdmin && report
    ? { label: "Bugungi savdo", value: money(report.today.revenue), num: report.today.revenue, sub: `Foyda: ${money(report.today.profit)}` }
    : { label: "Tovar turlari", value: fmt(list.length), sub: staff ? `Ombor qiymati: ${money(stockValue)}` : "Qoldiqni «Tovarlar» bo'limidan ko'ring" };

  return (
    <>
      <ErrorBox>{error}</ErrorBox>
      <section className="top-row">
        <div className="tag-hero">
          <span>{hero.label}</span>
          <strong>{hero.num !== undefined ? <CountUp value={hero.num} format={(n) => money(n)} /> : hero.value}</strong>
          <small>{hero.sub}</small>
          {isAdmin && report && <Spark series={report.series} />}
        </div>
        <div className="card health">
          <h2>Ombor holati</h2>
          <div className="seg-bar" role="img" aria-label={`Yetarli ${okCount}, kam ${low.length}, tugagan ${out.length}`}>
            <i className="ok" style={{ width: share(okCount) }} />
            <i className="warn" style={{ width: share(low.length) }} />
            <i className="bad" style={{ width: share(out.length) }} />
          </div>
          <ul className="legend-list">
            <li><i className="ok" /> Yetarli <b>{okCount}</b></li>
            <li><i className="warn" /> Kam qolgan <b>{low.length}</b></li>
            <li><i className="bad" /> Tugagan <b>{out.length}</b></li>
          </ul>
        </div>
      </section>

      {(isAdmin && report?.debts?.overdue_count > 0) && (
        <button className="alert-card" onClick={() => go("debts")}>
          <Icon name="alert" size={22} />
          <span><b>Muddati o'tgan qarzlar: {report.debts.overdue_count} ta</b><small>Jami {money(report.debts.overdue)}. Mijozlarga Telegram orqali eslatma yuborish mumkin.</small></span>
          <span className="alert-go">Ochish →</span>
        </button>
      )}

      {(isAdmin && report) && (
        <section className="stats">
          <Stat icon="box" label="Tovar turlari" value={fmt(list.length)} />
          <Stat icon="home" label="Ombor qiymati" value={money(stockValue)} hint="kelish narxida" />
          <Stat icon="book" label="Mijozlar qarzi" value={money(report.debts.receivable)} tone="warn" />
          <Stat icon="users" label="Biz qarzmiz" value={money(report.debts.payable)} />
        </section>
      )}

      <section className="grid2">
        <div className="card">
          <h2>Diqqat talab qiladi</h2>
          {attention.length === 0 ? (
            <Empty>Hamma tovar yetarli.</Empty>
          ) : (
            <ul className="moves">
              {attention.map((p) => {
                const s = stockStatus(p);
                return (
                  <li key={p.id}>
                    <div><b>{p.name}</b><small>Qoldiq: {fmt(p.quantity)} {p.unit}</small></div>
                    <span className={`badge ${s.cls}`}>{s.text}</span>
                  </li>
                );
              })}
            </ul>
          )}
          {staff && attention.length > 0 && (
            <button className="btn ghost block" onClick={() => go("products")}>Tovarlarni ochish</button>
          )}
        </div>
        {staff ? (
          <div className="card">
            <h2>So'nggi harakatlar</h2>
            <MoveList items={(moves || []).slice(0, 8)} empty="Hali harakat yo'q" />
          </div>
        ) : (
          <div className="card center">
            <h2>Sotishni boshlang</h2>
            <p className="muted">Tovarni qidiring yoki shtrix-kodini o'qing.</p>
            <button className="btn primary" onClick={() => go("sale")}>Sotuvni ochish</button>
          </div>
        )}
      </section>
    </>
  );
}
