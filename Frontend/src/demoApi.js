import { v4 as uuid } from 'uuid';

const STORAGE_KEY = 'promanage-demo-v1';
const STAGES = ['Requested', 'To do', 'In Progress', 'Done'];
const newId = () => uuid().replaceAll('-', '').slice(0, 24);
const fail = (message, status = 422) => {
    const error = new Error(message);
    error.response = { status, data: { message } };
    throw error;
};

export function createDemoApi(storage = window.localStorage, makeId = newId) {
    const read = () => {
        const raw = storage.getItem(STORAGE_KEY);
        if (raw === null) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed) || parsed.some(p => !p || !Array.isArray(p.task))) {
            fail('Browser data is invalid. Export or clear the demo data before continuing.');
        }
        return parsed;
    };
    const write = projects => {
        try { storage.setItem(STORAGE_KEY, JSON.stringify(projects)); }
        catch { fail('Could not save to this browser. Check available storage.', 507); }
    };
    const details = body => {
        const title = typeof body?.title === 'string' ? body.title.trim() : '';
        const description = typeof body?.description === 'string' ? body.description.trim() : '';
        if (title.length < 3 || title.length > 30) fail('Title must have 3–30 characters');
        if (!description || description.length > 2000) fail('Description must have 1–2000 characters');
        return { title, description };
    };
    const result = data => ({ data });
    const request = async (method, path, body) => {
        const parts = path.split('/').filter(Boolean);
        const projects = read();
        if (parts.length === 1 && parts[0] === 'projects' && method === 'get') {
            return result(projects.map(({ task, ...p }) => p));
        }
        if (parts[0] !== 'project') fail('Unknown demo route', 404);
        if (parts.length === 1 && method === 'post') {
            const value = details(body);
            if (projects.length >= 50) fail('Demo permits at most 50 projects');
            if (projects.some(p => p.title === value.title)) fail('Project title already exists', 409);
            const project = { ...value, _id: makeId(), task: [] };
            projects.push(project); write(projects);
            return result({ data: project });
        }
        const project = projects.find(p => p._id === parts[1]);
        if (!project) fail('Project not found', 404);
        if (parts.length === 2) {
            if (method === 'get') return result([project]);
            if (method === 'put') {
                const value = details(body);
                if (projects.some(p => p !== project && p.title === value.title)) fail('Project title already exists', 409);
                Object.assign(project, value); write(projects); return result({ data: project });
            }
            if (method === 'delete') {
                write(projects.filter(p => p !== project)); return result({ deletedCount: 1 });
            }
        }
        if (parts.length === 3 && parts[2] === 'task' && method === 'post') {
            const value = details(body);
            if (project.task.length >= 200) fail('Demo permits at most 200 tasks per project');
            const index = Math.max(0, ...project.task.map(t => t.index || 0)) + 1;
            const now = new Date().toISOString();
            project.task.push({ ...value, _id: makeId(), stage:'Requested', order:project.task.length,index,created_at:now,updated_at:now });
            write(projects); return result({ message:'Task created' });
        }
        if (parts.length === 4 && parts[2] === 'task') {
            const task = project.task.find(t => t._id === parts[3]);
            if (!task) fail('Task not found', 404);
            if (method === 'get') return result([{ task: [task] }]);
            if (method === 'put') {
                Object.assign(task, details(body), { updated_at: new Date().toISOString() });
                write(projects); return result({ message:'Task updated' });
            }
            if (method === 'delete') {
                project.task = project.task.filter(t => t !== task); write(projects); return result({ message:'Task deleted' });
            }
        }
        if (parts.length === 3 && parts[2] === 'todo' && method === 'put') {
            const columns = body && typeof body === 'object' ? Object.values(body) : [];
            if (columns.length !== 4) fail('Board must contain four columns');
            const seen = new Set(), stages = new Set(), updates = [];
            for (const c of columns) {
                if (!c || !STAGES.includes(c.name) || stages.has(c.name) || !Array.isArray(c.items)) fail('Invalid board column');
                stages.add(c.name);
                c.items.forEach((item, order) => {
                    const task = project.task.find(t => t._id === item?._id);
                    if (!task || seen.has(task._id)) fail('Board contains an unknown or duplicate task');
                    seen.add(task._id); updates.push({ task, stage:c.name, order });
                });
            }
            if (seen.size !== project.task.length) fail('Board must contain every task once');
            updates.forEach(({task, stage, order}) => Object.assign(task, {stage, order}));
            write(projects); return result(updates.map(({task, stage,order}) => ({name:task._id, stage, order})));
        }
        fail('Unknown demo route', 404);
    };
    return {
        get: path => request('get', path),
        post: (path, body) => request('post', path, body),
        put: (path, body) => request('put', path, body),
        delete: path => request('delete', path),
    };
}
