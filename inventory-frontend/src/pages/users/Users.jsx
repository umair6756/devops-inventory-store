import { useState } from 'react';
import { useQuery,useMutation,useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus,Edit2,Trash2,Users as UsersIcon,Key } from 'lucide-react';
import { getUsers,deleteUser,resetPassword } from '@/api/users';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import SearchBar from '@/components/common/SearchBar';
import Pagination from '@/components/common/Pagination';
import ConfirmModal from '@/components/common/ConfirmModal';
import Badge from '@/components/common/Badge';
import EmptyState from '@/components/common/EmptyState';
import Spinner from '@/components/common/Spinner';
import { fDate,initials } from '@/utils/format';
import { apiErr,ROLES } from '@/utils/helpers';
import useAuthStore from '@/store/authStore';
import UserModal from './UserModal';

export default function Users(){
  const qc=useQueryClient();
  const {user:me}=useAuthStore();
  const [page,setPage]=useState(1);
  const [search,setSearch]=useState('');
  const [role,setRole]=useState('');
  const [modal,setModal]=useState(false);
  const [sel,setSel]=useState(null);
  const [delId,setDelId]=useState(null);
  const [resetModal,setResetModal]=useState(null);
  const [newPw,setNewPw]=useState('');

  const {data,isLoading}=useQuery({queryKey:['users',page,search,role],queryFn:()=>getUsers({page,limit:10,search,role}).then(r=>r.data),placeholderData:p=>p});
  const users=data?.data||[]; const pagination=data?.pagination;

  const delM=useMutation({mutationFn:deleteUser,onSuccess:()=>{toast.success('Deleted');qc.invalidateQueries({queryKey:['users']});setDelId(null);},onError:e=>toast.error(apiErr(e))});
  const resetM=useMutation({mutationFn:({id,pw})=>resetPassword(id,{newPassword:pw}),onSuccess:()=>{toast.success('Password reset');setResetModal(null);setNewPw('');},onError:e=>toast.error(apiErr(e))});

  return (
    <div style={{display:'flex',flexDirection:'column',gap:20}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12}}>
        <div><h2 style={{fontWeight:700,fontSize:20}}>Users</h2><p style={{fontSize:13,color:'var(--text3)'}}>{pagination?.total||0} users</p></div>
        <button className="btn btn-primary" onClick={()=>{setSel(null);setModal(true);}}><Plus size={16}/>Add User</button>
      </div>
      <div className="card card-sm" style={{display:'flex',gap:12,flexWrap:'wrap'}}>
        <SearchBar value={search} onChange={v=>{setSearch(v);setPage(1);}} placeholder="Search users…" style={{flex:'1 1 220px'}}/>
        <select className="sel" style={{width:140}} value={role} onChange={e=>{setRole(e.target.value);setPage(1);}}><option value="">All Roles</option>{ROLES.map(r=><option key={r} value={r} style={{textTransform:'capitalize'}}>{r}</option>)}</select>
      </div>
      <div className="card" style={{padding:0,overflow:'hidden'}}>
        {isLoading?<div style={{display:'flex',justifyContent:'center',padding:60}}><Spinner size={32}/></div>
          :!users.length?<EmptyState icon={UsersIcon} title="No users found"/>
          :(
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>User</th><th>Role</th><th>Phone</th><th>Status</th><th>Last Login</th><th>Actions</th></tr></thead>
                <tbody>
                  {users.map(u=>(
                    <tr key={u.id}>
                      <td>
                        <div style={{display:'flex',alignItems:'center',gap:10}}>
                          <div style={{width:34,height:34,borderRadius:'50%',background:'var(--primary)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:700,color:'#fff',flexShrink:0}}>{initials(u.name)}</div>
                          <div><p style={{fontWeight:600,fontSize:14}}>{u.name}</p><p style={{fontSize:12,color:'var(--text3)'}}>{u.email}</p></div>
                        </div>
                      </td>
                      <td><span className="badge b-primary" style={{textTransform:'capitalize'}}>{u.role}</span></td>
                      <td style={{fontSize:13,color:'var(--text2)'}}>{u.phone||'—'}</td>
                      <td><Badge status={u.status}/></td>
                      <td style={{fontSize:12,color:'var(--text3)'}}>{u.last_login?fDate(u.last_login):'Never'}</td>
                      <td>
                        <div style={{display:'flex',gap:4}}>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>{setSel(u);setModal(true);}}><Edit2 size={15}/></button>
                          <button className="btn btn-ghost btn-icon btn-sm" title="Reset password" onClick={()=>setResetModal(u)}><Key size={15}/></button>
                          {u.id!==me?.id&&<button className="btn btn-ghost btn-icon btn-sm" style={{color:'var(--danger)'}} onClick={()=>setDelId(u.id)}><Trash2 size={15}/></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        <Pagination pagination={pagination} onPageChange={setPage}/>
      </div>
      {modal&&<UserModal open onClose={()=>setModal(false)} user={sel} onSaved={()=>{setModal(false);qc.invalidateQueries({queryKey:['users']});}}/>}
      {resetModal&&(
        <Modal open onClose={()=>setResetModal(null)} title={`Reset Password — ${resetModal.name}`}
          footer={<><Button variant="secondary" onClick={()=>setResetModal(null)}>Cancel</Button><Button variant="primary" loading={resetM.isPending} onClick={()=>resetM.mutate({id:resetModal.id,pw:newPw})}>Reset</Button></>}
        >
          <div className="fg"><label className="lbl">New Password (min 8 characters)</label><input type="password" className="inp" value={newPw} onChange={e=>setNewPw(e.target.value)} placeholder="New password…" minLength={8}/></div>
        </Modal>
      )}
      <ConfirmModal open={!!delId} onClose={()=>setDelId(null)} title="Delete User" loading={delM.isPending} message="Delete this user? They will lose access immediately." onConfirm={()=>delM.mutate(delId)}/>
    </div>
  );
}
