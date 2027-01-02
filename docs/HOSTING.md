# Dedicated VPS deployment

2026-12-02 — deployment prepared, not executed on production.

The existing babuni.dev deployment uses Nginx, Certbot, separate release directories and a deployment identity scoped to the portfolio. ChatGPT (GPT-6.2) inspected the hosting documentation and prepared a separate BabuniVibez release root. Reusing the portfolio's CI credential for a new site is not authorized or required. The public portfolio was reachable; the proposed vibez.babuni.dev URL could not be opened from the available web tool. This is not a DNS diagnosis. No SSH or DNS administration connection is available in this session.

## First setup

Keep the portfolio, the Morkahja game (www.babuni.dev/Morkahja/) and their services and certificates unchanged. Verify the VPS host identity through the existing trusted SSH setup. Create only the new site directory; use an appropriately scoped local owner for future deployments. Do not copy secrets into the repository. Set the DNS A record for vibez.babuni.dev to the verified existing VPS address. Add AAAA only if the corresponding IPv6 listener is configured and reachable. Do not change other DNS records.

The commands assume the administrator has obtained the checked source and the inner babunivibez-web.zip from the successful [CI run](https://github.com/babunidev/BabuniVibez/actions/runs/46884809772). GitHub's Actions download is an outer archive containing that inner ZIP. Verify the actual host's nginx include paths, current site names, DNS and Certbot installation before running any administrator command.

```sh
sudo install -d -m 755 /var/www/babunivibez /var/www/babunivibez/acme
# From the checked-out project on the server:
id=$(sudo python3 deploy/install_release.py stage /path/to/babunivibez-web.zip)
sudo python3 deploy/install_release.py activate "$id"
```

Staging verifies all fourteen archive members and their SHA-256 manifest, including the ten precached files' worker fingerprints. It refuses unexpected files, duplicate names and excessive uncompressed size. Each release is stored under releases/<release-id>/; the current symlink points only at its public/ directory. Staging does not change current. Activation validates the staged release and atomically switches the symlink, printing the previous target. Use the same activate command with an earlier release ID to roll back. Old releases are retained. The archive checks detect corruption and inconsistency, not malicious authorship; obtain the ZIP from the verified project workflow. The root must be administered only by trusted users.

## HTTPS bootstrap

After confirming the DNS record reaches the correct VPS, copy [the bootstrap example](../deploy/nginx/babunivibez-bootstrap.conf.example) to a new nginx site file (e.g. /etc/nginx/sites-available/babunivibez) and enable only that site with the normal sites-enabled symlink. Confirm there is no existing conflicting server_name. Run nginx -t before reloading. The bootstrap responds only to ACME HTTP challenge paths; the app is not exposed over plain HTTP.

```sh
sudo nginx -t && sudo systemctl reload nginx
sudo certbot certonly --webroot -w /var/www/babunivibez/acme -d vibez.babuni.dev
```

Check the actual certificate file paths. Replace only the bootstrap site file with [the final HTTPS example](../deploy/nginx/babunivibez.conf.example); adapt IPv6 listening if required. The final configuration retains the HTTP challenge location for webroot renewals and redirects other HTTP requests to HTTPS. Do not overwrite another site's file. Check syntax and reload. Test renewal for the new certificate and verify its nginx reload hook; the existing renewal setup must remain intact.

```sh
sudo nginx -t && sudo systemctl reload nginx
sudo certbot renew --cert-name vibez.babuni.dev --dry-run
curl -fsSI https://vibez.babuni.dev/
curl -fsSI https://vibez.babuni.dev/sw.js
```

Verify the exact served bytes against the release's SHA256SUMS, actual security headers, MIME types, HTTPS redirects, nonpublic 404s and the browser offline smoke experience. Recheck the existing portfolio and www.babuni.dev/Morkahja/ after the reload. Only after the app works should the portfolio's installation module link to it. Later static releases use stage then activate; no normal nginx restart is necessary.

## Verification

Three local synthetic deployment tests passed under Python 3.13: stage/activate/rollback and idempotent staging; rejection of a tampered package and an unexpected path; preservation of an unmanaged current directory. The tested script blobs match Git exactly. The new CI step runs these tests alongside existing web checks. The revised nginx templates are not yet syntax-tested on the target server. The 100 MiB staging cap and release ID derived from the checksum manifest are implementation choices; neither constrains the cultural content collection in development.

No production commands, SSH login, DNS change, certificate issuance, live nginx reload or portfolio merge has been performed.

## Actual release staging in CI

The release workflow now stages and activates its generated ZIP in an isolated temporary directory and compares the public bytes with the checked-in files before uploading the artifact. This tests the same installer intended for the VPS, without touching any server or requiring credentials. The actual workflow outcome remains to be inspected.

CI run 46897943577 also passed actual v4 release staging and activation with byte-for-byte comparison. VPS still not configured.

## Current handoff

For the newest verified v6 artifact and complete deployment acceptance checklist see [DEVELOPER_BRIEF.md](DEVELOPER_BRIEF.md). The earlier v4 artifact is historical. No server setup has been performed.

## Live deployment — 2026-12-02

Babuni authorized Claude Code (Claude Opus 5.5) to complete the setup. Claude Code added the A record for `vibez.babuni.dev` at the DNS provider; no other record was changed and no AAAA record was added. Babuni ran the one-time administrator script [setup_vibez_site.sh](../deploy/setup_vibez_site.sh) with sudo. It created the release folder for the deployment account, installed only the new `babunivibez` nginx site (bootstrap, then the final HTTPS template), obtained a Let's Encrypt certificate (expires 2027-03-02) and passed a renewal dry run with an nginx reload hook. `nginx -t` passed both times.

Claude Code then staged and activated the CI artifact from [run 46925241827](https://github.com/babunidev/BabuniVibez/actions/runs/46925241827) (commit 769a68c, cache `release-60669bf13d16db75`, content v6, 477 texts) with the deployment account, without administrator rights. Release ID `a8c69b373ef3882e88f284e871dc9aeb02cc4e6af6e4f71cfd6e1c331c6405b0`; no previous release. Routine updates use the same stage/activate commands.

External checks after activation: all eleven served files byte-identical to the artifact; page and worker CSP, nosniff, frame denial, no-referrer, Permissions-Policy, HSTS and no-cache present; correct MIME types; `/.git/config`, `/README.md`, `/release.json` and `/SHA256SUMS` return 404; POST returns 403; HTTP redirects to HTTPS; no cookies. Desktop Chrome reported "Offline ready" on `/?utm_source=test`. www.babuni.dev returned 200 before and after. The former game domain did not respond before or after the change; that is unrelated to this deployment.

Not yet done: physical Android/iPhone checks and the portfolio link.

**Retired site (2026-12-02):** Babuni no longer operates arcanitebrothers.com. Its baseline checks were removed from the setup script and this guide; the Morkahja game under www.babuni.dev/Morkahja/, its API and database are separate and remain in use.

## Update deployment — 2026-12-02 (D009 minimal interface)

Claude Code (Claude Opus 5.5) deployed the artifact from [run 46934604261](https://github.com/babunidev/BabuniVibez/actions/runs/46934604261) (commit 5fac6db, cache `minimal-ui-669faaecf4e3`, content v6, 477 texts each in en/de/sv) with the deployment account with the stage/activate commands. Checksums passed and the public files matched the source. Release ID `32c48df5bc4d3440e56bc3da2a9e51c8b60c68e073ff5c1150fd10173de70e8a`; rollback target `a8c69b373ef3882e88f284e871dc9aeb02cc4e6af6e4f71cfd6e1c331c6405b0`. After activation all eleven served files were byte-identical, security headers present, private paths 404, POST 403; www.babuni.dev, its Morkahja game and the BabuniVibez project page returned 200. In desktop Chrome a profile that had the previous version showed "Offline ready" and "Update available", as intended for an update that waits until open windows close.

## Update deployment — 2026-12-02 (content v9)

Claude Code (Claude Opus 5.5) deployed the artifact from [run 46956636096](https://github.com/babunidev/BabuniVibez/actions/runs/46956636096) (commit f16d746, cache `content-v9-3671d2b00270`, 1,000 texts per language, includes the D010 update prompt) with the deployment account. Checksums passed and public files matched the source. Release ID `07694f44362f0d87b78ea619606e07ebb11c0fa13dcf02f8f23768b4282af1d7`; rollback target `32c48df5bc4d3440e56bc3da2a9e51c8b60c68e073ff5c1150fd10173de70e8a`. After activation all eleven served files were byte-identical, security headers present, private paths 404, POST 403; www.babuni.dev, its Morkahja game and the BabuniVibez project page returned 200.

## Update deployment — 2026-12-03 (French, Lithuanian, Spanish)

Claude Code (Claude Opus 5.5) reviewed commits f436d1b, c1c1e94 and 287eb9e (complete fr/lt/es localization; all 47 interface strings and all 1,000 texts translated in every language; local tests and CI run 47047071353 passed in Chromium and WebKit) and deployed that run's artifact (cache `locale-es-3da801e1a475`) with the deployment account. Checksums passed and public files matched the source. Release ID `61630875942c0db752675085915be37898559415af4cae63dbb5e7b588504472`; rollback target `07694f44362f0d87b78ea619606e07ebb11c0fa13dcf02f8f23768b4282af1d7`. After activation all eleven served files were byte-identical, security headers present, private paths 404, POST 403; www.babuni.dev, its Morkahja game and the BabuniVibez project page returned 200.

## Update deployment — 2026-12-03 (language arrows and gentle motion, D014)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 47049127895 (commit a79c075, Chromium and WebKit passed; cache `release-ea7054a8d0f3ca71`) with the deployment account. Checksums passed and public files matched the source. Release ID `11bfe922e2eb73d2d7359731a2031a6967d0750715d945c65e6c09cb45674a1c`; rollback target `61630875942c0db752675085915be37898559415af4cae63dbb5e7b588504472`. After activation all eleven served files were byte-identical, security headers present, private paths 404, POST 403; www.babuni.dev, its Morkahja game and the BabuniVibez project page returned 200.

## Daily reminder service setup — 2026-12-03 (D015)

Babuni ran `deploy/setup_vibez_push.sh` with sudo, from files Claude Code (Claude Opus 5.5) uploaded to `~babuni/vibez-setup/`. It installed `/opt/babunivibez-push/push_service.py` and the `babunivibez-push` systemd unit (dynamic user, state in `/var/lib/babunivibez-push`, loopback port 8790), and replaced the nginx site with the repository example: `connect-src 'self'` and the `/api/push/` route. `nginx -t` passed; www.babuni.dev, Morkahja and Vibez returned 200 before and after. The script's own API checks ran right after the reload and reported 404; checked again a moment later from outside, `/api/push/health` and `/api/push/key` returned 200 (a 65-byte P-256 VAPID key). The script now waits two seconds before checking. Also checked from outside: PUT without or with a foreign Origin 403, an endpoint outside the push services 400, POST 403, an 8 KB body 413. To update the service later, upload the files again and rerun the script.

## Update deployment — 2026-12-03 (daily reminder D015, share and explanation D016)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 47060333550 (commit 30df3c0, Chromium and WebKit passed; cache `release-de24437244e566e2`) with the deployment account, after the reminder service was running. Checksums passed and public files matched the source. Release ID `5a5f32c388ffc3bbe9890d999bcdfb191a04c311a5aab0a0a2addb5a0f7a1f84`; rollback target `11bfe922e2eb73d2d7359731a2031a6967d0750715d945c65e6c09cb45674a1c`. After activation all eleven served files were byte-identical, security headers present, private paths 404, POST 403, the reminder API healthy; www.babuni.dev, its Morkahja game and the BabuniVibez project page returned 200. Delivery to a real phone is not yet verified.

Real-device check, 2026-12-03: Babuni confirmed on their own phone that the daily reminder arrived at the chosen time (shown quietly in the notification list, not as a banner, which they chose to keep) and that sharing worked.

## Update deployment — 2026-12-03 (notification: quote and author only)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 47070999752 (commit 879c877, Chromium and WebKit passed; cache `release-007d5cf218ee5a33`) with the deployment account. Checksums passed and public files matched the source. Release ID `13d666ef4a9a0c8817809b7be7527a35fa6201331b32d5846d009fabe0bac616`; rollback target `5a5f32c388ffc3bbe9890d999bcdfb191a04c311a5aab0a0a2addb5a0f7a1f84`. After activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200.

## Update deployment — 2026-12-03 (About & sources begins with the app)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 47072310266 (commit f62f39e, Chromium and WebKit passed; cache `release-c728f0939ee93c09`) with the deployment account. Checksums passed and public files matched the source. Release ID `d992c9d9b20c0b067f0955d20c4826c99cdc1c2400606c13fc3db7d3dddba9cf`; rollback target `13d666ef4a9a0c8817809b7be7527a35fa6201331b32d5846d009fabe0bac616`. After activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200.

## Update deployment — 2027-01-01 (only real quotations, D017)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 53160279946 (commit 67c2f70, Chromium and WebKit passed; cache `release-143044e996b1eaf0`; content version 10, rules version 4, 167 quotations) with the deployment account. The previous push (run 53159716944) had failed at packaging and was not deployed. Checksums passed and public files matched the source. Release ID `b1a990a7eb9d76137f62282d9c6b1ddc1f2a843a504c7d2b6c4f18a8e9f7ece7`; rollback target `d992c9d9b20c0b067f0955d20c4826c99cdc1c2400606c13fc3db7d3dddba9cf`. After activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200.

## Update deployment — 2027-01-01 (Aristotle as a whole sentence)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 53170870494 (commit c9f11ae, Chromium and WebKit passed; cache `release-e20ab69390dc44d1`; content version 11, 168 quotations) with the deployment account. Checksums passed and public files matched the source. Release ID `dffdf2f6cb9ced2be97a0eaddac057c92652867b8ea75262f09fc92320d766c2`; rollback target `b1a990a7eb9d76137f62282d9c6b1ddc1f2a843a504c7d2b6c4f18a8e9f7ece7`. After activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200.

## Update deployment — 2027-01-01 (Dhammapada, Marcus Aurelius, Laozi)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 53179656479 (commit 7100257, Chromium and WebKit passed; cache `release-bac1015775615d06`; content version 12, 239 quotations) with the deployment account. Checksums passed and public files matched the source. Release ID `98ea21a90a18fb54791c3337070e0ea6eba9f97d9bf6f5860e51be8c2f0e2ec9`; rollback target `dffdf2f6cb9ced2be97a0eaddac057c92652867b8ea75262f09fc92320d766c2`. After activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200.

## Update deployment — 2027-01-01 (Epictetus and Confucius)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 53181667452 (commit 2f99fa0, Chromium and WebKit passed; the runner's browser installation was slow but the run succeeded; cache `release-32c9f32dc5b99bde`; content version 13, 298 quotations) with the deployment account. Checksums passed and public files matched the source. Release ID `0b8f8507a3e7ccb2ba1a024347a03f1a8ea6c499f33ab87a1d30e1e2934f0116`; rollback target `98ea21a90a18fb54791c3337070e0ea6eba9f97d9bf6f5860e51be8c2f0e2ec9`. After activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200.

## Update deployment — 2027-01-01 (La Rochefoucauld and more Tagore)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 53185515507 (commit f44fc99, Chromium and WebKit passed; cache `release-23b3d7e192ee1bdf`; content version 14, 372 quotations) with the deployment account. Checksums passed and public files matched the source. Release ID `72eb59ca4db8148f03bd63d5deedb9ede0caa06286e072a9bd775d2a0368073f`; rollback target `0b8f8507a3e7ccb2ba1a024347a03f1a8ea6c499f33ab87a1d30e1e2934f0116`. After activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200.

## Update deployment — 2027-01-01 (world batch: Asia and the Pacific)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 53191394568 (commit 0c0dd4e, Chromium and WebKit passed; cache `release-ad7e2c745d5dbfb8`; content version 15, 406 quotations, 44 of 195 countries) with the deployment account. Checksums passed and public files matched the source. Release ID `b8738e5bb248289efdfa2a068fe6e815e865fccc76e050ce21bb57edf84dfb64`; rollback target `72eb59ca4db8148f03bd63d5deedb9ede0caa06286e072a9bd775d2a0368073f`. After activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200.

## Update deployment — 2027-01-01 (world batch: Africa)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 53192468609 (commit ec935ca, Chromium and WebKit passed; cache `release-507efcdfbe1c3a52`; content version 16, 449 quotations, 76 of 195 countries) with the deployment account. Checksums passed and public files matched the source; after activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200. Rollback target: the previous release `b8738e5bb248289efdfa2a068fe6e815e865fccc76e050ce21bb57edf84dfb64`.

## Update deployment — 2027-01-01 (world batches: Europe and the Americas)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 53194353131 (commit 42e5528, which includes the Europe batch of 9c466d8; Chromium and WebKit passed; cache `release-e0b9e8023fcd22f7`; content version 18, 525 quotations, 126 of 195 countries) with the deployment account. Checksums passed and public files matched the commit; after activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200. Release ID `5f6bedbfc45f8651bd285167c80d231d190bb7411c53b39d5f07484e0cea1092`; rollback target `625e8364c503f7558d792c93bcfe5263349ca1e2751350916f22b34f21c755b6`.

## Update deployment — 2027-01-01 (gap batches, 155 countries)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 53196730835 (commit b5af2a2; content version 19, 558 quotations, 155 of 195 countries; cache `release-3437c56dda78462a`) with the deployment account. Checksums passed and public files matched the commit; after activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200. Release ID `298a39fe51a5f4049fdf877a5f6dffcb9fab311ba0c0de63797258d628e45a8c`; rollback target `5f6bedbfc45f8651bd285167c80d231d190bb7411c53b39d5f07484e0cea1092`.

## Update deployment — 2027-01-01 (D019, 157 countries)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 53197874885 (commit 642c599; content version 20, 561 quotations, 157 of 195 countries; cache `release-17f18cb9fe3b1538`) with the deployment account. Checksums passed and public files matched the commit; after activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200. Release ID `b15bac2cf3d1d7e8703368ae23d4b8d6a540eb1c155e1e48e9899b19b520ba0a`; rollback target `298a39fe51a5f4049fdf877a5f6dffcb9fab311ba0c0de63797258d628e45a8c`.

## Update deployment — 2027-01-01 (191 countries)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 53200019361 (commit fab0e72; content version 21, 619 quotations, 191 of 195 countries; cache `release-5c5f3e69c3a229b5`) as `babunideploy`. Checksums passed and public files matched the commit; after activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200. Release ID `5aef3f0713384f3643da44df376b8eb3d5062339c9e27d4f3b0499b3010b294b`; rollback target `b15bac2cf3d1d7e8703368ae23d4b8d6a540eb1c155e1e48e9899b19b520ba0a`.

## Update deployment — 2027-01-01 (all 195 countries)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 53202187612 (commit 172434e; content version 22, 700 quotations, 195 of 195 countries; cache `release-51ab990eba67ac8c`) as `babunideploy`. Checksums passed and public files matched the commit; after activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200. Release ID `2a77147c2886179839061628dbe306ab973f414c2f86b7bab58dda0ecc969968`; rollback target `5aef3f0713384f3643da44df376b8eb3d5062339c9e27d4f3b0499b3010b294b`.

## Update deployment — 2027-01-02 (1,009 quotations)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 53218555328 (commit 33c1365; content version 23, 1,009 quotations, 195 of 195 countries; cache `release-c04c724882d8f4b0`) as `babunideploy`. Checksums passed and public files matched the commit; after activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200. Release ID `74bbfe815a4eb848f5872e24d53040bffeba1d3b0c97bff8c5bddabbb7524e8d`; rollback target `2a77147c2886179839061628dbe306ab973f414c2f86b7bab58dda0ecc969968`.

## Update deployment — 2027-01-02 (cleaner daily view)

Claude Code (Claude Opus 5.5) deployed the artifact of CI run 53220379084 (commit 06b8d4b; AI note only in the source dialog, larger daily buttons; cache `release-a6c1d9a2b769d284`) as `babunideploy`. Checksums passed and public files matched the commit; after activation all eleven served files were byte-identical, security headers present, reminder API healthy, private paths 404, POST 403; www.babuni.dev and Morkahja returned 200. Release ID `3f3c4f9036f9b11c3ef8cedf62a4ba8e3c8c1048720656cd7954d3d42b54b411`; rollback target `74bbfe815a4eb848f5872e24d53040bffeba1d3b0c97bff8c5bddabbb7524e8d`.
