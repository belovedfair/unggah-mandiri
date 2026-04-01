const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { Server } = require('socket.io');
const User = require('./models/User');
const Thesis = require('./models/Thesis');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] }
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files for uploads
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/thesis', require('./routes/thesis'));

// ===== WebSocket: Real-time Staff Checking =====
const LOCK_TIMEOUT_MS = 5 * 60 * 1000; // Auto-release lock after 5 minutes of inactivity

// Track connected staff
const connectedStaff = new Map(); // socketId -> { userId, name }

io.on('connection', (socket) => {
    console.log(`[WS] Client connected: ${socket.id}`);

    // Staff identifies themselves
    socket.on('register-staff', (data) => {
        connectedStaff.set(socket.id, { userId: data.userId, name: data.name });
        console.log(`[WS] Staff registered: ${data.name}`);
        broadcastActiveChecks();
    });

    // Staff starts checking a thesis (with atomic lock)
    socket.on('start-check', async ({ thesisId, staffId, staffName }) => {
        try {
            // Atomic findOneAndUpdate: only lock if not already locked (or lock expired)
            const now = new Date();
            const lockExpiry = new Date(now.getTime() - LOCK_TIMEOUT_MS);

            const thesis = await Thesis.findOneAndUpdate(
                {
                    _id: thesisId,
                    $or: [
                        { checkedBy: null },                    // Not locked
                        { checkLockedAt: { $lt: lockExpiry } }, // Lock expired
                        { checkedBy: staffId }                  // Already locked by this staff
                    ]
                },
                {
                    $set: {
                        checkedBy: staffId,
                        checkedByName: staffName,
                        checkLockedAt: now
                    },
                    $push: {
                        checkHistory: {
                            staffId,
                            staffName,
                            startedAt: now,
                            action: 'started'
                        }
                    }
                },
                { new: true }
            ).populate('student', 'name nim email');

            if (!thesis) {
                // Lock failed — someone else is checking
                const existing = await Thesis.findById(thesisId).select('checkedByName checkLockedAt');
                socket.emit('check-error', {
                    thesisId,
                    message: `This submission is currently being checked by ${existing?.checkedByName || 'another staff member'}`,
                    lockedBy: existing?.checkedByName,
                    lockedAt: existing?.checkLockedAt
                });
                return;
            }

            socket.emit('check-started', { thesisId, staffName, lockedAt: now });
            broadcastActiveChecks();
        } catch (err) {
            socket.emit('check-error', { thesisId, message: err.message });
        }
    });

    // Staff finishes checking (releases lock)
    socket.on('stop-check', async ({ thesisId, staffId, staffName, action }) => {
        try {
            const now = new Date();
            await Thesis.findOneAndUpdate(
                { _id: thesisId, checkedBy: staffId },
                {
                    $set: { checkedBy: null, checkedByName: null, checkLockedAt: null },
                    $push: {
                        checkHistory: {
                            staffId,
                            staffName,
                            endedAt: now,
                            action: action || 'completed'
                        }
                    }
                }
            );
            socket.emit('check-stopped', { thesisId });
            broadcastActiveChecks();
        } catch (err) {
            socket.emit('check-error', { thesisId, message: err.message });
        }
    });

    // Request current active checks
    socket.on('get-active-checks', () => broadcastActiveChecks(socket));

    // Disconnect: auto-release any locks held by this staff
    socket.on('disconnect', async () => {
        const staff = connectedStaff.get(socket.id);
        if (staff) {
            const now = new Date();
            // Release all locks held by this staff
            await Thesis.updateMany(
                { checkedBy: staff.userId },
                {
                    $set: { checkedBy: null, checkedByName: null, checkLockedAt: null },
                    $push: {
                        checkHistory: {
                            staffId: staff.userId,
                            staffName: staff.name,
                            endedAt: now,
                            action: 'released'
                        }
                    }
                }
            );
            connectedStaff.delete(socket.id);
            broadcastActiveChecks();
        }
        console.log(`[WS] Client disconnected: ${socket.id}`);
    });
});

async function broadcastActiveChecks(targetSocket = null) {
    try {
        const activeChecks = await Thesis.find({ checkedBy: { $ne: null } })
            .select('title checkedBy checkedByName checkLockedAt student')
            .populate('student', 'name nim');

        const data = {
            activeChecks: activeChecks.map(t => ({
                thesisId: t._id,
                title: t.title,
                studentName: t.student?.name,
                studentNim: t.student?.nim,
                staffName: t.checkedByName,
                lockedAt: t.checkLockedAt
            })),
            connectedStaff: Array.from(connectedStaff.values())
        };

        if (targetSocket) {
            targetSocket.emit('active-checks', data);
        } else {
            io.emit('active-checks', data);
        }
    } catch (err) {
        console.error('[WS] Error broadcasting:', err.message);
    }
}

// Periodically clean up expired locks (every 60 seconds)
setInterval(async () => {
    const expiry = new Date(Date.now() - LOCK_TIMEOUT_MS);
    const result = await Thesis.updateMany(
        { checkedBy: { $ne: null }, checkLockedAt: { $lt: expiry } },
        { $set: { checkedBy: null, checkedByName: null, checkLockedAt: null } }
    );
    if (result.modifiedCount > 0) {
        console.log(`[WS] Released ${result.modifiedCount} expired lock(s)`);
        broadcastActiveChecks();
    }
}, 60000);

// ===== Database & Server Startup =====
const DB_PATH = path.join(__dirname, '.mongo-data');
const LOCK_FILE = path.join(DB_PATH, 'mongod.lock');

const startServer = async () => {
    try {
        console.log('Attempting to connect to local MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ums-thesis', {
            serverSelectionTimeoutMS: 5000
        });
        console.log('Connected to local MongoDB');
    } catch (err) {
        console.log('Local MongoDB not found. Starting persistent embedded MongoDB...');
        const { MongoMemoryServer } = require('mongodb-memory-server');

        if (!fs.existsSync(DB_PATH)) {
            fs.mkdirSync(DB_PATH, { recursive: true });
        }

        if (fs.existsSync(LOCK_FILE)) {
            try {
                const lockContent = fs.readFileSync(LOCK_FILE, 'utf8').trim();
                if (lockContent) {
                    console.log('Cleaning up stale MongoDB lock file from previous session...');
                    fs.writeFileSync(LOCK_FILE, '');
                }
            } catch (e) {
                try { fs.unlinkSync(LOCK_FILE); } catch (e2) { /* ignore */ }
            }
        }

        const mongoServer = await MongoMemoryServer.create({
            instance: { dbPath: DB_PATH, storageEngine: 'wiredTiger', port: 27018 },
        });
        await mongoose.connect(mongoServer.getUri() + 'ums-thesis');
        console.log(`Connected to persistent embedded MongoDB (data in .mongo-data/)`);

        const shutdown = async () => {
            console.log('\nShutting down gracefully...');
            await mongoose.disconnect();
            await mongoServer.stop({ doCleanup: false });
            process.exit(0);
        };
        process.on('SIGINT', shutdown);
        process.on('SIGTERM', shutdown);
    }

    // Create default admin if not exists
    const adminExists = await User.findOne({ email: 'admin@ums.ac.id' });
    if (!adminExists) {
        await new User({
            email: 'admin@ums.ac.id', password: 'adminpassword',
            role: 'admin', name: 'System Administrator',
        }).save();
        console.log('Created default admin: admin@ums.ac.id / adminpassword');
    }

    // Use server.listen instead of app.listen (for Socket.IO)
    server.listen(PORT, () => {
        console.log(`Server running on port ${PORT} (HTTP + WebSocket)`);
        console.log(`Data is PERSISTENT — restarting the server will NOT lose data.`);
    });
};

startServer();
