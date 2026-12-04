const { TelegramClient } = require('telegram');
const { StringSession } = require('telegram/sessions');
const { NewMessage } = require('telegram/events');
const { pool } = require('../db/pool');

const expectedUsername = String(process.env.WITHDRAW_ACCOUNT_USERNAME || 'withdrawEasy').replace(/^@/, '').toLowerCase();
let client = null;
let state = { configured: false, ready: false, username: expectedUsername };

function configuration() {
  const apiId = Number(process.env.TG_ACCOUNT_API_ID);
  const apiHash = String(process.env.TG_ACCOUNT_API_HASH || '').trim();
  const session = String(process.env.TG_ACCOUNT_SESSION || '').trim();
  return { apiId, apiHash, session, configured: Number.isSafeInteger(apiId) && apiId > 0 && !!apiHash && !!session };
}

async function startWithdrawalAccountListener() {
  const config = configuration();
  state = { configured: config.configured, ready: false, username: expectedUsername };
  if (!config.configured) {
    console.warn('[NFT WITHDRAW ACCOUNT] Not configured; NFT withdrawals remain safely disabled until MTProto credentials are added');
    return state;
  }

  try {
    const telegramClient = new TelegramClient(new StringSession(config.session), config.apiId, config.apiHash, {
      connectionRetries: 5,
      autoReconnect: true
    });
    await telegramClient.connect();
    const me = await telegramClient.getMe();
    const actualUsername = String(me.username || '').toLowerCase();
    if (!actualUsername || actualUsername !== expectedUsername) {
      await telegramClient.disconnect().catch(() => {});
      throw new Error('withdrawal_account_username_mismatch');
    }

    telegramClient.addEventHandler(async event => {
      try {
        const message = event.message;
        if (!message || message.out || !message.peerId || message.peerId.className !== 'PeerUser') return;
        const sender = await message.getSender();
        if (!sender || sender.bot || !sender.id || String(sender.id) === String(me.id)) return;
        await pool.query(
          `INSERT INTO withdrawal_account_links (telegram_id, first_message_at, last_message_at)
           VALUES ($1, NOW(), NOW())
           ON CONFLICT (telegram_id) DO UPDATE SET last_message_at = NOW()`,
          [String(sender.id)]
        );
      } catch (error) {
        console.error('[NFT WITHDRAW ACCOUNT MESSAGE ERROR]', error.code || error.message);
      }
    }, new NewMessage({ incoming: true }));

    client = telegramClient;
    state = { configured: true, ready: true, username: actualUsername };
    console.log('[NFT WITHDRAW ACCOUNT] Connected and listening', { username: actualUsername });
    return state;
  } catch (error) {
    state = { configured: true, ready: false, username: expectedUsername };
    console.error('[NFT WITHDRAW ACCOUNT START ERROR]', error.message || error);
    return state;
  }
}

async function getWithdrawalAccountStatus(telegramId) {
  const config = configuration();
  const ready = !!client && state.ready;
  if (!config.configured || !ready) {
    return { configured: config.configured, ready: false, linked: false, username: expectedUsername };
  }
  const result = await pool.query(
    'SELECT 1 FROM withdrawal_account_links WHERE telegram_id = $1',
    [String(telegramId)]
  );
  return { configured: true, ready: true, linked: result.rowCount > 0, username: expectedUsername };
}

module.exports = { startWithdrawalAccountListener, getWithdrawalAccountStatus };
