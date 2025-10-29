import express from 'express';
import fs from 'fs';
import path from 'path';
import pino from 'pino';
import { makeWASocket, useMultiFileAuthState, delay, makeCacheableSignalKeyStore, Browsers, jidNormalizedUser, fetchLatestBaileysVersion } from '@whiskeysockets/baileys';
import pn from 'awesome-phonenumber';

const router = express.Router();

// Store active sessions
const activeSessions = new Map();

// Ensure the API sessions directory exists
const API_SESSIONS_DIR = './api_sessions';
if (!fs.existsSync(API_SESSIONS_DIR)) {
    fs.mkdirSync(API_SESSIONS_DIR, { recursive: true });
}

// Helper function to remove files
function removeFile(FilePath) {
    try {
        if (!fs.existsSync(FilePath)) return false;
        fs.rmSync(FilePath, { recursive: true, force: true });
        return true;
    } catch (e) {
        console.error('Error removing file:', e);
        return false;
    }
}

// Generate unique session ID
function generateSessionId() {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// API: Create session with pair code
router.post('/create-session', async (req, res) => {
    const { phone } = req.body;
    
    if (!phone) {
        return res.status(400).json({ 
            success: false, 
            error: 'Phone number is required' 
        });
    }

    let num = phone.replace(/[^0-9]/g, '');
    
    // Validate phone number
    const phoneObj = pn('+' + num);
    if (!phoneObj.isValid()) {
        return res.status(400).json({ 
            success: false, 
            error: 'Invalid phone number' 
        });
    }

    num = phoneObj.getNumber('e164').replace('+', '');
    
    const sessionId = generateSessionId();
    const sessionDir = path.join(API_SESSIONS_DIR, sessionId);
    
    try {
        // Create session directory
        if (!fs.existsSync(sessionDir)) {
            fs.mkdirSync(sessionDir, { recursive: true });
        }

        const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
        const { version } = await fetchLatestBaileysVersion();
        
        let pairCode = null;
        let sessionReady = false;

        const sock = makeWASocket({
            version,
            auth: {
                creds: state.creds,
                keys: makeCacheableSignalKeyStore(state.keys, pino({ level: "fatal" }).child({ level: "fatal" })),
            },
            printQRInTerminal: false,
            logger: pino({ level: "fatal" }).child({ level: "fatal" }),
            browser: Browsers.windows('Chrome'),
            markOnlineOnConnect: false,
            generateHighQualityLinkPreview: false,
            defaultQueryTimeoutMs: 60000,
            connectTimeoutMs: 60000,
            keepAliveIntervalMs: 30000,
            retryRequestDelayMs: 250,
            maxRetries: 5,
        });

        // Store session
        activeSessions.set(sessionId, { 
            sock, 
            dir: sessionDir, 
            phone: num,
            ready: false,
            createdAt: Date.now()
        });

        sock.ev.on('connection.update', async (update) => {
            const { connection } = update;

            if (connection === 'open') {
                sessionReady = true;
                const session = activeSessions.get(sessionId);
                if (session) {
                    session.ready = true;
                }
                console.log(`✅ Session ${sessionId} connected successfully!`);
            }

            if (connection === 'close') {
                activeSessions.delete(sessionId);
                console.log(`❌ Session ${sessionId} closed`);
            }
        });

        sock.ev.on('creds.update', saveCreds);

        // Request pairing code
        if (!sock.authState.creds.registered) {
            await delay(2000);
            try {
                let code = await sock.requestPairingCode(num);
                pairCode = code?.match(/.{1,4}/g)?.join('-') || code;
                
                return res.json({
                    success: true,
                    sessionId: sessionId,
                    pairCode: pairCode,
                    message: 'Pair code generated successfully. Use the code in WhatsApp to link your device.'
                });
            } catch (error) {
                console.error('Error requesting pairing code:', error);
                removeFile(sessionDir);
                activeSessions.delete(sessionId);
                return res.status(500).json({ 
                    success: false, 
                    error: 'Failed to generate pairing code' 
                });
            }
        }
    } catch (error) {
        console.error('Error creating session:', error);
        removeFile(sessionDir);
        activeSessions.delete(sessionId);
        return res.status(500).json({ 
            success: false, 
            error: 'Failed to create session' 
        });
    }
});

// API: Check session status
router.get('/session-status/:sessionId', async (req, res) => {
    const { sessionId } = req.params;
    
    const session = activeSessions.get(sessionId);
    
    if (!session) {
        return res.status(404).json({ 
            success: false, 
            error: 'Session not found' 
        });
    }

    const credsPath = path.join(session.dir, 'creds.json');
    const hasCredsFile = fs.existsSync(credsPath);

    res.json({
        success: true,
        sessionId: sessionId,
        ready: session.ready,
        hasCredentials: hasCredsFile,
        createdAt: session.createdAt
    });
});

// API: Get session file
router.get('/get-session/:sessionId', async (req, res) => {
    const { sessionId } = req.params;
    
    const session = activeSessions.get(sessionId);
    
    if (!session) {
        return res.status(404).json({ 
            success: false, 
            error: 'Session not found' 
        });
    }

    const credsPath = path.join(session.dir, 'creds.json');
    
    if (!fs.existsSync(credsPath)) {
        return res.status(404).json({ 
            success: false, 
            error: 'Session credentials not ready yet. Please wait for the session to be authenticated.' 
        });
    }

    try {
        const sessionData = fs.readFileSync(credsPath);
        
        res.json({
            success: true,
            sessionId: sessionId,
            credentials: JSON.parse(sessionData.toString()),
            message: 'Session retrieved successfully'
        });
        
        // Clean up after sending
        setTimeout(() => {
            removeFile(session.dir);
            activeSessions.delete(sessionId);
            console.log(`🧹 Cleaned up session ${sessionId}`);
        }, 5000);
    } catch (error) {
        console.error('Error reading session file:', error);
        return res.status(500).json({ 
            success: false, 
            error: 'Failed to read session file' 
        });
    }
});

// API: Download session file
router.get('/download-session/:sessionId', async (req, res) => {
    const { sessionId } = req.params;
    
    const session = activeSessions.get(sessionId);
    
    if (!session) {
        return res.status(404).json({ 
            success: false, 
            error: 'Session not found' 
        });
    }

    const credsPath = path.join(session.dir, 'creds.json');
    
    if (!fs.existsSync(credsPath)) {
        return res.status(404).json({ 
            success: false, 
            error: 'Session credentials not ready yet' 
        });
    }

    try {
        res.download(credsPath, 'creds.json', (err) => {
            if (err) {
                console.error('Error downloading file:', err);
            }
            
            // Clean up after download
            setTimeout(() => {
                removeFile(session.dir);
                activeSessions.delete(sessionId);
                console.log(`🧹 Cleaned up session ${sessionId}`);
            }, 5000);
        });
    } catch (error) {
        console.error('Error downloading session file:', error);
        return res.status(500).json({ 
            success: false, 
            error: 'Failed to download session file' 
        });
    }
});

// API: Delete session
router.delete('/delete-session/:sessionId', async (req, res) => {
    const { sessionId } = req.params;
    
    const session = activeSessions.get(sessionId);
    
    if (!session) {
        return res.status(404).json({ 
            success: false, 
            error: 'Session not found' 
        });
    }

    try {
        removeFile(session.dir);
        activeSessions.delete(sessionId);
        
        res.json({
            success: true,
            message: 'Session deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting session:', error);
        return res.status(500).json({ 
            success: false, 
            error: 'Failed to delete session' 
        });
    }
});

// API: List all active sessions
router.get('/sessions', async (req, res) => {
    const sessions = [];
    
    activeSessions.forEach((session, sessionId) => {
        sessions.push({
            sessionId: sessionId,
            phone: session.phone,
            ready: session.ready,
            createdAt: session.createdAt
        });
    });

    res.json({
        success: true,
        count: sessions.length,
        sessions: sessions
    });
});

// Cleanup old sessions every 5 minutes
setInterval(() => {
    const now = Date.now();
    const maxAge = 10 * 60 * 1000; // 10 minutes
    
    activeSessions.forEach((session, sessionId) => {
        if (now - session.createdAt > maxAge) {
            console.log(`🧹 Cleaning up old session ${sessionId}`);
            removeFile(session.dir);
            activeSessions.delete(sessionId);
        }
    });
}, 5 * 60 * 1000);

export default router;
