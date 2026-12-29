// Otevřená písma plakátu (licence OFL), přibalená do stránky. Každé má dva soubory: základní latinku a české znaky.
import sofiaA from './sofia-sans-condensed-latin-800-normal.woff2';
import sofiaB from './sofia-sans-condensed-latin-ext-800-normal.woff2';
import newsA from './newsreader-latin-400-normal.woff2';
import newsB from './newsreader-latin-ext-400-normal.woff2';
import instA from './instrument-serif-latin-400-normal.woff2';
import instB from './instrument-serif-latin-ext-400-normal.woff2';

const VSE = { Sofia: [sofiaA, sofiaB], News: [newsA, newsB], Instrument: [instA, instB] };
export const nactiPisma = () => Promise.all(Object.entries(VSE).flatMap(([jm, d]) => d.map((data, i) => { const f = new FontFace(jm, data, { unicodeRange: i ? 'U+0100-02FF' : 'U+0000-00FF, U+2000-206F' }); document.fonts.add(f); return f.load(); }))).catch(() => {});
