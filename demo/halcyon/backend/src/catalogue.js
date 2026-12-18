// Product catalogue. Prices live here, server-side, in EUR cents. Client prices are never used.
export const CURRENCY = 'eur';

export const FLAVOURS = [
  { id: 'clear-skies', name: 'Clear Skies', profile: 'sparkling citrus', description: 'Sparkling citrus. Bright, the optimistic default.', volumeMl: 330 },
  { id: 'low-static', name: 'Low Static', profile: 'sparkling cucumber and mint', description: 'Sparkling cucumber and mint. The quiet one.', volumeMl: 330 },
  { id: 'pleasant-forecast', name: 'Pleasant Forecast', profile: 'sparkling stone fruit', description: 'Sparkling stone fruit. Soft, a little sweet, announced as good news.', volumeMl: 330 },
];

export const LIMITS = {
  minQuantityPerLine: 1,
  maxQuantityPerLine: 20,
  maxLinesPerOrder: 10,
  maxCansPerOrder: 240,
};

export const PACKS = [
  {
    id: 'single', name: 'Single can', cans: 1, canVolumeMl: 330, priceCents: 280,
    flavourSelection: { mode: 'single', fields: ['flavourId'], allowsMixed: false, description: 'Choose exactly one flavour.' },
  },
  {
    id: 'four-pack', name: '4-pack', cans: 4, canVolumeMl: 330, priceCents: 1000,
    flavourSelection: { mode: 'single', fields: ['flavourId'], allowsMixed: false, description: 'Choose exactly one flavour for all 4 cans.' },
  },
  {
    id: 'twelve-pack', name: '12-pack', cans: 12, canVolumeMl: 330, priceCents: 2700,
    flavourSelection: {
      mode: 'single-or-mixed', fields: ['flavourId', 'mix'], allowsMixed: true, mixMustTotalCans: 12,
      description: 'Choose one flavour with flavourId, or send mix: [{ flavourId, cans }] with at least two flavours whose cans sum to 12.',
    },
  },
];

export const flavourById = (id) => FLAVOURS.find(f => f.id === id);
export const packById = (id) => PACKS.find(p => p.id === id);

export function formatEur(cents) {
  return '\u20ac' + (cents / 100).toFixed(2);
}

export function catalogueResponse() {
  return {
    brand: 'Halcyon',
    currency: CURRENCY,
    priceNote: 'Prices are in EUR cents, set by the server. Checkout ignores any price sent by the client.',
    flavours: FLAVOURS,
    packs: PACKS.map(p => ({ ...p, priceFormatted: formatEur(p.priceCents) })),
    limits: LIMITS,
  };
}
