// ---------------------------------------------------------------------------
// SPOJENÍ telefon -> obrazovky přes knihovnu MQTT.js.
// Posílají se jen čísla posuvníků. Dva veřejné servery zároveň, stačí jeden.
// ---------------------------------------------------------------------------
import mqtt from 'mqtt';

export function spojeni(servery, kanal, prijem) {
  const linky = servery.map(url => { const l = mqtt.connect(url, { reconnectPeriod: 4000, clean: true }); l.on('error', () => {}); l.on('close', () => { l.od = 0; });
    l.on('connect', () => l.subscribe(kanal + '/#', e => { if (!e) l.od = Date.now(); }));
    l.on('message', (tema, data, paket) => { try { prijem(JSON.parse(data.toString()), paket.retain); } catch (e) {} }); return l; });
  return {
    pripraveno: () => linky.some(l => l.connected && l.od && Date.now() - l.od > 800),      // připojeno a už víme, které obrazovky svítí
    send: (n, zprava, hotovo) => linky.forEach(l => l.publish(kanal + '/' + n, JSON.stringify(zprava), { retain: true, qos: 1 }, e => { if (!e && hotovo) hotovo(); }))      // hotovo = server zprávu přijal
  };
}
