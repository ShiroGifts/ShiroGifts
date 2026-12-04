const { validateInitData } = require('./validateInitData');
const { pool } = require('../db/pool');

async function requireTelegramUser(req, res, next) {
  const initData = req.header('x-telegram-init-data');
  const validated = validateInitData(initData, process.env.TELEGRAM_BOT_TOKEN);
  if (!validated) return res.status(401).json({ ok: false, error: 'invalid_telegram_init_data' });
  const u = validated.user;
  try {
    await pool.query(
      `INSERT INTO users (telegram_id, username, first_name, last_seen_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (telegram_id) DO UPDATE SET
         username = EXCLUDED.username,
         first_name = EXCLUDED.first_name,
         last_seen_at = NOW()
       WHERE users.last_seen_at IS NULL
          OR users.last_seen_at < NOW() - INTERVAL '15 seconds'`,
      [String(u.id), u.username || null, u.first_name || '']
    );
    const startParam = validated.startParam || '';
    const referralMatch = /^ref_(\d{5,20})$/.exec(startParam);
    if (referralMatch && referralMatch[1] !== String(u.id)) {
      try {
        const referrerId = referralMatch[1];
        await pool.query('INSERT INTO users (telegram_id) VALUES ($1) ON CONFLICT (telegram_id) DO NOTHING', [referrerId]);
        await pool.query(
          'INSERT INTO referrals (referred_telegram_id, referrer_telegram_id) VALUES ($1, $2) ON CONFLICT (referred_telegram_id) DO NOTHING',
          [String(u.id), referrerId]
        );
      } catch (referralError) {
        console.error('[AUTH REFERRAL ERROR]', referralError.code || referralError.message);
      }
    }
    req.telegramUser = u;
    next();
  } catch (error) {
    console.error('[AUTH DB ERROR]', error.code || error.message);
    res.status(503).json({ ok: false, error: 'database_unavailable' });
  }
}

// Age is disclosed in the app footer; do not block API routes on a separate age-confirmation flag.
function requireAgeConfirmed(req, res, next) {
  next();
}

module.exports = { requireTelegramUser, requireAgeConfirmed };
