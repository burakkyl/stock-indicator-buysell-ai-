import { ratingBand, type RatingBand } from '../lib/rating';

const SHORT: Record<RatingBand['label'], string> = {
  'Güçlü Satış': 'Güçlü Sat',
  'Satış': 'Sat',
  'Nötr': 'Nötr',
  'Alış': 'Al',
  'Güçlü Alış': 'Güçlü Al',
};

interface RatingPillProps {
  value: number;      // 0-5
  label?: boolean;    // metni göster (varsayılan true)
  className?: string;
}

/** 5 üzerinden puanı, band rengiyle birlikte liste ya da kart içinde gösterir. */
export default function RatingPill({ value, label = true, className }: RatingPillProps) {
  const band = ratingBand(value);
  const short = SHORT[band.label];
  return (
    <span
      className={`pill sm ${className ?? ''}`.trim()}
      style={{
        background: band.color + '22',
        color: band.color,
        border: `1px solid ${band.color}55`,
      }}
    >
      {value.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}{label ? ` ${short}` : ''}
    </span>
  );
}
