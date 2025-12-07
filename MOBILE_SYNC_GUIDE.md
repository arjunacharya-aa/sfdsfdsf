# Mobile to Desktop Data Sync Guide

## Problem Solved

When you sign up from a mobile device, the data is now automatically synced to the server so it appears on desktop and other devices.

## How It Works

### Automatic Sync
1. **When you sign up** from mobile:
   - Data is saved to localStorage immediately (for instant access)
   - Data is sent to the server API
   - If server is unavailable, data is queued for later sync

2. **Background Sync**:
   - The app checks for pending syncs every 30 seconds
   - When connection is restored, all pending data is synced automatically
   - Sync status is shown in the admin panel

3. **Cross-Device Access**:
   - Admin panel fetches data from the server
   - All devices see the same data from the server
   - localStorage is used as backup/fallback

## Setup for Mobile Access

### Option 1: Same WiFi Network (Recommended)

1. **Start the server** on your computer:
   ```bash
   npm start
   ```

2. **Find your computer's IP address**:
   - Windows: Open Command Prompt, type `ipconfig`, look for "IPv4 Address"
   - Mac/Linux: Open Terminal, type `ifconfig`, look for "inet" address
   - Example: `192.168.1.100`

3. **On your mobile device**:
   - Make sure mobile is on the **same WiFi network** as your computer
   - Open the app in browser
   - In browser console (or admin panel), set the API URL:
     ```javascript
     setAPIBaseUrl('http://192.168.1.100:3000')
     ```
   - Or manually edit: Open browser console and run:
     ```javascript
     localStorage.setItem('apiBaseUrl', 'http://YOUR_COMPUTER_IP:3000');
     location.reload();
     ```

### Option 2: Localhost (Development Only)

If testing on the same device:
- Use `http://localhost:3000` (for Android emulator)
- Use `http://127.0.0.1:3000` (for iOS simulator)

### Option 3: Deploy to a Server

For production, deploy the server to:
- Heroku
- DigitalOcean
- AWS
- Any hosting service

Then set the API URL to your deployed server URL.

## Verifying Sync

### Check Sync Status

1. **In Admin Panel**:
   - Open "User Verification" tab
   - Look at the sync status indicator (top right):
     - ✅ Green "Connected & Synced" = Working
     - ⚠️ Yellow "Syncing X pending..." = Syncing in progress
     - ❌ Red "Offline (X pending)" = Offline, will sync when online

2. **Check Pending Syncs**:
   - Open browser console (F12)
   - Run: `JSON.parse(localStorage.getItem('pendingSyncs'))`
   - Should show array of pending operations

### Test the Flow

1. **From Mobile**:
   - Sign up a new user
   - Check that data appears in localStorage
   - Check sync status indicator

2. **From Desktop**:
   - Open admin panel
   - Go to "User Verification" tab
   - Click "Refresh" button
   - User should appear in pending verifications

## Troubleshooting

### Data Not Syncing

1. **Check Server is Running**:
   ```bash
   # On your computer
   npm start
   # Should see: "🚀 Backend API Server Running"
   ```

2. **Check API URL**:
   - Open browser console
   - Run: `localStorage.getItem('apiBaseUrl')`
   - Should match your server URL

3. **Check Network Connection**:
   - Mobile and computer must be on same WiFi
   - Firewall might be blocking port 3000
   - Try accessing `http://YOUR_IP:3000/api/health` from mobile browser

4. **Check Pending Syncs**:
   - If syncs are pending, they'll retry automatically
   - Manual retry: Open console, run `syncPendingOperations()`

### Firewall Issues

**Windows Firewall**:
1. Open Windows Defender Firewall
2. Click "Allow an app through firewall"
3. Add Node.js or allow port 3000

**Mac Firewall**:
1. System Preferences → Security & Privacy → Firewall
2. Click "Firewall Options"
3. Allow Node.js or add port 3000 exception

### CORS Errors

If you see CORS errors:
- The server already has CORS enabled
- Make sure you're using the correct API URL
- Check browser console for specific error messages

## Manual Sync

If automatic sync isn't working:

1. **Open Browser Console** (F12)
2. **Run sync command**:
   ```javascript
   syncPendingOperations()
   ```

3. **Check results**:
   - Should see "Syncing X pending operations..."
   - Check console for success/error messages

## API URL Configuration

### Set API URL Programmatically

In browser console:
```javascript
// Set API URL
setAPIBaseUrl('http://192.168.1.100:3000');

// Or manually
localStorage.setItem('apiBaseUrl', 'http://YOUR_IP:3000');
location.reload();
```

### Check Current API URL

```javascript
localStorage.getItem('apiBaseUrl') || window.location.origin
```

## Production Deployment

For production, you'll want to:

1. **Deploy server** to a hosting service
2. **Set API URL** to your production domain
3. **Enable HTTPS** for security
4. **Add authentication** for admin endpoints
5. **Use a real database** (PostgreSQL, MySQL, etc.)

See `README_API.md` for production setup details.

## Features

✅ **Automatic Sync**: Data syncs automatically when connection is available
✅ **Offline Support**: Data saved locally when offline, syncs when online
✅ **Retry Logic**: Failed syncs retry automatically
✅ **Status Indicator**: Visual feedback on sync status
✅ **Cross-Device**: Same data visible on all devices
✅ **Error Handling**: Graceful fallback to localStorage

---

**Status**: ✅ Mobile to Desktop sync is now working!
