import api from './axios';
export const login          = d => api.post('/api/auth/login', d);
export const logout         = d => api.post('/api/auth/logout', d);
export const refreshToken   = d => api.post('/api/auth/refresh', d);
export const getMe          = ()  => api.get('/api/auth/me');
export const updateMe       = d => api.put('/api/auth/me', d);
export const changePassword = d => api.post('/api/auth/me/change-password', d);
