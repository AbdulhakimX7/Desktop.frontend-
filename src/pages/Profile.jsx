import { useState } from "react";
import { api, setToken } from "../api.js";
import { ErrorBox, ROLE_NAMES, useToast } from "../ui.jsx";

export default function Profile({ user, setUser, logout }) {
  const toast = useToast();
  const [pw, setPw] = useState({ old: "", new: "" });
  const [err, setErr] = useState("");
  const [code, setCode] = useState("");

  const changePw = async (e) => {
    e.preventDefault();
    try {
      const res = await api("/auth/change-password/", { method: "POST", body: pw });
      setToken(res.token);
      setPw({ old: "", new: "" });
      setErr("");
      toast("Parol o'zgartirildi");
    } catch (x) {
      setErr(x.message);
    }
  };
  const getCode = async () => {
    try {
      setCode((await api("/auth/telegram-code/", { method: "POST" })).code);
    } catch (x) {
      toast(x.message, "bad");
    }
  };
  const unlink = async () => {
    try {
      await api("/auth/telegram-unlink/", { method: "POST" });
      setUser({ ...user, telegram_linked: false });
      setCode("");
    } catch (x) {
      toast(x.message, "bad");
    }
  };

  return (
    <section className="grid2">
      <div className="card">
        <h2>{user.full_name || user.username}</h2>
        <p className="muted">Login: {user.username} · Rol: {ROLE_NAMES[user.role]}</p>
        <button className="btn ghost" onClick={logout}>Chiqish</button>
      </div>

      <div className="card">
        <h2>Telegram bot</h2>
        {user.telegram_linked ? (
          <>
            <p>✅ Telegram ulangan: botdan kod olib ham kira olasiz. Bot tugayotgan tovarlar haqida xabar beradi{user.role === "admin" ? " va kechqurun hisobot yuboradi" : ""}.</p>
            <button className="btn ghost" onClick={unlink}>Uzish</button>
          </>
        ) : (
          <>
            <p className="muted">Botni hisobingizga ulang: kodni oling va botga yuboring.</p>
            {code ? (
              <div className="code-box">
                <p>Botga shuni yuboring:</p>
                <strong>/link {code}</strong>
                <small>Ulangach sahifani yangilang.</small>
              </div>
            ) : (
              <button className="btn primary" onClick={getCode}>Kod olish</button>
            )}
          </>
        )}
      </div>

      <form className="card form" onSubmit={changePw}>
        <h2>Parolni o'zgartirish</h2>
        <ErrorBox>{err}</ErrorBox>
        <label className="field"><span>Eski parol</span><input type="password" value={pw.old} onChange={(e) => setPw({ ...pw, old: e.target.value })} required autoComplete="current-password" /></label>
        <label className="field"><span>Yangi parol (kamida 6 belgi)</span><input type="password" value={pw.new} onChange={(e) => setPw({ ...pw, new: e.target.value })} required minLength={6} autoComplete="new-password" /></label>
        <button className="btn primary">Saqlash</button>
      </form>
    </section>
  );
}
