import { useState,useEffect } from 'react';
import { useQuery,useMutation,useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Plus,Edit2,Trash2,Tags } from 'lucide-react';
import { getCategories,createCategory,updateCategory,deleteCategory } from '@/api/products';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import ConfirmModal from '@/components/common/ConfirmModal';
import Badge from '@/components/common/Badge';
import EmptyState from '@/components/common/EmptyState';
import Spinner from '@/components/common/Spinner';
import { fDate } from '@/utils/format';
import { apiErr } from '@/utils/helpers';

function CatModal({open,onClose,cat,onSaved}){
  const [loading,setLoading]=useState(false);
  const {data:catD}=useQuery({queryKey:['cats'],queryFn:()=>getCategories().then(r=>r.data.data)});
  const parents=(catD?.categories||[]).filter(c=>c.id!==cat?.id);
  const {register,handleSubmit,reset,formState:{errors}}=useForm();
  useEffect(()=>{reset(cat||{status:'active'});},[cat]);
  const onSubmit=async d=>{
    setLoading(true);
    try{
      if(cat) await updateCategory(cat.id,d); else await createCategory(d);
      toast.success(cat?'Updated':'Created'); onSaved();
    }catch(e){toast.error(apiErr(e));}
    finally{setLoading(false);}
  };
  return (
    <Modal open={open} onClose={onClose} title={cat?'Edit Category':'Add Category'}
      footer={<><Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button><Button variant="primary" loading={loading} onClick={handleSubmit(onSubmit)}>{cat?'Save':'Create'}</Button></>}
    >
      <div style={{display:'flex',flexDirection:'column',gap:14}}>
        <div className="fg"><label className="lbl">Name *</label><input className="inp" {...register('name',{required:'Required'})} placeholder="Category name"/>{errors.name&&<p className="ferr">{errors.name.message}</p>}</div>
        <div className="fg"><label className="lbl">Parent Category</label><select className="sel" {...register('parent_id')}><option value="">None (top-level)</option>{parents.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div className="fg"><label className="lbl">Description</label><textarea className="tea" {...register('description')} placeholder="Optional…"/></div>
        <div className="fg"><label className="lbl">Status</label><select className="sel" {...register('status')}><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
      </div>
    </Modal>
  );
}

export default function Categories(){
  const qc=useQueryClient();
  const [modal,setModal]=useState(false);
  const [sel,setSel]=useState(null);
  const [delId,setDelId]=useState(null);
  const {data,isLoading}=useQuery({queryKey:['cats'],queryFn:()=>getCategories().then(r=>r.data.data)});
  const cats=data?.categories||[];
  const delM=useMutation({mutationFn:deleteCategory,onSuccess:()=>{toast.success('Deleted');qc.invalidateQueries({queryKey:['cats']});setDelId(null);},onError:e=>toast.error(apiErr(e))});
  return (
    <div style={{display:'flex',flexDirection:'column',gap:20}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <div><h2 style={{fontWeight:700,fontSize:20}}>Categories</h2><p style={{fontSize:13,color:'var(--text3)'}}>{cats.length} categories</p></div>
        <button className="btn btn-primary" onClick={()=>{setSel(null);setModal(true);}}><Plus size={16}/>Add Category</button>
      </div>
      <div className="card" style={{padding:0,overflow:'hidden'}}>
        {isLoading?<div style={{display:'flex',justifyContent:'center',padding:60}}><Spinner size={32}/></div>
          :!cats.length?<EmptyState icon={Tags} title="No categories" action={<button className="btn btn-primary btn-sm" onClick={()=>setModal(true)}><Plus size={14}/>Add</button>}/>
          :(
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>Name</th><th>Parent</th><th>Description</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
                <tbody>
                  {cats.map(c=>(
                    <tr key={c.id}>
                      <td style={{fontWeight:600}}>{c.name}</td>
                      <td style={{fontSize:13,color:'var(--text3)'}}>{c.parent_name||'—'}</td>
                      <td style={{fontSize:13,color:'var(--text2)',maxWidth:220}}><span className="truncate" style={{display:'block'}}>{c.description||'—'}</span></td>
                      <td><Badge status={c.status}/></td>
                      <td style={{fontSize:12,color:'var(--text3)'}}>{fDate(c.created_at)}</td>
                      <td>
                        <div style={{display:'flex',gap:4}}>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>{setSel(c);setModal(true);}}><Edit2 size={15}/></button>
                          <button className="btn btn-ghost btn-icon btn-sm" style={{color:'var(--danger)'}} onClick={()=>setDelId(c.id)}><Trash2 size={15}/></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>
      {modal&&<CatModal open onClose={()=>setModal(false)} cat={sel} onSaved={()=>{setModal(false);qc.invalidateQueries({queryKey:['cats']});}}/>}
      <ConfirmModal open={!!delId} onClose={()=>setDelId(null)} title="Delete Category" loading={delM.isPending} message="Delete this category? Products will remain." onConfirm={()=>delM.mutate(delId)}/>
    </div>
  );
}
