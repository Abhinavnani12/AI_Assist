-- Run once as a MySQL administrator, then change the password in production.
CREATE DATABASE IF NOT EXISTS enterprise_rag
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'rag_app'@'localhost' IDENTIFIED BY 'RagApp_Local_2026!';
CREATE USER IF NOT EXISTS 'rag_app'@'127.0.0.1' IDENTIFIED BY 'RagApp_Local_2026!';
GRANT ALL PRIVILEGES ON enterprise_rag.* TO 'rag_app'@'localhost';
GRANT ALL PRIVILEGES ON enterprise_rag.* TO 'rag_app'@'127.0.0.1';
FLUSH PRIVILEGES;
