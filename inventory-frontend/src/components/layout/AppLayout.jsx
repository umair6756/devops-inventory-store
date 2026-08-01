import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import useUIStore from '@/store/uiStore';
export default function AppLayout(){
  const {sidebarOpen}=useUIStore();
  return (
    <div style={{display:'flex',minHeight:'100vh'}}>
      <Sidebar/>
      <div style={{flex:1,marginLeft:sidebarOpen?'var(--sidebar-w)':'68px',transition:'margin-left var(--ease-slow)',display:'flex',flexDirection:'column',minWidth:0}}>
        <Topbar/>
        <main style={{flex:1,padding:'calc(var(--topbar-h) + 24px) 24px 32px'}}>
          <Outlet/>
        </main>
      </div>
    </div>
  );
}
