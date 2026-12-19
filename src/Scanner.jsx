import { useEffect, useRef, useState } from "react";
import { Modal } from "./ui.jsx";

// Telefon kamerasi bilan shtrix-kod o'qish (Chrome/Android BarcodeDetector). Boshqa brauzerda qo'lda kiritiladi.
export default function Scanner({ onDetect, onClose }) {
  const video = useRef(null);
  const [msg, setMsg] = useState("Kamera ochilmoqda…");
  const [manual, setManual] = useState("");

  useEffect(() => {
    let stream, timer, stopped = false;
    (async () => {
      if (!("BarcodeDetector" in window) || !navigator.mediaDevices?.getUserMedia) {
        setMsg("Bu brauzer kamera orqali o'qishni qo'llamaydi. Kodni qo'lda kiriting.");
        return;
      }
      try {
        const detector = new window.BarcodeDetector();
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        video.current.srcObject = stream;
        await video.current.play();
        setMsg("Shtrix-kodni kamera oldiga tuting");
        timer = setInterval(async () => {
          try {
            const found = await detector.detect(video.current);
            if (found.length) {
              clearInterval(timer);
              onDetect(found[0].rawValue);
            }
          } catch {}
        }, 400);
      } catch {
        setMsg("Kameraga ruxsat berilmadi (telefonda sayt https yoki localhost bo'lishi kerak). Kodni qo'lda kiriting.");
      }
    })();
    return () => {
      stopped = true;
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []); // eslint-disable-line

  return (
    <Modal title="Shtrix-kod o'qish" onClose={onClose}>
      <video ref={video} className="video" playsInline muted />
      <p className="muted">{msg}</p>
      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (manual.trim()) onDetect(manual.trim());
        }}
      >
        <input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Kodni qo'lda kiriting" inputMode="numeric" />
        <button className="btn primary">OK</button>
      </form>
    </Modal>
  );
}
