import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { createPortal } from "react-dom";

const CallWindow = forwardRef(function CallWindow({
  children,
  title,
  wrapperClassName = "",
  onOpenChange,
  onBlocked,
}, ref) {
  const popupRef = useRef(null);
  const onOpenChangeRef = useRef(onOpenChange);
  const onBlockedRef = useRef(onBlocked);
  const [portalRoot, setPortalRoot] = useState(null);

  onOpenChangeRef.current = onOpenChange;
  onBlockedRef.current = onBlocked;

  const clearPopupState = useCallback((popup) => {
    if (popupRef.current !== popup) return;
    popupRef.current = null;
    setPortalRoot(null);
    onOpenChangeRef.current?.(false);
  }, []);

  const close = useCallback(() => {
    const popup = popupRef.current;
    if (!popup) return;
    popupRef.current = null;
    if (!popup.closed) popup.close();
    setPortalRoot(null);
    onOpenChangeRef.current?.(false);
  }, []);

  const open = useCallback(() => {
    if (popupRef.current && !popupRef.current.closed) {
      popupRef.current.focus();
      return true;
    }

    const popup = window.open(
      "",
      "_blank",
      "popup=yes,width=1100,height=820,resizable=yes,scrollbars=yes"
    );
    if (!popup) {
      onBlockedRef.current?.();
      return false;
    }

    popupRef.current = popup;
    const popupDocument = popup.document;
    popupDocument.open();
    popupDocument.write(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head><body><div id="etn-call-window-root"></div></body></html>`);
    popupDocument.close();

    document.querySelectorAll('link[rel="stylesheet"], style').forEach((styleNode) => {
      popupDocument.head.appendChild(styleNode.cloneNode(true));
    });
    const windowStyle = popupDocument.createElement("style");
    windowStyle.textContent = "html,body,#etn-call-window-root{min-height:100%;margin:0}body{box-sizing:border-box;padding:20px;background:#120d1b;color:#f8f5ff;font-family:Inter,Arial,sans-serif}#etn-call-window-root{max-width:1180px;margin:0 auto}";
    popupDocument.head.appendChild(windowStyle);

    popup.addEventListener("pagehide", () => clearPopupState(popup), { once: true });
    popup.addEventListener("beforeunload", () => clearPopupState(popup), { once: true });
    setPortalRoot(popupDocument.getElementById("etn-call-window-root"));
    onOpenChangeRef.current?.(true);
    popup.focus();
    return true;
  }, [clearPopupState, title]);

  useImperativeHandle(ref, () => ({ open, close }), [close, open]);

  useEffect(() => () => {
    const popup = popupRef.current;
    popupRef.current = null;
    if (popup && !popup.closed) popup.close();
  }, []);

  if (!portalRoot) return children;
  return createPortal(
    <div className={wrapperClassName}>{children || <p>Connecting to the call…</p>}</div>,
    portalRoot
  );
});

export default CallWindow;
