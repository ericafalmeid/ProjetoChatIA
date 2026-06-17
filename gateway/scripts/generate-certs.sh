#!/bin/sh
set -eu

CERTS_DIR="$(dirname "$0")/../certs"
CERT_FILE="$CERTS_DIR/server.crt"
KEY_FILE="$CERTS_DIR/server.key"

mkdir -p "$CERTS_DIR"

cert_and_key_match() {
  if [ ! -f "$CERT_FILE" ] || [ ! -f "$KEY_FILE" ]; then
    return 1
  fi

  CERT_MODULUS="$(openssl x509 -noout -modulus -in "$CERT_FILE" 2>/dev/null | openssl md5 2>/dev/null || true)"
  KEY_MODULUS="$(openssl rsa -noout -modulus -in "$KEY_FILE" 2>/dev/null | openssl md5 2>/dev/null || true)"

  if [ -z "$CERT_MODULUS" ] || [ -z "$KEY_MODULUS" ]; then
    return 1
  fi

  [ "$CERT_MODULUS" = "$KEY_MODULUS" ]
}

if cert_and_key_match; then
  echo "[OK] Certificados TLS validos ja existem:"
  echo "     Chave:       $KEY_FILE"
  echo "     Certificado: $CERT_FILE"
  exit 0
fi

if [ -f "$CERT_FILE" ] || [ -f "$KEY_FILE" ]; then
  echo "[WARN] Certificado e chave TLS ausentes, invalidos ou incompativeis."
  echo "[INFO] Removendo arquivos antigos para gerar um novo par valido."
  rm -f "$CERT_FILE" "$KEY_FILE"
fi

echo "[INFO] Gerando certificados TLS autoassinados em: $CERTS_DIR"

openssl req -x509 -newkey rsa:4096 \
  -keyout "$KEY_FILE" \
  -out "$CERT_FILE" \
  -days 365 \
  -nodes \
  -subj "/C=BR/ST=Pernambuco/L=Recife/O=PixPro/OU=Dev/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"

chmod 600 "$KEY_FILE"
chmod 644 "$CERT_FILE"

if ! cert_and_key_match; then
  echo "[ERROR] Falha ao gerar certificado e chave compativeis."
  exit 1
fi

echo "[OK] Certificados gerados e validados:"
echo "     Chave:       $KEY_FILE"
echo "     Certificado: $CERT_FILE"
echo ""
echo "[AVISO] Certificados autoassinados somente para desenvolvimento."
echo "        Em producao use Let's Encrypt ou outra CA confiavel."