import axios from 'axios';

const api = axios.create({ baseURL: process.env.REACT_APP_API_URL || 'http://127.0.0.1:9000' });
export function errorMessage(error) {
    return error.response?.data?.message || 'Could not reach the API. Check that the backend is running.';
}
export default api;
