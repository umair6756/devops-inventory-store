import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { User,Lock,Bell,Shield } from 'lucide-react';
import { updateMe,changePassword } from '@/api/auth';
import useAuthStore from '@/store/authStore';
import Button from '@/components/common/Button';
import { apiErr } from '@/utils/helpers';

const tabStyle=active=>({padding:'10px 18px',borderRadius:'var(--r)',fontSize:14,fontWeight:600,background:active?'var(--primary-m)':'transparent',color:active?'var(--primary-l)':'var(--text2)',border:'none',cursor:'pointer',display:'flex',alignItems:'center',gap:8,width:'100%',transition:'all 150ms'});

export default function Settings(){
  const {user,setUser}=useAuthStore();
  const [tab,setTab]=useState('profile');
  const profileForm=useForm({defaultValues:{name:user?.name||'',phone:user?.phone||''}});
  const pwForm=useForm();

  const profileMut=useMutation({mutationFn:d=>updateMe(d),onSuccess:res=>{setUser(res.data.data.user);toast.success('Profile updated');},onError:e=>toast.error(apiErr(e))});
  const pwMut=useMutation({mutationFn:d=>changePassword(d),onSuccess:()=>{toast.success('Password changed. Please login again.');pwForm.reset();},onError:e=>toast.error(apiErr(e))});

  return (
    <div style={{display:'flex',gap:24,alignItems:'flex-start',flexWrap:'wrap'}}>
      <div className="card" style={{width:220,padding:10,flexShrink:0}}>
        {[['profile','Profile',User],['password','Password',Lock],['preferences','Notifications',Bell],['security','Security',Shield]].map(([key,label,Icon])=>(
          <button key={key} style={tabStyle(tab===key)} onClick={()=>setTab(key)}><Icon size={16}/>{label}</button>
        ))}
      </div>
      <div style={{flex:1,minWidth:280}}>
        {tab==='profile'&&(
          <div className="card">
            <h3 style={{fontWeight:700,fontSize:18,marginBottom:6}}>Profile Information</h3>
            <p style={{fontSize:13,color:'var(--text3)',marginBottom:22}}>Update your name and contact details</p>
            <form onSubmit={profileForm.handleSubmit(d=>profileMut.mutate(d))}>
              <div style={{display:'flex',flexDirection:'column',gap:14,maxWidth:380}}>
                <div className="fg"><label className="lbl">Full Name</label><input className="inp" {...profileForm.register('name',{required:true})}/></div>
                <div className="fg"><label className="lbl">Phone</label><input className="inp" {...profileForm.register('phone')} placeholder="+92 xxx xxxxxxx"/></div>
                <div className="fg"><label className="lbl">Email</label><input className="inp" value={user?.email||''} disabled style={{opacity:.6}}/></div>
                <div className="fg"><label className="lbl">Role</label><input className="inp" value={user?.role||''} disabled style={{opacity:.6,textTransform:'capitalize'}}/></div>
                <Button type="submit" variant="primary" loading={profileMut.isPending} style={{alignSelf:'flex-start'}}>Save Changes</Button>
              </div>
            </form>
          </div>
        )}
        {tab==='password'&&(
          <div className="card">
            <h3 style={{fontWeight:700,fontSize:18,marginBottom:6}}>Change Password</h3>
            <p style={{fontSize:13,color:'var(--text3)',marginBottom:22}}>Use uppercase, lowercase and numbers</p>
            <form onSubmit={pwForm.handleSubmit(d=>pwMut.mutate(d))}>
              <div style={{display:'flex',flexDirection:'column',gap:14,maxWidth:380}}>
                <div className="fg"><label className="lbl">Current Password</label><input type="password" className="inp" {...pwForm.register('currentPassword',{required:true})}/></div>
                <div className="fg"><label className="lbl">New Password</label><input type="password" className="inp" {...pwForm.register('newPassword',{required:true,minLength:{value:8,message:'Min 8 chars'}})}/>{pwForm.formState.errors.newPassword&&<p className="ferr">{pwForm.formState.errors.newPassword.message}</p>}</div>
                <Button type="submit" variant="primary" loading={pwMut.isPending} style={{alignSelf:'flex-start'}}>Update Password</Button>
              </div>
            </form>
          </div>
        )}
        {tab==='preferences'&&(
          <div className="card">
            <h3 style={{fontWeight:700,fontSize:18,marginBottom:20}}>Notification Preferences</h3>
            <p style={{fontSize:14,color:'var(--text2)'}}>Notification preferences will be configurable in a future update.</p>
          </div>
        )}
        {tab==='security'&&(
          <div className="card">
            <h3 style={{fontWeight:700,fontSize:18,marginBottom:16}}>Security Information</h3>
            <div style={{display:'flex',flexDirection:'column',gap:10}}>
              {[{l:'Account Status',v:user?.status||'—'},{l:'Role',v:user?.role||'—'},{l:'Email',v:user?.email||'—'}].map(({l,v})=>(
                <div key={l} style={{display:'flex',justifyContent:'space-between',padding:'12px 16px',background:'var(--surface2)',borderRadius:'var(--r)',border:'1px solid var(--border)'}}>
                  <span style={{color:'var(--text2)',fontSize:14}}>{l}</span><span style={{fontWeight:600,fontSize:14,textTransform:'capitalize'}}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
