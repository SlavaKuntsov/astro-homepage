---
title: Untitled Cinema
summary: 'A cinema management system with a Flutter mobile app and an Angular web interface for film listings, showtimes and ticket reservations.'
---

Moviegoers pick a film, find a screening at a particular cinema and book a ticket. On the cinema side, staff manage the film catalog and schedule the screenings that appear in the app.

Three .NET services support this workflow. The user service handles accounts and sign-in. The movie service owns films, venues and showtimes. The booking service handles reservations.

The services use gRPC for direct calls and RabbitMQ for asynchronous messages. User accounts and movie listings live in PostgreSQL, while the booking service stores reservations in MongoDB.
