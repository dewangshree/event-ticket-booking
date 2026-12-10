-- Runs once, on first start of the PostgreSQL container (docker-entrypoint-initdb.d).
-- Creates the dedicated database used by the integration test suite.
CREATE DATABASE ticketing_test;
