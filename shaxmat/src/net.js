import mqtt from 'mqtt';

const enc = new TextEncoder(), dec = new TextDecoder();
const hash = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));

export function newSecret() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

// Xabarlar havoladagi maxfiy kalit bilan shifrlanadi: server faqat shifrlangan matnni ko'radi.
export async function connect(secret, { onMessage, onStatus, onReady }) {
  const room = [...(await hash('room:' + secret))].slice(0, 16).map(x => x.toString(16).padStart(2, '0')).join('');
  const key = await crypto.subtle.importKey('raw', await hash('key:' + secret), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const base = `uz-shaxmat/1/${room}/`;
  const status = () => onStatus(clients.some(c => c.connected));

  const clients = window.BROKERS.map(url => {
    const c = mqtt.connect(url, { reconnectPeriod: 3000, connectTimeout: 10000, keepalive: 30, queueQoSZero: false });
    c.on('connect', () => {
      status();
      // Avval serverda saqlangan holatni olamiz, keyin o'zimiznikini yuboramiz.
      c.subscribe(base + '#', { qos: 1 }, err => { if (!err) setTimeout(onReady, 1200); });
    });
    c.on('close', status);
    c.on('error', () => {});
    c.on('message', async (topic, buf) => {
      let data;
      try {
        const plain = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: buf.slice(0, 12), additionalData: enc.encode(topic) }, key, buf.slice(12));
        data = JSON.parse(dec.decode(plain));
      } catch { return; }
      onMessage(topic.slice(base.length), data);
    });
    return c;
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) for (const c of clients) if (!c.connected) c.reconnect();
  });

  return {
    async send(sub, data, retain) {
      const topic = base + sub, iv = crypto.getRandomValues(new Uint8Array(12));
      const body = new Uint8Array(await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv, additionalData: enc.encode(topic) }, key, enc.encode(JSON.stringify(data))));
      const msg = new Uint8Array(12 + body.length);
      msg.set(iv); msg.set(body, 12);
      for (const c of clients) if (c.connected) c.publish(topic, msg, { qos: retain ? 1 : 0, retain });
    },
  };
}
