import { useEffect, useState } from "react";
import { PrintPortal, usePref } from "./Print.jsx";
import { Icon, Modal, fmt, fmtDay, money } from "./ui.jsx";

const PAPERS = { "58": { label: "58 mm", page: "58mm auto" }, "80": { label: "80 mm", page: "80mm auto" }, A4: { label: "A4", page: "A4", margin: "14mm" } };

const clock = (s) => new Date(s).toTimeString().slice(0, 5);
const stamp = (s) => `${fmtDay(s)} ${clock(s)}`;

// Chek qog'ozi. Tannarx va foyda bu yerga umuman kelmaydi (backend chekka bermaydi).
export function ReceiptPaper({ r, paper = "80" }) {
  const debt = Number(r.debt) > 0;
  return (
    <div className={`rc w${paper}`}>
      <div className="rc-head">
        <b className="rc-shop">{r.shop}</b>
        <span>Chek №{r.number}</span>
        <span>{stamp(r.created_at)}</span>
      </div>
      <dl className="rc-meta">
        {r.cashier && <><dt>Kassir</dt><dd>{r.cashier}</dd></>}
        {r.party_name && <><dt>Mijoz</dt><dd>{r.party_name}</dd></>}
      </dl>
      <hr />
      <ul className="rc-items">
        {r.items.map((i, n) => (
          <li key={n}>
            <span className="rc-name">{i.name}</span>
            <span className="rc-line">
              <span>{fmt(i.amount)} {i.unit} × {fmt(i.price)}</span>
              <b>{fmt(i.sum)}</b>
            </span>
          </li>
        ))}
      </ul>
      <hr />
      <div className="rc-total"><span>JAMI</span><b>{money(r.total)}</b></div>
      <div className="rc-sum"><span>To'landi</span><span>{money(r.paid)}</span></div>
      {debt && <div className="rc-sum rc-debt"><span>Qarz</span><b>{money(r.debt)}</b></div>}
      <hr />
      <p className="rc-thanks">Xaridingiz uchun rahmat!</p>
      <div className="rc-bars" aria-hidden="true" />
      <small className="rc-no">№ {String(r.number).padStart(6, "0")}</small>
    </div>
  );
}

// Chekni ko'rsatish va chop etish oynasi. `auto` — sotuv tugagan zahoti (agar yoqilgan bo'lsa) chop etadi.
export function ReceiptModal({ receipt, onClose, auto = false }) {
  const [getPaper, setPaperPref] = usePref("sklad.paper", "80");
  const [getAuto, setAutoPref] = usePref("sklad.autoprint", "0");
  const [paper, setPaper] = useState(() => (PAPERS[getPaper()] ? getPaper() : "80"));
  const [autoPrint, setAutoPrint] = useState(() => getAuto() === "1");

  const pick = (p) => {
    setPaper(p);
    setPaperPref(p);
  };
  const toggleAuto = (on) => {
    setAutoPrint(on);
    setAutoPref(on ? "1" : "0");
  };
  const print = () => window.print();

  useEffect(() => {
    if (!auto || !autoPrint) return;
    const t = setTimeout(() => window.print(), 350);
    return () => clearTimeout(t);
    // faqat oyna ochilganda bir marta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cfg = PAPERS[paper];
  return (
    <Modal title={`Chek №${receipt.number}`} onClose={onClose}>
      <div className="rc-stage">
        <div className="rc-wrap"><ReceiptPaper r={receipt} paper={paper} /></div>
      </div>

      <div className="rc-tools">
        <div className="seg" role="group" aria-label="Qog'oz kengligi">
          {Object.entries(PAPERS).map(([k, p]) => (
            <button key={k} className={paper === k ? "on" : ""} onClick={() => pick(k)}>{p.label}</button>
          ))}
        </div>
        <label className="check">
          <input type="checkbox" checked={autoPrint} onChange={(e) => toggleAuto(e.target.checked)} />
          Sotuvdan so'ng avtomatik chop etish
        </label>
      </div>

      <div className="actions wrap">
        <button className="btn ghost" onClick={onClose}>Yopish</button>
        <button className="btn primary" onClick={print}><Icon name="printer" size={18} /> Chop etish</button>
      </div>

      <PrintPortal page={cfg.page} margin={cfg.margin}>
        <ReceiptPaper r={receipt} paper={paper} />
      </PrintPortal>
    </Modal>
  );
}
