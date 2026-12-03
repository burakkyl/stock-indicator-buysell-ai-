import { ratingBand } from '../lib/rating';

/**
 * Yarım daire (semal) 5 üzerinden puan göstergesi.
 * 0 = Güçlü Satış (sol) … 2.5 = Nötr (orta) … 5 = Güçlü Alış (sağ).
 * İbre CSS dönüşümüyle animasyonlu süpürülür (cubic-bezier yay).
 */

const SEGMENT_COLORS = ['#e1556a', '#e2a63d', '#7c8aa3', '#2fa36b', '#0f7a4d'];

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

  // İbre yukarı bakar; 0 → -90° (sol), 2.5 → 0°, 5 → +90° (sağ)
  const rotation = (clamped / 5) * 180 - 90;
  const tipLen = R - 26;

  const segSpan = 180 / 5;
  const gap = 2.5;

  return (
    <div className="rating-gauge" role="img" aria-label={`5 üzerinden ${clamped.toFixed(1)} — ${band.label}`}>
      <svg viewBox="0 0 220 122" width="100%" height="auto">
        {/* Arka plan yayı */}
        <path d={arcPath(180, 0, R)} stroke="#e2e8f0" strokeWidth={STROKE + 6} fill="none" strokeLinecap="round" />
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
        <text x={CX - R - 2} y={CY + 16} textAnchor="middle" fontSize="12" fontWeight="800" fill="#7c8aa3">0</text>
        <text x={CX + R + 2} y={CY + 16} textAnchor="middle" fontSize="12" fontWeight="800" fill="#7c8aa3">5</text>
        <text x={CX - R - 2} y={CY + 29} textAnchor="middle" fontSize="8" fontWeight="700" fill="#d6455e" letterSpacing="1">SATIŞ</text>
        <text x={CX + R + 2} y={CY + 29} textAnchor="middle" fontSize="8" fontWeight="700" fill="#0f9d63" letterSpacing="1">ALIŞ</text>
        {/* İbre — animasyonlu süpürme */}
        <g
          style={{
            transform: `rotate(${rotation}deg)`,
            transformOrigin: `${CX}px ${CY}px`,
            transition: 'transform .9s cubic-bezier(.34,1.56,.64,1)',
          }}
        >
          <polygon
            points={`${CX},${CY - tipLen} ${CX + 6.4},${CY + 2} ${CX},${CY + 14} ${CX - 6.4},${CY + 2}`}
            fill="#182338"
            stroke="#ffffff"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </g>
        <circle cx={CX} cy={CY} r="8.5" fill="#182338" stroke="#ffffff" strokeWidth="2.2" />
        <circle cx={CX} cy={CY} r="3" fill="#ffffff" />
      </svg>
      <div className="rating-gauge-value">
        <strong style={{ color: band.color }} className="mono">{clamped.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</strong>
        <span className="muted">/5</span>
      </div>
      <span className="pill" style={{ background: band.color + '22', color: band.color }}>{band.label}</span>
    </div>
  );
}
