import api from './axios';
export const getDashboard      = () => api.get('/api/analytics/dashboard');
export const getSalesReport    = p => api.get('/api/analytics/sales', { params: p });
export const getInventoryReport= () => api.get('/api/analytics/inventory');
export const getSupplierReport = () => api.get('/api/analytics/suppliers');
export const getActivityLog    = p => api.get('/api/analytics/activity', { params: p });
