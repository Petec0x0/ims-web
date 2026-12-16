const config = require('./config/env'); // must be first: loads secrets into process.env
const express = require('express');
const path = require('path');
const fs = require('fs');
const os = require('os');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const verifyUser = require('./middlewares/verifyUser');
const { requireAdmin, resolveDepartment } = require('./middlewares/access');
const runMigrations = require('./migrations');
const AuthRoute = require('./routes/auth.route');
const BrandRoute = require('./routes/brand.route');
const CategoryRoute = require('./routes/category.route');
const CustomerRoute = require('./routes/customer.route');
const SupplierRoute = require('./routes/supplier.route');
const ProductRoute = require('./routes/product.route');
const SalesRoute = require('./routes/sales.route');
const StatsRoute = require('./routes/stats.route');
const UserRoute = require('./routes/user.route');
const DepartmentRoute = require('./routes/department.route');
const OrganizationRoute = require('./routes/organization.route');

const app = express();
app.disable('x-powered-by');

// Basic security headers (no extra dependency)
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
});

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// Make sure the upload folder exists
const uploadsDir = path.join(__dirname, 'uploads');
fs.mkdirSync(path.join(uploadsDir, 'thumbnails'), { recursive: true });

// Serve static files from the React app and uploaded images
const buildDir = path.resolve(__dirname, 'client/build');
app.use(express.static(buildDir));
app.use('/uploads', express.static(uploadsDir));

// Routes
const auth = [verifyUser, resolveDepartment];
app.use('/api/auth', AuthRoute);
app.use('/api/stats', auth, StatsRoute);
app.use('/api/brands', auth, BrandRoute);
app.use('/api/categories', auth, CategoryRoute);
app.use('/api/customers', auth, CustomerRoute);
app.use('/api/suppliers', auth, SupplierRoute);
app.use('/api/products', auth, ProductRoute);
app.use('/api/sales', auth, SalesRoute);
app.use('/api/users', verifyUser, requireAdmin, UserRoute);
app.use('/api/departments', verifyUser, requireAdmin, DepartmentRoute);
app.use('/api/organization', verifyUser, requireAdmin, OrganizationRoute);
app.get('/api/health', (req, res) => res.json({ ok: mongoose.connection.readyState === 1 }));

// Unknown API routes are a 404, not the React app
app.use('/api', (req, res) => res.status(404).json({ message: 'Not found', error: true }));

// When a path is not found, return the build (frontend) part.
app.get('*', (req, res) => {
    const index = path.join(buildDir, 'index.html');
    if (fs.existsSync(index)) return res.sendFile(index);
    res.status(503).send('The app has not been built yet. Run "npm run build" in the client folder.');
});

// One place that turns errors into the { message, error } shape the client expects
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    let status = err.status || 500;
    let message = err.message;
    if (err.code === 'LIMIT_FILE_SIZE') { status = 400; message = 'Image is too large (max 5 MB)'; }
    else if (err.code === 11000) { status = 409; message = 'This record already exists'; }
    else if (err.name === 'ValidationError' || err.name === 'CastError') { status = 400; message = 'Some of the values are not valid'; }
    if (status >= 500) {
        console.error(err);
        message = 'Something went wrong. Please try again.';
    }
    res.status(status).json({ message, error: true });
});

const lanAddresses = () => Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);

/** Connects to the database, runs migrations and starts listening. Throws on failure. */
const start = async () => {
    try {
        await mongoose.connect(config.DB_HOST, { serverSelectionTimeoutMS: 15000 });
        console.log('Database connection established');
    } catch (err) {
        console.error("PLEASE MAKE SURE YOU'RE CONNECTED TO THE DATABASE");
        throw err;
    }

    await runMigrations();

    return new Promise((resolve, reject) => {
        const server = app.listen(config.PORT, () => {
            console.log(`Server is running on port ${config.PORT}.`);
            console.log(`  On this computer:  http://localhost:${config.PORT}`);
            for (const ip of lanAddresses()) {
                console.log(`  On the network:    http://${ip}:${config.PORT}`);
            }
            resolve(server);
        });
        server.on('error', (err) => {
            if (err.code === 'EADDRINUSE') err.message = `Port ${config.PORT} is already in use. Is IMS already running?`;
            reject(err);
        });
    });
};

if (require.main === module) {
    start()
        .then((server) => {
            const shutdown = () => {
                server.close();
                mongoose.connection.close().finally(() => process.exit(0));
            };
            process.on('SIGINT', shutdown);
            process.on('SIGTERM', shutdown);
        })
        .catch((err) => {
            console.error(err.message || err);
            process.exit(1);
        });
}

module.exports = { app, start };
