const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const UPLOAD_DIR = path.join(__dirname, 'uploads');
const DATA_DIR = path.join(__dirname, 'data');
const APPLICATIONS_FILE = path.join(DATA_DIR, 'applications.json');

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if (!fs.existsSync(APPLICATIONS_FILE)) fs.writeFileSync(APPLICATIONS_FILE, '[]');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const safe = file.originalname.replace(/[^a-zA-Z0-9.-_]/g, '_');
    cb(null, `${timestamp}_${safe}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB limit
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'dev_jwt_secret_change_me';

// POST /apply accepts fields: name, email, jobId, cover (optional) and files: resume (single), others (optional multiple)
app.post('/apply', upload.fields([{ name: 'resume', maxCount: 1 }, { name: 'others', maxCount: 5 }]), (req, res) => {
  try {
    const { name, email, jobId, cover } = req.body;
    const resumeFile = req.files && req.files['resume'] ? req.files['resume'][0].filename : null;
    const otherFiles = req.files && req.files['others'] ? req.files['others'].map(f => f.filename) : [];

    const applications = JSON.parse(fs.readFileSync(APPLICATIONS_FILE, 'utf8') || '[]');
    const record = { jobId: Number(jobId), name, email, resume: resumeFile, otherFiles, cover, appliedAt: new Date().toISOString() };
    applications.push(record);
    fs.writeFileSync(APPLICATIONS_FILE, JSON.stringify(applications, null, 2));

    res.json({ ok: true, record });
  } catch (err) {
    console.error('Error saving application', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Return stored applications
// Return stored applications. If ADMIN_TOKEN is configured, require it via x-admin-token header OR accept a valid bearer JWT.
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || null;
function checkAdminAuth(req) {
  // 1) raw admin token header
  const headerToken = req.get('x-admin-token') || req.get('x-admin-auth');
  if (ADMIN_TOKEN && headerToken && headerToken === ADMIN_TOKEN) return true;
  // 2) bearer JWT
  const auth = req.get('authorization') || req.get('Authorization');
  if (auth && auth.startsWith('Bearer ')) {
    const token = auth.slice(7).trim();
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      if (payload && payload.role === 'admin') return true;
    } catch (e) {
      return false;
    }
  }
  // if no ADMIN_TOKEN configured, allow access (development compatibility)
  if (!ADMIN_TOKEN) return true;
  return false;
}

app.get('/applications', (req, res) => {
  try {
    if (!checkAdminAuth(req)) return res.status(401).json({ ok: false, error: 'Unauthorized: missing or invalid admin token/JWT' });
    const applications = JSON.parse(fs.readFileSync(APPLICATIONS_FILE, 'utf8') || '[]');
    res.json({ ok: true, applications });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Simple endpoint to validate an admin token without returning application data
app.get('/validate-token', (req, res) => {
  try {
    // Accept either raw admin token or bearer JWT
    if (checkAdminAuth(req)) return res.json({ ok: true });
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Exchange a raw ADMIN_TOKEN for a short-lived JWT. Client posts { token }
app.post('/auth', (req, res) => {
  try {
    const provided = req.body && (req.body.token || req.body.adminToken);
    if (!provided) return res.status(400).json({ ok: false, error: 'Missing token' });
    if (ADMIN_TOKEN && provided === ADMIN_TOKEN) {
      const jwtToken = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '2h' });
      return res.json({ ok: true, jwt: jwtToken });
    }
    // If ADMIN_TOKEN not set, allow issuing a JWT for development convenience
    if (!ADMIN_TOKEN) {
      const jwtToken = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '2h' });
      return res.json({ ok: true, jwt: jwtToken, warning: 'ADMIN_TOKEN not configured on server; issuing JWT in dev mode' });
    }
    return res.status(401).json({ ok: false, error: 'Invalid token' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Serve uploads for convenience (not secure for production)
app.use('/uploads', express.static(UPLOAD_DIR));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API server running on http://localhost:${PORT}`));
