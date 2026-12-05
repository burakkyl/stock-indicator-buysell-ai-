import { useMemo, useState } from 'react';
import type { Exchange, SymbolDef } from '../lib/types';
import type { UiDict } from '../lib/i18n';

export interface HeatmapRow {
  def: SymbolDef;
  price: number;
  changePct: number | null;
}

interface Props {
  rows: HeatmapRow[];
  onOpenSymbol: (symbol: string) => void;
  dict: UiDict;
  /** Sabit bir borsa kodu seçiliyse sadece o borsanın ısı haritasını açabilir veya genel modda tüm borsaları gösterir */
  lockedExchange?: Exchange | 'all';
  title?: string;
}

const EXCHANGE_LABEL: Record<Exchange, string> = {
  bist: 'BIST',
  us: 'NYSE · NASDAQ',
  xetra: 'XETRA',
  euronext: 'Euronext',
  lse: 'LSE',
  six: 'SIX',
  omx: 'OMX Nordic',
  tse: 'TSE',
  hkex: 'HKEX',
  krx: 'KRX',
  nse: 'NSE',
  tsx: 'TSX',
  asx: 'ASX',
  b3: 'B3',
  binance: 'Binance',
  fx: 'Forex',
  commodity: 'Commodities',
};

const EXCHANGE_ORDER: Exchange[] = [
  'bist', 'us', 'xetra', 'euronext', 'lse', 'six', 'omx',
  'tse', 'hkex', 'krx', 'nse', 'tsx', 'asx', 'b3',
  'binance', 'fx', 'commodity',
];

function tileColors(pct: number): { bg: string; border: string; text: string } {
  const abs = Math.abs(pct);
  if (pct >= 0) {
    if (abs >= 3) return { bg: 'linear-gradient(135deg, #065f46, #047857)', border: '#10b981', text: '#ecfdf5' };
    if (abs >= 1.2) return { bg: 'linear-gradient(135deg, #047857, #059669)', border: '#34d399', text: '#ecfdf5' };
    if (abs >= 0.3) return { bg: 'rgba(16, 185, 129, 0.22)', border: 'rgba(16, 185, 129, 0.55)', text: 'var(--up)' };
    return { bg: 'rgba(16, 185, 129, 0.11)', border: 'rgba(16, 185, 129, 0.32)', text: 'var(--up)' };
  }
  if (abs >= 3) return { bg: 'linear-gradient(135deg, #881337, #9f1239)', border: '#f43f5e', text: '#fff1f2' };
  if (abs >= 1.2) return { bg: 'linear-gradient(135deg, #9f1239, #be123c)', border: '#fb7185', text: '#fff1f2' };
  if (abs >= 0.3) return { bg: 'rgba(244, 63, 94, 0.22)', border: 'rgba(244, 63, 94, 0.55)', text: 'var(--down)' };
  return { bg: 'rgba(244, 63, 94, 0.11)', border: 'rgba(244, 63, 94, 0.32)', text: 'var(--down)' };
}

export default function MarketHeatmap({ rows, onOpenSymbol, dict, lockedExchange, title }: Props) {
  const [selectedEx, setSelectedEx] = useState<'overview' | 'all' | Exchange>(
    lockedExchange && lockedExchange !== 'all' ? lockedExchange : 'overview'
  );

  const activeEx: 'overview' | 'all' | Exchange =
    lockedExchange && lockedExchange !== 'all' ? lockedExchange : selectedEx;

  // Borsa bazında yeşil/kırmızı özet istatistikleri
  const exchangeSummaries = useMemo(() => {
    const map = new Map<Exchange, { ex: Exchange; label: string; total: number; up: number; down: number; avg: number }>();
    for (const r of rows) {
      const chg = r.changePct ?? 0;
      const cur = map.get(r.def.exchange) || {
        ex: r.def.exchange,
        label: EXCHANGE_LABEL[r.def.exchange] || r.def.exchange.toUpperCase(),
        total: 0,
        up: 0,
        down: 0,
        avg: 0,
      };
      cur.total += 1;
      if (chg >= 0) cur.up += 1;
      else cur.down += 1;
      cur.avg += chg;
      map.set(r.def.exchange, cur);
    }
    const list = [...map.values()].map((x) => ({ ...x, avg: x.total ? x.avg / x.total : 0 }));
    list.sort((a, b) => EXCHANGE_ORDER.indexOf(a.ex) - EXCHANGE_ORDER.indexOf(b.ex));
    return list;
  }, [rows]);

  const visibleTiles = useMemo(() => {
    const filtered = activeEx === 'overview' || activeEx === 'all'
      ? rows
      : rows.filter((r) => r.def.exchange === activeEx);
    // En büyük mutlak hareketten küçüğe sırala; genel görünümde ilk 36 önemli kutuyu göster
    const sorted = [...filtered].sort((a, b) => Math.abs(b.changePct ?? 0) - Math.abs(a.changePct ?? 0));
    return activeEx === 'all' ? sorted.slice(0, 40) : sorted.slice(0, 48);
  }, [rows, activeEx]);

  const breadthTotals = useMemo(() => {
    const list = activeEx === 'overview' || activeEx === 'all'
      ? rows
      : rows.filter((r) => r.def.exchange === activeEx);
    const up = list.filter((r) => (r.changePct ?? 0) >= 0).length;
    const down = list.length - up;
    const avg = list.length ? list.reduce((a, r) => a + (r.changePct ?? 0), 0) / list.length : 0;
    const upPct = list.length ? Math.round((up / list.length) * 100) : 50;
    return { total: list.length, up, down, avg, upPct };
  }, [rows, activeEx]);

  if (!rows.length) return null;

  return (
    <section className="hm-panel" aria-label={title || dict.heatmapTitle}>
      <div className="hm-head">
        <div>
          <span className="hm-title">{title || dict.heatmapTitle}</span>
          <span className="hm-sub">
            {activeEx === 'overview'
              ? `${exchangeSummaries.length} ${dict.heatmapExchanges}`
              : activeEx === 'all'
                ? `${breadthTotals.total} · ${dict.all}`
                : `${EXCHANGE_LABEL[activeEx]} (${breadthTotals.total})`}
          </span>
        </div>
        <div className="hm-summary-pills mono">
          <span className="hm-pill up">▲ {breadthTotals.up}</span>
          <span className="hm-pill down">▼ {breadthTotals.down}</span>
          <span className={`hm-pill ${breadthTotals.avg >= 0 ? 'up' : 'down'}`}>
            {breadthTotals.avg >= 0 ? '+' : ''}{breadthTotals.avg.toFixed(2)}%
          </span>
        </div>
      </div>

      {/* Genişlik (Yeşil vs Kırmızı) barı */}
      <div className="hm-breadth-bar" aria-label={`${breadthTotals.up} up, ${breadthTotals.down} down`}>
        <i className="hm-bar-up" style={{ width: `${breadthTotals.upPct}%` }} />
        <i className="hm-bar-down" style={{ width: `${100 - breadthTotals.upPct}%` }} />
      </div>

      {/* Borsa / Görünüm seçici */}
      {(!lockedExchange || lockedExchange === 'all') && (
        <div className="tf-row chip-scroll" style={{ marginTop: 8, marginBottom: 8 }}>
          <button
            className={activeEx === 'overview' ? 'chip active' : 'chip'}
            onClick={() => setSelectedEx('overview')}
          >
            {dict.heatmapExchanges}
          </button>
          <button
            className={activeEx === 'all' ? 'chip active' : 'chip'}
            onClick={() => setSelectedEx('all')}
          >
            {dict.all} ({rows.length})
          </button>
          {exchangeSummaries.map((s) => (
            <button
              key={s.ex}
              className={activeEx === s.ex ? 'chip active' : 'chip'}
              onClick={() => setSelectedEx(s.ex)}
            >
              {s.label} <span className={s.avg >= 0 ? 'up' : 'down'} style={{ marginLeft: 4 }}>
                {s.avg >= 0 ? '▲' : '▼'}{Math.abs(s.avg).toFixed(1)}%
              </span>
            </button>
          ))}
        </div>
      )}

      {/* 1. Mod: Tüm Borsalar Yeşil/Kırmızı Özet Tablosu */}
      {activeEx === 'overview' ? (
        <div className="hm-ex-grid">
          {exchangeSummaries.map((s) => {
            const upRatio = s.total ? Math.round((s.up / s.total) * 100) : 50;
            const tone = tileColors(s.avg);
            return (
              <button
                key={s.ex}
                className="hm-ex-card"
                onClick={() => setSelectedEx(s.ex)}
                style={{ borderColor: tone.border }}
              >
                <div className="hm-ex-top">
                  <strong>{s.label}</strong>
                  <span className={`mono ${s.avg >= 0 ? 'up' : 'down'}`} style={{ fontWeight: 800, fontSize: 12 }}>
                    {s.avg >= 0 ? '+' : ''}{s.avg.toFixed(2)}%
                  </span>
                </div>
                <div className="hm-ex-bar">
                  <i className="hm-bar-up" style={{ width: `${upRatio}%` }} />
                  <i className="hm-bar-down" style={{ width: `${100 - upRatio}%` }} />
                </div>
                <div className="hm-ex-foot mono">
                  <span className="up">▲{s.up}</span>
                  <span className="muted">{s.total}</span>
                  <span className="down">▼{s.down}</span>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        /* 2. Mod: Seçili Borsa veya Genel Sembollerin Yeşil/Kırmızı Isı Haritası Kutuları */
        <div className="hm-tiles-grid">
          {visibleTiles.map((r) => {
            const pct = r.changePct ?? 0;
            const tone = tileColors(pct);
            return (
              <button
                key={r.def.symbol}
                className="hm-tile"
                onClick={() => onOpenSymbol(r.def.symbol)}
                style={{ background: tone.bg, borderColor: tone.border, color: tone.text }}
                title={`${r.def.symbol} — ${r.def.name}`}
              >
                <span className="hm-tile-sym">{r.def.symbol}</span>
                <span className="hm-tile-pct mono">{pct >= 0 ? '+' : ''}{pct.toFixed(2)}%</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
