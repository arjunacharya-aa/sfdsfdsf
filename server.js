// Backend API Server for Device Sign-Up Data Persistence & Admin Panel
// Handles device sign-up data and admin verification endpoints

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname)));

// Database file path
const DB_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DB_DIR, 'signup_data.json');
const LOG_FILE = path.join(DB_DIR, 'api_logs.json');

// Ensure data directory exists
async function ensureDataDirectory() {
    try {
        await fs.mkdir(DB_DIR, { recursive: true });
    } catch (error) {
        console.error('Error creating data directory:', error);
    }
}

// Initialize database file
async function initDatabase() {
    await ensureDataDirectory();
    try {
        await fs.access(DB_FILE);
    } catch {
        // File doesn't exist, create it with empty array
        await fs.writeFile(DB_FILE, JSON.stringify([], null, 2));
        console.log('Database file initialized');
    }
}

// Read database
async function readDatabase() {
    try {
        const data = await fs.readFile(DB_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading database:', error);
        return [];
    }
}

// Write to database
async function writeDatabase(data) {
    try {
        await fs.writeFile(DB_FILE, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error('Error writing to database:', error);
        return false;
    }
}

// Log API activity
async function logActivity(level, message, data = {}) {
    const logEntry = {
        timestamp: new Date().toISOString(),
        level,
        message,
        data
    };
    
    try {
        let logs = [];
        try {
            const logsData = await fs.readFile(LOG_FILE, 'utf8');
            logs = JSON.parse(logsData);
        } catch {
            // Log file doesn't exist yet
        }
        
        logs.push(logEntry);
        
        // Keep only last 1000 log entries
        if (logs.length > 1000) {
            logs = logs.slice(-1000);
        }
        
        await fs.writeFile(LOG_FILE, JSON.stringify(logs, null, 2));
    } catch (error) {
        console.error('Error writing log:', error);
    }
    
    // Also log to console
    console.log(`[${logEntry.timestamp}] [${level}] ${message}`, data);
}

// Validate device sign-up data
function validateSignupData(data) {
    const errors = [];
    
    if (!data.username || typeof data.username !== 'string' || data.username.trim().length < 3) {
        errors.push('Username is required and must be at least 3 characters');
    }
    
    if (!data.email || typeof data.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        errors.push('Valid email is required');
    }
    
    if (!data.password || typeof data.password !== 'string' || data.password.length < 6) {
        errors.push('Password is required and must be at least 6 characters');
    }
    
    // Device-specific fields (optional but logged if present)
    if (data.deviceId && typeof data.deviceId !== 'string') {
        errors.push('deviceId must be a string');
    }
    
    if (data.deviceType && typeof data.deviceType !== 'string') {
        errors.push('deviceType must be a string');
    }
    
    if (data.deviceInfo && typeof data.deviceInfo !== 'object') {
        errors.push('deviceInfo must be an object');
    }
    
    return {
        valid: errors.length === 0,
        errors
    };
}

// Sanitize user input
function sanitizeInput(data) {
    const sanitized = { ...data };
    
    // Trim string fields
    if (sanitized.username) sanitized.username = sanitized.username.trim();
    if (sanitized.email) sanitized.email = sanitized.email.trim().toLowerCase();
    
    // Remove any potential script tags or dangerous content
    const dangerousPatterns = /<script|javascript:|onerror=|onload=/gi;
    Object.keys(sanitized).forEach(key => {
        if (typeof sanitized[key] === 'string') {
            sanitized[key] = sanitized[key].replace(dangerousPatterns, '');
        }
    });
    
    return sanitized;
}

// ========== API ENDPOINTS ==========

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Device Sign-Up Endpoint
app.post('/api/device-signup', async (req, res) => {
    try {
        await logActivity('INFO', 'Device sign-up request received', { 
            contentType: req.headers['content-type'],
            bodyKeys: Object.keys(req.body)
        });
        
        // Handle different content types
        let signupData = req.body;
        
        // If multipart/form-data, body-parser should handle it, but check for form fields
        if (req.body && typeof req.body === 'object') {
            signupData = req.body;
        }
        
        // Sanitize input
        signupData = sanitizeInput(signupData);
        
        // Validate data
        const validation = validateSignupData(signupData);
        if (!validation.valid) {
            await logActivity('WARN', 'Device sign-up validation failed', { errors: validation.errors });
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                errors: validation.errors
            });
        }
        
        // Read existing data
        const existingData = await readDatabase();
        
        // Check for duplicate username
        if (existingData.find(u => u.username === signupData.username)) {
            await logActivity('WARN', 'Duplicate username attempt', { username: signupData.username });
            return res.status(409).json({
                success: false,
                error: 'Username already exists'
            });
        }
        
        // Check for duplicate email
        if (existingData.find(u => u.email === signupData.email)) {
            await logActivity('WARN', 'Duplicate email attempt', { email: signupData.email });
            return res.status(409).json({
                success: false,
                error: 'Email already registered'
            });
        }
        
        // Create new sign-up record
        const newRecord = {
            id: uuidv4(),
            username: signupData.username,
            email: signupData.email,
            password: signupData.password, // In production, hash this!
            deviceId: signupData.deviceId || null,
            deviceType: signupData.deviceType || null,
            deviceInfo: signupData.deviceInfo || {},
            registeredAt: new Date().toISOString(),
            status: 'pending', // pending, approved, rejected
            coins: 10, // Starting coins (signup bonus)
            approvedAt: null,
            rejectedAt: null,
            rejectionReason: null,
            lastUpdated: new Date().toISOString()
        };
        
        // Add to database
        existingData.push(newRecord);
        const writeSuccess = await writeDatabase(existingData);
        
        if (!writeSuccess) {
            await logActivity('ERROR', 'Failed to write to database', { recordId: newRecord.id });
            return res.status(500).json({
                success: false,
                error: 'Failed to save data to database'
            });
        }
        
        await logActivity('INFO', 'Device sign-up successful', { 
            recordId: newRecord.id,
            username: newRecord.username,
            email: newRecord.email
        });
        
        // Return success (don't return password)
        const { password, ...responseData } = newRecord;
        res.status(201).json({
            success: true,
            message: 'Sign-up data saved successfully. Pending admin approval.',
            data: responseData
        });
        
    } catch (error) {
        await logActivity('ERROR', 'Device sign-up error', { error: error.message, stack: error.stack });
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message
        });
    }
});

// Get Pending Verifications (Admin Panel)
app.get('/api/pending-verifications', async (req, res) => {
    try {
        await logActivity('INFO', 'Pending verifications request', { 
            query: req.query,
            adminAuth: req.headers.authorization ? 'present' : 'missing'
        });
        
        const allData = await readDatabase();
        
        // Filter by status if provided
        const statusFilter = req.query.status || 'pending';
        let filteredData = allData;
        
        if (statusFilter !== 'all') {
            filteredData = allData.filter(record => record.status === statusFilter);
        }
        
        // Remove passwords from response
        const safeData = filteredData.map(({ password, ...record }) => record);
        
        await logActivity('INFO', 'Pending verifications retrieved', { 
            total: allData.length,
            filtered: safeData.length,
            statusFilter
        });
        
        res.json({
            success: true,
            count: safeData.length,
            data: safeData
        });
        
    } catch (error) {
        await logActivity('ERROR', 'Error retrieving pending verifications', { error: error.message });
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message
        });
    }
});

// Approve User (Admin Panel)
app.put('/api/verify-user/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { action, rejectionReason } = req.body; // action: 'approve' or 'reject'
        
        await logActivity('INFO', 'User verification action', { 
            userId: id,
            action,
            adminAuth: req.headers.authorization ? 'present' : 'missing'
        });
        
        if (!action || !['approve', 'reject', 'revoke'].includes(action)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid action. Must be "approve", "reject", or "revoke"'
            });
        }
        
        const allData = await readDatabase();
        const userIndex = allData.findIndex(u => u.id === id);
        
        if (userIndex === -1) {
            await logActivity('WARN', 'User not found for verification', { userId: id });
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }
        
        const user = allData[userIndex];
        
        if (action === 'approve') {
            user.status = 'approved';
            user.approvedAt = new Date().toISOString();
            user.rejectedAt = null;
            user.rejectionReason = null;
        } else if (action === 'reject') {
            user.status = 'rejected';
            user.rejectedAt = new Date().toISOString();
            user.rejectionReason = rejectionReason || 'No reason provided';
            user.approvedAt = null;
        } else if (action === 'revoke') {
            user.status = 'pending';
            user.approvedAt = null;
            user.rejectedAt = null;
            user.rejectionReason = null;
        }
        
        user.lastUpdated = new Date().toISOString();
        
        const writeSuccess = await writeDatabase(allData);
        
        if (!writeSuccess) {
            await logActivity('ERROR', 'Failed to update user status', { userId: id });
            return res.status(500).json({
                success: false,
                error: 'Failed to update user status'
            });
        }
        
        await logActivity('INFO', 'User verification action completed', { 
            userId: id,
            username: user.username,
            action,
            newStatus: user.status
        });
        
        const { password, ...responseData } = user;
        res.json({
            success: true,
            message: `User ${action === 'approve' ? 'approved' : 'rejected'} successfully`,
            data: responseData
        });
        
    } catch (error) {
        await logActivity('ERROR', 'Error updating user verification', { error: error.message });
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message
        });
    }
});

// Get All Users (Admin Panel - for search)
app.get('/api/users', async (req, res) => {
    try {
        const { search, status } = req.query;
        
        let allData = await readDatabase();
        
        // Filter by status
        if (status && status !== 'all') {
            allData = allData.filter(u => u.status === status);
        }
        
        // Filter by search term (username or email)
        if (search) {
            const searchLower = search.toLowerCase();
            allData = allData.filter(u => 
                u.username.toLowerCase().includes(searchLower) ||
                u.email.toLowerCase().includes(searchLower)
            );
        }
        
        // Remove passwords
        const safeData = allData.map(({ password, ...record }) => record);
        
        res.json({
            success: true,
            count: safeData.length,
            data: safeData
        });
        
    } catch (error) {
        await logActivity('ERROR', 'Error retrieving users', { error: error.message });
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message
        });
    }
});

// Serve index.html for root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Get local IP address for mobile device access
function getLocalIPAddress() {
    const os = require('os');
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

// Initialize database on startup
initDatabase().then(() => {
    const HOST = '0.0.0.0'; // Listen on all network interfaces
    const localIP = getLocalIPAddress();
    
    app.listen(PORT, HOST, () => {
        console.log(`\n========================================`);
        console.log(`🚀 Backend API Server Running`);
        console.log(`========================================`);
        console.log(`📍 Port: ${PORT}`);
        console.log(`📁 Database: ${DB_FILE}`);
        console.log(`📝 Logs: ${LOG_FILE}`);
        console.log(`\n✅ API Endpoints:`);
        console.log(`   POST   /api/device-signup`);
        console.log(`   GET    /api/pending-verifications`);
        console.log(`   PUT    /api/verify-user/:id`);
        console.log(`   GET    /api/users`);
        console.log(`   GET    /api/health`);
        console.log(`\n🌐 Access URLs:`);
        console.log(`   Local:    http://localhost:${PORT}`);
        console.log(`   Network:  http://${localIP}:${PORT}`);
        console.log(`\n📱 For Mobile Devices:`);
        console.log(`   Make sure your mobile device is on the same WiFi network`);
        console.log(`   Use: http://${localIP}:${PORT}`);
        console.log(`========================================\n`);
        
        logActivity('INFO', 'Server started', { port: PORT, host: HOST, localIP });
    });
}).catch(error => {
    console.error('Failed to initialize server:', error);
    process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
    await logActivity('INFO', 'Server shutting down');
    process.exit(0);
});

process.on('SIGINT', async () => {
    await logActivity('INFO', 'Server shutting down');
    process.exit(0);
});

module.exports = app;
