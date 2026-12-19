# Mashra High School

Deploy with Cloudflare Pages and Pages Functions. Static hosting alone cannot run the admin API.

1. Create a D1 database named `mhs-notices`. Run the three statements in `schema.sql` in the D1 console.
2. In the Pages project, select the repository root, no framework, no build command and output directory `public`. Keep the functions directory at the repository root.
3. In Settings → Bindings, add the D1 database with variable name `DB`. In Variables and Secrets add an encrypted secret named `ADMIN_PASSWORD`. Use a unique randomly generated password of at least 16 characters. Never commit it.
4. Redeploy after changing settings. Use separate credentials and a separate database for previews. The example Wrangler file is optional for CLI users.
5. Open `/#admin`, sign in, and choose Notice board, Study materials or YouTube lectures. Materials require an HTTPS link accessible to students. Confirm your post in a signed-out window. Delete removes a post permanently.

Sessions last eight hours. To revoke all sessions when rotating the password, run `DELETE FROM sessions` in D1. Sign out on shared computers.

Run `node test.mjs` with Node 24 for in-memory SQLite API tests. For local development copy wrangler.example.toml to wrangler.toml, configure your D1 ID, put ADMIN_PASSWORD in .dev.vars, then run
```
npx wrangler d1 execute mhs-notices --local --file schema.sql
npx wrangler pages dev public
```

The subject list and starter exercises in public/script.js are illustrative. Confirm electives with the school. The profile links to the public school directory. Contact information and artwork come from the previous site.
