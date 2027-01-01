# CLAUDE.md

Rules for working on **Karot** together. Read first:
- `docs/Design.md`: goals, non-goals, rules of the leisure counter, architecture, deployment
- `ROADMAP.md`: scope of each planned version
- `CHANGELOG.md`: what each version changed
- `AGENTS.md`: written by Next.js; its bundled docs win over what you remember of the framework

## Project in one line
A child reports chores → a parent validates them → leisure time is added to the child's counter. One family, one Next.js site, JSON files.

## Architecture rules (keep it this way)
- One TypeScript app: `src/app` (pages and server actions), `src/composants` (shared components), `src/lib` (rules and infrastructure).
- `src/lib/domaine.ts` holds every business rule. No I/O, no Next.js, no React: it changes the data it receives or throws `ErreurMetier`.
- `src/lib/stockage.ts` is the only module that touches the JSON data files. Writes are queued, atomic, and follow the order that `reparer` relies on.
- `src/app/actions.ts` is the only way in for changes. Each action checks the session and the role inside the same storage operation as the change.
- Only a parent's validation raises a counter. The counter is the sum of the movements, never a stored number, and never goes below zero.
- The minutes of a listed chore are frozen when the child reports it.
- Storage is plain JSON files. No database server. One running instance per data folder.
- Pages are rendered on each request: nothing that depends on the data may be frozen at build time.

## Dependencies
Only those named in `docs/Design.md`. Ask before adding one.

## Logging rules
- Failures at Warning/Error. Logs go to the systemd journal (`journalctl -u karot`).
- Never log a password, a child's code, a session token, the SMTP URL or the content of an e-mail.

## Security and privacy rules
- Secrets are never committed: they live in an uncommitted environment file (`.env.exemple` is the model).
- HTTPS only, through Caddy; the site listens on 127.0.0.1.
- Two roles, `parent` and `enfant`. A child can never validate, set a time, or change a counter.
- Passwords and codes are stored only as scrypt hashes, session tokens only as SHA-256 hashes.
- Sign-in attempts stay limited, for existing and unknown accounts alike.
- Keep as little as possible about a child: a first name or nickname, and their chores. No tracker, no third-party font or script.
- **This repository is public.** Never commit anything confidential or personal: no real names, e-mails, family data, domain or site names, server names, IP addresses or local paths, in files, tests, screenshots or commit messages. Examples use the reserved `.example` domain. Commits use a GitHub `noreply` address.

## Portability rules
- What differs between the Windows dev PC and the Linux server comes from environment variables. No hardcoded `/var/...` or `C:\...` path in the code; build paths with `path.join`.

## Versioning rules
- `version` in `package.json` is the only place the version is written by hand.
- Bump it only when the owner asks. Between releases it ends in `-dev` (`0.1.0-dev`): a release commit drops `-dev`; `<next>-dev` is set only once the release is published, when the owner says so.

## Repo layout
`src/`, `tests/`, `docs/`, `deploiement/` (deployment scripts, systemd unit, Caddyfile). Do not add top-level folders without asking.

## Language and tone
- The site, its docs (except this file) and the names in the code are in French. Commit messages are in English.
- The site says « mission », never « corvée »; the code and the JSON files still use `corvee`.
- The child's side speaks to a 14-year-old: informal, short, deadpan. Jokes are about the chores, never about the child. The parents' side is plainer.
- A joke never replaces information: time and status stay clear.

## How we work
- **Concise answers.** Short explanations, diagrams over long text.
- **Do it well.** Prefer the clean, simple solution over the quick hack.
- **Ask before** adding a dependency, changing the architecture, changing the format of the JSON files, doing a large refactor, or touching anything listed as a non-goal.
- **Tests.** Every change in `src/lib/domaine.ts` or `src/lib/stockage.ts` comes with tests (`node:test`).
- **Build honesty.** Claude runs its checks itself: `npm ci`, `npm run typecheck`, `npm test`, `npm run build`. Report the real result (errors, warnings, test count, coverage); never claim a check that was not run. What only the real setup shows (systemd and Caddy on the server, real e-mails, real phones) is listed for the owner to check.
- **Docs.** One home per fact:
  - goals, rules, design and deployment choices → `docs/Design.md`
  - version scope → `ROADMAP.md`; only its version table holds a status
  - changes → `CHANGELOG.md`, following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/): an implemented feature moves from ROADMAP to `[Unreleased]`; at release, `[Unreleased]` becomes `[<version>] - <date>` with a one-line summary, most recent version first
  - setup and usage → `README.md`

  Prefer diagrams and tables to long descriptions. Link rather than copy. Update them when behavior changes.

## Design rules
* Be concise.
* Follow Clean Architecture principles.
* Update existing docs instead of creating new ones.
* Ask clarifying questions before making architectural changes.

## Coding rules
* Apply Clean Code principles, e.g. meaningful names rather than long comments.
* Write code for today's problems, not tomorrow's fantasies.
* Remove dead and redundant code.
* Avoid long modules: split large files and functions.
* Line coverage of the tested `src/lib` modules: **>=95%**, enforced by `npm test`.
* Reduce build warnings.

## Git
- Commit and push only when asked.
- Create branches only when asked. Otherwise work on `main`.
- Small commits, [Conventional Commits](https://www.conventionalcommits.org/en) with an imperative subject (`feat: let a parent deduct used time`).
- No AI attribution in commit messages or PR descriptions (no `Co-Authored-By: Claude …`, no "Generated with Claude Code").

## Definition of done
Code is written, tests cover the new behavior, docs are updated (CHANGELOG included), Claude's checks pass, and the owner has checked what only the real setup shows.
