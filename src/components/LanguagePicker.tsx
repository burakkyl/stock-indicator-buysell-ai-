import { useMemo, useState } from 'react';
import { PLAY_STORE_LANGUAGES } from '../lib/i18n';

interface Props {
  open: boolean;
  currentLang: string;
  title: string;
  searchPlaceholder: string;
  onSelect: (code: string) => void;
  onClose: () => void;
}

export default function LanguagePicker({ open, currentLang, title, searchPlaceholder, onSelect, onClose }: Props) {
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return PLAY_STORE_LANGUAGES;
    return PLAY_STORE_LANGUAGES.filter(
      (l) =>
        l.native.toLowerCase().includes(query) ||
        l.english.toLowerCase().includes(query) ||
        l.code.toLowerCase().includes(query)
    );
  }, [q]);

  if (!open) return null;

  return (
    <div className="lang-overlay" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="lang-modal" onClick={(e) => e.stopPropagation()}>
        <div className="lang-modal-head">
          <div>
            <strong>{title}</strong>
            <small className="muted" style={{ display: 'block', fontSize: 11 }}>
              {PLAY_STORE_LANGUAGES.length} Google Play Store dili · Haberler anlık çevrilir
            </small>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Kapat">✕</button>
        </div>
        <input
          type="text"
          className="market-filter-input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={searchPlaceholder}
          autoFocus
        />
        <div className="lang-grid">
          {filtered.map((l) => (
            <button
              key={l.code}
              className={currentLang === l.code ? 'lang-item active' : 'lang-item'}
              onClick={() => { onSelect(l.code); onClose(); }}
            >
              <span className="lang-native">{l.native}</span>
              <span className="lang-meta">{l.english} · <em className="mono">{l.code}</em></span>
            </button>
          ))}
          {filtered.length === 0 && <p className="muted small" style={{ padding: 12 }}>Dil bulunamadı.</p>}
        </div>
      </div>
    </div>
  );
}
