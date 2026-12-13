'use strict';

// يتأكد أن jobs.json و articles.json صالحين، لأن السيرفر كيخبي بصمت أي عنصر ناقص
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const seo = require('../seo');

const ROOT = path.join(__dirname, '..');

function readJson(name) {
  const text = fs.readFileSync(path.join(ROOT, name), 'utf8');
  return JSON.parse(text);
}

function duplicates(values) {
  return values.filter((v, i) => values.indexOf(v) !== i);
}

test('jobs.json parses as a non-empty array', () => {
  const jobs = readJson('jobs.json');
  assert.ok(Array.isArray(jobs), 'jobs.json must be an array');
  assert.ok(jobs.length > 0, 'jobs.json is empty');
});

test('every job has an id and a title, and ids are unique', () => {
  const jobs = readJson('jobs.json');
  jobs.forEach((j, i) => {
    assert.ok(j && typeof j === 'object', `job #${i} is not an object`);
    assert.ok(typeof j.id === 'string' && j.id.trim(), `job #${i} has no id`);
    assert.ok(typeof j.title === 'string' && j.title.trim(), `job ${j.id} has no title`);
  });
  assert.deepEqual(duplicates(jobs.map((j) => j.id)), [], 'duplicate job ids');
});

test('job dates are well formed when present', () => {
  const jobs = readJson('jobs.json');
  jobs.forEach((j) => {
    if (j.deadline !== undefined) {
      assert.match(j.deadline, /^\d{4}-\d{2}-\d{2}$/, `job ${j.id} deadline`);
      assert.ok(!isNaN(Date.parse(j.deadline)), `job ${j.id} deadline is not a real date`);
    }
    if (j.deadlineTime !== undefined) {
      assert.match(j.deadlineTime, /^([01]\d|2[0-3]):[0-5]\d$/, `job ${j.id} deadlineTime`);
    }
    if (j.updatedAt) {
      assert.ok(!isNaN(new Date(j.updatedAt).getTime()), `job ${j.id} updatedAt is not a date`);
    }
  });
});

test('seo.loadJobs keeps every job from jobs.json', () => {
  assert.equal(seo.loadJobs().length, readJson('jobs.json').length);
});

test('articles.json parses as an array of complete articles', () => {
  const articles = readJson('articles.json');
  assert.ok(Array.isArray(articles), 'articles.json must be an array');
  articles.forEach((a, i) => {
    assert.ok(a && typeof a === 'object', `article #${i} is not an object`);
    assert.ok(typeof a.slug === 'string' && a.slug.trim(), `article #${i} has no slug`);
    assert.match(a.slug, /^[A-Za-z0-9_-]+$/, `article ${a.slug} slug has unsafe characters`);
    assert.ok(typeof a.title === 'string' && a.title.trim(), `article ${a.slug} has no title`);
    assert.ok(typeof a.body === 'string' && a.body.trim(), `article ${a.slug} has no body`);
    if (a.date) assert.match(a.date, /^\d{4}-\d{2}-\d{2}$/, `article ${a.slug} date`);
  });
  assert.deepEqual(duplicates(articles.map((a) => a.slug)), [], 'duplicate article slugs');
});

test('seo.loadArticles keeps every article from articles.json', () => {
  assert.equal(seo.loadArticles().length, readJson('articles.json').length);
});
