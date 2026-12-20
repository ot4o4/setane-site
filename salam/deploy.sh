#!/usr/bin/env bash
# Publie la version web SETANE sur le serveur Webdock (/setane/app/).
# Le code livré est minifié et brouillé (noms de fonctions et de variables illisibles) :
# les sources lisibles restent ici, seul dist/ part sur le serveur.
set -euo pipefail
cd "$(dirname "$0")"
V=$(date +%s)
rm -rf dist && mkdir dist
rsync -a --exclude tools --exclude dist --exclude '*.orig' ./ dist/
sed -i "s/const CACHE = 'setane-v[0-9a-z-]*';/const CACHE = 'setane-$V';/" dist/sw.js
# un seul fichier (textures + application), brouillé d'un bloc : aucun nom lisible ne subsiste
cat texture.js app.js > dist/bundle.js
npx -y terser@5 dist/bundle.js --compress passes=2 --mangle toplevel=true --toplevel \
  --format comments=false -o dist/app.js
rm -f dist/bundle.js dist/texture.js
sed -i 's#<script src="texture.js"></script>##' dist/index.html
python3 - <<'EOF'
p='dist/sw.js'; s=open(p).read()
s=s.replace("'texture.js', ","")
open(p,'w').write(s)
EOF
rsync -a --delete dist/ OT4o4@45.153.48.44:/tmp/setane-web/
ssh OT4o4@45.153.48.44 'sudo -n rsync -a --delete /tmp/setane-web/ /opt/setane-registry/app/'
echo "publié : https://hermes11.vps.webdock.cloud/setane/app/  (cache $V)"
