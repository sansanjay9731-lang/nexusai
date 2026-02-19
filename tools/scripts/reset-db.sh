#!/bin/bash
# Reset database: drop, recreate, migrate, seed
set -e

echo "=== Resetting Nexus Database ==="
echo "WARNING: This will destroy all data!"
read -p "Continue? (y/N) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "Aborted."
  exit 0
fi

DATABASE_URL="${DATABASE_URL:-postgresql://nexus:nexus_dev@localhost:5432/nexus}"
DB_HOST="${DATABASE_HOST:-localhost}"
DB_PORT="${DATABASE_PORT:-5432}"
DB_USER="${DATABASE_USER:-nexus}"
DB_NAME="${DATABASE_NAME:-nexus}"

echo "Dropping database..."
PGPASSWORD="${DATABASE_PASSWORD:-nexus_dev}" dropdb -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" --if-exists "$DB_NAME"

echo "Creating database..."
PGPASSWORD="${DATABASE_PASSWORD:-nexus_dev}" createdb -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$DB_NAME"

echo "Running migrations..."
pnpm db:migrate

echo "Seeding..."
pnpm db:seed

echo "=== Database Reset Complete ==="
