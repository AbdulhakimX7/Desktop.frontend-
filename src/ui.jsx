import { createContext, useCallback, useContext, useState } from "react";

export const fmt = (n) => Number(n || 0).toLocaleString("ru-RU", { maximumFractionDigits: 2 });
export const money = (n) => `${fmt(Math.round(Number(n || 0)))} so'm`;
const p2 = (n) => String(n).padStart(2, "0");
export const fmtDate = (s) => {
  const d = new Date(s);
  return `${p2(d.getDate())}.${p2(d.getMonth() + 1)} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
};
export const fmtDay = (s) => {
  const d = new Date(s);
  return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`;
};
const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const DAYS = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];
export const todayText = () => {
  const d = new Date();
  return `${DAYS[d.getDay()]}, ${d.getDate()}-${MONTHS[d.getMonth()]}`;
};

export const ROLE_NAMES = { admin: "Admin", storekeeper: "Omborchi", seller: "Sotuvchi", pending: "Tasdiq kutilmoqda" };
export const KIND_NAMES = { in: "Kirim", sale: "Sotuv", return: "Qaytarish", writeoff: "Yaroqsiz", stocktake: "Inventarizatsiya" };

const ICONS = {
  home: "M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",
  box: "M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8",
  cart: "M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 8H6M9 20.5a.5.5 0 1 0 0 .01M17 20.5a.5.5 0 1 0 0 .01",
  swap: "M7 7h13l-4-4M17 17H4l4 4",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7",
  users: "M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 20v-1a4 4 0 0 0-3-3.9M16 4.1a3.5 3.5 0 0 1 0 6.8",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  staff: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  plus: "M12 5v14M5 12h14",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
  menu: "M4 6h16M4 12h16M4 18h16",
  scan: "M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  download: "M12 3v12M7 10l5 5 5-5M5 21h14",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
  trend: "M3 17l6-6 4 4 8-8M15 7h6v6",
  alert: "M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
  wallet: "M20 7H5a2 2 0 0 1 0-4h13v4zM3 5v14a2 2 0 0 0 2 2h15V7M16 14h.01",
  check: "M5 13l4 4L19 7",
  clock: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  refresh: "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7",
  send: "M21 3L10 14M21 3l-7 18-4-7-7-4z",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  receipt: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3",
  printer: "M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z",
  clipboard: "M9 4h6a1 1 0 0 1 1 1v2H8V5a1 1 0 0 1 1-1zM8 5.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6.5a1 1 0 0 0-1-1h-2M9 13l2 2 4-4",
};

export const Icon = ({ name, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={ICONS[name]} />
  </svg>
);

export function Modal({ title, onClose, children, wide }) {
  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className={`modal ${wide ? "wide" : ""}`} onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="x" onClick={onClose} aria-label="Yopish">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const Stat = ({ label, value, hint, tone, icon }) => (
  <div className={`stat ${tone || ""}`}>
    {icon && <i className="stat-ic"><Icon name={icon} size={22} /></i>}
    <div>
      <span>{label}</span>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </div>
  </div>
);

export const Mark = () => (
  <span className="mark" aria-hidden="true">
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <rect x="3" y="4" width="2" height="16" /><rect x="7" y="4" width="1" height="16" /><rect x="10" y="4" width="3" height="16" />
      <rect x="15" y="4" width="1" height="16" /><rect x="18" y="4" width="3" height="16" />
    </svg>
  </span>
);

export const Avatar = ({ name = "?", size = 38 }) => (
  <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden="true">
    {(name.trim()[0] || "?").toUpperCase()}
  </span>
);

export const Skeleton = ({ rows = 4 }) => (
  <div className="skeleton" aria-busy="true">
    {Array.from({ length: rows }, (_, i) => <i key={i} style={{ width: `${100 - i * 9}%` }} />)}
  </div>
);

export const Empty = ({ children }) => <p className="empty">{children}</p>;
export const ErrorBox = ({ children }) => (children ? <div className="alert">{children}</div> : null);

export function stockStatus(p) {
  const q = Number(p.quantity), min = Number(p.min_quantity);
  if (q <= 0) return { cls: "bad", text: "Tugagan" };
  if (q <= min) return { cls: "warn", text: "Kam qolgan" };
  return { cls: "ok", text: "Yetarli" };
}

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const notify = useCallback((text, kind = "ok") => {
    const id = Math.random();
    setItems((s) => [...s, { id, text, kind }]);
    setTimeout(() => setItems((s) => s.filter((i) => i.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={notify}>
      {children}
      <div className="toasts">
        {items.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>{t.text}</div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
