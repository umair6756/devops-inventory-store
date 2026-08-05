import { useEffect,useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import { createUser,updateUser } from '@/api/users';
import { apiErr,ROLES } from '@/utils/helpers';

export default function UserModal({open,onClose,user,onSaved}){
  const [loading,setLoading]=useState(false);
  const {register,handleSubmit,reset,formState:{errors}}=useForm();
  useEffect(()=>{reset(user||{role:'staff',status:'active'});},[user]);
  const onSubmit=async d=>{
    setLoading(true);
    try{
      if(user) await updateUser(user.id,d); else await createUser(d);
      toast.success(user?'Updated':'Created'); onSaved();
    }catch(e){toast.error(apiErr(e));}
    finally{setLoading(false);}
  };
  return (
    <Modal open={open} onClose={onClose} title={user?'Edit User':'Add User'}
      footer={<><Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button><Button variant="primary" loading={loading} onClick={handleSubmit(onSubmit)}>{user?'Save':'Create'}</Button></>}
    >
      <div style={{display:'flex',flexDirection:'column',gap:14}}>
        <div className="fg"><label className="lbl">Full Name *</label><input className="inp" {...register('name',{required:'Required'})} placeholder="Full name"/>{errors.name&&<p className="ferr">{errors.name.message}</p>}</div>
        <div className="fg"><label className="lbl">Email *</label><input type="email" className="inp" {...register('email',{required:'Required'})} placeholder="user@example.com"/>{errors.email&&<p className="ferr">{errors.email.message}</p>}</div>
        {!user&&<div className="fg"><label className="lbl">Password *</label><input type="password" className="inp" {...register('password',{required:'Required',minLength:{value:8,message:'Min 8 chars'}})} placeholder="Min 8 characters"/>{errors.password&&<p className="ferr">{errors.password.message}</p>}</div>}
        <div className="fg"><label className="lbl">Phone</label><input className="inp" {...register('phone')} placeholder="+92 xxx xxxxxxx"/></div>
        <div className="fg"><label className="lbl">Role</label><select className="sel" {...register('role')}>{ROLES.map(r=><option key={r} value={r} style={{textTransform:'capitalize'}}>{r}</option>)}</select></div>
        {user&&<div className="fg"><label className="lbl">Status</label><select className="sel" {...register('status')}><option value="active">Active</option><option value="inactive">Inactive</option><option value="suspended">Suspended</option></select></div>}
      </div>
    </Modal>
  );
}
