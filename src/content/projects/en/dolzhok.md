---
title: Dolzhok
summary: 'A Telegram bot for two people sharing Ozon orders. It tracks purchases and shows how much is still owed to the person who paid.'
---

Both people send product links to the bot, and one places the orders. A shared list shows which items are new, ordered or received. The person placing an order can correct a price, change the quantity, cancel an item or reopen it.

If the buyer pays in installments, each payment can include a note. The bot updates the balance and keeps a repayment history. An outstanding balance from older purchases can be added separately without cluttering the shopping list.

The accounting logic is separate from the Telegram handlers. Locally the bot uses long polling and SQLite. On Vercel a FastAPI webhook receives updates, and Neon hosts the PostgreSQL database.
