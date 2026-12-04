const crypto = require('node:crypto');
const { TelegramClient, Api } = require('telegram');
const { StringSession } = require('telegram/sessions');
const { NewMessage } = require('telegram/events');
const { pool } = require('../db/pool');

const expectedUsername = String(process.env.WITHDRAW_ACCOUNT_USERNAME || 'withdrawEasy').replace(/^@/, '').toLowerCase();
const pendingLogins = new Map();
let client = null;
let state = { configured: false, ready: false, username: expectedUsername };

function getEncryptionKey() {
  const rawKey = String(process.env.WITHDRAW_SESSION_ENCRYPTION_KEY || '').trim();
  let key = null;
  try { key = Buffer.from(rawKey, 'base64'); } catch {}
  if (!key || key.length !== 32) throw new Error('withdrawal_encryption_key_missing');
  return key;
}

async function loadStoredCredentials() {
  const key = getEncryptionKey();
  const result = await pool.query('SELECT encrypted_credentials, encrypted_session, username FROM withdrawal_account_auth WHERE singleton = TRUE');
  if (!result.rowCount) return { key, apiId: 0, apiHash: '', session: '', username: null, configured: false };
  const credentials = JSON.parse(decryptSession(result.rows[0].encrypted_credentials, key));
  const apiId = Number(credentials.apiId);
  const apiHash = String(credentials.apiHash || '');
  return {
    key, apiId, apiHash,
    session: result.rows[0].encrypted_session ? decryptSession(result.rows[0].encrypted_session, key) : '',
    username: result.rows[0].username,
    configured: Number.isSafeInteger(apiId) && apiId > 0 && !!apiHash
  };
}

function encryptSession(session, key) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(session, 'utf8'), cipher.final()]);
  return [iv.toString('base64'), cipher.getAuthTag().toString('base64'), encrypted.toString('base64')].join('.');
}

function decryptSession(value, key) {
  const [ivText, tagText, encryptedText] = String(value).split('.');
  if (!ivText || !tagText || !encryptedText) throw new Error('withdrawal_session_ciphertext_invalid');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivText, 'base64'));
  decipher.setAuthTag(Buffer.from(tagText, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(encryptedText, 'base64')), decipher.final()]).toString('utf8');
}

async function attachIncomingListener(telegramClient, me) {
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
}

async function startWithdrawalAccountListener() {
  let credentials;
  try { credentials = await loadStoredCredentials(); }
  catch (error) {
    state = { configured: false, ready: false, username: expectedUsername };
    console.warn('[NFT WITHDRAW ACCOUNT] Setup unavailable: encryption key is not configured');
    return state;
  }
  state = { configured: credentials.configured, ready: false, username: expectedUsername };
  if (!credentials.configured || !credentials.session) return state;
  try {
    const telegramClient = new TelegramClient(new StringSession(credentials.session), credentials.apiId, credentials.apiHash, {
      connectionRetries: 5,
      autoReconnect: true
    });
    await telegramClient.connect();
    const me = await telegramClient.getMe();
    const actualUsername = String(me.username || '').toLowerCase();
    if (actualUsername !== expectedUsername || actualUsername !== String(saved.rows[0].username).toLowerCase()) {
      await telegramClient.disconnect().catch(() => {});
      throw new Error('withdrawal_account_username_mismatch');
    }
    await attachIncomingListener(telegramClient, me);
    client = telegramClient;
    state = { configured: true, ready: true, username: actualUsername };
    console.log('[NFT WITHDRAW ACCOUNT] Connected and listening', { username: actualUsername });
  } catch (error) {
    state = { configured: true, ready: false, username: expectedUsername };
    console.error('[NFT WITHDRAW ACCOUNT START ERROR]', error.code || error.message);
  }
  return state;
}

async function beginAccountLogin(adminId, input) {
  const key = getEncryptionKey();
  const apiId = Number(input && input.apiId);
  const apiHash = String(input && input.apiHash || '').trim();
  const phone = String(input && input.phoneNumber || '').replace(/[\\s()-]/g, '');
  if (!Number.isSafeInteger(apiId) || apiId < 1 || apiId > 2147483647 || !apiHash || apiHash.length < 20) {
    throw new Error('invalid_telegram_api_credentials');
  }
  if (!/^\\+[1-9]\\d{7,14}$/.test(phone)) throw new Error('invalid_phone_number');
  const previous = pendingLogins.get(String(adminId));
  if (previous) await previous.client.disconnect().catch(() => {});
  const encryptedCredentials = encryptSession(JSON.stringify({ apiId, apiHash }), key);
  await pool.query(
    `INSERT INTO withdrawal_account_auth (singleton, encrypted_credentials, encrypted_session, username, updated_at)
     VALUES (TRUE, $1, NULL, NULL, NOW())
     ON CONFLICT (singleton) DO UPDATE SET encrypted_credentials = EXCLUDED.encrypted_credentials,
       encrypted_session = NULL, username = NULL, updated_at = NOW()`,
    [encryptedCredentials]
  );
  const telegramClient = new TelegramClient(new StringSession(''), apiId, apiHash, { connectionRetries: 5 });
  await telegramClient.connect();
  try {
    const sent = await telegramClient.sendCode({ apiId, apiHash }, phone);
    pendingLogins.set(String(adminId), {
      client: telegramClient, phone, phoneCodeHash: sent.phoneCodeHash,
      apiId, apiHash, key, expiresAt: Date.now() + 5 * 60 * 1000
    });
    return { sent: true, expiresInSeconds: 300 };
  } catch (error) {
    await telegramClient.disconnect().catch(() => {});
    throw error;
  }
}

async function completeAccountLogin(adminId, phoneCode, password) {
  const key = String(adminId);
  const pending = pendingLogins.get(key);
  if (!pending || pending.expiresAt < Date.now()) {
    if (pending) await pending.client.disconnect().catch(() => {});
    pendingLogins.delete(key);
    throw new Error('telegram_login_expired');
  }
  const code = String(phoneCode || '').trim().replace(/\s/g, '');
  if (!/^\d{4,8}$/.test(code)) throw new Error('invalid_telegram_code');
  try {
    try {
      await pending.client.invoke(new Api.auth.SignIn({
        phoneNumber: pending.phone,
        phoneCodeHash: pending.phoneCodeHash,
        phoneCode: code
      }));
    } catch (error) {
      if (error.errorMessage !== 'SESSION_PASSWORD_NEEDED' && error.message !== 'SESSION_PASSWORD_NEEDED') throw error;
      if (!String(password || '')) throw new Error('telegram_2fa_password_required');
      await pending.client.signInWithPassword({
        password: async () => String(password),
        onError: error => { throw error; }
      });
    }
    const me = await pending.client.getMe();
    const actualUsername = String(me.username || '').toLowerCase();
    if (actualUsername !== expectedUsername) throw new Error('withdrawal_account_username_mismatch');
    const encrypted = encryptSession(pending.client.session.save(), pending.key);
    await pool.query(
      `UPDATE withdrawal_account_auth SET encrypted_session = $1, username = $2, updated_at = NOW() WHERE singleton = TRUE`,
      [encrypted, actualUsername]
    );
    if (client) await client.disconnect().catch(() => {});
    await attachIncomingListener(pending.client, me);
    client = pending.client;
    pendingLogins.delete(key);
    state = { configured: true, ready: true, username: actualUsername };
    console.log('[NFT WITHDRAW ACCOUNT] Login completed', { username: actualUsername });
    return { ready: true, username: actualUsername };
  } catch (error) {
    if (error.errorMessage === 'PHONE_CODE_INVALID' || error.errorMessage === 'PHONE_CODE_EXPIRED') throw new Error('invalid_telegram_code');
    if (error.message !== 'telegram_2fa_password_required') {
      pendingLogins.delete(key);
      await pending.client.disconnect().catch(() => {});
    }
    throw error;
  }
}

async function getWithdrawalAccountStatus(telegramId) {
  let configured = false;
  try { configured = (await loadStoredCredentials()).configured; } catch {}
  const ready = !!client && state.ready;
  if (!configured || !ready) {
    return { configured: credentials.configured, ready: false, linked: false, username: expectedUsername };
  }
  const result = await pool.query(
    'SELECT 1 FROM withdrawal_account_links WHERE telegram_id = $1',
    [String(telegramId)]
  );
  return { configured: true, ready: true, linked: result.rowCount > 0, username: expectedUsername };
}

module.exports = {
  startWithdrawalAccountListener,
  getWithdrawalAccountStatus,
  beginAccountLogin,
  completeAccountLogin
};
