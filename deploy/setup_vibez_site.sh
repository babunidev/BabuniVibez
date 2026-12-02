#!/usr/bin/env bash
# One-time administrator setup for https://vibez.babuni.dev on the shared VPS.
# Run with sudo from a checkout of this repository on the server (or from a copy of deploy/):
#   sudo bash deploy/setup_vibez_site.sh
# It only creates the new Vibez directories, one new nginx site file and one new certificate.
# Other sites, certificates and services are not changed. Safe to rerun.
set -euo pipefail

HOST=vibez.babuni.dev
ROOT=/var/www/babunivibez
OWNER=babunideploy          # routine releases are staged and activated by this account, without sudo
SITE=/etc/nginx/sites-available/babunivibez
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

[[ $EUID -eq 0 ]] || { echo "Run with sudo." >&2; exit 1; }
id "$OWNER" >/dev/null
[[ -f "$HERE/nginx/babunivibez.conf.example" && -f "$HERE/nginx/babunivibez-bootstrap.conf.example" ]]

status() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$1" || true; }
baseline() {
  echo "  www.babuni.dev: $(status https://www.babuni.dev/)  Morkahja: $(status https://www.babuni.dev/Morkahja/)  Morkahja API: $(status https://www.babuni.dev/Morkahja/api/health)"
}

echo "== Existing sites before changes"; baseline

if grep -Rqs "server_name[^;]*\b$HOST\b" /etc/nginx/sites-enabled/ --exclude=babunivibez; then
  echo "Another nginx site already uses $HOST. Stopping." >&2; exit 1
fi

echo "== Directories ($ROOT, owned by $OWNER)"
install -d -m 755 -o "$OWNER" -g "$OWNER" "$ROOT" "$ROOT/releases"
install -d -m 755 "$ROOT/acme"

if [[ ! -f /etc/letsencrypt/live/$HOST/fullchain.pem ]]; then
  echo "== Temporary HTTP site for the certificate challenge"
  install -m 644 "$HERE/nginx/babunivibez-bootstrap.conf.example" "$SITE"
  ln -sfn "$SITE" /etc/nginx/sites-enabled/babunivibez
  nginx -t
  systemctl reload nginx
  echo "== Certificate for $HOST"
  certbot certonly --webroot -w "$ROOT/acme" -d "$HOST" --non-interactive --keep-until-expiring \
    --deploy-hook "systemctl reload nginx"
fi

echo "== Final HTTPS site"
backup="$(mktemp)"; cp "$HERE/nginx/babunivibez-bootstrap.conf.example" "$backup"; [[ -f "$SITE" ]] && cp "$SITE" "$backup"
install -m 644 "$HERE/nginx/babunivibez.conf.example" "$SITE"
ln -sfn "$SITE" /etc/nginx/sites-enabled/babunivibez
if ! nginx -t; then
  echo "nginx rejected the final site; restoring the previous file." >&2
  cp "$backup" "$SITE"; nginx -t && systemctl reload nginx; exit 1
fi
systemctl reload nginx
rm -f "$backup"

echo "== Renewal test"
certbot renew --cert-name "$HOST" --dry-run --deploy-hook "systemctl reload nginx" | tail -n 3

echo "== Existing sites after changes"; baseline
echo "== Vibez: $(status https://$HOST/) (404 is expected until the first release is activated)"
echo "Done. Release upload and activation can now be done by $OWNER without sudo."
