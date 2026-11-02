import { useEffect, useRef } from "react";
import ApprovalCard from "./ApprovalCard.jsx";

function ApprovalsDrawer({ open, onClose, approvals, loading, onDecide, onOpenActivity }) {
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
            <div>
              <p className="eyebrow">SAFETY CONTROL</p>
              <h3 id="approvals-drawer-title">Pending approvals</h3>
            </div>
            <button className="drawer-close" onClick={onClose} aria-label="Close approvals">×</button>
          </header>
          <p className="description">
            Review exactly which tool will run and with which arguments. Runner, messaging,
            Terraform, and privileged actions also need your approval passphrase.
          </p>
          {loading && approvals.length === 0 && <p className="description">Loading approvals…</p>}
          {!loading && approvals.length === 0 && (
            <p className="empty-state">Nothing is waiting for you. New requests appear here automatically.</p>
          )}
          <div className="approval-grid">
            {approvals.map((item) => <ApprovalCard key={item.id} item={item} onDecide={onDecide} />)}
          </div>
          <button className="link-button" onClick={() => { onClose(); onOpenActivity(); }}>
            Open full audit log
          </button>
        </div>
      )}
    </dialog>
  );
}

export default ApprovalsDrawer;
