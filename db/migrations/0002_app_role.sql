-- Usuário do app com permissão mínima.
-- Rode como dono do banco (Neon: SQL Editor), DEPOIS de 0001_init.sql.
-- O usuário é criado SEM senha (não consegue entrar). Em seguida, rode separadamente,
-- trocando pelo valor gerado na hora (ex.: openssl rand -base64 32), sem salvar em arquivo:
--   ALTER ROLE patocookie_app WITH PASSWORD '<senha gerada>';

CREATE ROLE patocookie_app WITH LOGIN;
GRANT CONNECT ON DATABASE neondb TO patocookie_app;
GRANT USAGE ON SCHEMA public TO patocookie_app;
-- Só o que o app precisa: ler, inserir e atualizar. Sem DELETE, sem DROP, sem ALTER.
GRANT SELECT, INSERT, UPDATE ON orders, order_items TO patocookie_app;
