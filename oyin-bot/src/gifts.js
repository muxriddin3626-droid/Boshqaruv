// Pullik sovg'alar: suhbatda chiqadigan rasm (haqiqiy buyum emas). Narxlar so'mda.
const GIFTS = {
  rose: { emoji: '🌹', name: 'Atirgul', price: 3000 },
  choco: { emoji: '🍫', name: 'Shokolad', price: 5000 },
  bear: { emoji: '🧸', name: 'Ayiqcha', price: 10000 },
  bouquet: { emoji: '💐', name: 'Guldasta', price: 15000 },
  ring: { emoji: '💍', name: 'Uzuk', price: 25000 },
  crown: { emoji: '👑', name: 'Toj', price: 50000 },
};
for (const g of Object.values(GIFTS)) {
  g.cost = `${String(g.price).replace(/\B(?=(\d{3})+$)/g, ' ')} soʻm`;
  g.title = `${g.emoji} ${g.name}`;
}

module.exports = GIFTS;
