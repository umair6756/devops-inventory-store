import api from './axios';
export const getUsers      = p => api.get('/api/users', { params: p });
export const getUser       = id => api.get(`/api/users/${id}`);
export const createUser    = d => api.post('/api/users', d);
export const updateUser    = (id,d) => api.put(`/api/users/${id}`, d);
export const deleteUser    = id => api.delete(`/api/users/${id}`);
export const resetPassword = (id,d) => api.post(`/api/users/${id}/reset-password`, d);
