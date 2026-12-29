import { createPortal } from "react-dom";

// Chop etiladigan qism ilovadan alohida, <body> ichiga chiziladi.
// Ekranda yashirin turadi; chop etishda (styles.css, @media print) ilova yashirilib, faqat shu ko'rinadi.
// `page` — @page o'lchami: chek lentasi uchun "80mm auto", oddiy printer uchun "A4".
export function PrintPortal({ page, margin = "0", children }) {
  return createPortal(
    <div className="print-root">
      <style>{`@page { size: ${page}; margin: ${margin}; }`}</style>
      {children}
    </div>,
    document.body,
  );
}

export function usePref(key, fallback) {
  const read = () => {
    try {
      return localStorage.getItem(key) ?? fallback;
    } catch {
      return fallback;
    }
  };
  return [
    read,
    (value) => {
      try {
        localStorage.setItem(key, value);
      } catch {}
    },
  ];
}
