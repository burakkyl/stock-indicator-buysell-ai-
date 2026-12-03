import type { SignalResult } from './types';

/**
 * 5 üzerinden puan:
 * 0.0 = Güçlü Satış  …  2.5 = Nötr  …  5.0 = Güçlü Alış
 * Sinyal motorunun -100..+100 skorundan doğrudan türetilir
 * (lineer ölçekleme + 0.1 yuvarlama). Yani ölçüm tutarlı ve açıklayıcıdır:
 *   skor -100 → 0.0 | skor 0 → 2.5 | skor +100 → 5.0
 */

export interface RatingBand {
  label: 'Güçlü Satış' | 'Satış' | 'Nötr' | 'Alış' | 'Güçlü Alış';
  color: string;
  description: string;
}

export function ratingFromScore(score: number): number {
  const clamped = Math.max(-100, Math.min(100, score));
  return Math.round(((clamped + 100) / 200) * 5 * 10) / 10;
}

export function ratingBand(rating: number): RatingBand {
  if (rating < 1) return { label: 'Güçlü Satış', color: '#ef4444', description: 'Satıcı baskısı çok güçlü — indikatörlerin büyük çoğunluğu satış yönünde.' };
  if (rating < 2) return { label: 'Satış', color: '#f97316', description: 'Satıcı baskısı baskın — göstergeler ağırlıklı olarak düşüşe işaret ediyor.' };
  if (rating < 3) return { label: 'Nötr', color: '#94a3b8', description: 'Alıcı ve satıcı dengeli — net bir yön yok, bekle ve izle.' };
  if (rating < 4) return { label: 'Alış', color: '#4ade80', description: 'Alıcı baskısı baskın — göstergeler ağırlıklı olarak yükselişe işaret ediyor.' };
  return { label: 'Güçlü Alış', color: '#22c55e', description: 'Alıcı baskısı çok güçlü — indikatörlerin büyük çoğunluğu alış yönünde.' };
}

export interface RatingResult {
  value: number;      // 0.0 - 5.0 (0.1 adımlar)
  band: RatingBand;
  /** "5 üzerinden 4,3 — Alış" gibi hazır metin */
  text: string;
}

export function computeRating(signal: SignalResult): RatingResult {
  const value = ratingFromScore(signal.score);
  const band = ratingBand(value);
  const text = `5 üzerinden ${value.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} — ${band.label}`;
  return { value, band, text };
}
