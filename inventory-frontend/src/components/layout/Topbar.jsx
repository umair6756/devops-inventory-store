import { useLocation } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { getUnreadCount } from '@/api/notifications';
import useUIStore from '@/store/uiStore';

const TITLES={
  '/dashboard':'Dashboard','/products':'Products','/categories':'Categories','/inventory':'Inventory',
  '/orders':'Orders','/suppliers':'Suppliers','/purchase-orders':'Purchase Orders',
  '/analytics':'Analytics','/notifications':'Notifications','/users':'Users','/settings':'Settings',
};

export default function Topbar(){
  const {pathname}=useLocation();
  const {sidebarOpen}=useUIStore();
  const title=TITLES[pathname]||'Dashboard';
  const {data}=useQuery({queryKey:['unread-count'],queryFn:()=>getUnreadCount().then(r=>r.data.data.count),refetchInterval:30000});

  return (
    <header style={{position:'fixed',top:0,right:0,left:sidebarOpen?'var(--sidebar-w)':'68px',height:'var(--topbar-h)',zIndex:100,background:'var(--surface)',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 24px',transition:'left var(--ease-slow)'}}>
      <h1 style={{fontSize:20,fontWeight:700}}>{title}</h1>
      <a href="/notifications" style={{position:'relative',padding:8,borderRadius:'var(--r)',display:'flex',color:'var(--text2)',transition:'background var(--ease)'}}
        onMouseEnter={e=>e.currentTarget.style.background='var(--surface2)'}
        onMouseLeave={e=>e.currentTarget.style.background='transparent'}
      >
        <Bell size={20}/>
        {data>0&&<span style={{position:'absolute',top:4,right:4,width:16,height:16,background:'var(--danger)',borderRadius:'50%',fontSize:10,fontWeight:700,color:'#fff',display:'flex',alignItems:'center',justifyContent:'center'}}>{data>9?'9+':data}</span>}
      </a>
    </header>
  );
}
