#!/bin/bash
# Wait for a service to be available
# Usage: ./wait-for-it.sh host:port [-t timeout]

set -e

TIMEOUT=30
HOST=""
PORT=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    *:*)
      HOST="${1%%:*}"
      PORT="${1##*:}"
      shift
      ;;
    -t)
      TIMEOUT="$2"
      shift 2
      ;;
    *)
      shift
      ;;
  esac
done

if [[ -z "$HOST" || -z "$PORT" ]]; then
  echo "Usage: $0 host:port [-t timeout]"
  exit 1
fi

echo "Waiting for $HOST:$PORT (timeout: ${TIMEOUT}s)..."

start_time=$(date +%s)
while ! nc -z "$HOST" "$PORT" 2>/dev/null; do
  elapsed=$(( $(date +%s) - start_time ))
  if [[ $elapsed -ge $TIMEOUT ]]; then
    echo "Timeout waiting for $HOST:$PORT after ${TIMEOUT}s"
    exit 1
  fi
  sleep 1
done

echo "$HOST:$PORT is available."
