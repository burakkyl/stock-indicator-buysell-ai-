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
  omx: 'OMX NORDIC',
  tse: 'TSE',
  hkex: 'HKEX',
  krx: 'KRX',
  nse: 'NSE',
  tsx: 'TSX',
  asx: 'ASX',
  b3: 'B3',
  binance: 'CRYPTO',
  fx: 'FOREX',
  commodity: 'COMMODITIES',
};

const EXCHANGE_ORDER: Exchange[] = [
  'us', 'bist', 'xetra', 'euronext', 'lse', 'six', 'omx',
  'tse', 'hkex', 'krx', 'nse', 'tsx', 'asx', 'b3',
  'binance', 'fx', 'commodity',
];

function heatmapTileBg(pct: number): { bg: string; fg: string } {
  if (pct >= 3.0) return { bg: '#00c853', fg: '#ffffff' };
  if (pct >= 1.5) return { bg: '#16a34a', fg: '#ffffff' };
  if (pct >= 0.5) return { bg: '#15803d', fg: '#f0fdf4' };
  if (pct >= 0.1) return { bg: '#14532d', fg: '#dcfce7' };
  if (pct > -0.1) return { bg: '#262b36', fg: '#cbd5e1' };
  if (pct > -0.5) return { bg: '#7f1d1d', fg: '#fee2e2' };
  if (pct > -1.5) return { bg: '#991b1b', fg: '#fee2e2' };
  if (pct > -3.0) return { bg: '#dc2626', fg: '#ffffff' };
  return { bg: '#ef4444', fg: '#ffffff' };
}

interface Rect { x: number; y: number; w: number; h: number }
interface WeightedNode<T> { item: T; weight: number }
interface LayoutNode<T> extends Rect { item: T; weight: number }

/**
 * Gerçek Squarified Treemap yerleştiricisi (Bruls–Huizing–van Wijk):
 * Verilen (x, y, w, h) dikdörtgenini sıfır boşlukla, en kareye yakın alt dikdörtgenlere böler.
 */
function squarifyLayout<T>(nodes: WeightedNode<T>[], bounds: Rect): LayoutNode<T>[] {
  const valid = nodes.filter((n) => n.weight > 0).sort((a, b) => b.weight - a.weight);
  if (!valid.length || bounds.w <= 0 || bounds.h <= 0) return [];

  const totalWeight = valid.reduce((s, n) => s + n.weight, 0);
  const totalArea = bounds.w * bounds.h;
  const scaled = valid.map((n) => ({ ...n, area: (n.weight / totalWeight) * totalArea }));

  const out: LayoutNode<T>[] = [];
  let remaining = scaled;
  let rect = { ...bounds };

  const worstAspect = (row: typeof scaled, shortSide: number): number => {
    if (!row.length || shortSide <= 0) return Infinity;
    let sum = 0;
    let maxA = 0;
    let minA = Infinity;
    for (const r of row) {
      sum += r.area;
      if (r.area > maxA) maxA = r.area;
      if (r.area < minA) minA = r.area;
    }
    const s2 = sum * sum;
    const w2 = shortSide * shortSide;
    return Math.max((w2 * maxA) / s2, s2 / (w2 * minA));
  };

  const commitRow = (row: typeof scaled, box: Rect): Rect => {
    const sum = row.reduce((s, r) => s + r.area, 0);
    if (box.w >= box.h) {
      const colW = box.h > 0 ? sum / box.h : 0;
      let cy = box.y;
      for (const r of row) {
        const rh = colW > 0 ? r.area / colW : 0;
        out.push({ item: r.item, weight: r.weight, x: box.x, y: cy, w: colW, h: rh });
        cy += rh;
      }
      return { x: box.x + colW, y: box.y, w: Math.max(0, box.w - colW), h: box.h };
    } else {
      const rowH = box.w > 0 ? sum / box.w : 0;
      let cx = box.x;
      for (const r of row) {
        const rw = rowH > 0 ? r.area / rowH : 0;
        out.push({ item: r.item, weight: r.weight, x: cx, y: box.y, w: rw, h: rowH });
        cx += rw;
      }
      return { x: box.x, y: box.y + rowH, w: box.w, h: Math.max(0, box.h - rowH) };
    }
  };

  let row: typeof scaled = [];
  while (remaining.length > 0) {
    const shortSide = Math.min(rect.w, rect.h);
    const next = remaining[0];
    if (row.length === 0) {
      row = [next];
      remaining = remaining.slice(1);
    } else {
      const curWorst = worstAspect(row, shortSide);
      const nextWorst = worstAspect([...row, next], shortSide);
      if (nextWorst <= curWorst) {
        row = [...row, next];
        remaining = remaining.slice(1);
      } else {
        rect = commitRow(row, rect);
        row = [];
      }
    }
  }
  if (row.length > 0) commitRow(row, rect);
  return out;
}

function itemWeight(row: HeatmapRow, index: number): number {
  const abs = Math.abs(row.changePct ?? 0);
  // Lider semboller ve büyük hareketler Finviz/Gloom gibi belirgin büyük dikdörtgenler oluşturur
  const tierBonus = index < 4 ? 2.4 : index < 12 ? 1.55 : index < 24 ? 1.15 : 0.85;
  return tierBonus * (1 + Math.min(3.5, abs * 0.45));
}

function TreemapCanvas({
  rows,
  mode,
  onOpenSymbol,
  onSelectExchange,
  fullscreen,
}: {
  rows: HeatmapRow[];
  mode: 'overview' | 'single';
  onOpenSymbol: (symbol: string) => void;
  onSelectExchange?: (ex: Exchange) => void;
  fullscreen?: boolean;
}) {
  // Tek borsa / tek filtre modunda: tüm hisseleri büyüklü-küçüklü Squarified Treemap olarak yerleştir
  const singleNodes = useMemo(() => {
    if (mode !== 'single') return [];
    const sorted = [...rows]
      .sort((a, b) => Math.abs(b.changePct ?? 0) - Math.abs(a.changePct ?? 0))
      .slice(0, fullscreen ? 90 : 48);
    const weighted = sorted.map((item, idx) => ({ item, weight: itemWeight(item, idx) }));
    return squarifyLayout(weighted, { x: 0, y: 0, w: 100, h: 100 });
  }, [rows, mode, fullscreen]);

  // Genel Borsalar modunda: Her borsa bir sektör bloğu; içinde kendi hisseleri Squarified Treemap!
  const groupNodes = useMemo(() => {
    if (mode !== 'overview') return [];
    const byEx = new Map<Exchange, HeatmapRow[]>();
    for (const r of rows) {
      const list = byEx.get(r.def.exchange) || [];
      list.push(r);
      byEx.set(r.def.exchange, list);
    }
    const groups = [...byEx.entries()]
      .sort((a, b) => EXCHANGE_ORDER.indexOf(a[0]) - EXCHANGE_ORDER.indexOf(b[0]))
      .map(([ex, list]) => {
        const sorted = [...list].sort((a, b) => Math.abs(b.changePct ?? 0) - Math.abs(a.changePct ?? 0));
        const avg = sorted.reduce((s, r) => s + (r.changePct ?? 0), 0) / (sorted.length || 1);
        const cap = fullscreen ? 18 : 10;
        const picked = sorted.slice(0, cap);
        const weight = Math.max(4, Math.sqrt(sorted.length) * 3.5);
        return { item: { ex, label: EXCHANGE_LABEL[ex] || ex.toUpperCase(), avg, count: sorted.length, picked }, weight };
      });

    const outer = squarifyLayout(groups, { x: 0, y: 0, w: 100, h: 100 });
    return outer.map((g) => {
      const innerWeighted = g.item.picked.map((r, idx) => ({ item: r, weight: itemWeight(r, idx) }));
      const tiles = squarifyLayout(innerWeighted, { x: 0, y: 0, w: 100, h: 100 });
      return { ...g, tiles };
    });
  }, [rows, mode, fullscreen]);

  if (mode === 'single') {
    return (
      <div className={fullscreen ? 'tm-board tm-board-full' : 'tm-board'}>
        {singleNodes.map((n) => {
          const pct = n.item.changePct ?? 0;
          const { bg, fg } = heatmapTileBg(pct);
          const area = n.w * n.h;
          const showPct = area >= 18 && n.w >= 6 && n.h >= 7;
          const showName = area >= 110 && n.w >= 14 && n.h >= 14;
          const showSym = area >= 7 && n.w >= 4 && n.h >= 4.5;
          const fs = area >= 180 ? 15 : area >= 90 ? 12.5 : area >= 36 ? 10.5 : area >= 16 ? 9 : 7.5;
          return (
            <button
              key={n.item.def.symbol}
              className="tm-tile"
              onClick={() => onOpenSymbol(n.item.def.symbol)}
              style={{
                left: `${n.x}%`,
                top: `${n.y}%`,
                width: `${n.w}%`,
                height: `${n.h}%`,
                background: bg,
                color: fg,
              }}
              title={`${n.item.def.symbol} (${n.item.def.name}): ${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`}
            >
              {showSym && <span className="tm-sym" style={{ fontSize: fs }}>{n.item.def.symbol}</span>}
              {showName && <span className="tm-name">{n.item.def.name}</span>}
              {showPct && (
                <span className="tm-pct mono" style={{ fontSize: Math.max(7.5, fs - 2) }}>
                  {pct >= 0 ? '+' : ''}{pct.toFixed(2)}%
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={fullscreen ? 'tm-board tm-board-full' : 'tm-board'}>
      {groupNodes.map((g) => {
        const compactHead = g.w < 16 || g.h < 16;
        return (
          <div
            key={g.item.ex}
            className="tm-group"
            style={{ left: `${g.x}%`, top: `${g.y}%`, width: `${g.w}%`, height: `${g.h}%` }}
          >
            <button
              type="button"
              className="tm-group-head"
              onClick={() => onSelectExchange?.(g.item.ex)}
              title={`${g.item.label} (${g.item.count})`}
            >
              <span className="tm-group-title">{g.item.label}</span>
              {!compactHead && (
                <span className={`tm-group-avg mono ${g.item.avg >= 0 ? 'up' : 'down'}`}>
                  {g.item.avg >= 0 ? '+' : ''}{g.item.avg.toFixed(1)}%
                </span>
              )}
            </button>
            <div className="tm-group-body">
              {g.tiles.map((t) => {
                const pct = t.item.changePct ?? 0;
                const { bg, fg } = heatmapTileBg(pct);
                const approxW = (g.w * t.w) / 100;
                const approxH = (g.h * t.h) / 100;
                const approxArea = approxW * approxH;
                const showSym = approxW >= 3.8 && approxH >= 3.8 && approxArea >= 14;
                const showPct = approxW >= 6.5 && approxH >= 6.2 && approxArea >= 38;
                const fs = approxArea >= 120 ? 11.5 : approxArea >= 55 ? 9.5 : 8;
                return (
                  <button
                    key={t.item.def.symbol}
                    className="tm-tile"
                    onClick={() => onOpenSymbol(t.item.def.symbol)}
                    style={{
                      left: `${t.x}%`,
                      top: `${t.y}%`,
                      width: `${t.w}%`,
                      height: `${t.h}%`,
                      background: bg,
                      color: fg,
                    }}
                    title={`${t.item.def.symbol} (${t.item.def.name}): ${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`}
                  >
                    {showSym && <span className="tm-sym" style={{ fontSize: fs }}>{t.item.def.symbol}</span>}
                    {showPct && (
                      <span className="tm-pct mono" style={{ fontSize: Math.max(7, fs - 1.5) }}>
                        {pct >= 0 ? '+' : ''}{pct.toFixed(1)}%
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function MarketHeatmap({ rows, onOpenSymbol, dict, lockedExchange, title }: Props) {
  const [selectedEx, setSelectedEx] = useState<'overview' | 'all' | Exchange>(
    lockedExchange && lockedExchange !== 'all' ? lockedExchange : 'overview'
  );
  const [expanded, setExpanded] = useState(false);

  const activeEx: 'overview' | 'all' | Exchange =
    lockedExchange && lockedExchange !== 'all' ? lockedExchange : selectedEx;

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
    return [...map.values()]
      .map((x) => ({ ...x, avg: x.total ? x.avg / x.total : 0 }))
      .sort((a, b) => EXCHANGE_ORDER.indexOf(a.ex) - EXCHANGE_ORDER.indexOf(b.ex));
  }, [rows]);

  const activeRows = useMemo(() => {
    if (activeEx === 'overview' || activeEx === 'all') return rows;
    return rows.filter((r) => r.def.exchange === activeEx);
  }, [rows, activeEx]);

  const breadth = useMemo(() => {
    const up = activeRows.filter((r) => (r.changePct ?? 0) >= 0).length;
    const down = activeRows.length - up;
    const avg = activeRows.length ? activeRows.reduce((a, r) => a + (r.changePct ?? 0), 0) / activeRows.length : 0;
    const upPct = activeRows.length ? Math.round((up / activeRows.length) * 100) : 50;
    return { total: activeRows.length, up, down, avg, upPct };
  }, [activeRows]);

  if (!rows.length) return null;

  const mode: 'overview' | 'single' = activeEx === 'overview' ? 'overview' : 'single';

  const controls = (!lockedExchange || lockedExchange === 'all') && (
    <div className="tf-row chip-scroll" style={{ marginTop: 8, marginBottom: 8 }}>
      <button className={activeEx === 'overview' ? 'chip active' : 'chip'} onClick={() => setSelectedEx('overview')}>
        {dict.heatmapExchanges}
      </button>
      <button className={activeEx === 'all' ? 'chip active' : 'chip'} onClick={() => setSelectedEx('all')}>
        {dict.all} ({rows.length})
      </button>
      {exchangeSummaries.map((s) => (
        <button key={s.ex} className={activeEx === s.ex ? 'chip active' : 'chip'} onClick={() => setSelectedEx(s.ex)}>
          {s.label} <span className={s.avg >= 0 ? 'up' : 'down'} style={{ marginLeft: 4 }}>
            {s.avg >= 0 ? '▲' : '▼'}{Math.abs(s.avg).toFixed(1)}%
          </span>
        </button>
      ))}
    </div>
  );

  return (
    <>
      <section className="hm-panel" aria-label={title || dict.heatmapTitle}>
        <div className="hm-head">
          <div>
            <span className="hm-title">{title || dict.heatmapTitle}</span>
            <span className="hm-sub">
              {activeEx === 'overview'
                ? `${exchangeSummaries.length} · ${rows.length} sembol`
                : activeEx === 'all'
                  ? `${breadth.total} · ${dict.all}`
                  : `${EXCHANGE_LABEL[activeEx]} (${breadth.total})`}
            </span>
          </div>
          <div className="hm-summary-pills mono">
            <span className="hm-pill up">▲ {breadth.up}</span>
            <span className="hm-pill down">▼ {breadth.down}</span>
            <span className={`hm-pill ${breadth.avg >= 0 ? 'up' : 'down'}`}>
              {breadth.avg >= 0 ? '+' : ''}{breadth.avg.toFixed(2)}%
            </span>
            <button
              type="button"
              className="hm-expand-btn"
              onClick={() => setExpanded(true)}
              title="Tam ekran ısı haritası"
              aria-label="Tam ekran ısı haritası"
            >
              ⤢
            </button>
          </div>
        </div>

        <div className="hm-breadth-bar" aria-label={`${breadth.up} up, ${breadth.down} down`}>
          <i className="hm-bar-up" style={{ width: `${breadth.upPct}%` }} />
          <i className="hm-bar-down" style={{ width: `${100 - breadth.upPct}%` }} />
        </div>

        {controls}

        <TreemapCanvas
          rows={activeRows}
          mode={mode}
          onOpenSymbol={onOpenSymbol}
          onSelectExchange={(ex) => setSelectedEx(ex)}
        />

        <div className="hm-legend mono">
          <span style={{ background: '#ef4444' }}>-3%</span>
          <span style={{ background: '#991b1b' }}>-1%</span>
          <span style={{ background: '#262b36' }}>0%</span>
          <span style={{ background: '#15803d' }}>+1%</span>
          <span style={{ background: '#00c853' }}>+3%</span>
        </div>
      </section>

      {expanded && (
        <div className="tm-modal-overlay" role="dialog" aria-modal="true" aria-label={title || dict.heatmapTitle}>
          <div className="tm-modal-head">
            <div>
              <strong>{title || dict.heatmapTitle}</strong>
              <span className="mono" style={{ marginLeft: 10, fontSize: 12 }}>
                <span className="up">▲ {breadth.up}</span> · <span className="down">▼ {breadth.down}</span> · {breadth.avg >= 0 ? '+' : ''}{breadth.avg.toFixed(2)}%
              </span>
            </div>
            <button className="icon-btn" onClick={() => setExpanded(false)} aria-label="Kapat">✕</button>
          </div>
          <div className="tm-modal-controls">{controls}</div>
          <div className="tm-modal-body">
            <TreemapCanvas
              rows={activeRows}
              mode={mode}
              fullscreen
              onOpenSymbol={(sym) => { setExpanded(false); onOpenSymbol(sym); }}
              onSelectExchange={(ex) => setSelectedEx(ex)}
            />
          </div>
        </div>
      )}
    </>
  );
}
