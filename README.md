# Telisik

Check before you trust: a set of OSINT and security tools for links, domains, files and accounts.
No login. Recent results are cached for up to a day without any trace of who asked.

It has 102 tools. Those that work on files, passwords or keys run in the browser and send nothing.
Three tools need a free API key, see `.env.example`. Without it they say "Not configured".

## Run it locally

Needs Node.js 22 or newer, pnpm and Docker.

```bash
pnpm install
cp .env.example .env.local   # then fill in IP_HASH_SALT
pnpm db:up
pnpm dev
```

Open http://localhost:3000. Database migrations run when the server starts.

| Command | What it does |
|---|---|
| `pnpm test` | Unit tests, plus rate limit and cache tests that need `pnpm db:up` |
| `pnpm lint` and `pnpm typecheck` | Static checks |
| `pnpm make:samples` | Make the example files that come from code, in `public/samples/` |
| `pnpm db:generate` | Create a migration after changing `src/db/schema.ts` |
| `pnpm db:down` | Stop the local database |

## Add a tool

1. Create `src/tools/<slug>/` with the page component and its logic.
2. Add the component to `src/tools/components.ts`, loaded with `dynamic` so only its own page downloads it.
3. Add its entry to `src/tools/registry.ts` with `available: true`, and Indonesian search words in `alsoKnownAs`. The home page, tool search and page address follow from that.
4. If it runs on the server, add `src/app/api/tools/<slug>/route.ts` using `runTool`, which handles input size, validation, rate limiting, errors and logging.

A tool that turns text into text needs only a function and its test. Pass the function to `textTool` from `src/components/text-tool.tsx`, as `src/tools/rot13/` does. Give it a `button` when it is slow on purpose, as `src/tools/bcrypt/` does, and run anything that can hang in a worker, as `src/tools/regex-tester/` does. Do not give the function's file the same name as the component's file.

A tool that explains one kind of DNS record needs only a function too. Pass it to `recordTool` from `src/components/record-tool.tsx`, as `src/tools/mx-lookup/` does. Most other server tools answer with a `Report` from `src/lib/report.ts`: a conclusion, facts, lists and advice. Pass their slug and input to `reportTool` from `src/components/report-tool.tsx`, as `src/tools/ssl-checker/` does. Test them with `fakeSite` or `fakeDns` instead of the network. A server tool that finds its results one by one returns `streamLines`, as `src/tools/username-checker/` does.

A tool that reads one file needs only a function that returns a `Report`. Pass it to `fileReportTool` from `src/components/file-report-tool.tsx`, as `src/tools/pdf-metadata/` does. Tools with their own page for a file use `FileField` and `useOpenedFile` from `src/components/file-field.tsx`. Put an example file in `public/samples/`, without real people, numbers or addresses.

A tool that depends on a third party belongs in `src/lib/services.ts` too, so that `/status` and its own page show whether that service works. Add a check to `src/server/probes.ts`, or `statusOf` to `askService` when the service has a quota. A test fails when one of these is missing.

A tool that judges a risk returns a `Judgement` from `src/lib/verdict.ts`: a level, the reasons and what to do. Write its rules in one function with a test, as `src/tools/domain-age/judge.ts` does. Give it to `ServerTool` as `judge`, or set `risk: true` and return it as the `notice` of the report. A failed check is never "No signs of danger", and a result without signs says that it is no guarantee. When the shape of a cached result changes, raise the number in its cache name.

Rules for every tool:

- Never log what the user typed, and never put it in a path or query string. Pass it in the URL fragment or a POST body. A tool that promises to keep nothing, such as Social Account Checker, uses no fragment and no cache.
- Files, passwords and tokens stay in the browser. Give their fields no `name`, so the browser cannot submit them.
- Open an address that came from a user only with `safeFetch`. It refuses private networks, also behind redirects.
- Ask fixed third parties with `askService`, and wrap slow or limited ones in `cached`.
- Never load a script of a third party into a page. Show such content in a sandboxed frame, and only after the user asked for it, as `src/tools/social-account-checker/` does.
- Throw `ToolError` with a message that tells the user what to do next.

VirusTotal's public API and Shodan InternetDB are for non-commercial use only.

## Text recognition

Text from Image uses [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache 2.0) from this site itself. `scripts/copy-ocr.mjs` copies its files from `node_modules` to `public/ocr/`, which is not in git, before `pnpm dev` and `pnpm build`. Only the files in that folder may run WebAssembly, see `next.config.ts`.

## Update the lists

Three tools depend on a list in this repository. Update them now and then, and look at the changes before you commit.

- `pnpm check:username-sites` asks every site of the Username Checker for an account that exists and for two names that nobody has, and reports the sites that changed. It takes about a minute. Run it a second time before you add `--remove`, because sites can be slow for a moment. The list is adapted from [WhatsMyName](https://github.com/WebBreacher/WhatsMyName) and is licensed under CC BY-SA 4.0, unlike the code around it.
- `pnpm update:disposable-domains` downloads the newest [list of disposable email domains](https://github.com/disposable-email-domains/disposable-email-domains) (CC0).
- `pnpm update:mac-vendors` downloads the newest [registry of MAC address blocks](https://standards-oui.ieee.org/) from IEEE.

The words of the Passphrase Generator do not need updates. They are the [large list of the Electronic Frontier Foundation](https://www.eff.org/deeplinks/2016/07/new-wordlists-random-passphrases) (CC BY 3.0 US) and an [Indonesian list by azophy](https://github.com/azophy/id-wordlist) (CC BY 4.0), without short and unpleasant words. The official addresses in `src/tools/lookalike-domains/brands.ts` do change: check them when a bank or shop moves.

## Deploy

A push to `main` runs the checks, builds the image and deploys it. See `.github/workflows/deploy.yml`.

Planning lives in `openspec/`.
