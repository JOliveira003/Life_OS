#!/usr/bin/env bash
# Sobe um Postgres temporário, aplica as migrações do Supabase sobre um
# ambiente simulado e roda os testes de RLS. Não precisa de Docker.
# Uso: npm run test:db
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PG_BIN="${PG_BIN:-$(dirname "$(command -v pg_ctl 2>/dev/null || ls /usr/lib/postgresql/*/bin/pg_ctl | tail -1)")}"
TMP="$(mktemp -d)"
PORT="${PGTEST_PORT:-54329}"

# O Postgres se recusa a rodar como root; em containers, usa o usuário postgres.
AS=()
if [ "$(id -u)" = "0" ]; then
  chown postgres "$TMP"
  AS=(runuser -u postgres --)
fi

cleanup() {
  "${AS[@]}" "$PG_BIN/pg_ctl" -D "$TMP/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$TMP"
}
trap cleanup EXIT

"${AS[@]}" "$PG_BIN/initdb" -D "$TMP/data" -U postgres -A trust >/dev/null
"${AS[@]}" "$PG_BIN/pg_ctl" -D "$TMP/data" -o "-p $PORT -k $TMP -c listen_addresses=''" -l "$TMP/log" -w start >/dev/null

PSQL=("$PG_BIN/psql" -h "$TMP" -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -q -X)

# Monta um banco-modelo com o ambiente simulado + migrações…
"${PSQL[@]}" -d postgres -c "create database modelo"
"${PSQL[@]}" -d modelo -f "$ROOT/tests/db/local-shim.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do
  echo "migração: $(basename "$f")"
  "${PSQL[@]}" -d modelo -f "$f"
done

# …e roda cada teste numa cópia limpa dele.
i=0
for f in "$ROOT"/tests/db/*.test.sql; do
  i=$((i + 1))
  echo "teste: $(basename "$f")"
  "${PSQL[@]}" -d postgres -c "create database t$i template modelo"
  "${PSQL[@]}" -d "t$i" -t -f "$f" > "$TMP/out" 2>&1 || { cat "$TMP/out"; exit 1; }
  grep -E ': ok' "$TMP/out" || true
done
echo "banco: todos os testes passaram"
