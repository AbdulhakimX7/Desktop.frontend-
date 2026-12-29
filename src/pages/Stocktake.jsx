import { useEffect, useMemo, useRef, useState } from "react";
import { api, useApi } from "../api.js";
import { PrintPortal } from "../Print.jsx";
import Scanner from "../Scanner.jsx";
import { Empty, ErrorBox, Icon, Modal, Skeleton, fmt, fmtDate, money, useToast } from "../ui.jsx";

const STATUS = { open: ["Davom etmoqda", "warn"], done: ["Yakunlangan", "ok"], cancelled: ["Bekor qilingan", "bad"] };
const plain = (v) => (v === null || v === undefined ? "" : String(Number(v)));
const signed = (d) => (Number(d) > 0 ? `+${fmt(d)}` : Number(d) < 0 ? `−${fmt(Math.abs(Number(d)))}` : "0");

function Ring({ value, total }) {
  const pct = total ? Math.min(value / total, 1) : 0;
  const r = 44, c = 2 * Math.PI * r;
  return (
    <div className="ring" role="img" aria-label={`${value} / ${total} sanaldi`}>
      <svg viewBox="0 0 100 100">
        <defs>
          <linearGradient id="ringg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffd34d" /><stop offset="1" stopColor="#ff9f1c" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r={r} className="ring-bg" />
        <circle cx="50" cy="50" r={r} className="ring-fg" strokeDasharray={`${c * pct} ${c}`} transform="rotate(-90 50 50)" />
      </svg>
      <div><b>{Math.round(pct * 100)}%</b><small>{value} / {total}</small></div>
    </div>
  );
}

// ---------- o'tgan inventarizatsiya: ko'rish va dalolatnomani chop etish ----------
function Detail({ id, onClose }) {
  const { data: st, error } = useApi(`/stocktakes/${id}/`);
  const [onlyDiff, setOnlyDiff] = useState(true);
  const lines = st?.lines || [];
  const counted = lines.filter((l) => l.counted !== null);
  const shown = onlyDiff ? counted.filter((l) => Number(l.diff) !== 0) : counted;

  return (
    <Modal title={`Inventarizatsiya №${id}`} onClose={onClose} wide>
      <ErrorBox>{error}</ErrorBox>
      {!st ? <Skeleton rows={5} /> : (
        <>
          <p className="muted small-note">
            {fmtDate(st.created_at)}{st.user_name ? ` · ${st.user_name}` : ""}{st.note ? ` · ${st.note}` : ""}
          </p>
          <div className="st-mini">
            <span><b>{st.counted}/{st.total}</b> sanaldi</span>
            <span className="bad"><b>{st.shortage}</b> kam</span>
            <span className="ok"><b>{st.surplus}</b> ortiq</span>
            {st.shortage_value !== null && Number(st.shortage_value) > 0 && <span className="bad">Zarar: <b>{money(st.shortage_value)}</b></span>}
          </div>
          <label className="check" style={{ margin: "12px 0" }}>
            <input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} /> Faqat farqi borlari
          </label>
          {shown.length === 0 ? <Empty>{counted.length ? "Farq topilmadi: hammasi to'g'ri chiqdi" : "Hech narsa sanalmagan"}</Empty> : (
            <ul className="cl-hist">
              {shown.map((l) => (
                <li key={l.id}>
                  <span><b>{l.product_name}</b><small>Tizimda {fmt(l.expected)} → sanaldi {fmt(l.counted)} {l.unit}</small></span>
                  <span className={`badge ${Number(l.diff) < 0 ? "bad" : Number(l.diff) > 0 ? "ok" : "soft"}`}>{signed(l.diff)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="actions wrap" style={{ marginTop: 16 }}>
            <button className="btn ghost" onClick={onClose}>Yopish</button>
            <button className="btn primary" onClick={() => window.print()}><Icon name="printer" size={18} /> Dalolatnomani chop etish</button>
          </div>
          <PrintPortal page="A4" margin="14mm"><Act st={st} /></PrintPortal>
        </>
      )}
    </Modal>
  );
}

function Act({ st }) {
  const rows = (st.lines || []).filter((l) => l.counted !== null);
  return (
    <div className="act">
      <h1>Inventarizatsiya dalolatnomasi №{st.id}</h1>
      <p>Sana: {fmtDate(st.created_at)}{st.finished_at ? ` — ${fmtDate(st.finished_at)}` : ""} · Holati: {STATUS[st.status][0]}{st.user_name ? ` · Mas'ul: ${st.user_name}` : ""}</p>
      {st.note && <p>Izoh: {st.note}</p>}
      <table>
        <thead><tr><th>№</th><th>Tovar</th><th>Tizimda</th><th>Sanaldi</th><th>Farq</th></tr></thead>
        <tbody>
          {rows.map((l, n) => (
            <tr key={l.id}><td>{n + 1}</td><td>{l.product_name}</td><td>{fmt(l.expected)} {l.unit}</td><td>{fmt(l.counted)} {l.unit}</td><td>{signed(l.diff)}</td></tr>
          ))}
        </tbody>
      </table>
      <p>Sanaldi: {st.counted} / {st.total} · Kam: {st.shortage} · Ortiq: {st.surplus}
        {st.shortage_value !== null && Number(st.shortage_value) > 0 ? ` · Zarar: ${money(st.shortage_value)}` : ""}</p>
      <div className="act-sign"><span>Mas'ul: ____________________</span><span>Imzo: ____________</span></div>
    </div>
  );
}

// ---------- sanash jarayoni ----------
function Counting({ id, onClosed }) {
  const toast = useToast();
  const { data: detail, error } = useApi(`/stocktakes/${id}/`);
  const [fresh, setFresh] = useState(null); // oxirgi saqlash javobi; keyingi yangilanishgacha eng yangisi
  useEffect(() => setFresh(null), [detail]);
  const st = fresh || detail;

  const [drafts, setDrafts] = useState({}); // hali saqlanmagan kiritishlar: avtomatik yangilanish ularni o'chirmaydi
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [scan, setScan] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputs = useRef({});
  const queue = useRef(Promise.resolve()); // saqlashlar ketma-ket ketadi: javoblar tartibi buzilmasin

  const lines = st?.lines || [];
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return lines.filter((l) => {
      if (t && !l.product_name.toLowerCase().includes(t) && !(l.barcode || "").includes(t)) return false;
      if (filter === "todo") return l.counted === null;
      if (filter === "diff") return l.counted !== null && Number(l.diff) !== 0;
      return true;
    });
  }, [lines, q, filter]);
  const LIMIT = 150;

  const dropDraft = (pid) => setDrafts((d) => {
    const { [pid]: _, ...rest } = d;
    return rest;
  });
  const send = (pid, body) => {
    queue.current = queue.current.then(async () => {
      try {
        setFresh(await api(`/stocktakes/${id}/count/`, { method: "POST", body: { product: pid, ...body } }));
        dropDraft(pid);
      } catch (e) {
        toast(e.message, "bad");
      }
    });
  };
  const save = (l) => {
    const raw = drafts[l.product];
    if (raw === undefined) return;
    const value = raw.trim().replace(",", ".");
    if (value === plain(l.counted)) return dropDraft(l.product);
    send(l.product, { counted: value });
  };
  const next = (pid) => {
    const i = rows.findIndex((l) => l.product === pid);
    const target = rows[i + 1];
    if (target) inputs.current[target.product]?.focus();
    else inputs.current[pid]?.blur();
  };
  const onScan = (code) => {
    setScan(false);
    const l = lines.find((x) => x.barcode && x.barcode === code);
    if (!l) return toast("Bunday shtrix-kodli tovar ro'yxatda yo'q", "bad");
    setQ("");
    setFilter("all");
    setTimeout(() => {
      const el = inputs.current[l.product];
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      el?.focus();
      el?.select();
    }, 60);
  };

  const run = async (action, okText) => {
    setBusy(true);
    try {
      await queue.current;
      await api(`/stocktakes/${id}/${action}/`, { method: "POST" });
      toast(okText);
      onClosed();
    } catch (e) {
      toast(e.message, "bad");
      setConfirm(false);
    } finally {
      setBusy(false);
    }
  };
  const cancel = () => {
    if (window.confirm("Inventarizatsiya bekor qilinsinmi?\n\nQoldiqlar o'zgarmaydi, sanalgan sonlar saqlanmaydi.")) run("cancel", "Inventarizatsiya bekor qilindi");
  };
  const finishNow = async () => {
    await queue.current; // kiritilgan oxirgi son ham hisobga olinsin
    setConfirm(true);
  };

  if (!st) return <>{error ? <ErrorBox>{error}</ErrorBox> : <Skeleton rows={6} />}</>;
  const left = st.total - st.counted;
  const pending = Object.keys(drafts).length;

  return (
    <>
      <ErrorBox>{error}</ErrorBox>
      <div className="card st-live">
        <Ring value={st.counted} total={st.total} />
        <div className="st-live-body">
          <h2>Inventarizatsiya №{st.id}</h2>
          <p className="muted small-note">{st.note || "Tovarni sanang va sonini yozing. Har bir son avtomatik saqlanadi."}</p>
          <div className="chips">
            <span className="chip bad">Kam: {st.shortage}</span>
            <span className="chip ok-chip">Ortiq: {st.surplus}</span>
            <span className="chip">Sanalmagan: {left}</span>
          </div>
        </div>
        <div className="st-live-acts">
          <button className="btn primary" onClick={finishNow} disabled={busy}><Icon name="check" size={18} /> Yakunlash</button>
          <button className="btn ghost" onClick={cancel} disabled={busy}>Bekor qilish</button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search">
            <Icon name="search" />
            <input placeholder="Tovar nomi yoki shtrix-kod…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <button className="btn ghost" onClick={() => setScan(true)}><Icon name="scan" /> Skaner</button>
        </div>
        <div className="seg wrap">
          <button className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>Hammasi · {st.total}</button>
          <button className={filter === "todo" ? "on" : ""} onClick={() => setFilter("todo")}>Sanalmagan · {left}</button>
          <button className={filter === "diff" ? "on" : ""} onClick={() => setFilter("diff")}>Farqi bor · {st.shortage + st.surplus}</button>
        </div>

        {rows.length === 0 ? (
          <Empty>{lines.length === 0 ? "Sanaladigan tovar yo'q" : filter === "todo" ? "Hammasi sanalgan" : "Tovar topilmadi"}</Empty>
        ) : (
          <ul className="cl">
            {rows.slice(0, LIMIT).map((l) => {
              const draft = drafts[l.product];
              const value = draft ?? plain(l.counted);
              const diff = l.counted === null ? null : Number(l.diff);
              const state = diff === null ? "todo" : diff < 0 ? "short" : diff > 0 ? "plus" : "same";
              return (
                <li key={l.product} className={`cl-row ${state}`}>
                  <div className="cl-info">
                    <b>{l.product_name}</b>
                    <small>Tizimda: {fmt(l.expected)} {l.unit}{l.barcode ? <span className="code">{l.barcode}</span> : null}</small>
                  </div>
                  <div className="cl-ctl">
                    <button className="cl-ok" title="Tizimdagi son to'g'ri" aria-label="Tizimdagi son to'g'ri" onClick={() => send(l.product, { match: true })}>
                      <Icon name="check" size={18} />
                    </button>
                    <input
                      ref={(el) => { inputs.current[l.product] = el; }}
                      type="text"
                      inputMode="decimal"
                      placeholder="Sanaldi"
                      value={value}
                      onChange={(e) => setDrafts((d) => ({ ...d, [l.product]: e.target.value }))}
                      onBlur={() => save(l)}
                      onFocus={(e) => e.target.select()}
                      onKeyDown={(e) => {
                        if (e.key !== "Enter") return;
                        e.preventDefault();
                        save(l);
                        next(l.product);
                      }}
                      aria-label={`${l.product_name}: sanalgan miqdor`}
                    />
                    <span className={`cl-diff ${state}`}>{diff === null ? "—" : diff === 0 ? "✓" : signed(diff)}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {rows.length > LIMIT && <p className="muted small-note" style={{ textAlign: "center", marginTop: 12 }}>Yana {rows.length - LIMIT} ta tovar bor. Qidiruv yoki filtrdan foydalaning.</p>}
      </div>

      {confirm && (
        <Modal title="Inventarizatsiyani yakunlash" onClose={() => !busy && setConfirm(false)}>
          <div className="st-mini">
            <span><b>{st.counted}/{st.total}</b> sanaldi</span>
            <span className="bad"><b>{st.shortage}</b> kam</span>
            <span className="ok"><b>{st.surplus}</b> ortiq</span>
          </div>
          {st.shortage_value !== null && Number(st.shortage_value) > 0 && (
            <div className="alert" style={{ marginTop: 12 }}>Kam chiqqan tovarlar tannarxi: <b>{money(st.shortage_value)}</b>. Bu summa zarar sifatida hisobotga tushadi.</div>
          )}
          <p className="muted" style={{ margin: "14px 0" }}>
            Sanalgan tovarlar qoldig'i haqiqiy songa to'g'rilanadi va tarixga yoziladi.
            {left > 0 && <> <b>{left} ta sanalmagan tovarga tegilmaydi.</b></>}
            {pending > 0 && <> <b>{pending} ta kiritilgan son hali saqlanmagan</b>: oynani yopib, avval ularni saqlang.</>}
          </p>
          <div className="actions wrap">
            <button className="btn ghost" onClick={() => setConfirm(false)} disabled={busy}>Orqaga</button>
            <button className="btn primary" disabled={busy || pending > 0} onClick={() => run("finish", "Inventarizatsiya yakunlandi, qoldiq to'g'rilandi")}>
              {busy ? "Saqlanmoqda…" : "Qoldiqni to'g'rilash"}
            </button>
          </div>
        </Modal>
      )}
      {scan && <Scanner onClose={() => setScan(false)} onDetect={onScan} />}
    </>
  );
}

// ---------- bosh sahifa: boshlash va tarix ----------
export default function Stocktake() {
  const toast = useToast();
  const { data: list, error, loading, reload } = useApi("/stocktakes/");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState(null);

  if (loading) return <Skeleton rows={5} />;
  const open = (list || []).find((s) => s.status === "open");
  if (open) return <Counting id={open.id} onClosed={reload} />;

  const start = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/stocktakes/", { method: "POST", body: { note } });
      setNote("");
      await reload();
    } catch (err) {
      toast(err.message, "bad");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ErrorBox>{error}</ErrorBox>
      <div className="card st-hero">
        <i className="st-hero-ic"><Icon name="clipboard" size={34} /></i>
        <div>
          <h2>Yangi inventarizatsiya</h2>
          <p>Ombordagi tovarlarni haqiqatda sanab, tizimdagi qoldiq bilan solishtiring. Yakunlaganda farq qoldiqqa avtomatik qo'llanadi va tarixda saqlanadi.</p>
          <p className="st-hint">Aniq natija uchun sanash paytida sotuvni to'xtatib turing.</p>
          <form className="st-start" onSubmit={start}>
            <input placeholder="Izoh (ixtiyoriy), masalan: Dekabr oyi" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
            <button className="btn tag" disabled={busy}>{busy ? "Boshlanmoqda…" : "Boshlash"}</button>
          </form>
        </div>
      </div>

      <div className="card">
        <h2 className="list-title">Tarix <span className="count">{(list || []).length}</span></h2>
        {!(list || []).length ? <Empty>Hali inventarizatsiya o'tkazilmagan</Empty> : (
          <ul className="rc-list" style={{ marginTop: 14 }}>
            {list.map((s) => {
              const [label, tone] = STATUS[s.status];
              return (
                <li key={s.id}>
                  <button onClick={() => setView(s.id)}>
                    <i className="rc-ic st"><Icon name="clipboard" size={22} /></i>
                    <span className="rc-info">
                      <b>Inventarizatsiya №{s.id}</b>
                      <small>{fmtDate(s.created_at)}{s.user_name ? ` · ${s.user_name}` : ""}{s.note ? ` · ${s.note}` : ""}</small>
                    </span>
                    <span className="rc-amt">
                      <span className={`badge ${tone}`}>{label}</span>
                      {s.status === "done" && (
                        <small>
                          {s.counted}/{s.total} sanaldi · kam {s.shortage} · ortiq {s.surplus}
                          {s.shortage_value !== null && Number(s.shortage_value) > 0 ? ` · zarar ${money(s.shortage_value)}` : ""}
                        </small>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {view && <Detail id={view} onClose={() => setView(null)} />}
    </>
  );
}
