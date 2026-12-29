import express from 'express';
import Joi from 'joi';
import Project from '../models/index.js';

const details = Joi.object({
    title: Joi.string().trim().min(3).max(30).required(),
    description: Joi.string().trim().min(1).max(2000).required(),
});
const board = Joi.object().pattern(Joi.string(), Joi.object({
    name: Joi.string().valid('Requested', 'To do', 'In Progress', 'Done').required(),
    items: Joi.array().max(500).items(Joi.object({
        _id: Joi.string().hex().length(24).lowercase().required(),
    }).unknown(true)).required(),
})).min(1).max(4);

// Keep the same response shapes used by the React application.
export function createRouter(Model = Project) {
    const api = express.Router();
    const route = handler => (req, res, next) => Promise.resolve(handler(req, res)).catch(next);
    const validate = (schema, value) => {
        const result = schema.validate(value);
        if (result.error) throw Object.assign(new Error(result.error.details[0].message), { status: 422 });
        return result.value;
    };
    api.param('id', (req, res, next, id) => {
        if (!/^[a-fA-F0-9]{24}$/.test(id)) return res.status(400).json({ message: 'Invalid project ID' });
        next();
    });
    api.param('taskId', (req, res, next, id) => {
        if (!/^[a-fA-F0-9]{24}$/.test(id)) return res.status(400).json({ message: 'Invalid task ID' });
        next();
    });
    const findProject = async id => {
        const project = await Model.findById(id);
        if (!project) throw Object.assign(new Error('Project not found'), { status: 404 });
        return project;
    };
    const findTask = (project, id) => {
        const task = project.task.id(id);
        if (!task) throw Object.assign(new Error('Task not found'), { status: 404 });
        return task;
    };
    api.get('/projects', route(async (req, res) => {
        res.json(await Model.find({}, { task: 0, __v: 0, updatedAt: 0 }));
    }));
    api.get('/project/:id', route(async (req, res) => res.json([await findProject(req.params.id)])));
    api.post('/project', route(async (req, res) => {
        const project = await Model.create(validate(details, req.body));
        res.status(201).json({ data: project });
    }));
    api.put('/project/:id', route(async (req, res) => {
        const value = validate(details, req.body);
        const project = await findProject(req.params.id);
        Object.assign(project, value);
        await project.save();
        res.json({ data: project });
    }));
    api.delete('/project/:id', route(async (req, res) => {
        await findProject(req.params.id);
        res.json(await Model.deleteOne({ _id: req.params.id }));
    }));
    api.post('/project/:id/task', route(async (req, res) => {
        const value = validate(details, req.body);
        const project = await findProject(req.params.id);
        const index = Math.max(0, ...project.task.map(task => task.index || 0)) + 1;
        project.task.push({ ...value, stage: 'Requested', order: project.task.length, index });
        await project.save();
        res.status(201).json({ message: 'Task created' });
    }));
    api.get('/project/:id/task/:taskId', route(async (req, res) => {
        const project = await findProject(req.params.id);
        res.json([{ task: [findTask(project, req.params.taskId)] }]);
    }));
    api.put('/project/:id/task/:taskId', route(async (req, res) => {
        const value = validate(details, req.body);
        const project = await findProject(req.params.id);
        Object.assign(findTask(project, req.params.taskId), value, { updated_at: new Date() });
        await project.save();
        res.json({ message: 'Task updated' });
    }));
    api.delete('/project/:id/task/:taskId', route(async (req, res) => {
        const project = await findProject(req.params.id);
        findTask(project, req.params.taskId);
        project.task.pull(req.params.taskId);
        await project.save();
        res.json({ message: 'Task deleted' });
    }));
    api.put('/project/:id/todo', route(async (req, res) => {
        const columns = validate(board, req.body);
        const project = await findProject(req.params.id);
        const seen = new Set();
        const updates = [];
        const stages = new Set();
        for (const column of Object.values(columns)) {
            if (stages.has(column.name)) throw Object.assign(new Error('Duplicate board column'), { status: 422 });
            stages.add(column.name);
            for (const [order, item] of column.items.entries()) {
                if (seen.has(item._id)) throw Object.assign(new Error('Duplicate task in board'), { status: 422 });
                seen.add(item._id);
                const task = findTask(project, item._id);
                updates.push({ task, stage: column.name, order });
            }
        }
        if (seen.size !== project.task.length) {
            throw Object.assign(new Error('Board must contain every task once'), { status: 422 });
        }
        for (const { task, stage, order } of updates) Object.assign(task, { stage, order });
        // One awaited document save makes the board update succeed or fail together.
        await project.save();
        res.json(updates.map(({ task, stage, order }) => ({ name: task._id, stage, order })));
    }));
    api.use((error, req, res, next) => {
        const status = error.code === 11000 || error.name === 'VersionError' ? 409 : error.status || 500;
        const message = error.name === 'VersionError' ? 'Project changed during update; refresh and retry' : error.code === 11000 ? 'Project title already exists' : status === 500 ? 'Could not save or load data' : error.message;
        if (status === 500) console.error(error.message);
        res.status(status).json({ message });
    });
    return api;
}

export default createRouter();
