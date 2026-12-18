import { createApp } from './app.js';
const app = createApp();
app.server.listen(app.config.port, app.config.host, () => {
  console.log('Halcyon backend listening on http://localhost:' + app.config.port);
  console.log('Database: ' + app.config.databasePath);
  console.log('Payments mode: ' + app.config.paymentsMode + (app.config.paymentsMode === 'local-test' ? ' (NOT connected to Stripe)' : ' (Stripe test key configured)'));
  console.log('CORS origins: ' + app.config.corsOrigins.join(', '));
});
app.server.on('error', (e) => { console.error('Server error: ' + e.message); process.exit(1); });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { app.server.close(() => { app.db.close(); process.exit(0); }); });
