#!/usr/bin/env bash
# Install or update the BabuniVibez daily reminder service (D015) on the shared VPS.
#   sudo bash setup_vibez_push.sh
# Expects next to it: push/push_service.py, push/babunivibez-push.service, nginx/babunivibez.conf.example.
# Changes only: /opt/babunivibez-push, the babunivibez-push systemd unit and the babunivibez nginx site.
# Safe to rerun; rerun it to deploy a new version of the service.
set -euo pipefail

HOST=vibez.babuni.dev
SITE=/etc/nginx/sites-available/babunivibez
UNIT=/etc/systemd/system/babunivibez-push.service
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

[[ $EUID -eq 0 ]] || { echo "Run with sudo." >&2; exit 1; }
[[ -f "$HERE/push/push_service.py" && -f "$HERE/push/babunivibez-push.service" && -f "$HERE/nginx/babunivibez.conf.example" ]]
/usr/bin/python3 -c 'import cryptography' || { echo "python3-cryptography is missing." >&2; exit 1; }

status() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$1" || true; }
baseline() {
  echo "  www.babuni.dev: $(status https://www.babuni.dev/)  Morkahja: $(status https://www.babuni.dev/Morkahja/)  Vibez: $(status https://$HOST/)"
}
echo "== Existing sites before changes"; baseline

echo "== Reminder service"
install -d -m 755 /opt/babunivibez-push
install -m 644 "$HERE/push/push_service.py" /opt/babunivibez-push/push_service.py
install -m 644 "$HERE/push/babunivibez-push.service" "$UNIT"
systemctl daemon-reload
systemctl enable --quiet babunivibez-push
systemctl restart babunivibez-push
for i in $(seq 1 20); do
  curl -fsS --max-time 2 http://127.0.0.1:8790/api/push/health >/dev/null 2>&1 && break
  [[ $i -eq 20 ]] && { echo "Service did not start:" >&2; systemctl status --no-pager babunivibez-push | tail -n 15 >&2; exit 1; }
  sleep 0.5
done
echo "  running, listening on 127.0.0.1:8790 only"

echo "== nginx site (same-origin connect policy and /api/push/)"
backup="$(mktemp)"; cp "$SITE" "$backup"
install -m 644 "$HERE/nginx/babunivibez.conf.example" "$SITE"
if ! nginx -t; then
  echo "nginx rejected the new site; restoring the previous file." >&2
  cp "$backup" "$SITE"; nginx -t && systemctl reload nginx; exit 1
fi
systemctl reload nginx
rm -f "$backup"
sleep 2   # let the reloaded nginx workers take over before checking

echo "== Checks"
echo "  https://$HOST/api/push/health: $(status https://$HOST/api/push/health)  (expect 200)"
echo "  https://$HOST/api/push/key: $(status https://$HOST/api/push/key)  (expect 200)"
echo "== Existing sites after changes"; baseline
echo "Done."
