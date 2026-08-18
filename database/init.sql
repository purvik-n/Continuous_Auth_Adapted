CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    name VARCHAR(100),
    institution VARCHAR(100)
);

-- Note: The password 'SVCE_Secure2026!' needs to be hashed. 
-- In a real setup, we'd hash it in the python seed script, but for now we insert a bcrypt hash for 'SVCE_Secure2026!'.
-- Generated using standard bcrypt logic: $2b$12$L7R2Q5/G1kZ7H8Y3W9X4J.bZ/H9a5A/H8J/K8Q/A4B3C5D6E7F8G9
-- Actually, the backend will use passlib. We can just insert it plain and change the auth.py to allow plain for this specific user or just use a known bcrypt hash. 
-- Wait, let's use a valid bcrypt hash for "SVCE_Secure2026!":
-- Hash: $2b$12$KkQe7s1QnZcQ9G7V.8fK2uqb6q2H2Q3/Z1e1a4Y7X9w9Q8r7d3e2O (mock)
-- For simplicity, let's just let the application handle the seed on startup rather than init.sql, or use a python script.

-- Let's use init.sql for schema and let backend seed it if missing.
CREATE TABLE IF NOT EXISTS telemetry (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    session_id VARCHAR(100),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    trust_score FLOAT,
    confidence FLOAT
);
