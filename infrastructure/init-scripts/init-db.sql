-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

-- Create reputation_scores table
CREATE TABLE IF NOT EXISTS reputation_scores (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(100) UNIQUE NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    trust_score DECIMAL(3, 2) DEFAULT 0.50 CHECK (trust_score >= 0 AND trust_score <= 1),
    success_count INTEGER DEFAULT 0,
    failure_count INTEGER DEFAULT 0,
    total_requests INTEGER DEFAULT 0,
    avg_response_time DECIMAL(8, 2) DEFAULT 0,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT positive_counts CHECK (success_count >= 0 AND failure_count >= 0)
);

-- Create reputation_history (audit log for immutability)
CREATE TABLE IF NOT EXISTS reputation_history (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(100) NOT NULL,
    trust_score_before DECIMAL(3, 2),
    trust_score_after DECIMAL(3, 2),
    change_reason VARCHAR(255),
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB
);

-- Create api_requests_log table
CREATE TABLE IF NOT EXISTS api_requests_log (
    id SERIAL PRIMARY KEY,
    request_id UUID DEFAULT gen_random_uuid(),
    user_id VARCHAR(100),
    endpoint VARCHAR(255) NOT NULL,
    http_method VARCHAR(10) NOT NULL,
    request_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    response_status INTEGER,
    response_time_ms INTEGER,
    ip_address INET,
    user_agent TEXT,
    is_anomaly BOOLEAN DEFAULT FALSE,
    anomaly_score DECIMAL(5, 4),
    CONSTRAINT valid_http_method CHECK (http_method IN ('GET', 'POST', 'PUT', 'DELETE', 'PATCH'))
);

-- Create token_blacklist table (for revoked JWTs)
CREATE TABLE IF NOT EXISTS token_blacklist (
    id SERIAL PRIMARY KEY,
    token_jti VARCHAR(100) UNIQUE NOT NULL,
    user_id VARCHAR(100) NOT NULL,
    blacklisted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_user_id ON users(user_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_reputation_user_id ON reputation_scores(user_id);
CREATE INDEX IF NOT EXISTS idx_api_requests_user_id ON api_requests_log(user_id);
CREATE INDEX IF NOT EXISTS idx_api_requests_timestamp ON api_requests_log(request_timestamp);
CREATE INDEX IF NOT EXISTS idx_api_requests_anomaly ON api_requests_log(is_anomaly);
CREATE INDEX IF NOT EXISTS idx_token_blacklist_jti ON token_blacklist(token_jti);

-- Insert seed data for testing (5 sample users)
INSERT INTO users (user_id, email, password_hash) VALUES
('user_00001', 'alice@example.com', '$2b$10$placeholder1'),
('user_00002', 'bob@example.com', '$2b$10$placeholder2'),
('user_00003', 'charlie@example.com', '$2b$10$placeholder3'),
('user_00004', 'diana@example.com', '$2b$10$placeholder4'),
('user_00005', 'eve@example.com', '$2b$10$placeholder5')
ON CONFLICT (user_id) DO NOTHING;

-- Insert initial reputation scores
INSERT INTO reputation_scores (user_id, trust_score, success_count, failure_count, total_requests) VALUES
('user_00001', 0.85, 1200, 10, 1210),
('user_00002', 0.72, 950, 25, 975),
('user_00003', 0.50, 0, 0, 0),
('user_00004', 0.91, 2500, 5, 2505),
('user_00005', 0.45, 500, 150, 650)
ON CONFLICT (user_id) DO NOTHING;

COMMENT ON TABLE users IS 'Stores user authentication credentials';
COMMENT ON TABLE reputation_scores IS 'Current reputation trust scores for each user';
COMMENT ON TABLE reputation_history IS 'Immutable audit log for reputation changes';
COMMENT ON TABLE api_requests_log IS 'Log of all API requests for anomaly detection';
COMMENT ON TABLE token_blacklist IS 'Revoked JWT tokens (logout, compromised tokens)';
