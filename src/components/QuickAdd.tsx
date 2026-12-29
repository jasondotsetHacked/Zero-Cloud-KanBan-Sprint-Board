import { useMemo, useState } from 'react';
import { formatQuickAddHint, parseQuickAdd } from '../lib/quickAdd';

interface Props {
  error: string | null;
  onClose: () => void;
  onSubmit: (value: string) => void;
}

export function QuickAdd({ error, onClose, onSubmit }: Props) {
  const [value, setValue] = useState('');
  const parsed = useMemo(() => parseQuickAdd(value), [value]);

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div className="modal quickadd" role="dialog" aria-labelledby="quick-add-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="quick-add-title">Keyboard quick-add</h2>
        <p className="quick-preview">
          Tokens: <span className="mono">#tag</span> <span className="mono">!P0</span>{' '}
          <span className="mono">@3pts</span> <span className="mono">&gt;KB-1</span>
        </p>
        {error ? <div className="error">{error}</div> : null}
        <input
          autoFocus
          value={value}
          placeholder="Fix auth race #backend !P0 @3pts >KB-1"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              onSubmit(value);
            }
            if (event.key === 'Escape') onClose();
          }}
        />
        <div className="quick-preview">
          {value.trim()
            ? parsed.errors[0] ?? `${parsed.title || '…'} · ${formatQuickAddHint(parsed)}`
            : 'Press Enter to drop the card into Backlog'}
        </div>
      </div>
    </div>
  );
}
