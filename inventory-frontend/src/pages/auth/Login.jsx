import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Package, Eye, EyeOff, Mail, Lock } from 'lucide-react';
import { login } from '@/api/auth';
import useAuthStore from '@/store/authStore';

export default function Login(){
  const {isAuthenticated,setAuth}=useAuthStore();
  const navigate=useNavigate();
  const [show,setShow]=useState(false);
  const [loading,setLoading]=useState(false);
  const {register,handleSubmit,formState:{errors}}=useForm();
  if(isAuthenticated) return <Navigate to="/dashboard" replace/>;

  const onSubmit=async data=>{
    setLoading(true);
    try{
      const res=await login(data);
      setAuth(res.data.data);
      toast.success(`Welcome, ${res.data.data.user.name}!`);
      navigate('/dashboard');
    }catch(e){ toast.error(e?.response?.data?.message||'Invalid credentials'); }
    finally{ setLoading(false); }
  };

  return (
    <div style={{minHeight:'100vh',background:'var(--bg)',display:'flex',alignItems:'center',justifyContent:'center',padding:24}}>
      <div style={{width:'100%',maxWidth:420,animation:'fadeIn .4s both'}}>
        <div style={{display:'flex',flexDirection:'column',alignItems:'center',marginBottom:40}}>
          <div style={{width:56,height:56,borderRadius:16,background:'var(--primary)',display:'flex',alignItems:'center',justifyContent:'center',marginBottom:16,boxShadow:'0 0 24px rgba(99,102,241,.35)'}}>
            <Package size={28} color="#fff"/>
          </div>
          <h1 style={{fontSize:26,fontWeight:800,letterSpacing:'-.4px'}}>InventoryMS</h1>
          <p style={{color:'var(--text3)',fontSize:14,marginTop:6}}>Admin Dashboard — Sign in to continue</p>
        </div>

        <div className="card" style={{padding:32}}>
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="fg" style={{marginBottom:18}}>
              <label className="lbl">Email address</label>
              <div style={{position:'relative'}}>
                <Mail size={14} style={{position:'absolute',left:11,top:'50%',transform:'translateY(-50%)',color:'var(--text3)',pointerEvents:'none'}}/>
                <input className="inp" style={{paddingLeft:34}} placeholder="admin@inventoryms.com"
                  {...register('email',{required:'Email required',pattern:{value:/\S+@\S+\.\S+/,message:'Invalid email'}})}/>
              </div>
              {errors.email&&<p className="ferr">{errors.email.message}</p>}
            </div>

            <div className="fg" style={{marginBottom:26}}>
              <label className="lbl">Password</label>
              <div style={{position:'relative'}}>
                <Lock size={14} style={{position:'absolute',left:11,top:'50%',transform:'translateY(-50%)',color:'var(--text3)',pointerEvents:'none'}}/>
                <input className="inp" style={{paddingLeft:34,paddingRight:38}} type={show?'text':'password'} placeholder="••••••••"
                  {...register('password',{required:'Password required'})}/>
                <button type="button" onClick={()=>setShow(!show)} style={{position:'absolute',right:11,top:'50%',transform:'translateY(-50%)',color:'var(--text3)',background:'none',border:'none',cursor:'pointer'}}>
                  {show?<EyeOff size={15}/>:<Eye size={15}/>}
                </button>
              </div>
              {errors.password&&<p className="ferr">{errors.password.message}</p>}
            </div>

            <button type="submit" className="btn btn-primary btn-lg" style={{width:'100%'}} disabled={loading}>
              {loading?<span className="spin" style={{width:16,height:16,border:'2px solid #fff',borderTopColor:'transparent',borderRadius:'50%'}}/>:'Sign In'}
            </button>
          </form>

          <div style={{marginTop:22,padding:'12px 14px',background:'var(--surface2)',borderRadius:'var(--r)',border:'1px solid var(--border)'}}>
            <p style={{fontSize:11,color:'var(--text3)',marginBottom:4,fontWeight:700,textTransform:'uppercase',letterSpacing:'.5px'}}>Default Credentials</p>
            <p style={{fontSize:13,fontFamily:'var(--mono)',color:'var(--text2)'}}>admin@inventoryms.com</p>
            <p style={{fontSize:13,fontFamily:'var(--mono)',color:'var(--text2)'}}>Admin@123456</p>
          </div>
        </div>
      </div>
    </div>
  );
}
