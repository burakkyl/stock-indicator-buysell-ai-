import { ratingBand } from '../lib/rating';

/**
 * Yarım daire (semal) 5 üzerinden puan göstergesi.
 * 0 = Güçlü Satış (sol) … 2.5 = Nötr (orta) … 5 = Güçlü Alış (sağ).
 * Renk segmentleri: kırmızı → turuncu → gri → açık yeşil → yeşil.
 */

const SEGMENT_COLORS = ['#ef4444', '#f97316', '#64748b', '#4ade80', '#22c55e'];

const CX = 110;
const CY = 108;
const R = 82;
const STROKE = 18;

function point(angleDeg: number, radius: number): [number, number] {
  const rad = (angleDeg * Math.PI) / 180;
  return [CX + radius * Math.cos(rad), CY - radius * Math.sin(rad)];
}

function arcPath(fromDeg: number, toDeg: number, radius: number): string {
  const [x1, y1] = point(fromDeg, radius);
  const [x2, y2] = point(toDeg, radius);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

export default function RatingGauge({ rating }: { rating: number }) {
  const clamped = Math.max(0, Math.min(5, rating));
  const band = ratingBand(clamped);

  // 0 → sol (180°), 5 → sağ (0°)
  const needleDeg = 180 - (clamped / 5) * 180;
  const rad = (needleDeg * Math.PI) / 180;
  const tipLen = R - 26;
  const tipX = CX + tipLen * Math.cos(rad);
  const tipY = CY - tipLen * Math.sin(rad);
  const perp = rad + Math.PI / 2;
  const baseHalf = 6.5;
  const b1x = CX + baseHalf * Math.cos(perp);
  const b1y = CY - baseHalf * Math.sin(perp);
  const b2x = CX - baseHalf * Math.cos(perp);
  const b2y = CY + baseHalf * Math.sin(perp);
  // Kuyruk (ibre arkası)
  const tailLen = 14;
  const tailX = CX - tailLen * Math.cos(rad);
  const tailY = CY + tailLen * Math.sin(rad);

  const segSpan = 180 / 5;
  const gap = 2.5;

  return (
    <div className="rating-gauge" role="img" aria-label={`5 üzerinden ${clamped.toFixed(1)} — ${band.label}`}>
      <svg viewBox="0 0 220 122" width="100%" height="auto">
        {/* Arka plan yayı */}
        <path d={arcPath(180, 0, R)} stroke="#1e293b" strokeWidth={STROKE + 6} fill="none" strokeLinecap="round" />
        {/* Renkli 5 segment */}
        {SEGMENT_COLORS.map((color, i) => {
          const start = 180 - i * segSpan - gap / 2;
          const end = 180 - (i + 1) * segSpan + gap / 2;
          return (
            <path
              key={i}
              d={arcPath(start, end, R)}
              stroke={color}
              strokeWidth={STROKE}
              fill="none"
              strokeLinecap="butt"
              opacity={0.95}
            />
          );
        })}
        {/* Uç etiketleri: 0 (Satış) — 5 (Alış) */}
        <text x={CX - R - 2} y={CY + 16} textAnchor="middle" fontSize="12" fontWeight="800" fill="#94a3b8">0</text>
        <text x={CX + R + 2} y={CY + 16} textAnchor="middle" fontSize="12" fontWeight="800" fill="#94a3b8">5</text>
        <text x={CX - R - 2} y={CY + 29} textAnchor="middle" fontSize="8" fontWeight="700" fill="#ef4444">SATIŞ</text>
        <text x={CX + R + 2} y={CY + 29} textAnchor="middle" fontSize="8" fontWeight="700" fill="#22c55e">ALIŞ</text>
        {/* İbre */}
        <polygon points={`${tipX.toFixed(2)},${tipY.toFixed(2)} ${b1x.toFixed(2)},${b1y.toFixed(2)} ${tailX.toFixed(2)},${tailY.toFixed(2)} ${b2x.toFixed(2)},${b2y.toFixed(2)}`} fill="#f8fafc" stroke="#0b0f1a" strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx={CX} cy={CY} r="8" fill="#f8fafc" stroke="#0b0f1a" strokeWidth="2" />
      </svg>
      <div className="rating-gauge-value">
        <strong style={{ color: band.color }}>{clamped.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</strong>
        <span className="muted">/5</span>
      </div>
      <span className="pill" style={{ background: band.color + '22', color: band.color }}>{band.label}</span>
    </div>
  );
}
