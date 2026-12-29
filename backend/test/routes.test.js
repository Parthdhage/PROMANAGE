import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createRouter } from '../routes/index.js';

const projectId = 'a'.repeat(24);
const taskId = 'b'.repeat(24);
async function request(model, path, body) {
    const app = express();
    app.use(express.json());
    app.use(createRouter(model));
    const server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    try {
        return await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
            method: body ? 'PUT' : 'GET', headers: { 'Content-Type': 'application/json' },
            body: body ? JSON.stringify(body) : undefined,
        }).then(async res => ({ status: res.status, body: await res.json() }));
    } finally { await new Promise(resolve => server.close(resolve)); }
}
test('invalid ID is rejected before touching the database', async () => {
    assert.equal((await request({}, '/project/not-an-id')).status, 400);
});
test('a missing project returns 404', async () => {
    assert.equal((await request({ findById: async () => null }, `/project/${projectId}`)).status, 404);
});
test('reorder waits for the database save and moves every task', async () => {
    let saved = false;
    const task = { _id: taskId, stage: 'Requested', order: 5 };
    const tasks = [task]; tasks.id = id => id === taskId ? task : null;
    const project = { task: tasks, save: async () => { await new Promise(resolve => setTimeout(resolve, 20)); saved = true; } };
    const res = await request({ findById: async () => project }, `/project/${projectId}/todo`, { done: { name: 'Done', items: [{ _id: taskId }] } });
    assert.equal(res.status, 200); assert.equal(saved, true); assert.equal(task.stage, 'Done'); assert.equal(task.order, 0);
});
test('a failed save returns an error rather than success', async () => {
    const tasks = []; tasks.id = () => null;
    const project = { task: tasks, save: async () => { throw new Error('Database unavailable'); } };
    assert.equal((await request({ findById: async () => project }, `/project/${projectId}/todo`, { done: { name: 'Done', items: [] } })).status, 500);
});

test('duplicate column names are rejected', async () => {
    const tasks = []; tasks.id = () => null;
    const project = { task: tasks, save: async () => assert.fail('must not save') };
    const res = await request({ findById: async () => project }, '/project/'+projectId+'/todo', {
        a: { name:'Done', items:[] }, b: { name:'Done', items:[] }
    });
    assert.equal(res.status, 422);
});
test('optimistic concurrency version conflict returns HTTP 409', async () => {
    const tasks = []; tasks.id = () => null;
    const project = { task: tasks, save: async () => { throw Object.assign(new Error('stale version'), {name:'VersionError'}); } };
    const res = await request({ findById: async () => project }, '/project/'+projectId+'/todo', {a:{name:'Done',items:[]}});
    assert.equal(res.status, 409);
});
