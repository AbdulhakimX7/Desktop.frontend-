import { useCallback, useEffect, useState } from "react";

// Telefondan ham ishlashi uchun backend manzili brauzer manzilidan olinadi
// Serverda VITE_API_URL beriladi (masalan https://sklad-backend.up.railway.app), lokalda 8000-port ishlatiladi
const BASE = (import.meta.env.VITE_API_URL || `${location.protocol}//${location.hostname}:8000`).replace(/\/+$/, "") + "/api";

let token = "";
try {
  token = localStorage.getItem("token") || "";
} catch {}

export const getToken = () => token;
export function setToken(t) {
  token = t || "";
  try {
    if (t) localStorage.setItem("token", t);
    else localStorage.removeItem("token");
  } catch {}
}

const collect = (x) =>
  typeof x === "string" ? [x] : Array.isArray(x) ? x.flatMap(collect) : x && typeof x === "object" ? Object.values(x).flatMap(collect) : [];

export async function api(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Token ${token}` } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Serverga ulanib bo'lmadi. Backend ishlayotganini tekshiring.");
  }
  if (res.status === 401 && token) {
    setToken("");
    window.dispatchEvent(new Event("auth-lost"));
  }
  if (!res.ok) {
    let msg = `Xatolik (${res.status})`;
    try {
      const text = collect(await res.json()).join(" ");
      if (text) msg = text;
    } catch {}
    throw new Error(msg);
  }
  return res.status === 204 ? null : res.json();
}

export function useApi(path, enabled = true) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(enabled);
  const [fetching, setFetching] = useState(false);
  // silent=true (avtomatik yangilash): ekran miltillamaydi; aks holda eski ma'lumot xiralashib turadi
  const reload = useCallback(async (silent = false) => {
    if (!enabled) return;
    if (!silent) setFetching(true);
    try {
      setData(await api(path));
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setFetching(false);
    }
  }, [path, enabled]);
  useEffect(() => {
    reload();
  }, [reload]);
  // Boshqa joyda (API, boshqa xodim, bot) o'zgargan ma'lumot o'zi yangilanadi
  useEffect(() => {
    if (!enabled) return;
    const tick = () => {
      if (!document.hidden) reload(true);
    };
    const id = setInterval(tick, 15000);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", tick);
    };
  }, [reload, enabled]);
  return { data, error, loading, fetching, reload };
}
