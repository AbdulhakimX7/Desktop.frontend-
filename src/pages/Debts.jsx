import { useState } from "react";
import { api, useApi } from "../api.js";
import TelegramLink from "../TelegramLink.jsx";
import PartyPicker from "../PartyPicker.jsx";
import { Empty, ErrorBox, Icon, Modal, Skeleton, Stat, fmtDate, fmtDay, money, useToast } from "../ui.jsx";

function PayForm({ debt, onSaved, onClose }) {
  const toast = useToast();
  const [amount, setAmount] = useState(String(Number(debt.remaining)));
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api(`/debts/${debt.id}/pay/`, { method: "POST", body: { amount, note } });
      toast("To'lov qabul qilindi");
      onSaved();
    } catch (x) {
      setErr(x.message);
    }
  };
  return (
    <Modal title={`To'lov: ${debt.party_name}`} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <ErrorBox>{err}</ErrorBox>
        <p className="muted">Qolgan qarz: <b>{money(debt.remaining)}</b></p>
        <label className="field"><span>Summa</span><input type="number" min="1" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus inputMode="decimal" /></label>
        <label className="field"><span>Izoh</span><input value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn success">Qabul qilish</button>
        </div>
      </form>
    </Modal>
  );
}

function NewDebt({ kind, onSaved, onClose }) {
  const toast = useToast();
  const [party, setParty] = useState("");
  const [f, setF] = useState({ amount: "", note: "", due_date: "" });
  const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api("/debts/", { method: "POST", body: { party, amount: f.amount, note: f.note, due_date: f.due_date || null } });
      toast("Qarz yozildi");
      onSaved();
    } catch (x) {
      setErr(x.message);
    }
  };
  return (
    <Modal title={kind === "customer" ? "Mijoz qarzini yozish" : "Yetkazib beruvchiga qarz"} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <ErrorBox>{err}</ErrorBox>
        <PartyPicker kind={kind} value={party} onChange={setParty} required />
        <label className="field"><span>Summa (so'm)</span><input type="number" min="1" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} required inputMode="decimal" /></label>
        <label className="field"><span>Qaytarish muddati</span><input type="date" value={f.due_date} onChange={(e) => setF({ ...f, due_date: e.target.value })} /></label>
        <label className="field"><span>Izoh</span><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn primary">Saqlash</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Debts() {
  const [kind, setKind] = useState("customer");
  const [onlyOpen, setOnlyOpen] = useState(true);
  const { data, error, loading, reload } = useApi(`/debts/?kind=${kind}${onlyOpen ? "&open=1" : ""}`);
  const toast = useToast();
  const [modal, setModal] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [onlyLate, setOnlyLate] = useState(false);
  const [busy, setBusy] = useState("");

  const all = data || [];
  const list = onlyLate ? all.filter((d) => d.overdue) : all;
  const lateCount = all.filter((d) => d.overdue).length;
  const total = list.reduce((s, d) => s + Number(d.remaining), 0);
  const done = () => { setModal(null); reload(); };
  const remove = async (d) => {
    if (!window.confirm("Qarz yozuvi o'chirilsinmi?")) return;
    try {
      await api(`/debts/${d.id}/`, { method: "DELETE" });
      reload();
    } catch (e) {
      toast(e.message, "bad");
    }
  };
  const remind = async (d) => {
    setBusy(`d${d.id}`);
    try {
      const r = await api(`/debts/${d.id}/remind/`, { method: "POST" });
      if (r.status === "sent") { toast("Eslatma Telegramga yuborildi"); reload(); }
      else if (r.status === "not_linked") setModal({ type: "link", party: { id: d.party, name: d.party_name, phone: d.party_phone } });
      else toast("Yuborib bo'lmadi. Bot ishlayotganini tekshiring", "bad");
    } catch (e) {
      toast(e.message, "bad");
    } finally {
      setBusy("");
    }
  };
  const remindAll = async () => {
    setBusy("all");
    try {
      const r = await api("/reminders/run/", { method: "POST" });
      const miss = r.not_linked?.length || 0;
      toast(`Yuborildi: ${r.sent}${r.skipped ? `, yaqinda yuborilgan: ${r.skipped}` : ""}${miss ? `, ulanmagan: ${miss}` : ""}`, r.no_bot || r.failed?.length ? "bad" : undefined);
      reload();
    } catch (e) {
      toast(e.message, "bad");
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <ErrorBox>{error}</ErrorBox>
      <div className="seg">
        <button className={kind === "customer" ? "on" : ""} onClick={() => setKind("customer")}>Mijozlar qarzi</button>
        <button className={kind === "supplier" ? "on" : ""} onClick={() => setKind("supplier")}>Biz qarzmiz</button>
      </div>
      <section className="stats">
        <Stat icon="wallet" label={kind === "customer" ? "Jami olinadigan" : "Jami to'lanadigan"} value={money(total)} tone={kind === "customer" ? "warn" : "bad"} />
        <Stat icon="book" label="Qarzlar soni" value={all.length} />
        {kind === "customer" && <Stat icon="alert" label="Muddati o'tgan" value={lateCount} tone={lateCount ? "bad" : undefined} />}
      </section>
      <div className="card">
        <div className="toolbar">
          <label className="check"><input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} /> Faqat ochiq qarzlar</label>
          {kind === "customer" && <label className="check"><input type="checkbox" checked={onlyLate} onChange={(e) => setOnlyLate(e.target.checked)} /> Muddati o'tganlar</label>}
          <span className="grow" />
          {kind === "customer" && lateCount > 0 && <button className="btn ghost" onClick={remindAll} disabled={busy === "all"}><Icon name="send" size={16} /> {busy === "all" ? "Yuborilmoqda…" : "Hammasiga eslatma"}</button>}
          <button className="btn primary" onClick={() => setModal({ type: "new" })}><Icon name="plus" /> Yangi qarz</button>
        </div>
        {loading ? <Skeleton /> : list.length === 0 ? <Empty>Qarz yo'q 🎉</Empty> : (
          <ul className="debts">
            {list.map((d) => {
              const pct = Math.min(100, (Number(d.paid) / Number(d.amount)) * 100);
              const late = d.overdue;
              return (
                <li key={d.id}>
                  <div className="debt-top">
                    <div>
                      <b>{d.party_name}</b>
                      <small>{d.note || "—"} · {fmtDay(d.created_at)}{d.due_date ? ` · muddat: ${fmtDay(d.due_date)}` : ""}</small>
                      {late && <span className="badge bad"><Icon name="alert" size={12} /> Muddati o'tgan</span>}
                      {kind === "customer" && d.last_reminded && <span className="badge soft">Eslatma: {fmtDay(d.last_reminded)}</span>}
                    </div>
                    <div className="debt-sum">
                      <strong>{money(d.remaining)}</strong>
                      <small>{money(d.paid)} / {money(d.amount)}</small>
                    </div>
                  </div>
                  <div className="bar"><i style={{ width: `${pct}%` }} /></div>
                  <div className="debt-acts">
                    {Number(d.remaining) > 0 && <button className="btn small success" onClick={() => setModal({ type: "pay", d })}>To'lov</button>}
                    {kind === "customer" && Number(d.remaining) > 0 && (
                      <button className="btn small ghost" onClick={() => remind(d)} disabled={busy === `d${d.id}`} title={d.party_telegram ? "Telegram ulangan" : "Telegram ulanmagan"}>
                        <Icon name="send" size={15} /> {busy === `d${d.id}` ? "…" : "Eslatma"}{!d.party_telegram && " ⚠"}
                      </button>
                    )}
                    {d.party_phone && <a className="btn small ghost" href={`tel:${d.party_phone}`}><Icon name="phone" size={16} /> {d.party_phone}</a>}
                    <button className="btn small ghost" onClick={() => setOpenId(openId === d.id ? null : d.id)}>Tarix ({d.payments.length})</button>
                    <button className="btn small ghost" onClick={() => remove(d)}>O'chirish</button>
                  </div>
                  {openId === d.id && (
                    <ul className="pay-hist">
                      {d.payments.length === 0 ? <li>To'lov hali yo'q</li> : d.payments.map((p) => (
                        <li key={p.id}><span>{fmtDate(p.created_at)}{p.note ? ` · ${p.note}` : ""}</span><b>{money(p.amount)}</b></li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {modal?.type === "pay" && <PayForm debt={modal.d} onSaved={done} onClose={() => setModal(null)} />}
      {modal?.type === "link" && <TelegramLink party={modal.party} onClose={() => setModal(null)} onDone={reload} />}
      {modal?.type === "new" && <NewDebt kind={kind} onSaved={done} onClose={() => setModal(null)} />}
    </>
  );
}
