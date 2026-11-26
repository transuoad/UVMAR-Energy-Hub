# Client audit — implementation status

This covers the **12 findings numbered 2–13**, not a claim that the client's server has been configured.

| Finding | Prepared in the project | Still needs agency/client action |
|---|---|---|
| 2. API security | Helmet, exact-origin CORS, explicit origin rejection, general and submission limits, bounded JSON parsing, safe error responses | Set proxy trust correctly; verify headers/rates on the real host |
| 3. Form abuse | Real endpoint, server validation/enums, fixed recipient, honeypot, signed/expiring single-use arithmetic question, visible delivery failures | Select/configure mail service; stronger third-party CAPTCHA only if approved |
| 4. Vite hosts | Exact localhost/current Replit development host allowlist; explicit extra-host variable | Do not use Vite as the production server |
| 5. Fonts/CSP | Self-hosted Outfit and Plus Jakarta Sans with OFL licenses; Apache CSP/security-header template | Enable headers on Apache and check the real browser policy; HTTPS/HSTS setup |
| 6. Assets/source documents | Public files reduced from 56.14 MB to about 34.34 MB; 36 hash-identical groups inventoried; source upload directory excluded from deployment/build; five approved PDFs retained | Approve exact confidential-file list before untracking/removal; history was not rewritten |
| 7. Mobile zoom | Removed `maximum-scale=1` | Physical-device smoke test at staging |
| 8. Environment ignores | `.env`, `.env.*`, private keys ignored; blank examples supplied | Use private server environment; rotate any previously exposed credentials if found |
| 9. SEO | Static metadata shells for seven routes, canonical/social tags, local social image, sitemap and robots for `https://uvmar.in` | Verify live canonical redirects and crawler access after DNS/TLS |
| 10. Unused code | Removed dead Profile implementation and 44 unreachable website UI modules after import review; kept compatibility route | Canvas sandbox remains separate and is not deployed with the website |
| 11. Errors/overlay | Accessible render error boundary, anonymous error-category logging, browser runtime/promise reporting; development overlay excluded from builds | Configure log rotation/alerts; no paid monitoring service was selected |
| 12. Phone link | Current Contact/Footer number and `tel:` value checked; they match after normalisation | Client should verify the underlying business number; no digits guessed |
| 13. Checks | Lint, workspace typecheck, production web/API builds and 23 automated tests, plus real Chromium checks on six trailing-slash routes; GitHub Actions configured | Run against agency staging; GitHub Actions has not been executed remotely here |

See `docs/client-hosting.md` for commands, environment names, Apache/Node requirements and the launch checklist. Shared hosting **must support the Node API** or an alternative form backend needs separate approval. Live SMTP receipt, Apache enforcement and deployment are **not yet verified**.
