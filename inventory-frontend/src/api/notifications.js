import api from './axios';
export const getNotifications  = p => api.get('/api/notifications', { params: p });
export const getUnreadCount    = () => api.get('/api/notifications/unread-count');
export const markRead          = id => api.patch(`/api/notifications/${id}/read`);
export const markAllRead       = () => api.post('/api/notifications/mark-all-read');
export const deleteNotif       = id => api.delete(`/api/notifications/${id}`);
