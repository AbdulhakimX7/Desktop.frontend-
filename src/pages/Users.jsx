import { useState } from "react";
import { api, useApi } from "../api.js";
import { Avatar, Empty, ErrorBox, Icon, Modal, ROLE_NAMES, Skeleton, useToast } from "../ui.jsx";

function UserForm({ initial, onSaved, onClose }) {
  const toast = useToast();
  const [f, setF] = useState(initial ? { ...initial, password: "" } : { username: "", full_name: "", role: "seller", password: "" });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    const body = { username: f.username, full_name: f.full_name, role: f.role };
    if (f.password) body.password = f.password;
    try {
      if (initial) await api(`/users/${initial.id}/`, { method: "PATCH", body });
      else await api("/users/", { method: "POST", body });
      toast("Saqlandi");
      onSaved();
    } catch (x) {
      setErr(x.message);
    }
  };
  return (
    <Modal title={initial ? "Xodimni tahrirlash" : "Yangi xodim"} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <ErrorBox>{err}</ErrorBox>
        <label className="field"><span>Ismi</span><input value={f.full_name} onChange={set("full_name")} /></label>
        <label className="field"><span>Login</span><input value={f.username} onChange={set("username")} required autoCapitalize="none" /></label>
        <label className="field"><span>{initial ? "Yangi parol (o'zgartirmasangiz bo'sh qoldiring)" : "Parol (kamida 6 belgi)"}</span>
          <input type="password" value={f.password} onChange={set("password")} required={!initial} minLength={6} autoComplete="new-password" />
        </label>
        <label className="field"><span>Roli</span>
          <select value={f.role} onChange={set("role")}>
            {Object.entries(ROLE_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <p className="muted small">Admin: hammasini va foydani ko'radi. Omborchi: kirim-chiqim qiladi. Sotuvchi: sotadi va qoldiqni ko'radi.</p>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn primary">Saqlash</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Users({ user }) {
  const { data, error, loading, reload } = useApi("/users/");
  const toast = useToast();
  const [modal, setModal] = useState(null);
  const done = () => { setModal(null); reload(); };
  const approve = async (u, role) => {
    try {
      await api(`/users/${u.id}/`, { method: "PATCH", body: { role, approved: true } });
      toast(`${u.full_name || u.username} tasdiqlandi`);
      reload();
    } catch (e) {
      toast(e.message, "bad");
    }
  };
  const pending = (data || []).filter((u) => !u.approved);
  const active = (data || []).filter((u) => u.approved);
  const remove = async (u) => {
    if (!window.confirm(`«${u.username}» o'chirilsinmi?`)) return;
    try {
      await api(`/users/${u.id}/`, { method: "DELETE" });
      reload();
    } catch (e) {
      toast(e.message, "bad");
    }
  };
  return (
    <>
      <ErrorBox>{error}</ErrorBox>
      {pending.length > 0 && (
        <div className="card pending-card">
          <h2>Tasdiqlash kutilmoqda ({pending.length})</h2>
          <ul className="people">
            {pending.map((u) => (
              <li key={u.id}>
                <Avatar name={u.full_name || u.username} size={48} />
                <div className="who-info">
                  <b>{u.full_name || u.username}</b>
                  <small>{u.username} · yangi ro'yxatdan o'tgan</small>
                </div>
                <span className="row-acts">
                  <button className="btn small success" onClick={() => approve(u, "seller")}>Sotuvchi</button>
                  <button className="btn small success" onClick={() => approve(u, "storekeeper")}>Omborchi</button>
                  <button className="btn small success" onClick={() => approve(u, "admin")}>Admin</button>
                  <button className="btn small danger" onClick={() => remove(u)}>Rad etish</button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="card">
        <div className="toolbar">
          <h2 className="list-title">Jamoa <span className="count">{active.length}</span></h2>
          <span className="grow" />
          <button className="btn primary" onClick={() => setModal({ initial: null })}><Icon name="plus" /> Yangi xodim</button>
        </div>
        {loading ? <Skeleton /> : !active.length ? <Empty>Xodim yo'q</Empty> : (
          <ul className="people">
            {active.map((u) => (
              <li key={u.id}>
                <Avatar name={u.full_name || u.username} size={48} />
                <div className="who-info">
                  <b>{u.full_name || u.username}{u.id === user.id && <span className="you">siz</span>}</b>
                  <small>@{u.username}</small>
                  <span className="chips">
                    <span className={`chip role-${u.role}`}>{ROLE_NAMES[u.role]}</span>
                    {u.telegram_linked && <span className="chip tg"><Icon name="send" size={12} /> Telegram</span>}
                  </span>
                </div>
                <span className="row-acts">
                  <button className="btn small ghost" onClick={() => setModal({ initial: u })}>Tahrir</button>
                  {u.id !== user.id && <button className="btn small ghost" onClick={() => remove(u)}>O'chirish</button>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {modal && <UserForm initial={modal.initial} onSaved={done} onClose={() => setModal(null)} />}
    </>
  );
}
