import { useState } from "react";
import { api, useApi } from "./api.js";
import { useToast } from "./ui.jsx";

export default function PartyPicker({ kind, value, onChange, label, required }) {
  const { data: parties, reload } = useApi(`/parties/?kind=${kind}`);
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const add = async () => {
    if (!name.trim()) return;
    try {
      const p = await api("/parties/", { method: "POST", body: { name: name.trim(), phone, kind } });
      await reload();
      onChange(String(p.id));
      setAdding(false);
      setName("");
      setPhone("");
    } catch (e) {
      toast(e.message, "bad");
    }
  };
  const stop = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      add();
    }
  };

  return (
    <div className="field">
      <span>{label || (kind === "customer" ? "Mijoz" : "Yetkazib beruvchi")}</span>
      <div className="inline-form">
        <select value={value} onChange={(e) => onChange(e.target.value)} required={required}>
          <option value="">— tanlanmagan —</option>
          {(parties || []).map((p) => (
            <option key={p.id} value={p.id}>{p.name}{p.phone ? ` · ${p.phone}` : ""}</option>
          ))}
        </select>
        <button type="button" className="btn ghost" onClick={() => setAdding(!adding)}>＋ Yangi</button>
      </div>
      {adding && (
        <div className="inline-form">
          <input placeholder="Ismi" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={stop} autoFocus />
          <input placeholder="Telefon" value={phone} onChange={(e) => setPhone(e.target.value)} onKeyDown={stop} inputMode="tel" />
          <button type="button" className="btn primary" onClick={add}>Qo'shish</button>
        </div>
      )}
    </div>
  );
}
