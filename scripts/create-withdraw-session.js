require('dotenv').config();
const readline = require('node:readline/promises');
const { stdin, stdout } = require('node:process');
const { TelegramClient } = require('telegram');
const { StringSession } = require('telegram/sessions');

async function main() {
  const apiId = Number(process.env.TG_ACCOUNT_API_ID);
  const apiHash = String(process.env.TG_ACCOUNT_API_HASH || '').trim();
  const expectedUsername = String(process.env.WITHDRAW_ACCOUNT_USERNAME || 'withdrawEasy').replace(/^@/, '').toLowerCase();
  if (!Number.isSafeInteger(apiId) || apiId < 1 || !apiHash) {
    throw new Error('Set TG_ACCOUNT_API_ID and TG_ACCOUNT_API_HASH in your local .env first.');
  }

  const rl = readline.createInterface({ input: stdin, output: stdout });
  const client = new TelegramClient(new StringSession(''), apiId, apiHash, { connectionRetries: 5 });
  try {
    await client.start({
      phoneNumber: () => rl.question('Phone number (international format): '),
      phoneCode: () => rl.question('Telegram login code: '),
      password: () => rl.question('Two-step verification password (if enabled): '),
      onError: error => console.error(error.message || error)
    });
    const me = await client.getMe();
    const actualUsername = String(me.username || '').toLowerCase();
    if (actualUsername !== expectedUsername) {
      throw new Error('Logged in as @' + (me.username || 'no_username') + ', expected @' + expectedUsername + '. No session was printed.');
    }
    console.log('\nAccount verified: @' + actualUsername);
    console.log('\nCopy this value directly into Railway variable TG_ACCOUNT_SESSION. Do not send it in chat or commit it to Git:');
    console.log(client.session.save());
  } finally {
    await client.disconnect().catch(() => {});
    rl.close();
  }
}

main().catch(error => {
  console.error('[SESSION SETUP ERROR]', error.message || error);
  process.exitCode = 1;
});
