const express = require('express');
const cors = require('cors');
const path = require('path');

const jobsRouter = require('./routes/jobs');
const adminRouter = require('./routes/admin');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/api/admin', adminRouter);
app.use('/api/jobs', jobsRouter);

app.use(express.static(path.join(__dirname)));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log('');
    console.log('  JobFlow SA Backend is running!');
    console.log('  --------------------------------');
    console.log(`  Server:    http://localhost:${PORT}`);
    console.log(`  API Base:  http://localhost:${PORT}/api`);
    console.log('');
    console.log('  Admin credentials:');
    console.log('    Username: admin');
    console.log('    Password: admin123');
    console.log('');
});
