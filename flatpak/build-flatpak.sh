#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FLATPAK_DIR="$ROOT_DIR/flatpak"
STAGE_DIR="$FLATPAK_DIR/.stage"
BUILD_DIR="$ROOT_DIR/flatpak-build"
REPO_DIR="$ROOT_DIR/flatpak-repo"
MANIFEST="$FLATPAK_DIR/io.github.minster23.Tamara.yml"
APP_ID="io.github.minster23.Tamara"

DO_INSTALL=true
DO_BUNDLE=false

for arg in "$@"; do
  case "$arg" in
    --no-install)
      DO_INSTALL=false
      ;;
    --bundle)
      DO_BUNDLE=true
      ;;
    *)
      echo "Unknown option: $arg" >&2
      echo "Usage: $0 [--no-install] [--bundle]" >&2
      exit 1
      ;;
  esac
done

if command -v flatpak-builder >/dev/null 2>&1; then
  FLATPAK_BUILDER=(flatpak-builder)
elif flatpak info org.flatpak.Builder >/dev/null 2>&1; then
  FLATPAK_BUILDER=(flatpak run org.flatpak.Builder)
else
  echo "Error: Neither flatpak-builder nor org.flatpak.Builder Flatpak is installed." >&2
  echo "Install it with: flatpak install --user flathub org.flatpak.Builder" >&2
  exit 1
fi

echo "==> Building Tamara client & server..."
cd "$ROOT_DIR"
npm run build

echo "==> Staging production files into $STAGE_DIR..."
rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR"
cp package.json package-lock.json "$STAGE_DIR/"
cp -a dist dist-server "$STAGE_DIR/"
(
  cd "$STAGE_DIR"
  npm ci --omit=dev --ignore-scripts --no-audit --no-fund
)
rm -f "$STAGE_DIR/package-lock.json"

BUILDER_ARGS=(
  --force-clean
  --state-dir="$ROOT_DIR/.flatpak-builder"
  --repo="$REPO_DIR"
)

if [ "$DO_INSTALL" = true ]; then
  BUILDER_ARGS+=(--user --install)
fi

echo "==> Running Flatpak Builder..."
"${FLATPAK_BUILDER[@]}" "${BUILDER_ARGS[@]}" "$BUILD_DIR" "$MANIFEST"

if [ "$DO_BUNDLE" = true ]; then
  BUNDLE_PATH="$ROOT_DIR/tamara.flatpak"
  echo "==> Exporting single-file bundle to $BUNDLE_PATH..."
  flatpak build-bundle "$REPO_DIR" "$BUNDLE_PATH" "$APP_ID"
  echo "Bundle created: $BUNDLE_PATH"
fi

echo "==> Done! Launch Tamara with: flatpak run $APP_ID"
