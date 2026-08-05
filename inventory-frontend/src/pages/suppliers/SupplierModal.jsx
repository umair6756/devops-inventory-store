import { useEffect,useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import { createSupplier,updateSupplier } from '@/api/suppliers';
import { apiErr } from '@/utils/helpers';

export default function SupplierModal({open,onClose,supplier,onSaved}){
  const [loading,setLoading]=useState(false);
  const {register,handleSubmit,reset,formState:{errors}}=useForm();
  useEffect(()=>{reset(supplier||{status:'active',payment_terms:30,credit_limit:0,country:'Pakistan'});},[supplier]);

  const onSubmit=async d=>{
    setLoading(true);
    try{
      if(supplier) await updateSupplier(supplier.id,d); else await createSupplier(d);
      toast.success(supplier?'Updated':'Created'); onSaved();
    }catch(e){toast.error(apiErr(e));}
    finally{setLoading(false);}
  };

  return (
    <Modal open={open} onClose={onClose} title={supplier?'Edit Supplier':'Add Supplier'} size="lg"
      footer={<><Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button><Button variant="primary" loading={loading} onClick={handleSubmit(onSubmit)}>{supplier?'Save':'Create'}</Button></>}
    >
      <div className="g2">
        <div className="fg"><label className="lbl">Supplier Code *</label><input className="inp" {...register('code',{required:'Required'})} placeholder="SUP-001"/>{errors.code&&<p className="ferr">{errors.code.message}</p>}</div>
        <div className="fg"><label className="lbl">Company Name *</label><input className="inp" {...register('company_name',{required:'Required'})} placeholder="Company name"/>{errors.company_name&&<p className="ferr">{errors.company_name.message}</p>}</div>
        <div className="fg"><label className="lbl">Contact Person *</label><input className="inp" {...register('contact_person',{required:'Required'})} placeholder="Full name"/>{errors.contact_person&&<p className="ferr">{errors.contact_person.message}</p>}</div>
        <div className="fg"><label className="lbl">Email *</label><input className="inp" type="email" {...register('email',{required:'Required'})} placeholder="email@company.com"/>{errors.email&&<p className="ferr">{errors.email.message}</p>}</div>
        <div className="fg"><label className="lbl">Phone *</label><input className="inp" {...register('phone',{required:'Required'})} placeholder="+92 xxx xxxxxxx"/>{errors.phone&&<p className="ferr">{errors.phone.message}</p>}</div>
        <div className="fg"><label className="lbl">City</label><input className="inp" {...register('city')} placeholder="City"/></div>
        <div className="fg"><label className="lbl">Country</label><input className="inp" {...register('country')}/></div>
        <div className="fg"><label className="lbl">Tax Number</label><input className="inp" {...register('tax_number')} placeholder="NTN/GST"/></div>
        <div className="fg"><label className="lbl">Payment Terms (days)</label><input className="inp" type="number" min="0" {...register('payment_terms')}/></div>
        <div className="fg"><label className="lbl">Credit Limit (PKR)</label><input className="inp" type="number" min="0" {...register('credit_limit')}/></div>
        <div className="fg"><label className="lbl">Rating (0–5)</label><input className="inp" type="number" min="0" max="5" step="0.1" {...register('rating')} placeholder="4.5"/></div>
        {supplier&&<div className="fg"><label className="lbl">Status</label><select className="sel" {...register('status')}><option value="active">Active</option><option value="inactive">Inactive</option><option value="blacklisted">Blacklisted</option></select></div>}
        <div className="fg col2"><label className="lbl">Address</label><textarea className="tea" rows={2} {...register('address')} placeholder="Full address…"/></div>
        <div className="fg col2"><label className="lbl">Notes</label><textarea className="tea" rows={2} {...register('notes')} placeholder="Additional notes…"/></div>
      </div>
    </Modal>
  );
}
