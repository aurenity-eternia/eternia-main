import React from "react";
import { useEffect, useId } from "react";
import { Html5Qrcode } from "html5-qrcode";

export default function QRScanner({ onScan, onClose }) {
  const id = useId().replace(/:/g, "");
  useEffect(() => {
    const scanner = new Html5Qrcode(id);
    scanner.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 230, height: 230 } },
      async (decodedText) => {
        await scanner.stop().catch(() => {});
        onScan(decodedText);
      },
      () => {}
    ).catch(() => {});
    return () => { scanner.stop().catch(() => {}); };
  }, [id, onScan]);
  return <div className="scanner-wrap"><div id={id} /><button className="secondary" onClick={onClose}>Close scanner</button></div>;
}
