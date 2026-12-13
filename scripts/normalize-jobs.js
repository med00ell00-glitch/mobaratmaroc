'use strict';

// كيعاود يكتب jobs.json بالشكل الموحد (public/job-format.js).
// الاستعمال: npm run normalize-jobs  (أو node scripts/normalize-jobs.js path/to/jobs.json)

const fs = require('fs');
const path = require('path');
const { normalizeJobs } = require('../public/job-format');

const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'jobs.json'));
const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
const list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.jobs) ? raw.jobs : null);
if (!list) {
  console.error('jobs.json ما فيهش لائحة مباريات.');
  process.exit(1);
}
const out = JSON.stringify(normalizeJobs(list), null, 2) + '\n';
fs.writeFileSync(file, out);
console.log('Normalized ' + list.length + ' jobs in ' + file);
