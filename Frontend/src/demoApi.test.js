import { createDemoApi } from './demoApi';

let sequence = 0;
beforeEach(() => { localStorage.clear(); sequence = 0; });
const api = () => createDemoApi(localStorage, () => String(++sequence).padStart(24, '0'));
const details = { title: 'Build portfolio', description: 'Ship the demo' };

test('creates, updates, and reloads projects and tasks without a server', async () => {
    const first = api();
    const { data: { data: p } } = await first.post('/project/', details);
    await first.post('/project/' + p._id + '/task', { title:'Add tests',description:'Verify changes' });
    const second = api();
    expect((await second.get('/projects/')).data).toHaveLength(1);
    let { data: [stored] } = await second.get('/project/' + p._id);
    const task = stored.task[0];
    await second.put('/project/' + p._id + '/todo', {
        a:{name:'Requested',items:[]}, b:{name:'To do',items:[]},
        c:{name:'In Progress',items:[]}, d:{name:'Done',items:[task]},
    });
    stored = (await first.get('/project/' + p._id)).data[0];
    expect(stored.task[0].stage).toBe('Done');
    await second.put('/project/' + p._id + '/task/' + task._id,{title:'Add more tests',description:'Update'});
    expect((await first.get('/project/' + p._id + '/task/' + task._id)).data[0].task[0].title).toBe('Add more tests');
    await second.delete('/project/' + p._id + '/task/' + task._id);
    expect((await first.get('/project/' + p._id)).data[0].task).toHaveLength(0);
    await second.delete('/project/' + p._id);
    expect((await first.get('/projects')).data).toEqual([]);
});

test('rejects invalid details, duplicates and unknown projects', async () => {
    const local = api();
    await expect(local.post('/project', {title:'x',description:'y'})).rejects.toThrow();
    await local.post('/project', details);
    await expect(local.post('/project', details)).rejects.toThrow('Project title already exists');
    await expect(local.get('/project/not-found')).rejects.toThrow('Project not found');
});
