# NFT withdrawal account setup

The NFT withdrawal flow verifies that the same Telegram user who opened the Mini App has sent a private message to the configured owner account. The listener only records the sender's Telegram ID and timestamps; it does not store message text.

## Required Railway variables

Set these on the ShiroGifts production service:

- `TG_ACCOUNT_API_ID` — API ID from https://my.telegram.org
- `TG_ACCOUNT_API_HASH` — API Hash from https://my.telegram.org
- `TG_ACCOUNT_SESSION` — session string generated locally by the helper below
- `WITHDRAW_ACCOUNT_USERNAME` — `withdrawEasy` (without the @)

Do not commit the session string or send it in chat. Anyone with the session string can control the Telegram account.

## Generate the session locally

1. Install dependencies from the repository root with `npm install`.
2. Put `TG_ACCOUNT_API_ID`, `TG_ACCOUNT_API_HASH`, and `WITHDRAW_ACCOUNT_USERNAME=withdrawEasy` in your local `.env`.
3. Run `npm run create:withdraw-session`.
4. Sign in to the Telegram account and confirm that the helper prints `@withdrawEasy`.
5. Copy the printed session string directly into Railway's `TG_ACCOUNT_SESSION` variable. Never add it to `.env.example`, Git, an issue, or a chat message.

After all four variables are present, deploy this branch. The server verifies the logged-in username at startup. NFT withdrawals stay unavailable if the account is not configured or the session does not authenticate as the expected username; ordinary gift withdrawals are unaffected.

## User flow

The player taps Withdraw on an NFT, opens `@withdrawEasy`, sends any private message, returns to ShiroGifts, and taps Withdraw again. The server matches the incoming Telegram sender ID with the Mini App user's Telegram ID before creating the existing NFT withdrawal request.
