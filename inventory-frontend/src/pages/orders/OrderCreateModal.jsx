import { useState } from 'react';
import { useForm,useFieldArray } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus,Trash2 } from 'lucide-react';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import { createOrder } from '@/api/orders';
import { getProducts } from '@/api/products';
import { getWarehouses } from '@/api/inventory';
import { apiErr,PAY_METHODS } from '@/utils/helpers';
import { fCurrency } from '@/utils/format';

export default function OrderCreateModal({open,onClose,onSaved}){
  const [loading,setLoading]=useState(false);
  const {register,handleSubmit,control,watch,setValue,formState:{errors}}=useForm({
    defaultValues:{order_type:'sale',items:[{product_id:'',quantity:1,unit_price:0,cost_price:0,discount:0}]}
  });
  const {fields,append,remove}=useFieldArray({control,name:'items'});
  const {data:prodD}=useQuery({queryKey:['products-mini'],queryFn:()=>getProducts({limit:300}).then(r=>r.data)});
  const {data:whD}=useQuery({queryKey:['warehouses'],queryFn:()=>getWarehouses().then(r=>r.data.data)});
  const products=prodD?.data||[]; const warehouses=whD?.warehouses||[];

  const items=watch('items');
  const subtotal=items.reduce((s,it)=>{
    const q=+it.quantity||0,p=+it.unit_price||0,d=+it.discount||0;
    return s+q*p*(1-d/100);
  },0);

  const onProductChange=(idx,pid)=>{
    const p=products.find(p=>p.id===+pid);
    if(p){ setValue(`items.${idx}.unit_price`,p.selling_price); setValue(`items.${idx}.cost_price`,p.cost_price); }
  };

  const onSubmit=async d=>{
    setLoading(true);
    try{
      await createOrder({...d,warehouse_id:+d.warehouse_id,
        items:d.items.map(it=>({product_id:+it.product_id,quantity:+it.quantity,unit_price:+it.unit_price,cost_price:+it.cost_price,discount:+it.discount||0}))});
      toast.success('Order created'); onSaved();
    }catch(e){toast.error(apiErr(e));}
    finally{setLoading(false);}
  };

  return (
    <Modal open={open} onClose={onClose} title="New Order" size="lg"
      footer={<><Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button><Button variant="primary" loading={loading} onClick={handleSubmit(onSubmit)}>Create Order</Button></>}
    >
      <div style={{display:'flex',flexDirection:'column',gap:16}}>
        <div className="g3">
          <div className="fg"><label className="lbl">Order Type</label><select className="sel" {...register('order_type')}><option value="sale">Sale</option><option value="purchase">Purchase</option><option value="transfer">Transfer</option></select></div>
          <div className="fg"><label className="lbl">Warehouse *</label><select className="sel" {...register('warehouse_id',{required:'Required'})}><option value="">Select…</option>{warehouses.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select>{errors.warehouse_id&&<p className="ferr">{errors.warehouse_id.message}</p>}</div>
          <div className="fg"><label className="lbl">Payment Method</label><select className="sel" {...register('payment_method')}><option value="">Select…</option>{PAY_METHODS.map(m=><option key={m} value={m} style={{textTransform:'capitalize'}}>{m.replace('_',' ')}</option>)}</select></div>
          <div className="fg"><label className="lbl">Customer Name</label><input className="inp" {...register('customer_name')} placeholder="Optional"/></div>
          <div className="fg"><label className="lbl">Customer Email</label><input className="inp" type="email" {...register('customer_email')} placeholder="Optional"/></div>
          <div className="fg"><label className="lbl">Customer Phone</label><input className="inp" {...register('customer_phone')} placeholder="Optional"/></div>
        </div>

        <div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
            <label className="lbl" style={{margin:0}}>Order Items *</label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={()=>append({product_id:'',quantity:1,unit_price:0,cost_price:0,discount:0})}><Plus size={13}/>Add Item</button>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:8}}>
            {fields.map((f,idx)=>(
              <div key={f.id} style={{display:'grid',gridTemplateColumns:'2fr 70px 110px 70px 36px',gap:8}}>
                <select className="sel" {...register(`items.${idx}.product_id`,{required:true})} onChange={e=>onProductChange(idx,e.target.value)}>
                  <option value="">Product…</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input className="inp" type="number" min="1" placeholder="Qty" {...register(`items.${idx}.quantity`,{required:true,min:1})}/>
                <input className="inp" type="number" min="0" step="0.01" placeholder="Price" {...register(`items.${idx}.unit_price`,{required:true})}/>
                <input className="inp" type="number" min="0" max="100" placeholder="Disc%" {...register(`items.${idx}.discount`)}/>
                {fields.length>1&&<button type="button" className="btn btn-danger btn-icon btn-sm" onClick={()=>remove(idx)}><Trash2 size={13}/></button>}
              </div>
            ))}
          </div>
        </div>

        <div style={{display:'flex',justifyContent:'flex-end',padding:'12px 16px',background:'var(--surface2)',borderRadius:'var(--r)',border:'1px solid var(--border)'}}>
          <div style={{display:'flex',gap:14,alignItems:'center'}}>
            <span style={{color:'var(--text3)',fontSize:14}}>Subtotal:</span>
            <span style={{fontWeight:800,fontSize:18,color:'var(--success)'}}>{fCurrency(subtotal)}</span>
          </div>
        </div>

        <div className="fg"><label className="lbl">Notes</label><textarea className="tea" rows={2} {...register('notes')} placeholder="Optional notes…"/></div>
      </div>
    </Modal>
  );
}
