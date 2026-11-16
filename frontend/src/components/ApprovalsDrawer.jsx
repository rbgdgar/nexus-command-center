import Icon from "./Icon.jsx";
import { useEffect, useRef } from "react";
import ApprovalCard from "./ApprovalCard.jsx";

function ApprovalsDrawer({ open, onClose, approvals, loading, onDecide, onOpenActivity, readOnly = false }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="approvals-drawer"
      aria-labelledby="approvals-drawer-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === dialogRef.current) onClose(); }}
    >
      {open && (
        <div className="approvals-drawer-body">
          <header>
            <h2 id="approvals-drawer-title">Needs your sign-off</h2>
            <button className="icon-button" onClick={onClose} aria-label="Close approvals"><Icon name="close" /></button>
          </header>
          <p className="description">
            Each request shows the exact tool and arguments. Nothing runs until you approve it.
            Runner, messaging, Terraform and privileged actions also ask for your approval passphrase.
          </p>
          {loading && approvals.length === 0 && <p className="description">Loading approvals…</p>}
          {!loading && approvals.length === 0 && (
            <p className="empty-state">Nothing is waiting for you. New requests appear here on their own.</p>
          )}
          <div className="approval-list">
            {approvals.map((item) => <ApprovalCard key={item.id} item={item} onDecide={onDecide} readOnly={readOnly} />)}
          </div>
          <button className="link-button" onClick={() => { onClose(); onOpenActivity(); }}>
            Open the full activity log
          </button>
        </div>
      )}
    </dialog>
  );
}

export default ApprovalsDrawer;
