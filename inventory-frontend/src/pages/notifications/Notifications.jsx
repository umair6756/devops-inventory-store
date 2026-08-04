import { useState } from 'react';
import { useQuery,useMutation,useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Bell,Trash2,CheckCheck,Check } from 'lucide-react';
import { getNotifications,markRead,markAllRead,deleteNotif } from '@/api/notifications';
import Pagination from '@/components/common/Pagination';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';
import { fAgo } from '@/utils/format';

const TYPE_COLORS={info:'var(--info)',warning:'var(--warning)',error:'var(--danger)',success:'var(--success)',alert:'var(--warning)'};

export default function Notifications(){
  const qc=useQueryClient();
  const [page,setPage]=useState(1);
  const [isRead,setIsRead]=useState('');
  const {data,isLoading}=useQuery({queryKey:['notifications',page,isRead],queryFn:()=>getNotifications({page,limit:15,is_read:isRead}).then(r=>r.data),placeholderData:p=>p,refetchInterval:30000});
  const notifs=data?.data||[]; const pagination=data?.pagination;

  const readM=useMutation({mutationFn:markRead,onSuccess:()=>{qc.invalidateQueries({queryKey:['notifications']});qc.invalidateQueries({queryKey:['unread-count']});}});
  const allReadM=useMutation({mutationFn:markAllRead,onSuccess:()=>{toast.success('All marked read');qc.invalidateQueries({queryKey:['notifications']});qc.invalidateQueries({queryKey:['unread-count']});}});
  const delM=useMutation({mutationFn:deleteNotif,onSuccess:()=>{qc.invalidateQueries({queryKey:['notifications']});qc.invalidateQueries({queryKey:['unread-count']});}});

  return (
    <div style={{display:'flex',flexDirection:'column',gap:20}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12}}>
        <div><h2 style={{fontWeight:700,fontSize:20}}>Notifications</h2><p style={{fontSize:13,color:'var(--text3)'}}>{pagination?.total||0} notifications</p></div>
        <button className="btn btn-secondary btn-sm" onClick={()=>allReadM.mutate()} disabled={allReadM.isPending}><CheckCheck size={14}/>Mark All Read</button>
      </div>
      <div className="card card-sm" style={{display:'flex',gap:8}}>
        {[['','All'],['0','Unread'],['1','Read']].map(([val,label])=>(<button key={val} className={`btn btn-sm ${isRead===val?'btn-primary':'btn-ghost'}`} onClick={()=>{setIsRead(val);setPage(1);}}>{label}</button>))}
      </div>
      <div className="card" style={{padding:0,overflow:'hidden'}}>
        {isLoading?<div style={{display:'flex',justifyContent:'center',padding:60}}><Spinner size={32}/></div>
          :!notifs.length?<EmptyState icon={Bell} title="No notifications" message="You're all caught up!"/>
          :(
            <div>
              {notifs.map(n=>(
                <div key={n.id} style={{display:'flex',gap:14,padding:'13px 20px',borderBottom:'1px solid var(--border)',background:n.is_read?'transparent':'rgba(99,102,241,.05)'}}>
                  <div style={{width:8,height:8,borderRadius:'50%',background:n.is_read?'transparent':TYPE_COLORS[n.type]||'var(--primary)',flexShrink:0,marginTop:6}}/>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
                      <p style={{fontWeight:n.is_read?500:700,fontSize:14}}>{n.title}</p>
                      <span style={{fontSize:12,color:'var(--text3)',flexShrink:0}}>{fAgo(n.created_at)}</span>
                    </div>
                    <p style={{fontSize:13,color:'var(--text2)',marginTop:2,lineHeight:1.5}}>{n.message}</p>
                    <div style={{display:'flex',gap:6,marginTop:8}}>
                      <span style={{fontSize:11,background:'var(--surface2)',padding:'2px 8px',borderRadius:'var(--r-full)',color:'var(--text3)',textTransform:'uppercase',fontWeight:600}}>{n.category}</span>
                      <span style={{fontSize:11,padding:'2px 8px',borderRadius:'var(--r-full)',background:`${TYPE_COLORS[n.type]}18`,color:TYPE_COLORS[n.type],textTransform:'uppercase',fontWeight:600}}>{n.type}</span>
                    </div>
                  </div>
                  <div style={{display:'flex',gap:4,flexShrink:0}}>
                    {!n.is_read&&<button className="btn btn-ghost btn-icon btn-sm" onClick={()=>readM.mutate(n.id)}><Check size={14}/></button>}
                    <button className="btn btn-ghost btn-icon btn-sm" style={{color:'var(--danger)'}} onClick={()=>delM.mutate(n.id)}><Trash2 size={14}/></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        <Pagination pagination={pagination} onPageChange={setPage}/>
      </div>
    </div>
  );
}
