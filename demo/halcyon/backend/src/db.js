// SQLite via Node's built-in node:sqlite. Zero dependencies, no external accounts.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,                 -- ord_...
  mode TEXT NOT NULL,                  -- 'stripe-test' | 'local-test'
  status TEXT NOT NULL,                -- 'pending' | 'paid' | 'cancelled' | 'expired'
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL,
  items TEXT NOT NULL,                 -- JSON, priced server-side
  customer_email TEXT,
  success_url TEXT NOT NULL,
  cancel_url TEXT NOT NULL,
  local_token TEXT,                    -- local-test only: secret needed to complete the local page
  stripe_session_id TEXT UNIQUE,
  stripe_payment_status TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  completed_at TEXT
);
CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  received_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  email TEXT PRIMARY KEY,              -- normalized lowercase
  status TEXT NOT NULL,                -- 'subscribed' | 'unsubscribed'
  unsubscribe_token TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`;

export function openDatabase(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  if (file !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  db.exec(SCHEMA);
  return db;
}

export function createStore(db) {
  const now = () => new Date().toISOString();
  return {
    orders: {
      insert(o) {
        db.prepare(`INSERT INTO orders (id, mode, status, amount_cents, currency, items, customer_email, success_url, cancel_url, local_token, stripe_session_id, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .run(o.id, o.mode, o.status, o.amount_cents, o.currency, JSON.stringify(o.items), o.customer_email ?? null, o.success_url, o.cancel_url, o.local_token ?? null, o.stripe_session_id ?? null, now(), now());
      },
      setStripeSession(id, sessionId) {
        db.prepare('UPDATE orders SET stripe_session_id = ?, updated_at = ? WHERE id = ?').run(sessionId, now(), id);
      },
      byId(id) { return db.prepare('SELECT * FROM orders WHERE id = ?').get(id); },
      byStripeSession(sid) { return db.prepare('SELECT * FROM orders WHERE stripe_session_id = ?').get(sid); },
      // Idempotent: only a pending order moves to paid. Returns true if this call changed it.
      markPaid(id, paymentStatus) {
        const r = db.prepare("UPDATE orders SET status = 'paid', stripe_payment_status = ?, completed_at = ?, updated_at = ? WHERE id = ? AND status = 'pending'")
          .run(paymentStatus ?? null, now(), now(), id);
        return Number(r.changes) > 0;
      },
      setStatusIfPending(id, status) {
        const r = db.prepare("UPDATE orders SET status = ?, updated_at = ? WHERE id = ? AND status = 'pending'").run(status, now(), id);
        return Number(r.changes) > 0;
      },
      setPaymentStatus(id, ps) { db.prepare('UPDATE orders SET stripe_payment_status = ?, updated_at = ? WHERE id = ?').run(ps ?? null, now(), id); },
    },
    events: {
      seen(id) { return !!db.prepare('SELECT 1 FROM webhook_events WHERE id = ?').get(id); },
      record(id, type) { db.prepare('INSERT OR IGNORE INTO webhook_events (id, type, received_at) VALUES (?, ?, ?)').run(id, type, now()); },
    },
    newsletter: {
      byEmail(email) { return db.prepare('SELECT * FROM newsletter_subscribers WHERE email = ?').get(email); },
      byToken(token) { return db.prepare('SELECT * FROM newsletter_subscribers WHERE unsubscribe_token = ?').get(token); },
      subscribe(email, token) {
        const existing = this.byEmail(email);
        if (!existing) {
          db.prepare("INSERT INTO newsletter_subscribers (email, status, unsubscribe_token, created_at, updated_at) VALUES (?, 'subscribed', ?, ?, ?)").run(email, token, now(), now());
          return;
        }
        if (existing.status !== 'subscribed') {
          db.prepare("UPDATE newsletter_subscribers SET status = 'subscribed', updated_at = ? WHERE email = ?").run(now(), email);
        }
      },
      unsubscribeByToken(token) {
        const r = db.prepare("UPDATE newsletter_subscribers SET status = 'unsubscribed', updated_at = ? WHERE unsubscribe_token = ?").run(now(), token);
        return Number(r.changes) > 0;
      },
    },
  };
}
