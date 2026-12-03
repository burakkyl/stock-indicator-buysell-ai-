import type { SignalResult } from './types';

/**
 * 5 üzerinden puan:
 * 0.0 = Güçlü Satış  …  2.5 = Nötr  …  5.0 = Güçlü Alış
 * Skor sıkıştırılır (üstel 1.25 eğri): orta band genişler,
 * 4.5+ yalnızca gerçekten güçlü trendlerde çıkar — kimseye bedava 5 puan yok.
 */

export interface RatingBand {
  label: 'Güçlü Satış' | 'Satış' | 'Nötr' | 'Alış' | 'Güçlü Alış';
  color: string;
  description: string;
}

export function ratingFromScore(score: number): number {
  const clamped = Math.max(-100, Math.min(100, score));
  const mag = Math.pow(Math.abs(clamped) / 100, 1.25) * 2.5;
  return Math.round((2.5 + Math.sign(clamped) * mag) * 10) / 10;
}

export function ratingBand(rating: number): RatingBand {
  if (rating < 1) return { label: 'Güçlü Satış', color: '#e1556a', description: 'Satıcı baskısı çok güçlü — indikatörlerin büyük çoğunluğu satış yönünde.' };
  if (rating < 2) return { label: 'Satış', color: '#d98f4e', description: 'Satıcı baskısı baskın — göstergeler ağırlıklı olarak düşüşe işaret ediyor.' };
  if (rating < 3) return { label: 'Nötr', color: '#94a3b8', description: 'Alıcı ve satıcı dengeli — net bir yön yok, bekle ve izle.' };
  if (rating < 4) return { label: 'Alış', color: '#3ec98f', description: 'Alıcı baskısı baskın — göstergeler ağırlıklı olarak yükselişe işaret ediyor.' };
  return { label: 'Güçlü Alış', color: '#2fb87f', description: 'Alıcı baskısı çok güçlü — indikatörlerin büyük çoğunluğu alış yönünde.' };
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
