\getenv node_password NODE_DB_PASSWORD
ALTER ROLE saas_node LOGIN PASSWORD :'node_password';
GRANT CONNECT ON DATABASE saas TO saas_node;
