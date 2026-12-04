# Telegram bot integration

The bot is integrated with the ShiroGifts backend. Keep the bot token only in Railway Variables as `TELEGRAM_BOT_TOKEN`; never commit it or paste it into source files.

## Implemented

- Webhook registration over HTTPS using `WEBAPP_URL` and `TELEGRAM_WEBHOOK_SECRET`.
- Telegram webhook secret validation.
- Welcome message and Mini App launch link.
- Channel membership checks through `getChatMember`.
- Telegram Stars invoices, `pre_checkout_query` validation, and idempotent `successful_payment` crediting.
- TON deposits are verified separately through TON Center by the payment routes.
- Admin broadcast draft, preview, confirmation, and delivery flow.

## Operational notes

- Configure `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, and `WEBAPP_URL` in Railway.
- Configure `TELEGRAM_CHANNEL_USERNAME` or `TELEGRAM_CHANNEL_ID` for subscription checks.
- Configure `TON_WALLET_ADDRESS` and optionally `TONCENTER_API_KEY` for TON deposits.
- Verify webhook delivery, duplicate payment updates, and broadcast behavior in a controlled environment before relying on them in production.
- Do not expose tokens or webhook secrets in logs, screenshots, or client-side code.
