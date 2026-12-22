\getenv portal_password PORTAL_DB_PASSWORD
ALTER ROLE saas_portal LOGIN PASSWORD :'portal_password';
GRANT CONNECT ON DATABASE saas TO saas_portal;
