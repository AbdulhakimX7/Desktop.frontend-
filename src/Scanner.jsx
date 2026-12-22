import { useEffect, useRef, useState } from "react";
import { Modal } from "./ui.jsx";

// Shtrix-kodni telefon yoki kompyuter kamerasi bilan o'qish.
// 1) Brauzerda tayyor BarcodeDetector bo'lsa (Chrome/Android) shuni ishlatadi, u eng tez.
// 2) Aks holda (Windows, iPhone, Firefox) ZXing kutubxonasi o'qiydi.
// Kamera ishlamasa, kodni qo'lda yoki USB skaner bilan kiritish mumkin.
export default function Scanner({ onDetect, onClose }) {
  const video = useRef(null);
  const [msg, setMsg] = useState("Kamera ochilmoqda…");
  const [manual, setManual] = useState("");
  const [ok, setOk] = useState(false);

  useEffect(() => {
    let stream, timer, controls, stopped = false, done = false;
    const found = (code) => {
      if (done || stopped || !code) return;
      done = true;
      navigator.vibrate?.(60);
      onDetect(String(code).trim());
    };

    const native = async () => {
      const detector = new window.BarcodeDetector();
      timer = setInterval(async () => {
        try {
          const r = await detector.detect(video.current);
          if (r.length) found(r[0].rawValue);
        } catch {}
      }, 250);
    };

    const zxing = async () => {
      const [{ BrowserMultiFormatReader }, { DecodeHintType, BarcodeFormat }] = await Promise.all([
        import("@zxing/browser"),
        import("@zxing/library"),
      ]);
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E,
        BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.ITF, BarcodeFormat.QR_CODE,
      ]);
      hints.set(DecodeHintType.TRY_HARDER, true);
      const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120 });
      // video elementni o'zi boshqaradi: tayyor oqimni beramiz
      controls = await reader.decodeFromStream(stream, video.current, (result) => {
        if (result) found(result.getText());
      });
    };

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMsg(window.isSecureContext
          ? "Bu brauzer kamerani qo'llamaydi. Kodni qo'lda kiriting."
          : "Kamera faqat https saytda yoki localhost da ishlaydi. Kodni qo'lda kiriting.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        video.current.srcObject = stream;
        await video.current.play();
        setOk(true);
        setMsg("Shtrix-kodni kamera oldiga tuting");
        if ("BarcodeDetector" in window) {
          try { await native(); return; } catch {}
        }
        await zxing();
      } catch (e) {
        const name = e?.name || "";
        setMsg(
          name === "NotAllowedError" ? "Kameraga ruxsat berilmadi. Brauzer manzil qatoridagi kamera belgisidan ruxsat bering."
          : name === "NotFoundError" ? "Kamera topilmadi. Kodni qo'lda yoki USB skaner bilan kiriting."
          : name === "NotReadableError" ? "Kamerani boshqa dastur ishlatyapti. Uni yopib, qayta urinib ko'ring."
          : !window.isSecureContext ? "Kamera faqat https saytda yoki localhost da ishlaydi. Kodni qo'lda kiriting."
          : "Kamerani ochib bo'lmadi. Kodni qo'lda kiriting."
        );
      }
    })();

    return () => {
      stopped = true;
      clearInterval(timer);
      try { controls?.stop(); } catch {}
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []); // eslint-disable-line

  return (
    <Modal title="Shtrix-kod o'qish" onClose={onClose}>
      <div className={`scan-box ${ok ? "live" : ""}`}>
        <video ref={video} className="video" playsInline muted />
        {ok && <i className="scan-line" />}
      </div>
      <p className="muted">{msg}</p>
      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (manual.trim()) onDetect(manual.trim());
        }}
      >
        <input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Kodni qo'lda kiriting" inputMode="numeric" autoComplete="off" />
        <button className="btn primary">OK</button>
      </form>
    </Modal>
  );
}
