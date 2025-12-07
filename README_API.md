# Device Sign-Up Data Persistence & Admin Panel API

## Overview

This document describes the backend API server that handles device sign-up data persistence and admin panel verification functionality.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

The server will start on `http://localhost:3000` (or the port specified in the `PORT` environment variable).

## API Endpoints

### Health Check
- **GET** `/api/health`
- Returns server status and timestamp

### Device Sign-Up
- **POST** `/api/device-signup`
- Accepts device sign-up data and saves it to the database
- **Request Body:**
  ```json
  {
    "username": "string (required, min 3 chars)",
    "email": "string (required, valid email format)",
    "password": "string (required, min 6 chars)",
    "deviceId": "string (optional)",
    "deviceType": "string (optional)",
    "deviceInfo": {
      "userAgent": "string (optional)",
      "platform": "string (optional)",
      "language": "string (optional)",
      "screenWidth": "number (optional)",
      "screenHeight": "number (optional)"
    }
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "message": "Sign-up data saved successfully. Pending admin approval.",
    "data": {
      "id": "uuid",
      "username": "string",
      "email": "string",
      "deviceId": "string",
      "deviceType": "string",
      "registeredAt": "ISO timestamp",
      "status": "pending",
      "coins": 10
    }
  }
  ```

### Get Pending Verifications
- **GET** `/api/pending-verifications?status=pending`
- Retrieves users pending verification
- **Query Parameters:**
  - `status`: `pending`, `approved`, `rejected`, or `all` (default: `pending`)
- **Response:**
  ```json
  {
    "success": true,
    "count": 5,
    "data": [
      {
        "id": "uuid",
        "username": "string",
        "email": "string",
        "deviceId": "string",
        "deviceType": "string",
        "deviceInfo": {},
        "registeredAt": "ISO timestamp",
        "status": "pending",
        "coins": 10
      }
    ]
  }
  ```

### Verify User (Approve/Reject/Revoke)
- **PUT** `/api/verify-user/:id`
- Updates user verification status
- **Request Body:**
  ```json
  {
    "action": "approve" | "reject" | "revoke",
    "rejectionReason": "string (optional, for reject action)"
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "message": "User approved successfully",
    "data": {
      "id": "uuid",
      "username": "string",
      "status": "approved",
      "approvedAt": "ISO timestamp"
    }
  }
  ```

### Get All Users (Search)
- **GET** `/api/users?search=term&status=all`
- Search and filter users
- **Query Parameters:**
  - `search`: Search term (searches username and email)
  - `status`: Filter by status (`pending`, `approved`, `rejected`, or `all`)
- **Response:**
  ```json
  {
    "success": true,
    "count": 10,
    "data": [...]
  }
  ```

## Database

The API uses a JSON file-based database located at `data/signup_data.json`. This provides:
- Simple setup (no database server required)
- Easy migration path to real databases (PostgreSQL, MySQL, MongoDB)
- Automatic file creation and directory structure

### Data Structure

Each user record contains:
```json
{
  "id": "uuid",
  "username": "string",
  "email": "string",
  "password": "string (hashed in production)",
  "deviceId": "string",
  "deviceType": "string",
  "deviceInfo": {},
  "registeredAt": "ISO timestamp",
  "status": "pending" | "approved" | "rejected",
  "coins": 10,
  "approvedAt": "ISO timestamp | null",
  "rejectedAt": "ISO timestamp | null",
  "rejectionReason": "string | null",
  "lastUpdated": "ISO timestamp"
}
```

## Logging

All API activity is logged to `data/api_logs.json` with:
- Timestamp
- Log level (INFO, WARN, ERROR)
- Message
- Additional data

Logs are automatically rotated (keeps last 1000 entries).

## Error Handling

All endpoints return structured error responses:
```json
{
  "success": false,
  "error": "Error message",
  "errors": ["Validation error 1", "Validation error 2"] // For validation errors
}
```

HTTP Status Codes:
- `200` - Success
- `201` - Created (for sign-up)
- `400` - Bad Request (validation errors)
- `404` - Not Found
- `409` - Conflict (duplicate username/email)
- `500` - Internal Server Error

## Security Notes

⚠️ **Important for Production:**
1. **Password Hashing**: Currently passwords are stored in plain text. In production, use bcrypt or similar:
   ```javascript
   const bcrypt = require('bcrypt');
   const hashedPassword = await bcrypt.hash(password, 10);
   ```

2. **Authentication**: Add authentication middleware for admin endpoints:
   ```javascript
   const authenticateAdmin = (req, res, next) => {
     const token = req.headers.authorization;
     // Verify token
     next();
   };
   ```

3. **Input Sanitization**: Additional sanitization may be needed based on your requirements.

4. **CORS**: Currently allows all origins. Restrict in production:
   ```javascript
   app.use(cors({
     origin: 'https://yourdomain.com'
   }));
   ```

5. **Rate Limiting**: Add rate limiting to prevent abuse:
   ```javascript
   const rateLimit = require('express-rate-limit');
   const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
   app.use('/api/', limiter);
   ```

## Migration to Real Database

To migrate from JSON file to a real database:

1. **PostgreSQL Example:**
   ```javascript
   const { Pool } = require('pg');
   const pool = new Pool({
     host: process.env.DB_HOST,
     database: process.env.DB_NAME,
     user: process.env.DB_USER,
     password: process.env.DB_PASSWORD
   });
   
   async function readDatabase() {
     const result = await pool.query('SELECT * FROM signup_data');
     return result.rows;
   }
   ```

2. **MySQL Example:**
   ```javascript
   const mysql = require('mysql2/promise');
   const pool = mysql.createPool({
     host: process.env.DB_HOST,
     database: process.env.DB_NAME,
     user: process.env.DB_USER,
     password: process.env.DB_PASSWORD
   });
   ```

3. **MongoDB Example:**
   ```javascript
   const { MongoClient } = require('mongodb');
   const client = new MongoClient(process.env.MONGODB_URI);
   const db = client.db('earning_platform');
   const collection = db.collection('signup_data');
   ```

## Environment Variables

Create a `.env` file for production:
```
PORT=3000
DB_HOST=localhost
DB_NAME=earning_platform
DB_USER=your_user
DB_PASSWORD=your_password
NODE_ENV=production
```

## Testing

Test the API endpoints using curl or Postman:

```bash
# Health check
curl http://localhost:3000/api/health

# Device sign-up
curl -X POST http://localhost:3000/api/device-signup \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123",
    "deviceType": "android"
  }'

# Get pending verifications
curl http://localhost:3000/api/pending-verifications?status=pending

# Approve user
curl -X PUT http://localhost:3000/api/verify-user/USER_ID \
  -H "Content-Type: application/json" \
  -d '{"action": "approve"}'
```

## Troubleshooting

1. **Database file not created**: Ensure the `data` directory has write permissions
2. **CORS errors**: Check that the frontend URL matches the CORS configuration
3. **Port already in use**: Change the PORT environment variable or stop the conflicting service
4. **Data not persisting**: Check file permissions on the `data` directory

## Support

For issues or questions, check the logs in `data/api_logs.json` for detailed error information.
