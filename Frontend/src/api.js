import axios from 'axios';
import { createDemoApi } from './demoApi';

export const isDemoMode = process.env.REACT_APP_DEMO_MODE === 'true';

const api = isDemoMode ? createDemoApi() : axios.create({ baseURL: process.env.REACT_APP_API_URL || 'http://127.0.0.1:9000' });
export function errorMessage(error) {
    return error.response?.data?.message || 'Could not reach the API. Check that the backend is running.';
}
export default api;
