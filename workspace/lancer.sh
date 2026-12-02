#!/usr/bin/env bash
# W13 PSYCHE: one local launcher, clean child processes, explicit profiles.
set -Eeuo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
PROFILE=standard; BASE=8080; ZETA_PORT=; COUPLING_PORT=; HYDROS_PORT=; MORPHOS_PORT=; TESTS=0; INSTALL=0; POS=0
usage(){ cat <<'HELP'
Usage : ./lancer.sh [PORT_ARKHE [PORT_ZETA [PORT_COUPLING]]] [options]
  --port PORT | --arkhe-port PORT  Port ARKHÉ (8080)
  --zeta-port PORT                ZETA couplé (base+1)
  --coupling-port PORT            Laboratoires COUPLING (base+2)
  --hydros-port PORT              HYDROS (base+3, profil all)
  --morphos-port PORT             MORPHOS (base+4, profil all)
  --profile standard|game|labs|all
    standard : ARKHÉ + ZETA couplé + COUPLING (défaut)
    game     : ARKHÉ seul
    labs     : ZETA couplé + COUPLING, sans installer Three.js
    all      : standard + laboratoires HYDROS et MORPHOS
  --tests                         Toutes les suites avant démarrage
  --install                       Réinstaller les dépendances ARKHÉ
  -h, --help                      Aide
Tous les serveurs écoutent uniquement sur 127.0.0.1. Ctrl+C les arrête.
HELP
}
fail(){ printf 'Erreur : %s\n' "$*" >&2; exit 1; }
while (($#)); do
 case "$1" in
  -h|--help) usage; exit 0;;
  --port|--arkhe-port|--zeta-port|--coupling-port|--hydros-port|--morphos-port|--profile)
   (($#>=2)) || fail "argument manquant : $1"; case "$1" in --port|--arkhe-port) BASE="$2";; --zeta-port) ZETA_PORT="$2";; --coupling-port) COUPLING_PORT="$2";; --hydros-port) HYDROS_PORT="$2";; --morphos-port) MORPHOS_PORT="$2";; --profile) PROFILE="$2";; esac; shift 2;;
  --tests) TESTS=1;shift;; --install) INSTALL=1;shift;; -* ) fail "option inconnue : $1";;
  *) ((POS+=1));case "$POS" in 1) BASE="$1";;2) ZETA_PORT="$1";;3) COUPLING_PORT="$1";;*) fail "argument inattendu : $1";;esac;shift;;
 esac
done
[[ "$PROFILE" =~ ^(standard|game|labs|all)$ ]] || fail "profil invalide"
valid_port(){ [[ "$1" =~ ^[0-9]{1,5}$ ]] && (( 10#$1 >= 1024 && 10#$1 <= 65535 )); }
valid_port "$BASE" || fail "port ARKHÉ invalide";BASE=$((10#$BASE))
ZETA_PORT=${ZETA_PORT:-$((BASE+1))};COUPLING_PORT=${COUPLING_PORT:-$((BASE+2))};HYDROS_PORT=${HYDROS_PORT:-$((BASE+3))};MORPHOS_PORT=${MORPHOS_PORT:-$((BASE+4))}
PORTS=(); NAMES=();
add(){ valid_port "$2" || fail "port invalide pour $1 : $2";local p=$((10#$2));for used in "${PORTS[@]}";do [[ "$used" != "$p" ]] || fail "port dupliqué : $p";done;NAMES+=("$1");PORTS+=("$p"); }
[[ "$PROFILE" == labs ]] || add ARKHE "$BASE"
if [[ "$PROFILE" != game ]];then add ZETA "$ZETA_PORT";add COUPLING "$COUPLING_PORT";fi
if [[ "$PROFILE" == all ]];then add HYDROS "$HYDROS_PORT";add MORPHOS "$MORPHOS_PORT";fi
for cmd in node curl;do command -v "$cmd" >/dev/null || fail "$cmd absent : sudo pacman -S --needed nodejs npm curl";done
node -e 'const [a,b]=process.versions.node.split(".").map(Number);if(a<22||(a===22&&b<13)){console.error("Node.js >=22.13 requis (SQLite)");process.exit(1)}'
[[ -f "$ROOT/workspace.json" ]] || fail "script hors Workspace W13"
node "$ROOT/tools/versions.mjs" --check
node - "${PORTS[@]}" <<'JS'
const net=require('node:net');(async()=>{for(const p of process.argv.slice(2).map(Number))await new Promise((ok,no)=>{const s=net.createServer();s.once('error',e=>no(Error(`Port ${p} indisponible : ${e.code}`)));s.listen(p,'127.0.0.1',()=>s.close(ok));});})().catch(e=>{console.error(e.message);process.exitCode=1;});
JS
if [[ "$PROFILE" != labs ]];then
 if ((INSTALL)) || ! node "$ROOT/ARKHE/tools/vendor.mjs" --check;then
  command -v npm >/dev/null || fail "npm absent : sudo pacman -S --needed npm"
  npm --prefix "$ROOT/ARKHE" install --no-audit --no-fund
  npm --prefix "$ROOT/ARKHE" run vendor
  node "$ROOT/ARKHE/tools/vendor.mjs" --check
 fi
fi
if ((TESTS));then node "$ROOT/tools/test-workspace.mjs";fi
PIDS=()
cleanup(){ trap - EXIT INT TERM;if ((${#PIDS[@]}));then printf '\nArrêt des serveurs...\n';for pid in "${PIDS[@]}";do kill -TERM "$pid" 2>/dev/null||true;done;for pid in "${PIDS[@]}";do wait "$pid" 2>/dev/null||true;done;fi; }
trap cleanup EXIT;trap 'exit 130' INT;trap 'exit 143' TERM
for i in "${!NAMES[@]}";do
 p="${PORTS[i]}";case "${NAMES[i]}" in
  ARKHE) PORT="$p" node "$ROOT/tools/lab-server.mjs" game &;;
  ZETA) PORT="$p" node "$ROOT/tools/lab-server.mjs" zeta &;;
  COUPLING) PORT="$p" node "$ROOT/tools/lab-server.mjs" projection &;;
  HYDROS) PORT="$p" node "$ROOT/tools/lab-server.mjs" hydros &;;
  MORPHOS) PORT="$p" node "$ROOT/tools/lab-server.mjs" morphos &;;
 esac;PIDS+=("$!")
done
for i in "${!NAMES[@]}";do
 url="http://127.0.0.1:${PORTS[i]}/";ready=0
 for ((j=0;j<60;j++));do kill -0 "${PIDS[i]}" 2>/dev/null || fail "serveur arrêté : ${NAMES[i]}";if curl --noproxy '*' -fsSL --max-time 1 -o /dev/null "$url" 2>/dev/null;then ready=1;break;fi;sleep .2;done
 ((ready)) || fail "pas de réponse : $url"
 curl --noproxy '*' -fsS --max-time 3 "${url}release.json" | node --input-type=module -e 'import {readFileSync} from "node:fs";const a=JSON.parse(readFileSync(0,"utf8")),b=JSON.parse(readFileSync(process.argv[1],"utf8"));if(a.workspace!==b.workspace||JSON.stringify(a.releases)!==JSON.stringify(b.releases))process.exit(1);' "$ROOT/release-lock.json" || fail "version HTTP incorrecte : ${NAMES[i]}"
 printf '%-10s %s\n'  "${NAMES[i]}" "$url"
 if [[ "${NAMES[i]}" == COUPLING ]];then for lab in fabrication anatomy imago;do printf '  %-12s %slabs/%s/index.html\n' "$lab" "$url" "$lab";done;fi
done
[[ "$PROFILE" != labs || -f "$ROOT/ARKHE/web/vendor/three/build/three.module.js" ]] || printf 'Note : projection 3D indisponible sans Three.js ; fabrication/anatomie/imago et ZETA restent accessibles.\n'
printf 'Ctrl+C pour arrêter tous les serveurs.\n';wait -n "${PIDS[@]}" || fail "un serveur a quitté en erreur";fail "un serveur a quitté"
