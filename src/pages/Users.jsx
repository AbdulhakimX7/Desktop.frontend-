import { useMemo, useState } from "react";
import { api, useApi } from "../api.js";
import { Avatar, Empty, ErrorBox, Icon, Modal, ROLE_NAMES, Skeleton, useToast } from "../ui.jsx";

const STAFF_ROLES = ["seller", "storekeeper"];

function UserForm({ initial, me, shops, onSaved, onClose }) {
  const toast = useToast();
  const owner = me.is_owner;
  const [f, setF] = useState(initial ? { ...initial, password: "", shop: initial.shop || me.shop?.id || "" } : { username: "", full_name: "", role: "seller", password: "", shop: me.shop?.id || "" });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const editingSelf = initial && initial.id === me.id;
  // admin faqat omborchi va sotuvchi qo'sha oladi; admin tayinlash egasiga xos
  const roles = owner ? Object.keys(ROLE_NAMES).filter((r) => r !== "pending") : STAFF_ROLES;
  const becomesAdmin = owner && f.role === "admin" && (!initial || initial.role !== "admin");
  const submit = async (e) => {
    e.preventDefault();
    const body = { username: f.username, full_name: f.full_name };
    if (!editingSelf) body.role = f.role;
    if (f.password) body.password = f.password;
    if (owner && f.role !== "admin" && f.shop && (!initial || Number(f.shop) !== initial.shop)) body.shop = f.shop;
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
        {!editingSelf && (
          <label className="field"><span>Roli</span>
            <select value={f.role} onChange={set("role")}>
              {roles.map((k) => <option key={k} value={k}>{ROLE_NAMES[k]}</option>)}
            </select>
          </label>
        )}
        {owner && f.role !== "admin" && shops.length > 1 && (
          <label className="field"><span>Qaysi do'konga</span>
            <select value={f.shop} onChange={set("shop")}>
              {shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
        )}
        {becomesAdmin ? (
          <div className="notice ok"><Icon name="check" size={18} /> Admin o'zining alohida, bo'sh do'koni bilan noldan boshlaydi. Sizning ma'lumotlaringiz unga ko'rinmaydi.</div>
        ) : (
          <p className="muted small">Omborchi: kirim-chiqim va inventarizatsiya qiladi. Sotuvchi: sotadi va qoldiqni ko'radi. Xodimlar faqat shu do'kon ma'lumotini ko'radi.</p>
        )}
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn primary">Saqlash</button>
        </div>
      </form>
    </Modal>
  );
}

function People({ list, me, onEdit, onRemove }) {
  return (
    <ul className="people">
      {list.map((u) => {
        const protectedAdmin = !me.is_owner && u.role === "admin" && u.id !== me.id;
        return (
          <li key={u.id}>
            <Avatar name={u.full_name || u.username} size={48} />
            <div className="who-info">
              <b>{u.full_name || u.username}{u.id === me.id && <span className="you">siz</span>}</b>
              <small>@{u.username}</small>
              <span className="chips">
                {u.is_owner ? <span className="chip role-admin">Egasi</span> : <span className={`chip role-${u.role}`}>{ROLE_NAMES[u.role]}</span>}
                {u.telegram_linked && <span className="chip tg"><Icon name="send" size={12} /> Telegram</span>}
              </span>
            </div>
            {protectedAdmin && <small className="muted">Faqat egasi o'zgartiradi</small>}
            {!protectedAdmin && (
              <span className="row-acts">
                <button className="btn small ghost" onClick={() => onEdit(u)}>Tahrir</button>
                {u.id !== me.id && <button className="btn small ghost" onClick={() => onRemove(u)}>O'chirish</button>}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function Users({ user }) {
  const { data, error, loading, reload } = useApi("/users/");
  const toast = useToast();
  const [modal, setModal] = useState(null);
  const done = () => { setModal(null); reload(); };
  const [pendingShop, setPendingShop] = useState("");
  const approve = async (u, role) => {
    try {
      const body = { role, approved: true };
      if (role !== "admin" && pendingShop) body.shop = pendingShop;
      await api(`/users/${u.id}/`, { method: "PATCH", body });
      toast(`${u.full_name || u.username} tasdiqlandi`);
      reload();
    } catch (e) {
      toast(e.message, "bad");
    }
  };
  const pending = (data || []).filter((u) => !u.approved);
  const active = (data || []).filter((u) => u.approved);
  const remove = async (u) => {
    const warn = u.role === "admin" ? "\n\nBu admin o'chsa, uning do'koni ma'lumotlari saqlanadi, lekin hech kim kira olmaydi." : "";
    if (!window.confirm(`«${u.username}» o'chirilsinmi?${warn}`)) return;
    try {
      await api(`/users/${u.id}/`, { method: "DELETE" });
      reload();
    } catch (e) {
      toast(e.message, "bad");
    }
  };

  // egasi uchun: do'konlar bo'yicha guruhlar (o'zining do'koni birinchi)
  const groups = useMemo(() => {
    const map = new Map();
    for (const u of active) {
      if (!map.has(u.shop)) map.set(u.shop, { id: u.shop, name: u.shop_name || "Do'konsiz", users: [] });
      map.get(u.shop).users.push(u);
    }
    return [...map.values()].sort((a, b) => (b.id === user.shop?.id) - (a.id === user.shop?.id) || a.id - b.id);
  }, [active, user.shop?.id]);

  return (
    <>
      <ErrorBox>{error}</ErrorBox>
      {pending.length > 0 && (
        <div className="card pending-card">
          <h2>Tasdiqlash kutilmoqda ({pending.length})</h2>
          <p className="muted small-note">Rol bering: Admin bo'lsa unga alohida, bo'sh do'kon ochiladi. Sotuvchi yoki omborchi bo'lsa, tanlangan do'konga qo'shiladi.</p>
          {user.is_owner && groups.length > 1 && (
            <label className="field" style={{ maxWidth: 320, marginBottom: 12 }}><span>Xodim qaysi do'konga qo'shilsin</span>
              <select value={pendingShop} onChange={(e) => setPendingShop(e.target.value)}>
                <option value="">Mening do'konim</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </label>
          )}
          <ul className="people">
            {pending.map((u) => (
              <li key={u.id}>
                <Avatar name={u.full_name || u.username} size={48} />
                <div className="who-info">
                  <b>{u.full_name || u.username}</b>
                  <small>{u.username}{u.shop_name ? ` · ${u.shop_name}` : ""}</small>
                </div>
                <span className="row-acts">
                  <button className="btn small success" onClick={() => approve(u, "seller")}>Sotuvchi</button>
                  <button className="btn small success" onClick={() => approve(u, "storekeeper")}>Omborchi</button>
                  {user.is_owner && <button className="btn small success" onClick={() => approve(u, "admin")}>Admin (yangi do'kon)</button>}
                  <button className="btn small danger" onClick={() => remove(u)}>Rad etish</button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card">
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <h2 className="list-title">
            {user.is_owner ? "Barcha do'konlar" : "Jamoa"} <span className="count">{active.length}</span>
            {user.is_owner && <span className="count">{groups.length} ta do'kon</span>}
          </h2>
          <span className="grow" />
          <button className="btn primary" onClick={() => setModal({ initial: null })}><Icon name="plus" /> Yangi xodim</button>
        </div>
        {user.is_owner && <p className="muted small-note" style={{ marginTop: 8 }}>Yangi ro'yxatdan o'tganlar sizning tasdig'ingizni kutadi. Admin va do'konni faqat siz berasiz. Adminlar qo'shgan xodimlar ham shu yerda ko'rinadi.</p>}
      </div>

      {loading ? <div className="card"><Skeleton /></div> : !active.length ? <div className="card"><Empty>Xodim yo'q</Empty></div> : user.is_owner ? (
        groups.map((g) => (
          <div className="card shop-group" key={g.id}>
            <h3 className="shop-title">
              <Icon name="box" size={18} /> {g.name}
              <span className="count">{g.users.length} ta</span>
              {g.id === user.shop?.id && <span className="you">sizniki</span>}
            </h3>
            <People list={g.users} me={user} onEdit={(u) => setModal({ initial: u })} onRemove={remove} />
          </div>
        ))
      ) : (
        <div className="card"><People list={active} me={user} onEdit={(u) => setModal({ initial: u })} onRemove={remove} /></div>
      )}
      {modal && <UserForm initial={modal.initial} me={user} shops={groups} onSaved={done} onClose={() => setModal(null)} />}
    </>
  );
}
