#!/usr/bin/env bash
# Deneme yayını: exportapp2024/gbn-app reposunun gh-pages dalına derlenmiş uygulamayı iter.
# Adres: https://exportapp2024.github.io/gbn-app/
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=$(mktemp -d)
APP_BASE=/gbn-app/ npx vite build --outDir "$OUT" --emptyOutDir
touch "$OUT/.nojekyll"
TOKEN=$(gh auth token --user exportapp2024)
cd "$OUT"
git init -q -b gh-pages
git -c user.name=exportapp2024 -c user.email=exportapp2024@users.noreply.github.com add -A
git -c user.name=exportapp2024 -c user.email=exportapp2024@users.noreply.github.com commit -qm "Demo yayını $(date +%F_%H%M)"
git push -q -f "https://x-access-token:${TOKEN}@github.com/exportapp2024/gbn-app.git" gh-pages
echo "Yayınlandı: https://exportapp2024.github.io/gbn-app/ (1-2 dk içinde güncellenir)"
