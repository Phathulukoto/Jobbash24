const express = require('express');
const router = express.Router();
const { readJobs, writeJobs } = require('../utils/storage');
const { v4: uuidv4 } = require('uuid');

const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'admin123';
const ADMIN_TOKEN = 'jobflow-admin-secret-token';

function requireAuth(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.replace('Bearer ', '');
    if (token !== ADMIN_TOKEN) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
    }
    next();
}

// POST /api/admin/login
router.post('/login', (req, res) => {
    const { username, password } = req.body;
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        return res.json({ success: true, token: ADMIN_TOKEN, message: 'Login successful' });
    }
    res.status(401).json({ success: false, error: 'Invalid username or password' });
});

// GET /api/admin/dashboard/stats
router.get('/dashboard/stats', requireAuth, (req, res) => {
    try {
        const { jobs } = readJobs();
        const total = jobs.length;
        const pending = jobs.filter(j => j.status === 'pending').length;
        const approved = jobs.filter(j => j.status === 'approved').length;

        res.json({
            success: true,
            data: {
                overview: {
                    total_jobs: total,
                    pending_jobs: pending,
                    approved_jobs: approved
                }
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: 'Failed to load stats' });
    }
});

// GET /api/admin/jobs - get all jobs (optionally filtered by status)
router.get('/jobs', requireAuth, (req, res) => {
    try {
        const { jobs } = readJobs();
        const { status } = req.query;

        const filtered = status ? jobs.filter(j => j.status === status) : jobs;

        res.json({ success: true, data: filtered });
    } catch (err) {
        res.status(500).json({ success: false, error: 'Failed to load jobs' });
    }
});

// POST /api/admin/jobs - create a job directly (admin, instant publish)
router.post('/jobs', requireAuth, (req, res) => {
    try {
        const { title, company, location, description, salary, category, contact_email, apply_url, closing_date, company_logo, status } = req.body;

        if (!title || !company || !location || !description) {
            return res.status(400).json({ success: false, error: 'Missing required fields' });
        }

        const { jobs } = readJobs();

        const newJob = {
            backend_id: uuidv4(),
            title: title.trim(),
            company: company.trim(),
            location: location.trim(),
            description: description.trim(),
            salary: salary || '',
            category: category || 'Other',
            contact_email: contact_email || '',
            apply_url: apply_url || '',
            closing_date: closing_date || null,
            company_logo: company_logo || '',
            status: status || 'approved',
            posted_date: new Date().toISOString(),
            date_posted: new Date().toISOString()
        };

        jobs.push(newJob);
        writeJobs({ jobs });

        res.status(201).json({ success: true, message: 'Job created', data: newJob });
    } catch (err) {
        res.status(500).json({ success: false, error: 'Failed to create job' });
    }
});

// PUT /api/admin/jobs/:id - update a job
router.put('/jobs/:id', requireAuth, (req, res) => {
    try {
        const store = readJobs();
        const index = store.jobs.findIndex(j => j.backend_id === req.params.id);
        if (index === -1) return res.status(404).json({ success: false, error: 'Job not found' });

        const existing = store.jobs[index];
        const updated = {
            ...existing,
            ...req.body,
            backend_id: existing.backend_id,
            posted_date: existing.posted_date,
            date_posted: existing.date_posted
        };

        store.jobs[index] = updated;
        writeJobs(store);

        res.json({ success: true, message: 'Job updated', data: updated });
    } catch (err) {
        res.status(500).json({ success: false, error: 'Failed to update job' });
    }
});

// DELETE /api/admin/jobs/:id - delete a job
router.delete('/jobs/:id', requireAuth, (req, res) => {
    try {
        const store = readJobs();
        const index = store.jobs.findIndex(j => j.backend_id === req.params.id);
        if (index === -1) return res.status(404).json({ success: false, error: 'Job not found' });

        store.jobs.splice(index, 1);
        writeJobs(store);

        res.json({ success: true, message: 'Job deleted' });
    } catch (err) {
        res.status(500).json({ success: false, error: 'Failed to delete job' });
    }
});

module.exports = router;
