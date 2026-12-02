const SACRED_GEMSTONES = [];
let SERVER_GEMSTONE_CATALOG = null;

function escapeGemstoneHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function loadServerGemstoneCatalog() {
  const response = await fetch('/api/gemstones', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Could not load the current gemstone catalog (${response.status}).`);
  }
  const catalog = await response.json();
  if (!Array.isArray(catalog)) {
    throw new Error('The server gemstone catalog is not a valid list.');
  }
  SERVER_GEMSTONE_CATALOG = catalog;
  return getActiveGemstones();
}

function getActiveGemstones() {
  if (!Array.isArray(SERVER_GEMSTONE_CATALOG)) return [];

  let gems = SERVER_GEMSTONE_CATALOG.map(gem => ({
    ...gem,
    outOfStock: gem.inStock === false
  }));
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('shree_karthik_gemstones');
      if (saved) {
        const overrides = JSON.parse(saved);
        if (!Array.isArray(overrides)) {
          throw new Error('Saved gemstone image data must be an array.');
        }
        const overridesById = new Map(overrides.map(item => [item.id, item]));
        gems = gems.map(gem => {
          const override = overridesById.get(gem.id);
          return override
            ? { ...gem, imageUrl: override.imageUrl || gem.imageUrl || '' }
            : gem;
        });
      }
    }
  } catch (error) {
    console.error('Error reading saved gemstone images:', error);
  }
  return gems;
}

function calculateGemstonePrice(gemId) {
  const gem = getActiveGemstones().find(item => item.id === gemId);
  if (!gem || gem.inStock === false) {
    throw new Error('This gemstone is not available in the current catalog.');
  }
  const price = Number(gem.priceINR);
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('The gemstone price is invalid.');
  }
  const gemTotal = price;
  return {
    currency: 'INR',
    symbol: '₹',
    gemSubtotal: gemTotal,
    grandTotal: gemTotal
  };
}
