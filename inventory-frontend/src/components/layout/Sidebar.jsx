import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,Package,Tags,Warehouse,ShoppingCart,Truck,
  BarChart2,Bell,Users,Settings,LogOut,ArrowLeftRight,ChevronLeft,ChevronRight
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import useUIStore from '@/store/uiStore';
import { logout } from '@/api/auth';
import { initials } from '@/utils/format';
import toast from 'react-hot-toast';

const NAV=[
  {label:'Dashboard',to:'/dashboard',icon:LayoutDashboard},
  {label:'Products',to:'/products',icon:Package},
  {label:'Categories',to:'/categories',icon:Tags},
  {label:'Inventory',to:'/inventory',icon:Warehouse},
  {label:'Orders',to:'/orders',icon:ShoppingCart},
  {label:'Suppliers',to:'/suppliers',icon:Truck},
  {label:'Purchase Orders',to:'/purchase-orders',icon:ArrowLeftRight},
  {label:'Analytics',to:'/analytics',icon:BarChart2},
  {label:'Notifications',to:'/notifications',icon:Bell},
  {label:'Users',to:'/users',icon:Users,roles:['admin','manager']},
  {label:'Settings',to:'/settings',icon:Settings},
];

export default function Sidebar(){
  const {user,clearAuth,isManager}=useAuthStore();
  const {sidebarOpen,toggleSidebar}=useUIStore();
  const nav=useNavigate();

  const doLogout=async()=>{
    try{ await logout({refreshToken:localStorage.getItem('refreshToken')}); }catch{}
    clearAuth(); nav('/login'); toast.success('Logged out');
  };

  const canSee=item=>!item.roles||item.roles.some(r=>r===user?.role||(r==='manager'&&isManager()));

  const W=sidebarOpen?'var(--sidebar-w)':'68px';
  return (
    <aside style={{position:'fixed',top:0,left:0,bottom:0,zIndex:200,width:W,background:'var(--surface)',borderRight:'1px solid var(--border)',display:'flex',flexDirection:'column',transition:'width var(--ease-slow)',overflow:'hidden'}}>
      {/* Logo */}
      <div style={{height:'var(--topbar-h)',display:'flex',alignItems:'center',gap:12,padding:sidebarOpen?'0 20px':'0 17px',borderBottom:'1px solid var(--border)',flexShrink:0}}>
        <div style={{width:34,height:34,borderRadius:'var(--r)',background:'var(--primary)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
          <Package size={18} color="#fff"/>
        </div>
        {sidebarOpen&&<span style={{fontWeight:800,fontSize:17,whiteSpace:'nowrap',letterSpacing:'-.3px'}}>InventoryMS</span>}
      </div>
      {/* Toggle */}
      <button onClick={toggleSidebar} style={{position:'absolute',top:20,right:-12,width:24,height:24,borderRadius:'50%',background:'var(--surface3)',border:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--text2)',zIndex:10,cursor:'pointer'}}>
        {sidebarOpen?<ChevronLeft size={13}/>:<ChevronRight size={13}/>}
      </button>
      {/* Nav */}
      <nav style={{flex:1,overflowY:'auto',overflowX:'hidden',padding:'10px 0'}}>
        {NAV.filter(canSee).map(({label,to,icon:Icon})=>(
          <NavLink key={to} to={to} style={({isActive})=>({
            display:'flex',alignItems:'center',gap:11,padding:sidebarOpen?'10px 20px':'10px 17px',margin:'1px 8px',borderRadius:'var(--r)',
            color:isActive?'var(--primary-l)':'var(--text2)',background:isActive?'var(--primary-m)':'transparent',
            fontWeight:isActive?600:400,fontSize:14,textDecoration:'none',transition:'all var(--ease)',whiteSpace:'nowrap',overflow:'hidden',
          })}>
            <Icon size={18} style={{flexShrink:0}}/>{sidebarOpen&&<span>{label}</span>}
          </NavLink>
        ))}
      </nav>
      {/* User */}
      <div style={{borderTop:'1px solid var(--border)',padding:sidebarOpen?'12px 14px':'12px 10px',display:'flex',alignItems:'center',gap:10,flexShrink:0}}>
        <div style={{width:34,height:34,borderRadius:'50%',background:'var(--primary)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:700,color:'#fff',flexShrink:0}}>
          {initials(user?.name)}
        </div>
        {sidebarOpen&&<>
          <div style={{flex:1,minWidth:0}}>
            <p style={{fontSize:13,fontWeight:600,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{user?.name}</p>
            <p style={{fontSize:11,color:'var(--text3)',textTransform:'capitalize'}}>{user?.role}</p>
          </div>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={doLogout} title="Logout"><LogOut size={16}/></button>
        </>}
      </div>
    </aside>
  );
}
