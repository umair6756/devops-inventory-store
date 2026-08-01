import axios from 'axios';
const BASE = import.meta.env.VITE_API_BASE_URL ?? '';
const api = axios.create({ baseURL: BASE, timeout: 30000, headers: { 'Content-Type': 'application/json' } });
api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('accessToken');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});
let refreshing = false, queue = [];
const drain = (err, tok) => { queue.forEach(p => err ? p.reject(err) : p.resolve(tok)); queue = []; };
api.interceptors.response.use(r => r, async err => {
  const orig = err.config;
  if (err.response?.status === 401 && !orig._retry) {
    if (refreshing) return new Promise((res,rej) => queue.push({resolve:res,reject:rej})).then(t => { orig.headers.Authorization=`Bearer ${t}`; return api(orig); });
    orig._retry = true; refreshing = true;
    const rt = localStorage.getItem('refreshToken');
    if (!rt) { localStorage.clear(); window.location.href='/login'; return Promise.reject(err); }
    try {
      const { data } = await axios.post(`${BASE}/api/auth/refresh`, { refreshToken: rt });
      const { accessToken, refreshToken: nr } = data.data;
      localStorage.setItem('accessToken', accessToken); localStorage.setItem('refreshToken', nr);
      api.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
      drain(null, accessToken); orig.headers.Authorization = `Bearer ${accessToken}`;
      return api(orig);
    } catch(e) { drain(e,null); localStorage.clear(); window.location.href='/login'; return Promise.reject(e); }
    finally { refreshing = false; }
  }
  return Promise.reject(err);
});
export default api;
