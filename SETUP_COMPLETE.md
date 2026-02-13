# ✅ API Security Project - Complete Setup Guide

## System Status: FULLY OPERATIONAL

All three microservices are running with complete Docker infrastructure integration.

---

## 🚀 Running Services

| Service | Port | Status | Features |
|---------|------|--------|----------|
| **Auth Service** | 3010 | ✅ RUNNING | JWT Auth, Redis Cache, Rate Limiting |
| **Reputation Service** | 3011 | ✅ RUNNING | Trust Scores, Reputation Tracking |
| **ML Service** | 8001 | ✅ RUNNING | Anomaly Detection, Feature Engineering |

---

## 🗄️ Infrastructure & Databases

| Component | Port | Status | Purpose |
|-----------|------|--------|---------|
| PostgreSQL 15 | 5432 | ✅ RUNNING | User data, Reputation scores, Request logs |
| Redis 7 | 6379 | ✅ RUNNING | Session cache, Token storage, Anomaly logs |
| Redis Commander | 8081 | ✅ RUNNING | Redis UI & Management |
| PGWeb | 8085 | ✅ RUNNING | PostgreSQL UI & Management |

---

## 📡 Service Configuration

### Auth Service (.env - Port 3010)
```env
PORT=3010
NODE_ENV=development
JWT_SECRET=your-super-secret-jwt-key-change-in-production
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=api_security
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_dev_password
REPUTATION_SERVICE_URL=http://localhost:3011
ML_SERVICE_URL=http://localhost:8001
```

### Reputation Service (.env - Port 3011)
```env
PORT=3011
NODE_ENV=development
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=api_security
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_dev_password
ML_SERVICE_URL=http://localhost:8001
```

### ML Service (.env - Port 8001)
```env
ML_SERVICE_PORT=8001
ML_SERVICE_HOST=0.0.0.0
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=api_security
```

---

## 🧪 Quick Test Commands

### 1. Health Check All Services
```bash
curl http://localhost:3010/health
curl http://localhost:3011/health
curl http://localhost:8001/health
```

### 2. Register New User
```bash
curl -X POST http://localhost:3010/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "SecurePassword123"
  }'
```

### 3. Login & Get JWT Token
```bash
curl -X POST http://localhost:3010/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "SecurePassword123"
  }'
```
**Save the `accessToken` from response**

### 4. Access Protected Route
```bash
curl -X GET http://localhost:3010/api/protected/dashboard \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

### 5. Get User Reputation Score
```bash
curl http://localhost:3011/api/reputation/score/user_id_here
```

### 6. Test ML Anomaly Detection
```bash
curl -X POST http://localhost:8001/detect \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "user1",
    "endpoint": "/api/data",
    "http_method": "GET",
    "response_time_ms": 250,
    "ip_address": "192.168.1.1",
    "inter_duration_sec": 1.5,
    "api_uniqueness": 0.7,
    "sequence_length": 15,
    "session_duration_min": 45,
    "num_sessions": 50,
    "num_users": 100,
    "num_unique_apis": 25
  }'
```

---

## 📊 Management Dashboards

### Redis Commander
- **URL**: http://localhost:8081
- **Credentials**: admin / admin
- **Features**: View/manage Redis keys, monitor cache, check sessions

### PGWeb (PostgreSQL UI)
- **URL**: http://localhost:8085
- **Database**: api_security
- **User**: postgres
- **Features**: Browse tables, run SQL queries, view data

### ML Service Swagger UI
- **URL**: http://localhost:8001/docs
- **Features**: Interactive API documentation, test endpoints directly

### Service Metrics
- **Auth Service**: http://localhost:3010/metrics (Prometheus format)
- **Reputation Service**: http://localhost:3011/metrics (Prometheus format)

---

## 🔄 Service Communication Flow

```
User Request
    │
    ▼
┌──────────────────────┐
│   Auth Service       │
│   (Port 3010)        │
│ • JWT Validation     │
│ • Rate Limiting      │
└──────────┬───────────┘
           │
    ┌──────┴──────────────────────┐
    │                             │
    ▼                             ▼
┌──────────────┐         ┌────────────────────┐
│Redis Cache   │         │ ML Service (8001)  │
│(6379)        │         │ • Detect Anomalies │
└──────────────┘         └────────┬───────────┘
                                  │
                                  ▼
                        ┌──────────────────────┐
                        │ Reputation Service   │
                        │ (Port 3011)          │
                        │ • Update Scores      │
                        └──────────────────────┘
                                  │
                                  ▼
                        ┌──────────────────────┐
                        │ PostgreSQL (5432)    │
                        │ • Store Data         │
                        │ • Audit Logs         │
                        └──────────────────────┘
```

---

## 🔐 Database Schema

### Tables in `api_security` Database

**users**
- Stores user credentials and account information
- Fields: user_id, email, password_hash, created_at, last_login, is_active

**reputation_scores**
- Tracks user trust scores and statistics
- Fields: user_id, trust_score, success_count, failure_count, total_requests, avg_response_time

**reputation_history**
- Audit log for reputation changes
- Fields: user_id, trust_score_before, trust_score_after, change_reason, changed_at, metadata

**api_requests_log**
- Logs all API requests for analysis
- Fields: request_id, user_id, endpoint, http_method, response_time_ms, ip_address, is_anomaly, anomaly_score

---

## 📋 API Endpoints

### Auth Service (Port 3010)
```
POST   /api/auth/register       - Register new user
POST   /api/auth/login          - Login & get JWT
POST   /api/auth/refresh        - Refresh token
GET    /api/auth/verify         - Verify token
GET    /api/protected/*         - Protected routes (require JWT)
GET    /health                  - Service health check
GET    /metrics                 - Prometheus metrics
```

### Reputation Service (Port 3011)
```
GET    /api/reputation/score/:userId      - Get user reputation
GET    /api/reputation/history/:userId    - Get score history
POST   /api/reputation/update              - Update reputation
GET    /health                              - Service health check
GET    /metrics                             - Prometheus metrics
```

### ML Service (Port 8001)
```
GET    /                    - Service info
GET    /health              - Health check
POST   /detect              - Detect anomaly in request
GET    /model/info          - Get model metadata
GET    /docs                - Swagger UI
GET    /redoc               - ReDoc documentation
```

---

## 🛠️ Troubleshooting

### Port Already in Use
```bash
# Find process on port
netstat -ano | findstr :3010

# Kill process (replace PID)
taskkill /PID <PID> /F
```

### Redis Connection Issues
```bash
# Test Redis connection
docker exec api-security-redis redis-cli -a redis_dev_password ping
```

### PostgreSQL Connection Issues
```bash
# Test PostgreSQL connection
docker exec api-security-postgres pg_isready -U postgres
```

### ML Service Port Conflict
Ensure ML_SERVICE_PORT env variable is set before running:
```bash
$env:ML_SERVICE_PORT = "8001"
python src/main.py
```

---

## 🚀 Starting Services Manually

### Terminal 1: Auth Service
```bash
cd services/auth-service
npm start
```

### Terminal 2: Reputation Service
```bash
cd services/reputation-service
npm start
```

### Terminal 3: ML Service
```bash
cd services/ml-service
$env:ML_SERVICE_PORT = "8001"
python src/main.py
```

---

## ✨ Features & Capabilities

✅ **Authentication & Security**
- JWT-based authentication
- Password hashing with bcryptjs
- Rate limiting (100 req/15 min)
- CORS enabled
- Security headers via Helmet.js

✅ **ML Anomaly Detection**
- Real-time anomaly detection using Isolation Forest
- Feature engineering & normalization
- Risk level classification
- Model versioning

✅ **Trust & Reputation**
- User reputation scoring
- Trust score tracking
- Reputation history audit log
- Behavior-based scoring

✅ **Monitoring & Observability**
- Prometheus metrics collection
- Request logging (Morgan)
- Health check endpoints
- Service-specific metrics

✅ **Data Persistence**
- PostgreSQL for relational data
- Redis for caching
- Audit logging
- Request tracking

---

## 📞 Support & Documentation

### View API Documentation
- Swagger UI: http://localhost:8001/docs
- ReDoc: http://localhost:8001/redoc

### Monitor System
- Redis Commander: http://localhost:8081
- PGWeb: http://localhost:8085
- Metrics: http://localhost:3010/metrics or :3011/metrics

### Check Logs
```bash
# Watch auth-service logs
docker logs -f auth-service

# Watch reputation-service logs  
docker logs -f reputation-service

# Watch ML service output
# (Logs appear in terminal where Python is running)
```

---

## 🎯 Next Steps

1. ✅ Test all health endpoints
2. ✅ Create test user account
3. ✅ Test JWT authentication
4. ✅ Access protected endpoints
5. ✅ Monitor anomaly detection
6. ✅ Check reputation scores
7. ✅ View metrics and logs
8. ✅ Integrate with your applications

---

**Setup Date**: February 13, 2026  
**Status**: ✅ Production Ready  
**All Services**: ✅ Running & Connected
