import { useEffect,useState } from 'react';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import ImageUpload from '@/components/common/ImageUpload';
import { getCategories,createProduct,updateProduct } from '@/api/products';
import { getSuppliers } from '@/api/suppliers';
import { apiErr } from '@/utils/helpers';

export default function ProductModal({open,onClose,product,onSaved}){
  const isEdit=!!product;
  const [loading,setLoading]=useState(false);
  const [thumb,setThumb]=useState(null);
  const {register,handleSubmit,reset,formState:{errors}}=useForm();

  const {data:catD}=useQuery({queryKey:['cats'],queryFn:()=>getCategories().then(r=>r.data.data)});
  const {data:supD}=useQuery({queryKey:['sups-mini'],queryFn:()=>getSuppliers({limit:200}).then(r=>r.data)});
  const cats=catD?.categories||[];
  const sups=supD?.data||[];

  useEffect(()=>{
    if(product){ reset({...product,supplier_id:product.supplier_id||''}); setThumb(product.thumbnail||null); }
    else{ reset({status:'active',unit:'piece',tax_rate:0,cost_price:0,selling_price:0}); setThumb(null); }
  },[product]);

  const onSubmit=async d=>{
    setLoading(true);
    try{
      const payload={...d,thumbnail:thumb||d.thumbnail||null};
      if(isEdit) await updateProduct(product.id,payload);
      else       await createProduct(payload);
      toast.success(isEdit?'Product updated':'Product created'); onSaved();
    }catch(e){ toast.error(apiErr(e)); }
    finally{ setLoading(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit?'Edit Product':'Add Product'} size="lg"
      footer={<><Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button><Button variant="primary" loading={loading} onClick={handleSubmit(onSubmit)}>{isEdit?'Save Changes':'Create Product'}</Button></>}
    >
      <div className="g2">
        <div className="fg col2"><label className="lbl">Product Name *</label><input className="inp" placeholder="e.g. Dell Laptop" {...register('name',{required:'Required'})}/>{errors.name&&<p className="ferr">{errors.name.message}</p>}</div>
        <div className="fg"><label className="lbl">SKU *</label><input className="inp" placeholder="PROD-001" {...register('sku',{required:'Required'})}/>{errors.sku&&<p className="ferr">{errors.sku.message}</p>}</div>
        <div className="fg"><label className="lbl">Barcode</label><input className="inp" placeholder="Barcode/ISBN" {...register('barcode')}/></div>
        <div className="fg"><label className="lbl">Category *</label><select className="sel" {...register('category_id',{required:'Required'})}><option value="">Select…</option>{cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>{errors.category_id&&<p className="ferr">{errors.category_id.message}</p>}</div>
        <div className="fg"><label className="lbl">Supplier</label><select className="sel" {...register('supplier_id')}><option value="">None</option>{sups.map(s=><option key={s.id} value={s.id}>{s.company_name}</option>)}</select></div>
        <div className="fg"><label className="lbl">Brand</label><input className="inp" placeholder="Brand name" {...register('brand')}/></div>
        <div className="fg"><label className="lbl">Unit</label><select className="sel" {...register('unit')}>{['piece','kg','g','liter','meter','box','pack','set','dozen'].map(u=><option key={u} value={u}>{u}</option>)}</select></div>
        <div className="fg"><label className="lbl">Cost Price (PKR) *</label><input className="inp" type="number" min="0" step="0.01" {...register('cost_price',{required:'Required',min:{value:0,message:'Must be ≥ 0'}})}/>{errors.cost_price&&<p className="ferr">{errors.cost_price.message}</p>}</div>
        <div className="fg"><label className="lbl">Selling Price (PKR) *</label><input className="inp" type="number" min="0" step="0.01" {...register('selling_price',{required:'Required',min:{value:0,message:'Must be ≥ 0'}})}/>{errors.selling_price&&<p className="ferr">{errors.selling_price.message}</p>}</div>
        <div className="fg"><label className="lbl">Tax Rate (%)</label><input className="inp" type="number" min="0" max="100" step="0.01" {...register('tax_rate')}/></div>
        <div className="fg"><label className="lbl">Status</label><select className="sel" {...register('status')}><option value="active">Active</option><option value="inactive">Inactive</option><option value="discontinued">Discontinued</option></select></div>
        <div className="fg col2"><label className="lbl">Short Description</label><input className="inp" placeholder="Brief description" {...register('short_description')}/></div>
        <div className="fg col2"><label className="lbl">Description</label><textarea className="tea" rows={3} placeholder="Detailed description…" {...register('description')}/></div>
        <div className="fg col2"><label className="lbl">Thumbnail</label><ImageUpload folder="products" value={thumb} onUploaded={img=>setThumb(img?.url||null)}/></div>
      </div>
    </Modal>
  );
}
