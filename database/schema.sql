-- MySQL 8 schema for the Enterprise Knowledge Assistant.
-- Embeddings are JSON arrays and are scored in the application layer.

CREATE TABLE IF NOT EXISTS users (
    id CHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'employee') NOT NULL DEFAULT 'employee',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS documents (
    id CHAR(36) PRIMARY KEY,
    document_name VARCHAR(255) NOT NULL,
    document_type ENUM('pdf', 'docx', 'txt') NOT NULL,
    mime_type VARCHAR(150) NULL,
    file_path VARCHAR(500) NULL,
    raw_content LONGTEXT NOT NULL,
    content_hash CHAR(64) NULL,
    source_key VARCHAR(120) NULL UNIQUE,
    business_category VARCHAR(100) NULL,
    uploaded_by CHAR(36) NOT NULL,
    upload_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    processing_status ENUM('pending', 'processing', 'completed', 'failed') NOT NULL DEFAULT 'pending',
    total_chunks INT UNSIGNED NOT NULL DEFAULT 0,
    file_size BIGINT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_documents_status (processing_status),
    INDEX idx_documents_upload_date (upload_date),
    CONSTRAINT fk_documents_user FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS document_chunks (
    id CHAR(36) PRIMARY KEY,
    document_id CHAR(36) NOT NULL,
    chunk_text TEXT NOT NULL,
    chunk_index INT UNSIGNED NOT NULL,
    metadata JSON NULL,
    embedding JSON NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_document_chunk (document_id, chunk_index),
    INDEX idx_chunks_document_id (document_id),
    FULLTEXT INDEX ft_chunks_text (chunk_text),
    CONSTRAINT fk_chunks_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS chat_history (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    question TEXT NOT NULL,
    answer LONGTEXT NOT NULL,
    sources JSON NULL,
    response_time INT UNSIGNED NOT NULL,
    confidence ENUM('High', 'Medium', 'Low') NOT NULL,
    fallback_failed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_chat_user_created (user_id, created_at),
    CONSTRAINT fk_chat_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
