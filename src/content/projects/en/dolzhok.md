---
title: Dolzhok
summary: null
---

A Telegram bot that keeps a shared debt ledger between two people shopping on Ozon: both drop product links, the executor orders with their own card, and the bot tracks how much is owed back. Its core is built with aiogram on a Clean/Hexagonal Architecture, and it runs as a FastAPI ASGI webhook on Vercel against Neon Postgres, with Alembic migrations and a local SQLite fallback for long polling.
