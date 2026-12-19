import { useState } from "react";
import TelegramLink from "../TelegramLink.jsx";
import { api, useApi } from "../api.js";
import { Avatar, Empty, ErrorBox, Icon, Modal, Skeleton, money, useToast } from "../ui.jsx";

function PartyForm({ initial, kind, onSaved, onClose }) {
  const toast = useToast();
  const [f, setF] = useState(initial || { name: "", phone: "", kind });
  const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try {
      if (initial) await api(`/parties/${initial.id}/`, { method: "PUT", body: f });
      else await api("/parties/", { method: "POST", body: f });
      toast("Saqlandi");
      onSaved();
    } catch (x) {
      setErr(x.message);
    }
  };
  return (
    <Modal title={initial ? "Tahrirlash" : kind === "customer" ? "Yangi mijoz" : "Yangi yetkazib beruvchi"} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <ErrorBox>{err}</ErrorBox>
        <label className="field"><span>Ismi / nomi</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required autoFocus /></label>
        <label className="field"><span>Telefon</span><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} inputMode="tel" /></label>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn primary">Saqlash</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Parties({ user }) {
  const isAdmin = user.role === "admin";
  const [kind, setKind] = useState("customer");
  const { data, error, loading, reload } = useApi(`/parties/?kind=${kind}`);
  const toast = useToast();
  const [modal, setModal] = useState(null);
  const done = () => { setModal(null); reload(); };
  const remove = async (p) => {
    if (!window.confirm(`«${p.name}» o'chirilsinmi?`)) return;
    try {
      await api(`/parties/${p.id}/`, { method: "DELETE" });
      reload();
    } catch (e) {
      toast(e.message, "bad");
    }
  };
  return (
    <>
      <ErrorBox>{error}</ErrorBox>
      <div className="seg">
        <button className={kind === "customer" ? "on" : ""} onClick={() => setKind("customer")}>Mijozlar</button>
        <button className={kind === "supplier" ? "on" : ""} onClick={() => setKind("supplier")}>Yetkazib beruvchilar</button>
      </div>
      <div className="card">
        <div className="toolbar">
          <h2 className="list-title">{kind === "customer" ? "Mijozlar" : "Yetkazib beruvchilar"} <span className="count">{data?.length ?? 0}</span></h2>
          <span className="grow" />
          <button className="btn primary" onClick={() => setModal({ initial: null })}><Icon name="plus" /> Yangi</button>
        </div>
        {loading ? <Skeleton /> : !data?.length ? <Empty>Hali yo'q</Empty> : (
          <ul className="people">
            {data.map((p) => (
              <li key={p.id}>
                <Avatar name={p.name} size={48} />
                <div className="who-info">
                  <b>{p.name}</b>
                  <small>{p.phone ? <a className="tel" href={`tel:${p.phone}`}><Icon name="phone" size={13} /> {p.phone}</a> : "Telefon yo'q"}</small>
                </div>
                {kind === "customer" && (p.telegram_linked
                  ? <span className="badge ok"><Icon name="send" size={12} /> Telegram ulangan</span>
                  : isAdmin && <button className="btn small ghost" onClick={() => setModal({ link: p })}><Icon name="send" size={14} /> Ulash</button>)}
                {isAdmin && Number(p.balance) > 0 && <span className="badge warn">{money(p.balance)}</span>}
                {isAdmin && (
                  <span className="row-acts">
                    <button className="btn small ghost" onClick={() => setModal({ initial: p })}>Tahrir</button>
                    <button className="btn small ghost" onClick={() => remove(p)}>O'chirish</button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {modal?.link && <TelegramLink party={modal.link} onClose={() => setModal(null)} onDone={reload} />}
      {modal && !modal.link && <PartyForm initial={modal.initial} kind={kind} onSaved={done} onClose={() => setModal(null)} />}
    </>
  );
}
