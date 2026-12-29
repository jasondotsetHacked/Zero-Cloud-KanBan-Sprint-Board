interface Props {
  onClose: () => void;
}

export function ShortcutsModal({ onClose }: Props) {
  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div className="modal" role="dialog" aria-labelledby="shortcuts-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="shortcuts-title">Keyboard shortcuts</h2>
        <dl className="shortcuts">
          <dt>
            <kbd>N</kbd>
          </dt>
          <dd>Open keyboard quick-add</dd>
          <dt>
            <kbd>/</kbd>
          </dt>
          <dd>Focus search / filter</dd>
          <dt>
            <kbd>?</kbd>
          </dt>
          <dd>Show this shortcut list</dd>
          <dt>
            <kbd>Esc</kbd>
          </dt>
          <dd>Close modal, clear path highlight, or blur search</dd>
          <dt>
            <kbd>⌘/Ctrl</kbd> + <kbd>S</kbd>
          </dt>
          <dd>Save the linked portable file (or download if none is linked)</dd>
        </dl>
        <p className="quick-preview">
          Quick-add syntax: <span className="mono">Fix auth race #backend !P0 @3pts &gt;KB-1</span>
        </p>
        <div className="modal-actions">
          <span />
          <button type="button" className="btn primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
