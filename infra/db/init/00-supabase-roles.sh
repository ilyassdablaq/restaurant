#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 --username "supabase_admin" --dbname "postgres" <<-EOSQL

  -- ── Roles ────────────────────────────────────────────────────

  DO \$\$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'postgres') THEN
      CREATE ROLE postgres SUPERUSER CREATEDB CREATEROLE LOGIN REPLICATION BYPASSRLS PASSWORD '${POSTGRES_PASSWORD}';
    ELSE
      ALTER ROLE postgres WITH PASSWORD '${POSTGRES_PASSWORD}';
    END IF;
  END \$\$;

  DO \$\$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
      CREATE ROLE anon NOLOGIN NOINHERIT;
    END IF;
  END \$\$;

  DO \$\$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
      CREATE ROLE authenticated NOLOGIN NOINHERIT;
    END IF;
  END \$\$;

  DO \$\$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'service_role') THEN
      CREATE ROLE service_role NOLOGIN NOINHERIT BYPASSRLS;
    END IF;
  END \$\$;

  DO \$\$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'supabase_auth_admin') THEN
      CREATE ROLE supabase_auth_admin NOINHERIT CREATEROLE LOGIN PASSWORD '${POSTGRES_PASSWORD}';
    ELSE
      ALTER ROLE supabase_auth_admin WITH PASSWORD '${POSTGRES_PASSWORD}';
    END IF;
  END \$\$;

  DO \$\$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'supabase_storage_admin') THEN
      CREATE ROLE supabase_storage_admin NOINHERIT CREATEROLE LOGIN PASSWORD '${POSTGRES_PASSWORD}';
    ELSE
      ALTER ROLE supabase_storage_admin WITH PASSWORD '${POSTGRES_PASSWORD}';
    END IF;
  END \$\$;

  DO \$\$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'supabase_replication_admin') THEN
      CREATE ROLE supabase_replication_admin LOGIN REPLICATION PASSWORD '${POSTGRES_PASSWORD}';
    END IF;
  END \$\$;

  DO \$\$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'supabase_read_only_user') THEN
      CREATE ROLE supabase_read_only_user NOLOGIN BYPASSRLS;
    END IF;
  END \$\$;

  DO \$\$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticator') THEN
      CREATE ROLE authenticator NOINHERIT LOGIN PASSWORD '${POSTGRES_PASSWORD}';
    ELSE
      ALTER ROLE authenticator WITH PASSWORD '${POSTGRES_PASSWORD}';
    END IF;
  END \$\$;

  DO \$\$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'dashboard_user') THEN
      CREATE ROLE dashboard_user NOLOGIN NOINHERIT CREATEDB CREATEROLE REPLICATION;
    END IF;
  END \$\$;

  GRANT anon           TO authenticator;
  GRANT authenticated  TO authenticator;
  GRANT service_role   TO authenticator;
  GRANT supabase_admin TO authenticator;

  GRANT anon, authenticated, service_role TO dashboard_user;

  -- ── Schemas ───────────────────────────────────────────────────

  -- auth schema for GoTrue
  CREATE SCHEMA IF NOT EXISTS auth;
  ALTER SCHEMA auth OWNER TO supabase_auth_admin;
  GRANT ALL ON SCHEMA auth TO supabase_auth_admin;
  GRANT USAGE ON SCHEMA auth TO postgres, anon, authenticated, service_role;

  -- GoTrue connects as supabase_auth_admin — make auth the default schema
  ALTER ROLE supabase_auth_admin SET search_path = auth;
  GRANT CONNECT, CREATE ON DATABASE postgres TO supabase_auth_admin;

  -- storage schema
  CREATE SCHEMA IF NOT EXISTS storage;
  ALTER SCHEMA storage OWNER TO supabase_storage_admin;
  GRANT ALL ON SCHEMA storage TO supabase_storage_admin;
  GRANT USAGE ON SCHEMA storage TO postgres, anon, authenticated, service_role;

  ALTER ROLE supabase_storage_admin SET search_path = storage;
  GRANT CONNECT, CREATE ON DATABASE postgres TO supabase_storage_admin;

  -- extensions schema
  CREATE SCHEMA IF NOT EXISTS extensions;
  GRANT USAGE ON SCHEMA extensions TO postgres, anon, authenticated, service_role;

  -- _realtime schema for realtime service
  CREATE SCHEMA IF NOT EXISTS _realtime;
  GRANT ALL ON SCHEMA _realtime TO postgres;
  GRANT USAGE ON SCHEMA _realtime TO anon, authenticated, service_role;

  ALTER ROLE postgres SET search_path = "\$user", public, extensions;

  -- public schema grants
  GRANT USAGE  ON SCHEMA public TO postgres, anon, authenticated, service_role;
  GRANT CREATE ON SCHEMA public TO postgres, service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES    TO anon, authenticated, service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;

  -- Ensure service_role can bypass RLS (already set via BYPASSRLS attribute on role)
  -- and has access to all existing public tables (needed after initial schema is applied)
  GRANT ALL ON ALL TABLES    IN SCHEMA public TO service_role;
  GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
  GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
  GRANT SELECT, INSERT ON ALL TABLES IN SCHEMA public TO authenticated;
  GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

  -- ── Extensions ────────────────────────────────────────────────
  CREATE EXTENSION IF NOT EXISTS "uuid-ossp"      WITH SCHEMA extensions;
  CREATE EXTENSION IF NOT EXISTS "pgcrypto"       WITH SCHEMA extensions;
  CREATE EXTENSION IF NOT EXISTS "pgjwt"          WITH SCHEMA extensions;

EOSQL
