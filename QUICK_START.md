# Quick Start Guide

## Setup (5 minutes)

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Server
```bash
npm start
```

The server will start on `http://localhost:3000`

You should see:
```
========================================
🚀 Backend API Server Running
========================================
📍 Port: 3000
📁 Database: data/signup_data.json
📝 Logs: data/api_logs.json

✅ API Endpoints:
   POST   /api/device-signup
   GET    /api/pending-verifications
   PUT    /api/verify-user/:id
   GET    /api/users
   GET    /api/health

🌐 Server: http://localhost:3000
========================================
```

### 3. Open the Application
Open `index.html` in your browser or navigate to `http://localhost:3000`

## Testing the Fix

### Test 1: Device Sign-Up
1. Click "Sign Up" on the login page
2. Fill in username, email, and password
3. Submit the form
4. Check `data/signup_data.json` - you should see the new user with device information

### Test 2: Admin Verification
1. Login as admin (username: `admin`, password: `admin123`)
2. Click on your profile → "Admin Settings"
3. Click "User Verification" tab
4. You should see pending verifications with device information
5. Click "Approve User" on a pending verification
6. The user should move to "Approved Users" section

### Test 3: API Endpoints
Test the API directly using curl or Postman:

```bash
# Health check
curl http://localhost:3000/api/health

# Sign up a user
curl -X POST http://localhost:3000/api/device-signup \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "test123",
    "deviceType": "android"
  }'

# Get pending verifications
curl http://localhost:3000/api/pending-verifications?status=pending
```

## What's Fixed

✅ **Device sign-up data is now saved to database**
✅ **Data appears immediately in admin panel**
✅ **Device information is collected and displayed**
✅ **Admin can approve/reject users**
✅ **All actions are logged**

## Troubleshooting

### Server won't start
- Check if port 3000 is already in use
- Run `npm install` to ensure all dependencies are installed
- Check Node.js version (requires Node.js 12+)

### Data not saving
- Check that `data/` directory exists and has write permissions
- Check `data/api_logs.json` for error messages
- Verify server is running

### Admin panel shows "No pending verifications"
- Make sure you've registered at least one user
- Check browser console for API errors
- Verify server is accessible at `http://localhost:3000`

### CORS errors
- If accessing from a different domain, update CORS settings in `server.js`
- For local development, CORS is already configured to allow all origins

## Next Steps

1. **Test the complete flow**: Sign up → Admin approval → Login
2. **Check device information**: Verify device data is collected correctly
3. **Review logs**: Check `data/api_logs.json` for API activity
4. **Production deployment**: See `README_API.md` for production setup

## Support

- API Documentation: See `README_API.md`
- Fix Summary: See `FIX_SUMMARY.md`
- Logs: Check `data/api_logs.json`

---

**Status**: ✅ Ready to use!
