---
title: Graphen
summary: 'A visual API editor that turns a graph of controllers, commands and queries into an ASP.NET Core project in C#.'
---

Developers design an API by connecting nodes. For a product catalog, a controller might connect to a query that lists products and a command that creates one. The graph makes the distinction between reads and writes visible.

Graphen scaffolds the project with the .NET CLI. Scriban templates generate the controllers, commands, queries and MediatR handlers. The graph lives in `graphen.json`, so developers can reopen the design as the API evolves.

The tricky part is running the generator again after someone has added business logic. Graphen rewrites generated `.g.cs` files and leaves handwritten code in separate `.cs` files untouched.
