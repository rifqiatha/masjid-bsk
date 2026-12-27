#!/usr/bin/env bash
set -euo pipefail
umask 027

base=/opt/masjid-bsk
source="$base/source"
settings=/etc/masjid-bsk/portal.env
state="$base/active-release"
export GIT_TERMINAL_PROMPT=0

exec 9>"$base/deploy.lock"
flock -n 9 || exit 0
test -r "$settings"
git -C "$source" fetch --quiet origin main
revision=$(git -C "$source" rev-parse FETCH_HEAD)
if [[ -s "$state" ]]; then
  read -r previous < "$state"
  [[ "$previous" == "$revision" ]] && exit 0
  git -C "$source" merge-base --is-ancestor "$previous" "$revision" || {
    echo "Cabang main berubah di luar riwayat deploy terakhir. Tinjau sebelum memasang revisi ini." >&2
    exit 1
  }
else
  previous=
fi

release="$base/releases/$revision"
if [[ ! -d "$release" ]]; then
  mkdir -p "$base/releases"
  stage=$(mktemp -d "$base/releases/.stage.XXXXXXXX")
  trap 'rm -rf -- "$stage"' EXIT
  git -C "$source" archive "$revision" | tar -xf - -C "$stage"
  mv -- "$stage" "$release"
  trap - EXIT
fi

compose() {
  local version=$1
  shift
  MASJID_RELEASE="$version" docker compose --env-file "$settings" --project-name masjid-bsk \
    -f "$base/releases/$version/compose.yaml" "$@"
}

compose "$revision" build portal
if compose "$revision" up -d --no-build --wait --wait-timeout 75 portal; then
  printf '%s\n' "$revision" > "$state.new"
  mv -- "$state.new" "$state"
  printf 'Rilis aktif %s\n' "$revision"
else
  compose "$revision" logs --tail 40 portal >&2 || true
  if [[ -n "$previous" ]]; then
    echo "Mengembalikan container ke rilis $previous." >&2
    compose "$previous" up -d --no-build --wait --wait-timeout 75 portal
  fi
  exit 1
fi
