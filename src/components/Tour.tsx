import { useEffect, useState } from 'react';
import { translateTexts } from '../lib/i18n';

/**
 * İlk açılış rehberi — 4 adımda uygulamayı anlatır; üstteki ? düğmesiyle her zaman tekrar açılır.
 */

export const TOUR_KEY = 'stockai-tour-v1';
export const hasSeenTour = () => { try { return localStorage.getItem(TOUR_KEY) === '1'; } catch { return false; } };
export const markTourSeen = () => { try { localStorage.setItem(TOUR_KEY, '1'); } catch { /* yut */ } };

const STEPS = [
  {
    icon: '01',
    title: 'Önce arayın veya seçin',
    text: 'En üstteki arama çubuğuna “THYAO”, “BTC” ya da “altın” yazın. Veya Ana Sayfa’da Kripto / Forex / Hisse / Emtia sekmelerinden bir listeye göz atın.',
  },
  {
    icon: '02',
    title: 'Birime dokunun',
    text: 'Listedeki herhangi bir hisse, coin veya birime tek dokunuş — tam ekran detay sayfası açılır: grafik, indikatörler ve AI yorumu tek yerde.',
  },
  {
    icon: '03',
    title: 'Puanı ve sinyalleri okuyun',
    text: 'İbreli kadran 5 üzerinden anlık puanı gösterir: 0 = Güçlü Satış, 2.5 = Nötr, 5 = Güçlü Alış. Aşağıda her indikatörün AL / SAT oyu tek tek listelenir.',
  },
  {
    icon: '04',
    title: 'AI’nın yorumunu okuyun',
    text: 'AI sembolü skorlar (0–100), risk seviyesini söyler ve düz cümlelerle ne yapmanızın mantıklı olduğunu anlatır. Haberler sekmesi piyasa nabzını verir.',
  },
];

export default function Tour({ onClose, lang = 'tr' }: { onClose: () => void; lang?: string }) {
  const [step, setStep] = useState(0);
  const [steps, setSteps] = useState(STEPS);
  useEffect(() => {
    if (lang === 'tr') { setSteps(STEPS); return; }
    let alive = true;
    const flat = STEPS.flatMap((x) => [x.title, x.text]);
    translateTexts(flat, lang).then((tr) => {
      if (!alive) return;
      setSteps(STEPS.map((x, idx) => ({
        ...x,
        title: tr[idx * 2] || x.title,
        text: tr[idx * 2 + 1] || x.text,
      })));
    });
    return () => { alive = false; };
  }, [lang]);

  const last = step === steps.length - 1;
  const s = steps[step];

  const finish = () => { markTourSeen(); onClose(); };

  return (
    <div className="tour-overlay" role="dialog" aria-modal="true" aria-label="Uygulama turu">
      <div className="tour-card" key={step}>
        <div className="tour-emoji">{s.icon}</div>
        <h2 className="tour-title">{s.title}</h2>
        <p className="tour-text">{s.text}</p>

        <div className="tour-dots" aria-hidden="true">
          {STEPS.map((_, i) => <span key={i} className={i === step ? 'tour-dot active' : 'tour-dot'} />)}
        </div>

        <div className="tour-actions">
          {!last && <button className="tour-skip" onClick={finish}>Atla</button>}
          <button className="tour-next" onClick={() => (last ? finish() : setStep((v) => v + 1))}>
            {last ? 'Anladım' : 'İleri →'}
          </button>
        </div>
      </div>
    </div>
  );
}
