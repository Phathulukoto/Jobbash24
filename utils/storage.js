const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '../data/jobs.json');

function readJobs() {
    try {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        return JSON.parse(raw);
    } catch (err) {
        return { jobs: [] };
    }
}

function writeJobs(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

module.exports = { readJobs, writeJobs };
