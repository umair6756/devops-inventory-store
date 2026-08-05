import { useState } from 'react';
import { useForm,useFieldArray } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus,Trash2 } from 'lucide-react';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import { createPurchaseOrder } from '@/api/suppliers';
import { getSuppliers } from '@/api/suppliers';
import { getProducts } from '@/api/products';
import { getWarehouses } from '@/api/inventory';
import { apiErr } from '@/utils/helpers';
import { fCurrency } from '@/utils/format';

export default function POCreateModal({open,onClose,onSaved}){
  const [loading,setLoading]=useState(false);
  const {register,handleSubmit,control,watch,formState:{errors}}=useForm({
    defaultValues:{items:[{product_id:'',quantity_ordered:1,unit_cost:0}]}
  });
  const {fields,append,remove}=useFieldArray({control,name:'items'});
  const {data:supD}=useQuery({queryKey:['sups-mini'],queryFn:()=>getSuppliers({limit:200}).then(r=>r.data)});
  const {data:prodD}=useQuery({queryKey:['products-mini'],queryFn:()=>getProducts({limit:300}).then(r=>r.data)});
  const {data:whD}=useQuery({queryKey:['warehouses'],queryFn:()=>getWarehouses().then(r=>r.data.data)});
  const suppliers=supD?.data||[]; const products=prodD?.data||[]; const warehouses=whD?.warehouses||[];

  const items=watch('items');
  const total=items.reduce((s,it)=>s+(+it.quantity_ordered||0)*(+it.unit_cost||0),0);

  const onSubmit=async d=>{
    setLoading(true);
    try{
      await createPurchaseOrder({...d,supplier_id:+d.supplier_id,warehouse_id:+d.warehouse_id,
        items:d.items.map(it=>({product_id:+it.product_id,quantity_ordered:+it.quantity_ordered,unit_cost:+it.unit_cost}))});
      toast.success('Purchase order created'); onSaved();
    }catch(e){toast.error(apiErr(e));}
    finally{setLoading(false);}
  };

  return (
    <Modal open={open} onClose={onClose} title="New Purchase Order" size="lg"
      footer={<><Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button><Button variant="primary" loading={loading} onClick={handleSubmit(onSubmit)}>Create PO</Button></>}
    >
      <div style={{display:'flex',flexDirection:'column',gap:16}}>
        <div className="g3">
          <div className="fg"><label className="lbl">Supplier *</label><select className="sel" {...register('supplier_id',{required:'Required'})}><option value="">Select…</option>{suppliers.map(s=><option key={s.id} value={s.id}>{s.company_name}</option>)}</select>{errors.supplier_id&&<p className="ferr">{errors.supplier_id.message}</p>}</div>
          <div className="fg"><label className="lbl">Warehouse *</label><select className="sel" {...register('warehouse_id',{required:'Required'})}><option value="">Select…</option>{warehouses.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select>{errors.warehouse_id&&<p className="ferr">{errors.warehouse_id.message}</p>}</div>
          <div className="fg"><label className="lbl">Expected Date</label><input className="inp" type="date" {...register('expected_date')}/></div>
        </div>

        <div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
            <label className="lbl" style={{margin:0}}>Items *</label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={()=>append({product_id:'',quantity_ordered:1,unit_cost:0})}><Plus size={13}/>Add Item</button>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:8}}>
            {fields.map((f,idx)=>(
              <div key={f.id} style={{display:'grid',gridTemplateColumns:'2fr 100px 130px 36px',gap:8}}>
                <select className="sel" {...register(`items.${idx}.product_id`,{required:true})}><option value="">Product…</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
                <input className="inp" type="number" min="1" placeholder="Qty" {...register(`items.${idx}.quantity_ordered`,{required:true,min:1})}/>
                <input className="inp" type="number" min="0" step="0.01" placeholder="Unit Cost" {...register(`items.${idx}.unit_cost`,{required:true})}/>
                {fields.length>1&&<button type="button" className="btn btn-danger btn-icon btn-sm" onClick={()=>remove(idx)}><Trash2 size={13}/></button>}
              </div>
            ))}
          </div>
        </div>

        <div style={{display:'flex',justifyContent:'flex-end',padding:'12px 16px',background:'var(--surface2)',borderRadius:'var(--r)',border:'1px solid var(--border)'}}>
          <div style={{display:'flex',gap:14,alignItems:'center'}}>
            <span style={{color:'var(--text3)',fontSize:14}}>Total:</span>
            <span style={{fontWeight:800,fontSize:18,color:'var(--success)'}}>{fCurrency(total)}</span>
          </div>
        </div>
        <div className="fg"><label className="lbl">Notes</label><textarea className="tea" rows={2} {...register('notes')} placeholder="Optional notes…"/></div>
      </div>
    </Modal>
  );
}
