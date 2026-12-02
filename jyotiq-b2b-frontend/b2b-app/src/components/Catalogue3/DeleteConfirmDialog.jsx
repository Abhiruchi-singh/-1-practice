import React from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { useCatalogue3T } from './catalogue3I18n';

export default function DeleteConfirmDialog({
  open,
  title,
  body,
  onCancel,
  onConfirm,
  deleting,
}) {
  const tx = useCatalogue3T();

  if (!open) return null;

  return (
    <div
      className="catalog-overlay"
      onClick={() => (deleting ? null : onCancel())}
      role="button"
      tabIndex={0}
      onKeyDown={() => {}}
    >
      <div className="catalog-confirm" onClick={(e) => e.stopPropagation()} role="presentation">
        <div className="catalog-confirm-title">{title}</div>
        <div className="catalog-confirm-body">{body}</div>
        <div className="catalog-confirm-actions">
          <button className="catalog-btn-ghost" onClick={onCancel} disabled={deleting} type="button">
            {tx('cancel')}
          </button>
          <button className="catalog-btn-danger" onClick={onConfirm} disabled={deleting} type="button">
            {deleting ? <Loader2 className="catalog-spinner" size={16} /> : <Trash2 size={16} />}
            {tx('delete')}
          </button>
        </div>
      </div>
    </div>
  );
}
