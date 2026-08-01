import api from './axios';
export const getOrders     = p => api.get('/api/orders', { params: p });
export const getOrder      = id => api.get(`/api/orders/${id}`);
export const createOrder   = d => api.post('/api/orders', d);
export const updateStatus  = (id,d) => api.patch(`/api/orders/${id}/status`, d);
export const updatePayment = (id,d) => api.patch(`/api/orders/${id}/payment`, d);
export const deleteOrder   = id => api.delete(`/api/orders/${id}`);
