#!/usr/bin/env bash
# Prepara os avisos por Web Push da produção: gera um par VAPID só dela e grava no .env, sem exibir
# a chave privada. Pode rodar de novo: reaproveita as chaves (trocá-las desliga quem já se inscreveu).
# Não monta nem reinicia nada: a próxima atualização do main sobe o site já com a chave pública.
# Uso (na VPS, como root):
#   bash chaves-avisos-producao.sh            # antes de promover
#   bash chaves-avisos-producao.sh --semear   # depois de publicado: marca o que já existe, sem enviar
# Para desligar: AVISOS_ATIVOS_PRODUCAO=false no .env e `docker compose up -d --no-deps api`.
set -euo pipefail
cd "${RAIZ:-/opt/panoptico}/deploy/vps"

if [ "${1:-}" = "--semear" ]; then
  docker compose exec -T api python -m app.avisos_diario --semear
  docker compose exec -T api python -m app.avisos_diario --simular
  exit 0
fi

if ! grep -q '^VAPID_PRIVADA_PRODUCAO=.' .env; then
  chaves=$(docker compose exec -T api python - <<'PY'
import base64

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec


def b64(dados):
    return base64.urlsafe_b64encode(dados).rstrip(b"=").decode()


chave = ec.generate_private_key(ec.SECP256R1())
privada = chave.private_numbers().private_value.to_bytes(32, "big")
publica = chave.public_key().public_bytes(
    serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint
)
print(b64(privada), b64(publica))
PY
  )
  read -r privada publica <<<"$chaves"
  [ "${#privada}" = 43 ] && [ "${#publica}" = 87 ] || { echo "chaves com tamanho inesperado; nada gravado"; exit 1; }
  sed -i '/^VAPID_PRIVADA_PRODUCAO=/d;/^VAPID_PUBLICA_PRODUCAO=/d' .env
  [ -z "$(tail -c1 .env)" ] || echo >>.env
  printf 'VAPID_PRIVADA_PRODUCAO=%s\nVAPID_PUBLICA_PRODUCAO=%s\n' "$privada" "$publica" >>.env
  unset chaves privada publica
fi
sed -i '/^AVISOS_ATIVOS_PRODUCAO=/d' .env
echo 'AVISOS_ATIVOS_PRODUCAO=true' >>.env
echo "chaves dos avisos da produção prontas; valem a partir da próxima atualização do main"
