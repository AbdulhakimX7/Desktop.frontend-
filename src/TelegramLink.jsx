import { useEffect, useState } from "react";
import { api } from "./api.js";
import { ErrorBox, Icon, Modal, useToast } from "./ui.jsx";

// Mijozni Telegram botga ulash: bir martalik havola yaratadi.
export default function TelegramLink({ party, onClose, onDone }) {
  const toast = useToast();
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api(`/parties/${party.id}/link/`, { method: "POST" })
      .then((r) => setUrl(r.url || ""))
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [party.id]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast("Havola nusxalandi");
    } catch {
      toast("Havolani qo'lda belgilab nusxalang", "bad");
    }
  };
  const text = `Assalomu alaykum! Qarz va eslatmalarni Telegram orqali olish uchun havolani bosing: ${url}`;

  return (
    <Modal title={`Telegramga ulash: ${party.name}`} onClose={onClose}>
      <div className="form">
        <ErrorBox>{err}</ErrorBox>
        {loading ? <p className="muted">Havola tayyorlanmoqda…</p> : url && (
          <>
            <p className="muted">Havolani mijozga yuboring. U bosib, botda <b>Start</b> tugmasini bossa, ulanadi va muddati o'tgan qarzlar haqida eslatma oladi. Botga <b>/qarz</b> yozib, o'z qarzini ham ko'ra oladi.</p>
            <div className="code-box"><strong style={{ fontSize: 15, letterSpacing: 0, wordBreak: "break-all" }}>{url}</strong></div>
            <div className="actions wrap">
              <button className="btn primary" onClick={copy}><Icon name="check" size={17} /> Nusxalash</button>
              <a className="btn ghost" href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent("Qarz eslatmalarini olish uchun bosing")}`} target="_blank" rel="noreferrer"><Icon name="send" size={17} /> Telegram</a>
              {party.phone && <a className="btn ghost" href={`sms:${party.phone}?body=${encodeURIComponent(text)}`}>SMS</a>}
            </div>
            <p className="muted small-note">Havola bir marta ishlaydi va eskirishi mumkin. Kerak bo'lsa yangisini yarating.</p>
          </>
        )}
        <div className="actions"><button className="btn ghost" onClick={() => { onDone?.(); onClose(); }}>Yopish</button></div>
      </div>
    </Modal>
  );
}
