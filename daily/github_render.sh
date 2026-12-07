#!/usr/bin/env bash
# Renderiza un video del día en GitHub Actions (repo PÚBLICO) y baja el mp4.
#
# Para que los assets del día (narración, fotos, clips) NO queden públicos,
# van en una RAMA TEMPORAL (render-<slug>-<comp>) que se borra al terminar,
# junto con el artifact del mp4. En el repo público solo queda el código.
# Los assets solo son visibles durante el render (~1-2 h). El video final
# se publica aparte como video, no como archivos sueltos.
#
# Uso:
#   github_render.sh <slug> <composition> <scale> <out_name>
#     slug:        carpeta de assets del día (public/assets/daily/<slug>)
#     composition: DailyVideo (vertical) o JaliscoHorizontal (horizontal)
#     scale:       1 (=1080), 1.3333333333333333 (=2K), 2 (=4K)
#     out_name:    nombre del mp4, p. ej. frida-nacio.mp4
#
# Pasos: crea la rama temporal con el código + los assets del día, commit
# y push, dispara el workflow en esa rama, espera, baja el artifact, lo
# verifica con ffprobe, borra la rama y el artifact. Imprime la ruta del
# mp4 y sale 0. Si algo falla, sale != 0 para que el agente haga el
# respaldo local (npx remotion render).
#
# Requisitos: gh autenticado (gh auth login) y remote origin del repo.
set -euo pipefail

SLUG="${1:?falta slug}"
COMP="${2:?falta composition: DailyVideo o JaliscoHorizontal}"
SCALE="${3:?falta scale: 1, 1.3333333333333333 o 2}"
OUT_NAME="${4:?falta out_name, p. ej. frida-nacio.mp4}"
BRANCH="render-${SLUG}-${COMP}"
ARTIFACT="video-${SLUG}-${COMP}"

PROJECT="$HOME/workspace/mapa-remotion"
REPO="$HOME/workspace/mapa-remotion-github"
DLDIR="$REPO/out-downloads/${SLUG}-${COMP}"
MP4="$DLDIR/$OUT_NAME"

cleanup() {
  # Borrar la rama temporal (local y remota) y dejar el repo en main limpio.
  cd "$REPO" || return 0
  git checkout main --quiet 2>/dev/null || true
  git branch -D "$BRANCH" 2>/dev/null || true
  git push origin --delete "$BRANCH" 2>/dev/null || true
  git clean -fd public/assets/daily 2>/dev/null || true
}

# --- 0. Requisitos ---
command -v gh >/dev/null || { echo "ERROR: gh no instalado"; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "ERROR: gh no autenticado (gh auth login)"; exit 1; }
git -C "$REPO" remote get-url origin >/dev/null 2>&1 || { echo "ERROR: repo sin remote origin"; exit 1; }
[ -d "$PROJECT/public/assets/daily/$SLUG" ] || { echo "ERROR: no existe $PROJECT/public/assets/daily/$SLUG"; exit 1; }

# --- 1. Rama temporal con código + assets del día ---
cd "$REPO"
git checkout main --quiet
git pull --ff-only origin main 2>/dev/null || true
git checkout -B "$BRANCH"
rsync -a --delete \
  --exclude='node_modules' --exclude='out' --exclude='.git' \
  --exclude='public/assets/daily' \
  --exclude='public/assets/ayudas' --exclude='public/assets/frames' \
  --exclude='public/assets/dialogo-chihuahua-50.mp3' \
  --exclude='public/assets/narracion-chihuahua-20.mp3' \
  --exclude='public/assets/narracion-guerra-nl-cdmx.mp3' \
  --exclude='.github' --exclude='daily/github_render.sh' \
  --exclude='.gitignore' --exclude='out-downloads' \
  "$PROJECT/" "$REPO/"
rm -rf "$REPO/public/assets/daily/"*
mkdir -p "$REPO/public/assets/daily/$SLUG"
cp -a "$PROJECT/public/assets/daily/$SLUG/." "$REPO/public/assets/daily/$SLUG/"
# tmp/ guarda los raws de yt-dlp (a veces >100 MB): GitHub rechaza el push
# con "pre-receive hook declined". El render solo necesita clips/memes/fotos.
rm -rf "$REPO/public/assets/daily/$SLUG/tmp"
git add -A
# Los assets del día están en .gitignore (para que main quede limpio):
# se agregan a la fuerza solo en la rama temporal.
git add -f "public/assets/daily/$SLUG"
if git diff --cached --quiet; then
  echo "Sin cambios para commitear; se usa el último commit."
else
  # La identidad git está en la config del repo; si el commit falla,
  # el script debe PARAR aquí (set -e), no seguir sin los assets.
  git commit -m "render $SLUG $COMP scale $SCALE"
fi
git push origin "$BRANCH" --force

# --- 2. Disparar el workflow en esa rama y esperar ---
gh workflow run render.yml --ref "$BRANCH" \
  -f composition="$COMP" -f scale="$SCALE" \
  -f out_name="$OUT_NAME" -f artifact_name="$ARTIFACT"
RUN_ID=""
for _ in $(seq 1 12); do
  sleep 10
  RUN_ID=$(gh run list --workflow render.yml --branch "$BRANCH" --limit 1 --json databaseId --jq '.[0].databaseId' 2>/dev/null || true)
  [ -n "$RUN_ID" ] && break
done
[ -n "$RUN_ID" ] || { echo "ERROR: no apareció el run del workflow"; cleanup; exit 1; }
echo "Run id: $RUN_ID"
if ! gh run watch "$RUN_ID" --exit-status; then
  echo "ERROR: el render en GitHub falló (ver gh run view $RUN_ID --log-failed)"
  cleanup
  exit 1
fi

# --- 3. Bajar el artifact y verificar ---
rm -rf "$DLDIR"
mkdir -p "$DLDIR"
gh run download "$RUN_ID" -n "$ARTIFACT" -D "$DLDIR"
[ -f "$MP4" ] || { echo "ERROR: no se descargó $MP4"; cleanup; exit 1; }
ffprobe -v error -show_entries stream=width,height,codec_name \
  -show_entries format=duration -of default=nw=1 "$MP4"
echo "OK: $MP4"

# --- 4. Borrar rastro: rama temporal + artifact del mp4 ---
ART_ID=$(gh api "repos/{owner}/{repo}/actions/runs/$RUN_ID/artifacts" --jq '.artifacts[0].id' 2>/dev/null || true)
[ -n "$ART_ID" ] && gh api -X DELETE "repos/{owner}/{repo}/actions/artifacts/$ART_ID" 2>/dev/null || true
cleanup
echo "Rama temporal $BRANCH y artifact borrados. En el repo público solo queda el código."
