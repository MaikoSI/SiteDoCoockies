-- Opcional, recomendado: usuário do app com permissão mínima.
-- Rode como dono do banco (Neon: SQL Editor), DEPOIS de 0001_init.sql.
-- Troque a senha por uma gerada (ex.: openssl rand -base64 32) e NÃO commite a senha.

CREATE ROLE patocookie_app WITH LOGIN PASSWORD 'TROCAR_POR_SENHA_FORTE';
GRANT CONNECT ON DATABASE neondb TO patocookie_app;
GRANT USAGE ON SCHEMA public TO patocookie_app;
-- Só o que o app precisa: ler, inserir e atualizar. Sem DELETE, sem DROP, sem ALTER.
GRANT SELECT, INSERT, UPDATE ON orders, order_items TO patocookie_app;
