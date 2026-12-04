require('dotenv').config();
const path = require('node:path');
const express = require('express');
const compression = require('compression');
const healthRoutes = require('./routes/health');
const accountRoutes = require('./routes/account');
const caseRoutes = require('./routes/cases');
const promoRoutes = require('./routes/promos');
const adminRoutes = require('./routes/admin');
const upgradeRoutes = require('./routes/upgrades');
const inventoryRoutes = require('./routes/inventory');
const telegramWebhookRoutes = require('./routes/telegramWebhook');
const tonPaymentRoutes = require('./routes/tonPayments');
const subscriptionRoutes = require('./routes/subscription');
const { router: crashRoutes, startCrashEngine } = require('./routes/crash');
const minesRoutes = require('./routes/mines');
const { migrate } = require('./db/migrate');
const { startDailyNftPriceRefresh } = require('./game/nftPrices');

const app = express();
const port = Number(process.env.PORT || 3000);
app.disable('x-powered-by');
// Compress text responses (HTML, CSS, JS, JSON, SVG) to reduce Mini App load time.
app.use(compression({ threshold: 1024 }));
app.use(express.json({ limit: '32kb' }));
app.use('/api', healthRoutes);
// Telegram webhooks must be mounted before routers with global Mini App auth middleware.
app.use('/api', telegramWebhookRoutes);
app.use('/api', tonPaymentRoutes);
app.use('/api', accountRoutes);
app.use('/api', caseRoutes);
app.use('/api', promoRoutes);
app.use('/api', adminRoutes);
app.use('/api', upgradeRoutes);
app.use('/api', inventoryRoutes);
app.use('/api', subscriptionRoutes);
app.use('/api', crashRoutes);
app.use('/api', minesRoutes);
app.use('/api', (_req, res) => res.status(404).json({ ok: false, error: 'api_route_not_found' }));

app.use(express.static(path.join(__dirname, '../../frontend'), {
  maxAge: '1h',
  setHeaders(res, filePath) {
    // The entry HTML must always revalidate so Telegram users receive the latest UI.
    if (path.basename(filePath) === 'index.html') {
      res.setHeader('Cache-Control', 'no-cache');
    }
  }
}));
app.get('*', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(__dirname, '../../frontend/index.html'));
});

async function configureTelegramWebhook() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const baseUrl = process.env.WEBAPP_URL;
  if (!token || !secret || !baseUrl) {
    console.warn('[TELEGRAM] Webhook not configured: required variables are missing');
    return;
  }
  const url = new URL('/api/telegram/webhook/' + encodeURIComponent(secret), baseUrl).toString();
  for (let attempt = 1; attempt <= 4; attempt++) {
    const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        url,
        secret_token: secret,
        allowed_updates: ['message', 'pre_checkout_query'],
        drop_pending_updates: false
      })
    });
    const data = await response.json();
    if (response.ok && data.ok) {
      console.log('[TELEGRAM] Webhook registered');
      return;
    }
    if (data.error_code === 429 && attempt < 4) {
      const retryMs = Math.max(1000, Number(data.parameters?.retry_after || 1) * 1000 + 200);
      console.warn('[TELEGRAM] setWebhook rate limited; retrying', { attempt, retryMs });
      await new Promise(resolve => setTimeout(resolve, retryMs));
      continue;
    }
    throw new Error(data.description || 'Telegram setWebhook failed');
  }
}

async function start() {
  if (process.env.DATABASE_URL) {
    await migrate();
    console.log('[DB] Migrations applied');
    await startCrashEngine();
    startDailyNftPriceRefresh();
  } else {
    console.warn('[DB] DATABASE_URL missing; account and payment APIs are unavailable');
  }
  try {
    await configureTelegramWebhook();
  } catch (error) {
    console.error('[TELEGRAM WEBHOOK CONFIG ERROR]', error.message);
  }
  app.listen(port, () => console.log(`ShiroGifts server listening on ${port}`));
}

start().catch(error => {
  console.error('[STARTUP ERROR]', JSON.stringify({ code: error.code, message: error.message, constraint: error.constraint, table: error.table, column: error.column, detail: error.detail }));
  process.exit(1);
});
