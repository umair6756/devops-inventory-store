import { useState, useRef } from 'react';
import { Upload, X } from 'lucide-react';
import { uploadImage } from '@/api/files';
import toast from 'react-hot-toast';
export default function ImageUpload({folder='products',onUploaded,value,label='Upload Image'}){
  const [uploading,setUploading]=useState(false);
  const [preview,setPreview]=useState(value||null);
  const ref=useRef();
  const handle=async file=>{
    if(!file) return;
    if(file.size>10*1024*1024){toast.error('Max 10MB');return;}
    setPreview(URL.createObjectURL(file)); setUploading(true);
    try{
      const {data}=await uploadImage(folder,file);
      onUploaded?.(data.data); toast.success('Uploaded');
    }catch{toast.error('Upload failed');setPreview(value||null);}
    finally{setUploading(false);}
  };
  return (
    <div>
      <input ref={ref} type="file" accept="image/*" style={{display:'none'}} onChange={e=>handle(e.target.files[0])}/>
      {preview?(
        <div style={{position:'relative',width:110,height:110}}>
          <img src={preview} alt="" style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'var(--r)',border:'1px solid var(--border)'}}/>
          <button className="btn btn-danger btn-icon btn-sm" style={{position:'absolute',top:-8,right:-8}} onClick={()=>{setPreview(null);onUploaded?.(null);}}><X size={12}/></button>
        </div>
      ):(
        <button type="button" onClick={()=>ref.current?.click()}
          style={{width:110,height:110,border:'2px dashed var(--border)',borderRadius:'var(--r)',background:'var(--surface2)',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:8,color:'var(--text3)',cursor:'pointer',transition:'border-color var(--ease)'}}
          onMouseEnter={e=>e.currentTarget.style.borderColor='var(--primary)'}
          onMouseLeave={e=>e.currentTarget.style.borderColor='var(--border)'}
        >
          {uploading?<span className="spin" style={{width:20,height:20,border:'2px solid var(--primary)',borderTopColor:'transparent',borderRadius:'50%'}}/>:<><Upload size={18}/><span style={{fontSize:12}}>{label}</span></>}
        </button>
      )}
    </div>
  );
}
