# NFT withdrawal account setup

The owner connects `@withdrawEasy` from the ShiroGifts owner tools. Telegram login codes and the optional two-step verification password are entered only in the authenticated Mini App setup panel; they are not sent to ChatGPT or written to application logs.

## One-time preparation

1. Open https://my.telegram.org and sign in with the phone number belonging to `@withdrawEasy`.
2. Open **API development tools** and create an application if you have not already.
3. In the ShiroGifts owner tools, enter the resulting API ID and API Hash, the account phone number in international format, and press **Отправить код Telegram**.
4. Enter the code received from Telegram. If the account uses two-step verification, enter its password in the optional field.
5. The server verifies that the logged-in username is exactly `@withdrawEasy`. The API credentials and MTProto session are encrypted with AES-256-GCM before being stored in PostgreSQL. Only the encrypted values are persisted; the code and password are not stored.

The Railway service needs one 32-byte base64 encryption key in `WITHDRAW_SESSION_ENCRYPTION_KEY`. It must remain unchanged after setup; changing it makes the saved encrypted session unreadable. The app will not enable NFT withdrawals until the account has been connected successfully.

## Player flow

A player taps Withdraw on an NFT, opens `@withdrawEasy`, sends any private message, returns to ShiroGifts, and taps Withdraw again. The server matches the incoming Telegram sender ID with the Mini App user's Telegram ID before creating the existing NFT withdrawal request.

Ordinary gift withdrawals continue through their existing path and do not depend on this account.
