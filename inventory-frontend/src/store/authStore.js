import { create } from 'zustand';
import { persist } from 'zustand/middleware';
const useAuthStore = create(persist((set,get) => ({
  user:null, accessToken:null, refreshToken:null, isAuthenticated:false,
  setAuth:({user,accessToken,refreshToken}) => {
    localStorage.setItem('accessToken',accessToken);
    localStorage.setItem('refreshToken',refreshToken);
    set({user,accessToken,refreshToken,isAuthenticated:true});
  },
  setUser: user => set({user}),
  clearAuth:() => {
    localStorage.removeItem('accessToken'); localStorage.removeItem('refreshToken');
    set({user:null,accessToken:null,refreshToken:null,isAuthenticated:false});
  },
  isAdmin:  () => get().user?.role==='admin',
  isManager:() => ['admin','manager'].includes(get().user?.role),
}), {name:'auth', partialize:s=>({user:s.user,accessToken:s.accessToken,refreshToken:s.refreshToken,isAuthenticated:s.isAuthenticated})}));
export default useAuthStore;
