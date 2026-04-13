const express = require('express');
const router = express.Router();
const { readJobs, writeJobs } = require('../utils/storage');
const { v4: uuidv4 } = require('uuid');

// GET /api/jobs - fetch all approved jobs with optional filters and stats
router.get('/', (req, res) => {
    try {
        const { jobs } = readJobs();
        const { search, location, category } = req.query;

        let approved = jobs.filter(j => j.status === 'approved');

        if (search) {
            const term = search.toLowerCase();
            approved = approved.filter(j =>
                (j.title || '').toLowerCase().includes(term) ||
                (j.company || '').toLowerCase().includes(term)
            );
        }
        if (location) {
            approved = approved.filter(j => j.location === location);
        }
        if (category) {
            approved = approved.filter(j => j.category === category);
        }

        const companies = new Set(approved.map(j => j.company).filter(Boolean));
        const locations = new Set(approved.map(j => j.location).filter(Boolean));

        res.json({
            success: true,
            data: approved,
            stats: {
                total: approved.length,
                companies: companies.size,
                locations: locations.size
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: 'Failed to load jobs' });
    }
});

// GET /api/jobs/:id - fetch a single job by backend_id
router.get('/:id', (req, res) => {
    try {
        const { jobs } = readJobs();
        const job = jobs.find(j => j.backend_id === req.params.id);
        if (!job) return res.status(404).json({ success: false, error: 'Job not found' });
        res.json({ success: true, data: job });
    } catch (err) {
        res.status(500).json({ success: false, error: 'Failed to load job' });
    }
});

// POST /api/jobs/submit - public job submission (goes to pending)
router.post('/submit', (req, res) => {
    try {
        const { title, company, location, description, salary, category, contact_email, apply_url, closing_date, company_logo } = req.body;

        if (!title || !company || !location || !description || !category) {
            return res.status(400).json({ success: false, error: 'Missing required fields: title, company, location, description, category' });
        }

        const { jobs } = readJobs();

        const newJob = {
            backend_id: uuidv4(),
            title: title.trim(),
            company: company.trim(),
            location: location.trim(),
            description: description.trim(),
            salary: salary || '',
            category: category.trim(),
            contact_email: contact_email || '',
            apply_url: apply_url || '',
            closing_date: closing_date || null,
            company_logo: company_logo || '',
            status: 'pending',
            posted_date: new Date().toISOString(),
            date_posted: new Date().toISOString()
        };

        jobs.push(newJob);
        writeJobs({ jobs });

        res.status(201).json({ success: true, message: 'Job submitted for review', data: newJob });
    } catch (err) {
        res.status(500).json({ success: false, error: 'Failed to submit job' });
    }
});

// POST /api/jobs - simple endpoint to add a job directly (approved)
router.post('/', (req, res) => {
    try {
        const { title, company, location, description, salary, category, contact_email, apply_url, closing_date, company_logo } = req.body;

        if (!title || !company || !location || !description) {
            return res.status(400).json({ success: false, error: 'Missing required fields: title, company, location, description' });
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
            status: 'approved',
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

// DELETE /api/jobs/:id - delete a job
router.delete('/:id', (req, res) => {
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
