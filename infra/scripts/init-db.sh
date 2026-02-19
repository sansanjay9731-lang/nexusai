#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    -- Enable required extensions
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
    CREATE EXTENSION IF NOT EXISTS "pgcrypto";

    -- Create application role for RLS
    DO \$\$
    BEGIN
        IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'nexus_app') THEN
            CREATE ROLE nexus_app LOGIN PASSWORD 'nexus_app_dev';
        END IF;
    END
    \$\$;

    GRANT ALL PRIVILEGES ON DATABASE nexus TO nexus_app;
    GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO nexus_app;
    GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO nexus_app;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO nexus_app;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO nexus_app;
EOSQL

echo "Database initialized successfully."
