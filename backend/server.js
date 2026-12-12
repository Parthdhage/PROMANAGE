import express from 'express';
import api from './routes/index.js';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import cors from 'cors';

dotenv.config();
const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000' }));
app.use(express.json({ limit: '256kb' }));
app.use(api);

try {
    await mongoose.connect(process.env.MONGODB_PATH || 'mongodb://127.0.0.1:27017/promanage');
    // This is a personal local board. It has no multi-user login or ownership model.
    app.listen(Number(process.env.SERVER_PORT || 9000), '127.0.0.1', () => {
        console.log('PROMANAGE API listening on http://127.0.0.1:' + (process.env.SERVER_PORT || 9000));
    });
} catch (error) {
    console.error('Could not connect to MongoDB:', error.message);
    process.exitCode = 1;
}
