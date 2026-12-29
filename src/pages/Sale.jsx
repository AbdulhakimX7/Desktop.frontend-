import { useMemo, useState } from "react";
import { api, useApi } from "../api.js";
import PartyPicker from "../PartyPicker.jsx";
import { ReceiptModal } from "../Receipt.jsx";
import Scanner from "../Scanner.jsx";
import { Empty, ErrorBox, Icon, fmt, money, useToast } from "../ui.jsx";

export default function Sale() {
  const { data: products, error, reload } = useApi("/products/");
  const toast = useToast();
  const [q, setQ] = useState("");
  const [cart, setCart] = useState([]);
  const [party, setParty] = useState("");
  const [paid, setPaid] = useState("");
  const [scan, setScan] = useState(false);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const total = cart.reduce((s, i) => s + (Number(i.amount) || 0) * (Number(i.price) || 0), 0);
  const paidNum = paid === "" ? total : Math.min(Math.max(Number(paid) || 0, 0), total);
  const debt = total - paidNum;

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (products || [])
      .filter((p) => !t || p.name.toLowerCase().includes(t) || (p.barcode && p.barcode.includes(t)))
      .slice(0, 30);
  }, [products, q]);

  const add = (p) => {
    if (Number(p.quantity) <= 0) return toast(`«${p.name}» omborda yo'q`, "bad");
    setCart((c) => {
      const ex = c.find((i) => i.id === p.id);
      if (ex) return c.map((i) => (i.id === p.id ? { ...i, amount: Math.min(Number(i.amount) + 1, Number(p.quantity)) } : i));
      return [...c, { id: p.id, name: p.name, unit: p.unit, stock: Number(p.quantity), amount: 1, price: Number(p.sell_price) }];
    });
  };
  const byCode = (code) => {
    const p = (products || []).find((x) => x.barcode && x.barcode === code.trim());
    if (p) {
      add(p);
      setQ("");
    } else toast("Bunday shtrix-kodli tovar topilmadi", "bad");
  };
  const onEnter = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const exact = (products || []).find((x) => x.barcode && x.barcode === q.trim());
    if (exact) {
      add(exact);
      setQ("");
    } else if (results.length === 1) {
      add(results[0]);
      setQ("");
    }
  };
  const patch = (id, key, value) => setCart((c) => c.map((i) => (i.id === id ? { ...i, [key]: value } : i)));
  const step = (id, d) => setCart((c) => c.flatMap((i) => {
    if (i.id !== id) return [i];
    const a = Math.min(Number(i.amount) + d, i.stock);
    return a <= 0 ? [] : [{ ...i, amount: a }];
  }));

  const submit = async () => {
    if (!cart.length) return;
    if (debt > 0 && !party) return toast("Qarzga sotish uchun mijozni tanlang", "bad");
    setBusy(true);
    try {
      const res = await api("/sales/", {
        method: "POST",
        body: { items: cart.map((i) => ({ product: i.id, amount: i.amount, price: i.price })), party: party || null, paid: paidNum },
      });
      toast(`Sotuv saqlandi: ${money(res.total)}${Number(res.debt) > 0 ? ` (qarz ${money(res.debt)})` : ""}`);
      setCart([]);
      setPaid("");
      setParty("");
      setReceipt(res.receipt);
      reload();
    } catch (e) {
      toast(e.message, "bad");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ErrorBox>{error}</ErrorBox>
      <div className="pos">
        <div className="card">
          <div className="toolbar">
            <div className="search">
              <Icon name="search" />
              <input placeholder="Tovar nomi yoki shtrix-kod…" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onEnter} />
            </div>
            <button className="btn ghost" onClick={() => setScan(true)}><Icon name="scan" /> Skaner</button>
          </div>
          {results.length === 0 ? (
            <Empty>Tovar topilmadi</Empty>
          ) : (
            <ul className="tiles">
              {results.map((p) => {
                const q = Number(p.quantity), low = q > 0 && q <= Number(p.min_quantity);
                return (
                  <li key={p.id}>
                    <button className="tile" disabled={q <= 0} onClick={() => add(p)}>
                      <span className="tile-name">{p.name}</span>
                      <span className="tile-price">{money(p.sell_price)}</span>
                      <small className={q <= 0 ? "bad" : low ? "warn" : ""}>{q <= 0 ? "Tugagan" : `Qoldiq: ${fmt(q)} ${p.unit}`}</small>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="card cart" id="cart">
          <h2>Chek</h2>
          {cart.length === 0 ? (
            <Empty>Savat bo'sh. Tovarni bosib qo'shing.</Empty>
          ) : (
            <ul className="cart-list">
              {cart.map((i) => (
                <li key={i.id}>
                  <div className="cart-name"><b>{i.name}</b><button className="link" onClick={() => setCart((c) => c.filter((x) => x.id !== i.id))}>olib tashlash</button></div>
                  <div className="cart-row">
                    <div className="stepper">
                      <button onClick={() => step(i.id, -1)} aria-label="Kamaytirish">−</button>
                      <input type="number" step="any" min="0" max={i.stock} value={i.amount} onChange={(e) => patch(i.id, "amount", e.target.value)} />
                      <button onClick={() => step(i.id, 1)} aria-label="Ko'paytirish">+</button>
                    </div>
                    <input className="price" type="number" min="0" value={i.price} onChange={(e) => patch(i.id, "price", e.target.value)} aria-label="Narxi" />
                    <b className="sum">{money((Number(i.amount) || 0) * (Number(i.price) || 0))}</b>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="total"><span>Jami</span><strong>{money(total)}</strong></div>
          {cart.length > 0 && (
            <div className="form">
              <label className="field"><span>To'langan summa (bo'sh = to'liq)</span>
                <input type="number" min="0" value={paid} onChange={(e) => setPaid(e.target.value)} placeholder={fmt(total)} inputMode="decimal" />
              </label>
              {debt > 0 && <div className="alert warn">Qarz: <b>{money(debt)}</b>. Mijozni tanlang.</div>}
              <PartyPicker kind="customer" value={party} onChange={setParty} required={debt > 0} />
              <button className="btn primary block lg" disabled={busy} onClick={submit}>
                {busy ? "Saqlanmoqda…" : `Sotish · ${money(total)}`}
              </button>
            </div>
          )}
          <div className="zig" aria-hidden="true" />
        </div>
      </div>
      {cart.length > 0 && (
        <a className="fab" href="#cart">Savat: {cart.length} ta · {money(total)}</a>
      )}
      {receipt && <ReceiptModal receipt={receipt} auto onClose={() => setReceipt(null)} />}
      {scan && (
        <Scanner onClose={() => setScan(false)} onDetect={(code) => { setScan(false); byCode(code); }} />
      )}
    </>
  );
}
