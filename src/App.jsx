import { useEffect, useState } from "react";
import { api, getToken, setToken } from "./api.js";
import { Avatar, Icon, Mark, ROLE_NAMES, ToastProvider, todayText } from "./ui.jsx";
import Login from "./Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Sale from "./pages/Sale.jsx";
import Products from "./pages/Products.jsx";
import Movements from "./pages/Movements.jsx";
import Debts from "./pages/Debts.jsx";
import Parties from "./pages/Parties.jsx";
import Receipts from "./pages/Receipts.jsx";
import Reports from "./pages/Reports.jsx";
import Stocktake from "./pages/Stocktake.jsx";
import Users from "./pages/Users.jsx";
import Profile from "./pages/Profile.jsx";

const A = "admin", S = "storekeeper", V = "seller";
const PAGES = [
  { key: "home", label: "Bosh sahifa", icon: "home", roles: [A, S, V], C: Dashboard },
  { key: "sale", label: "Sotuv", icon: "cart", sub: "Tovarni tanlang, savatga qo'shing va soting", roles: [A, S, V], C: Sale },
  { key: "products", label: "Tovarlar", icon: "box", sub: "Ombordagi tovarlar, narxlar va qoldiq", roles: [A, S, V], C: Products },
  { key: "receipts", label: "Cheklar", icon: "receipt", sub: "Sotuv cheklari: qayta ko'rish va chop etish", roles: [A, S, V], C: Receipts },
  { key: "moves", label: "Kirim-chiqim", icon: "swap", sub: "Barcha kirim, sotuv va chiqimlar tarixi", roles: [A, S], C: Movements },
  { key: "stocktake", label: "Inventarizatsiya", icon: "clipboard", sub: "Tovarni sanab, tizimdagi qoldiq bilan solishtiring", roles: [A, S], C: Stocktake },
  { key: "debts", label: "Qarz daftari", icon: "book", sub: "Mijozlar qarzi va yetkazib beruvchilarga qarzimiz", roles: [A], C: Debts },
  { key: "parties", label: "Kontragentlar", icon: "users", sub: "Mijozlar va yetkazib beruvchilar", roles: [A, S], C: Parties },
  { key: "reports", label: "Hisobotlar", icon: "chart", sub: "Savdo, foyda va eng ko'p sotilgan tovarlar", roles: [A], C: Reports },
  { key: "users", label: "Xodimlar", icon: "staff", sub: "Hisoblar va rollar", roles: [A], C: Users },
  { key: "profile", label: "Profil", icon: "user", sub: "Hisobingiz, parol va Telegram", roles: [A, S, V], C: Profile },
];
const TABS = { admin: ["home", "sale", "products", "debts"], storekeeper: ["home", "sale", "products", "moves"], seller: ["home", "sale", "products", "profile"] };

function Shell({ user, setUser, logout }) {
  const pages = PAGES.filter((p) => p.roles.includes(user.role));
  const [page, setPage] = useState("home");
  const [open, setOpen] = useState(false);
  const current = pages.find((p) => p.key === page) || pages[0];
  const Page = current.C;
  const name = user.full_name || user.username;
  const go = (key) => {
    setPage(key);
    setOpen(false);
    window.scrollTo(0, 0);
  };
  const tabs = (TABS[user.role] || []).map((k) => pages.find((p) => p.key === k)).filter(Boolean);

  return (
    <div className="app">
      <div className={`scrim ${open ? "show" : ""}`} onClick={() => setOpen(false)} />
      <aside className={`side ${open ? "open" : ""}`}>
        <div className="logo"><Mark /> Sklad</div>
        {user.shop && <div className="shop-pill" title="Sizning do'koningiz">{user.shop.name}</div>}
        <nav>
          {pages.map((p) => (
            <button key={p.key} className={current.key === p.key ? "active" : ""} onClick={() => go(p.key)}>
              <Icon name={p.icon} /><span>{p.label}</span>
            </button>
          ))}
        </nav>
        <div className="side-foot">
          <Avatar name={name} />
          <div className="who"><b>{name}</b><small>{user.is_owner ? "Egasi" : ROLE_NAMES[user.role]}</small></div>
          <button onClick={logout} title="Chiqish" aria-label="Chiqish"><Icon name="logout" /></button>
        </div>
      </aside>

      <div className="content">
        <header className="mobile-top">
          <b>{current.label}</b>
          <button onClick={() => go("profile")} aria-label="Profil"><Avatar name={name} size={34} /></button>
        </header>
        <main className="main">
          <div className={`page-head ${current.key === "home" ? "home" : ""}`}>
            <h1>{current.key === "home" ? `Salom, ${name.split(" ")[0]}` : current.label}</h1>
            <p>{current.key === "home" ? todayText() : current.sub}</p>
          </div>
          <Page user={user} go={go} setUser={setUser} logout={logout} />
        </main>
      </div>

      <nav className="tabbar" aria-label="Asosiy menyu">
        {tabs.map((p) => (
          <button key={p.key} className={current.key === p.key ? "active" : ""} onClick={() => go(p.key)}>
            <Icon name={p.icon} /><span>{p.label.split(" ")[0]}</span>
          </button>
        ))}
        <button onClick={() => setOpen(true)}><Icon name="menu" /><span>Menyu</span></button>
      </nav>
    </div>
  );
}

function Pending({ user, setUser, logout }) {
  const [busy, setBusy] = useState(false);
  const check = async () => {
    setBusy(true);
    try {
      setUser(await api("/auth/me/"));
    } catch {}
    setBusy(false);
  };
  return (
    <div className="auth-panel solo">
      <div className="auth-card center">
        <i className="big-ic"><Icon name="clock" size={34} /></i>
        <h2>Tasdiqlanishini kuting</h2>
        <p className="muted">
          {user.full_name || user.username}, hisobingiz yaratildi. Admin tasdiqlagach saytdan foydalana olasiz.
          Tasdiqlanganda Telegram botdan xabar keladi.
        </p>
        <button className="btn primary block" onClick={check} disabled={busy}><Icon name="refresh" size={18} /> {busy ? "Tekshirilmoqda…" : "Tekshirish"}</button>
        <button className="btn ghost block" onClick={logout}>Chiqish</button>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(!!getToken());

  useEffect(() => {
    if (!getToken()) return;
    api("/auth/me/").then(setUser).catch(() => {}).finally(() => setBooting(false));
  }, []);
  useEffect(() => {
    const lost = () => setUser(null);
    window.addEventListener("auth-lost", lost);
    return () => window.removeEventListener("auth-lost", lost);
  }, []);

  const logout = async () => {
    try {
      await api("/auth/logout/", { method: "POST" });
    } catch {}
    setToken("");
    setUser(null);
  };

  // Splash ekran (index.html) ilova tayyor bo'lgach yo'qoladi
  useEffect(() => {
    if (!booting) window.hideSplash?.();
  }, [booting]);

  if (booting) return <div className="boot" />;
  return (
    <ToastProvider>
      {!user ? <Login onLogin={setUser} /> : user.role === "pending" ? <Pending user={user} setUser={setUser} logout={logout} /> : <Shell user={user} setUser={setUser} logout={logout} />}
    </ToastProvider>
  );
}
