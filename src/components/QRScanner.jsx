import React, { useEffect, useId, useRef } from "react";
import { Html5Qrcode } from "html5-qrcode";

const scannerRuns = new Map();

export default function QRScanner({ onScan, onClose }) {
  const id = useId().replace(/:/g, "");
  const callbacks = useRef({ onScan, onClose });
  callbacks.current = { onScan, onClose };

  useEffect(() => {
    const scanner = new Html5Qrcode(id);
    let disposed = false;
    let scanHandled = false;
    let stopPromise = null;

    const stopScanner = () => {
      if (!scanner.isScanning) return Promise.resolve();
      if (!stopPromise) {
        stopPromise = Promise.resolve()
          .then(() => scanner.stop())
          .catch(() => {});
      }
      return stopPromise;
    };

    const previousRun = scannerRuns.get(id) || Promise.resolve();
    const runPromise = previousRun.catch(() => {}).then(async () => {
      if (disposed) return;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 230, height: 230 } },
        async (decodedText) => {
          if (scanHandled || disposed) return;
          scanHandled = true;
          await stopScanner();
          if (!disposed) callbacks.current.onScan(decodedText);
        },
        () => {}
      );
      if (disposed) await stopScanner();
    });
    scannerRuns.set(id, runPromise);
    runPromise.catch(() => {});

    return () => {
      disposed = true;
      void runPromise.then(() => {
        if (scannerRuns.get(id) === runPromise) scannerRuns.delete(id);
        return stopScanner();
      }, () => {
        if (scannerRuns.get(id) === runPromise) scannerRuns.delete(id);
        return stopScanner();
      });
    };
  }, [id]);

  return (
    <div className="scanner-wrap">
      <div id={id} />
      <button className="secondary" onClick={() => callbacks.current.onClose()}>
        Close scanner
      </button>
    </div>
  );
}
