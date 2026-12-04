import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import adminRoutes from './src/routes/admin.route.js';
import envConfig from './src/config/env.config.js';
import connectDB from './src/config/db.js';

const app = express();
const PORT = envConfig.port || 4000;

/* ------------------------------------------------------------------ */
/* Security + platform                                                  */
/* ------------------------------------------------------------------ */

// Correct visitor IPs behind Vercel / Render / other proxies (rate limiting).
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
});

/* ------------------------------------------------------------------ */
/* CORS                                                                 */
/* ------------------------------------------------------------------ */

const configuredOrigins = (envConfig.frontendUrl || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const allowedOrigins = [
    ...configuredOrigins,
    'https://muhammadhussainmemon.vercel.app',
    'https://www.muhammadhussainmemon.vercel.app',
    'http://localhost:5173',
    'http://localhost:4173',
];

const isAllowedOrigin = (origin) => {
    if (!origin) return true;
    if (allowedOrigins.includes(origin)) return true;

    // Local dev on any port + preview deployments of this portfolio project.
    return /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)
        || /^https:\/\/muhammadhussainmemon(?:-[a-z0-9-]+)?\.vercel\.app$/i.test(origin);
};

app.use(cors({
    origin(origin, callback) {
        if (isAllowedOrigin(origin)) {
            callback(null, true);
            return;
        }
        callback(new Error('Origin not allowed'));
    },
    credentials: true,
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

/* ------------------------------------------------------------------ */
/* Routes                                                               */
/* ------------------------------------------------------------------ */

app.use('/admin', adminRoutes);

app.get('/', (req, res) => {
    res.status(200).json({
        name: 'Muhammad Hussain Memon — Portfolio API',
        status: 'ok',
        docs: {
            health: '/health',
            admin: '/admin',
        },
    });
});

app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'ok',
        uptime: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
    });
});

// Unknown route
app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
});

// Central error handler (also catches multer upload errors)
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);

    if (res.headersSent) return next(error);

    if (error?.name === 'MulterError') {
        return res.status(400).json({ message: `Upload error: ${error.message}` });
    }

    if (error?.message === 'Only image files are allowed') {
        return res.status(400).json({ message: error.message });
    }

    if (error?.message === 'Origin not allowed') {
        return res.status(403).json({ message: error.message });
    }

    return res.status(500).json({ message: 'Internal server error' });
});

/* ------------------------------------------------------------------ */
/* Start                                                                */
/* ------------------------------------------------------------------ */

connectDB();

const server = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

// Keep the process alive-safe (some hosts send SIGTERM on redeploy).
const shutdown = () => {
    server.close(() => process.exit(0));
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

export default app;
