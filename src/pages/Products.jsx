import { useMemo, useState } from "react";
import { api, useApi } from "../api.js";
import PartyPicker from "../PartyPicker.jsx";
import Scanner from "../Scanner.jsx";
import { Empty, ErrorBox, Icon, Modal, Skeleton, fmt, money, stockStatus, useToast } from "../ui.jsx";

const UNITS = ["dona", "kg", "litr", "metr", "quti", "paket"];

function ProductForm({ initial, categories, canSeeCost, onSaved, onClose }) {
  const toast = useToast();
  const [f, setF] = useState(
    initial || { name: "", category: "", barcode: "", unit: "dona", buy_price: "", sell_price: "", quantity: 0, min_quantity: 5 }
  );
  const [scan, setScan] = useState(false);
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    try {
      const body = { ...f, buy_price: f.buy_price || 0, sell_price: f.sell_price || 0 };
      if (initial) await api(`/products/${initial.id}/`, { method: "PUT", body });
      else await api("/products/", { method: "POST", body });
      toast("Saqlandi");
      onSaved();
    } catch (x) {
      setErr(x.message);
    }
  };
  return (
    <Modal title={initial ? "Tovarni tahrirlash" : "Yangi tovar"} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <ErrorBox>{err}</ErrorBox>
        <label className="field"><span>Nomi</span><input value={f.name} onChange={set("name")} required autoFocus /></label>
        <div className="row">
          <label className="field"><span>Kategoriya</span>
            <input list="cats" value={f.category} onChange={set("category")} placeholder="Masalan: Ichimliklar" />
            <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          </label>
          <label className="field"><span>O'lchov birligi</span>
            <select value={f.unit} onChange={set("unit")}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select>
          </label>
        </div>
        <div className="field"><span>Shtrix-kod</span>
          <div className="inline-form">
            <input value={f.barcode} onChange={set("barcode")} inputMode="numeric" placeholder="Ixtiyoriy" />
            <button type="button" className="btn ghost" onClick={() => setScan(true)}><Icon name="scan" /></button>
          </div>
        </div>
        <div className="row">
          {canSeeCost && <label className="field"><span>Kelish narxi</span><input type="number" min="0" value={f.buy_price} onChange={set("buy_price")} inputMode="decimal" /></label>}
          <label className="field"><span>Sotish narxi</span><input type="number" min="0" value={f.sell_price} onChange={set("sell_price")} required inputMode="decimal" /></label>
        </div>
        <div className="row">
          {!initial && <label className="field"><span>Boshlang'ich qoldiq</span><input type="number" min="0" step="any" value={f.quantity} onChange={set("quantity")} inputMode="decimal" /></label>}
          <label className="field"><span>Minimal qoldiq</span><input type="number" min="0" step="any" value={f.min_quantity} onChange={set("min_quantity")} inputMode="decimal" /></label>
        </div>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn primary">Saqlash</button>
        </div>
      </form>
      {scan && <Scanner onClose={() => setScan(false)} onDetect={(code) => { setF({ ...f, barcode: code }); setScan(false); }} />}
    </Modal>
  );
}

function StockInForm({ product, onSaved, onClose }) {
  const toast = useToast();
  const [f, setF] = useState({ amount: "", buy_price: product.buy_price, sell_price: product.sell_price, note: "", paid: "" });
  const [party, setParty] = useState("");
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const total = (Number(f.amount) || 0) * (Number(f.buy_price) || 0);
  const paid = f.paid === "" ? total : Math.min(Number(f.paid) || 0, total);
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api("/stock-in/", { method: "POST", body: { product: product.id, ...f, paid, party: party || null } });
      toast("Kirim qilindi");
      onSaved();
    } catch (x) {
      setErr(x.message);
    }
  };
  return (
    <Modal title={`Kirim: ${product.name}`} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <ErrorBox>{err}</ErrorBox>
        <p className="muted">Hozirgi qoldiq: <b>{fmt(product.quantity)} {product.unit}</b></p>
        <label className="field"><span>Miqdori ({product.unit})</span><input type="number" min="0.01" step="any" value={f.amount} onChange={set("amount")} required autoFocus inputMode="decimal" /></label>
        <div className="row">
          <label className="field"><span>Kelish narxi</span><input type="number" min="0" value={f.buy_price} onChange={set("buy_price")} required inputMode="decimal" /></label>
          <label className="field"><span>Sotish narxi</span><input type="number" min="0" value={f.sell_price} onChange={set("sell_price")} required inputMode="decimal" /></label>
        </div>
        <PartyPicker kind="supplier" value={party} onChange={setParty} />
        <label className="field"><span>To'langan summa (bo'sh = to'liq). Jami: {money(total)}</span>
          <input type="number" min="0" value={f.paid} onChange={set("paid")} placeholder={fmt(total)} inputMode="decimal" />
        </label>
        {total - paid > 0 && <div className="alert warn">Yetkazib beruvchiga qarz: <b>{money(total - paid)}</b></div>}
        <label className="field"><span>Izoh</span><input value={f.note} onChange={set("note")} /></label>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn success">Kirim qilish</button>
        </div>
      </form>
    </Modal>
  );
}

function AdjustForm({ product, onSaved, onClose }) {
  const toast = useToast();
  const [kind, setKind] = useState("writeoff");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api(`/products/${product.id}/adjust/`, { method: "POST", body: { kind, amount, note } });
      toast("Saqlandi");
      onSaved();
    } catch (x) {
      setErr(x.message);
    }
  };
  return (
    <Modal title={`Chiqim: ${product.name}`} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <ErrorBox>{err}</ErrorBox>
        <p className="muted">Hozirgi qoldiq: <b>{fmt(product.quantity)} {product.unit}</b>. Oddiy sotuv uchun «Sotuv» bo'limidan foydalaning.</p>
        <div className="seg">
          <button type="button" className={kind === "writeoff" ? "on" : ""} onClick={() => setKind("writeoff")}>Yaroqsizga chiqarish</button>
          <button type="button" className={kind === "return" ? "on" : ""} onClick={() => setKind("return")}>Mijozdan qaytarish</button>
        </div>
        <label className="field"><span>Miqdori ({product.unit})</span><input type="number" min="0.01" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus inputMode="decimal" /></label>
        <label className="field"><span>Izoh</span><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Sabab" /></label>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn danger">Saqlash</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Products({ user }) {
  const canEdit = user.role !== "seller";
  const isAdmin = user.role === "admin";
  const { data: products, error, loading, reload } = useApi("/products/");
  const toast = useToast();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [state, setState] = useState("");
  const [modal, setModal] = useState(null);

  const list = products || [];
  const categories = useMemo(() => [...new Set(list.map((p) => p.category).filter(Boolean))], [list]);
  const filtered = list.filter((p) => {
    const t = q.trim().toLowerCase();
    const s = stockStatus(p).cls;
    return (
      (!t || p.name.toLowerCase().includes(t) || (p.barcode || "").includes(t)) &&
      (!cat || p.category === cat) &&
      (!state || (state === "low" ? s !== "ok" : s === state))
    );
  });
  const done = () => { setModal(null); reload(); };
  const remove = async (p) => {
    if (!window.confirm(`«${p.name}» o'chirilsinmi?\n\nKirim yoki sotuv tarixi bo'lsa, tovar arxivga olinadi: ro'yxatdan yo'qoladi, lekin hisobotlar buzilmaydi.`)) return;
    try {
      const r = await api(`/products/${p.id}/`, { method: "DELETE" });
      if (r?.archived) toast("Tovar arxivga olindi, tarix saqlandi");
      reload();
    } catch (e) {
      toast(e.message, "bad");
    }
  };
  const exportCsv = () => {
    const head = ["Nomi", "Kategoriya", "Shtrix-kod", "Birlik", ...(isAdmin ? ["Kelish narxi"] : []), "Sotish narxi", "Qoldiq"];
    const rows = filtered.map((p) => [p.name, p.category, p.barcode, p.unit, ...(isAdmin ? [p.buy_price] : []), p.sell_price, p.quantity]);
    const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "tovarlar.csv";
    a.click();
  };

  return (
    <>
      <ErrorBox>{error}</ErrorBox>
      <div className="card">
        <div className="toolbar">
          <div className="search">
            <Icon name="search" />
            <input placeholder="Nomi yoki shtrix-kod…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">Barcha kategoriyalar</option>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select value={state} onChange={(e) => setState(e.target.value)}>
            <option value="">Barcha holat</option>
            <option value="low">Kam yoki tugagan</option>
            <option value="bad">Tugagan</option>
          </select>
          {canEdit && <button className="btn ghost" onClick={exportCsv}><Icon name="download" /> Excel</button>}
          {canEdit && <button className="btn primary" onClick={() => setModal({ type: "form" })}><Icon name="plus" /> Yangi tovar</button>}
        </div>
        {loading ? (
          <Skeleton />
        ) : filtered.length === 0 ? (
          <Empty>{list.length ? "Hech narsa topilmadi" : "Hali tovar yo'q."}</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nomi</th><th>Kategoriya</th>
                  {user.role !== "seller" && <th className="r">Kelish</th>}
                  <th className="r">Sotish</th><th className="r">Qoldiq</th><th>Holati</th>{canEdit && <th />}
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const s = stockStatus(p);
                  return (
                    <tr key={p.id}>
                      <td data-l="Nomi"><span><b>{p.name}</b>{p.barcode && <small className="code">{p.barcode}</small>}</span></td>
                      <td data-l="Kategoriya">{p.category || "—"}</td>
                      {user.role !== "seller" && <td data-l="Kelish" className="r">{money(p.buy_price)}</td>}
                      <td data-l="Sotish" className="r">{money(p.sell_price)}</td>
                      <td data-l="Qoldiq" className="r">
                        <div className="qty">
                          <span><b>{fmt(p.quantity)}</b> {p.unit}</span>
                          <i className={`meter ${s.cls}`}><b style={{ width: `${Math.min(100, (Number(p.quantity) / Math.max(1, Number(p.min_quantity) * 3)) * 100)}%` }} /></i>
                        </div>
                      </td>
                      <td data-l="Holati"><span className={`badge ${s.cls}`}>{s.text}</span></td>
                      {canEdit && (
                        <td className="acts">
                          <button className="btn small success" onClick={() => setModal({ type: "in", p })}>Kirim</button>
                          <button className="btn small danger" onClick={() => setModal({ type: "adjust", p })}>Chiqim</button>
                          <button className="btn small ghost" onClick={() => setModal({ type: "form", p })}>Tahrir</button>
                          {isAdmin && <button className="btn small ghost" onClick={() => remove(p)}>O'chirish</button>}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {modal?.type === "form" && <ProductForm initial={modal.p} categories={categories} canSeeCost={canEdit} onSaved={done} onClose={() => setModal(null)} />}
      {modal?.type === "in" && <StockInForm product={modal.p} onSaved={done} onClose={() => setModal(null)} />}
      {modal?.type === "adjust" && <AdjustForm product={modal.p} onSaved={done} onClose={() => setModal(null)} />}
    </>
  );
}
