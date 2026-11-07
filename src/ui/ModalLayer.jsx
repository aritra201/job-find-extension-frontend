import { createPortal } from "react-dom";

/**
 * Renders modal UI at document.body so nested dialogs are not clipped or double-stacked.
 */
export function ModalLayer({ children, backdropClassName = "modal-backdrop" }) {
  if (typeof document === "undefined") {
    return null;
  }
  return createPortal(
    <div className={backdropClassName} role="presentation">
      {children}
    </div>,
    document.body,
  );
}
