import { useState } from "react";
import { api, setToken, useApi } from "./api.js";
import { ErrorBox, Icon, Mark } from "./ui.jsx";

function PasswordLogin({ onLogin }) {
  const [f, setF] = useState({ username: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api("/auth/login/", { method: "POST", body: { username: f.username.trim(), password: f.password } });
      setToken(res.token);
      onLogin(res.user);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="form" onSubmit={submit}>
      <ErrorBox>{err}</ErrorBox>
      <label className="field"><span>Login</span>
        <input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} autoComplete="username" autoCapitalize="none" required autoFocus />
      </label>
      <label className="field"><span>Parol</span>
        <input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="current-password" required />
      </label>
      <button className="btn primary block lg" disabled={busy}>{busy ? "Kirilmoqda…" : "Kirish"}</button>
      <p className="hint">Hisobingiz yo'qmi? «Telegram orqali» bo'limidan ro'yxatdan o'ting.</p>
    </form>
  );
}

function TelegramLogin({ bot, onLogin }) {
  const [step, setStep] = useState("code");
  const [code, setCode] = useState("");
  const [f, setF] = useState({ full_name: "", username: "", password: "", password2: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submitCode = async (value) => {
    setBusy(true);
    try {
      const res = await api("/auth/telegram/", { method: "POST", body: { code: value } });
      if (res.register) {
        setF((x) => ({ ...x, full_name: res.name || "" }));
        setStep("register");
        setErr("");
      } else {
        setToken(res.token);
        onLogin(res.user);
      }
    } catch (x) {
      setErr(x.message);
      setCode("");
    } finally {
      setBusy(false);
    }
  };
  const onCode = (e) => {
    const v = e.target.value.replace(/\D/g, "").slice(0, 6);
    setCode(v);
    setErr("");
    if (v.length === 6) submitCode(v);
  };

  const register = async (e) => {
    e.preventDefault();
    if (f.password !== f.password2) return setErr("Parollar bir xil emas.");
    setBusy(true);
    try {
      const res = await api("/auth/telegram-register/", {
        method: "POST",
        body: { code, full_name: f.full_name, username: f.username, password: f.password },
      });
      setToken(res.token);
      onLogin(res.user);
    } catch (x) {
      setErr(x.message);
      if (/kod/i.test(x.message)) {
        setStep("code");
        setCode("");
      }
    } finally {
      setBusy(false);
    }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (step === "register") {
    return (
      <form className="form" onSubmit={register}>
        <div className="notice ok"><Icon name="check" size={18} /> Telegram tasdiqlandi. Endi o'z hisobingizni yarating: sizga alohida, bo'sh do'kon ochiladi.</div>
        <ErrorBox>{err}</ErrorBox>
        <label className="field"><span>Ismingiz</span><input value={f.full_name} onChange={set("full_name")} required autoFocus /></label>
        <label className="field"><span>Login (lotin harflari)</span>
          <input value={f.username} onChange={set("username")} required autoCapitalize="none" autoComplete="username" placeholder="masalan: aziz" />
        </label>
        <div className="row">
          <label className="field"><span>Parol</span><input type="password" value={f.password} onChange={set("password")} required minLength={6} autoComplete="new-password" /></label>
          <label className="field"><span>Parolni takrorlang</span><input type="password" value={f.password2} onChange={set("password2")} required minLength={6} autoComplete="new-password" /></label>
        </div>
        <button className="btn primary block lg" disabled={busy}>{busy ? "Saqlanmoqda…" : "Ro'yxatdan o'tish"}</button>
        <p className="hint">Keyin istasangiz login va parol bilan, istasangiz Telegram kod bilan kira olasiz.</p>
      </form>
    );
  }

  return (
    <div className="form">
      <ol className="steps">
        <li>
          <b>Botni oching</b>
          {bot?.username ? (
            <a className="btn tg" href={`https://t.me/${bot.username}?start=login`} target="_blank" rel="noreferrer">
              <Icon name="send" size={18} /> @{bot.username}
            </a>
          ) : (
            <small>Telegramda sklad botingizni oching.</small>
          )}
        </li>
        <li><b>«Start» tugmasini bosing</b><small>Bot sizga 6 xonali kod yuboradi.</small></li>
        <li><b>Kodni shu yerga kiriting</b></li>
      </ol>
      <ErrorBox>{err}</ErrorBox>
      <input
        className="otp"
        value={code}
        onChange={onCode}
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="••••••"
        maxLength={6}
        disabled={busy}
        autoFocus
        aria-label="Telegram kodi"
      />
      <p className="hint">{busy ? "Tekshirilmoqda…" : "Kod 5 daqiqa amal qiladi. Birinchi marta kirsangiz, ro'yxatdan o'tasiz."}</p>
    </div>
  );
}

export default function Login({ onLogin }) {
  const [tab, setTab] = useState("telegram");
  const { data: bot } = useApi("/auth/bot/");
  return (
    <div className="auth">
      <aside className="auth-hero">
        <div className="logo"><Mark /> Sklad</div>
        <div className="label-card" aria-hidden="true">
          <div className="lc-top"><span>Coca-Cola 1.5L</span><b>Qoldiq: 48 dona</b></div>
          <div className="barcode" />
          <div className="lc-code">4 780001 000123</div>
          <div className="lc-price">12 000 so'm</div>
        </div>
        <h1>Omboringiz hisobi bir joyda</h1>
        <p>Sotuv, kirim-chiqim va qarzlar. Tovar tugayotganda Telegram'da xabar keladi.</p>
      </aside>
      <main className="auth-panel">
        <div className="auth-card">
          <div className="logo big only-mobile"><Mark /> Sklad</div>
          <h2>Xush kelibsiz</h2>
          <p className="muted">Hisobingizga kiring yoki ro'yxatdan o'ting</p>
          <div className="seg full">
            <button className={tab === "telegram" ? "on" : ""} onClick={() => setTab("telegram")}>Telegram orqali</button>
            <button className={tab === "password" ? "on" : ""} onClick={() => setTab("password")}>Login va parol</button>
          </div>
          {tab === "telegram" ? <TelegramLogin bot={bot} onLogin={onLogin} /> : <PasswordLogin onLogin={onLogin} />}
        </div>
      </main>
    </div>
  );
}
