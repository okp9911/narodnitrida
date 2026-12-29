// Otevřená písma plakátu (licence OFL), přibalená do stránky. Každé má dva soubory: základní latinku a české znaky.
import hostA from './host-grotesk-latin-700-normal.woff2';
import hostB from './host-grotesk-latin-ext-700-normal.woff2';
import instA from './instrument-sans-latin-500-normal.woff2';
import instB from './instrument-sans-latin-ext-500-normal.woff2';

const VSE = { 'Plakat Nadpis': [hostA, hostB], 'Plakat Text': [instA, instB] };
export const nactiPisma = () => Promise.all(Object.entries(VSE).flatMap(([jm, d]) => d.map((data, i) => { const f = new FontFace(jm, data, { unicodeRange: i ? 'U+0100-02FF' : 'U+0000-00FF, U+2000-206F' }); document.fonts.add(f); return f.load(); }))).catch(() => {});
