// Local test checkout page, served by this backend when no Stripe test key is configured.
// Styled with the Halcyon palette: Porcelain #F3F0E8, Carbon #1A1A18, Signal yellow #F0C21A.
import { formatEur } from './catalogue.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const css = `
:root{--porcelain:#F3F0E8;--carbon:#1A1A18;--signal:#F0C21A}
*{box-sizing:border-box}
body{margin:0;background:var(--porcelain);color:var(--carbon);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:640px;margin:0 auto;padding:56px 24px}
.eyebrow{font-size:12px;letter-spacing:.14em;text-transform:uppercase;margin:0 0 12px}
h1{font-size:44px;line-height:1;letter-spacing:-.01em;margin:0 0 20px;font-weight:700}
.notice{border:1px solid var(--carbon);border-left:8px solid var(--signal);padding:14px 16px;margin:24px 0}
table{width:100%;border-collapse:collapse;margin:24px 0}
td,th{padding:12px 0;border-bottom:1px solid var(--carbon);text-align:left;vertical-align:top}
td.num,th.num{text-align:right;white-space:nowrap}
.total td{font-weight:700;border-bottom:none}
.actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:28px}
button,.btn{font:inherit;padding:12px 20px;border:1px solid var(--carbon);background:transparent;color:var(--carbon);cursor:pointer;text-decoration:none;display:inline-block}
button.primary{background:var(--signal)}
.muted{font-size:14px}
code{font-size:13px}
`;

function layout(title, body) {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + esc(title) + '</title><style>' + css + '</style></head><body><main>' + body + '</main></body></html>';
}

function itemRows(items) {
  return items.map(it => '<tr><td>' + esc(it.description) + (it.quantity > 1 ? ' <span class="muted">&times; ' + it.quantity + '</span>' : '') + '</td><td class="num">' + esc(formatEur(it.lineTotalCents)) + '</td></tr>').join('');
}

export function localCheckoutPage(order, token) {
  const items = JSON.parse(order.items);
  const base = '/local-checkout/' + encodeURIComponent(order.id);
  const q = '?token=' + encodeURIComponent(token);
  let status = '';
  let actions = '';
  if (order.status === 'pending') {
    actions = '<div class="actions"><form method="post" action="' + base + '/complete' + q + '"><button class="primary" type="submit">Simulate successful payment</button></form>' +
      '<form method="post" action="' + base + '/cancel' + q + '"><button type="submit">Cancel</button></form></div>';
  } else {
    status = '<p>This order is <strong>' + esc(order.status) + '</strong>.</p>';
  }
  return layout('Halcyon local test checkout', '<p class="eyebrow">Halcyon &middot; Checkout</p><h1>Local test checkout</h1>' +
    '<div class="notice"><strong>Not connected to Stripe.</strong> This page is served by the Halcyon backend because no Stripe test key is configured. No card details are collected and no money moves.</div>' +
    '<table><thead><tr><th>Item</th><th class="num">Price</th></tr></thead><tbody>' + itemRows(items) +
    '<tr class="total"><td>Total</td><td class="num">' + esc(formatEur(order.amount_cents)) + '</td></tr></tbody></table>' +
    '<p class="muted">Order <code>' + esc(order.id) + '</code></p>' + status + actions);
}

export function simplePage(title, message) {
  return layout(title, '<p class="eyebrow">Halcyon</p><h1>' + esc(title) + '</h1><p>' + esc(message) + '</p>');
}
