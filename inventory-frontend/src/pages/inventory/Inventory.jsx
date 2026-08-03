import { useState } from 'react';
import { useQuery,useMutation,useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Plus,Minus,RefreshCw,Warehouse,Box } from 'lucide-react';
import { getInventory,addStock,removeStock,adjustStock,getWarehouses } from '@/api/inventory';
import { getProducts } from '@/api/products';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import SearchBar from '@/components/common/SearchBar';
import Pagination from '@/components/common/Pagination';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';
import { fNum } from '@/utils/format';
import { apiErr } from '@/utils/helpers';

function StockModal({open,onClose,type,onSaved}){
  const [loading,setLoading]=useState(false);
  const {data:prodD}=useQuery({queryKey:['products-mini'],queryFn:()=>getProducts({limit:300}).then(r=>r.data)});
  const {data:whD}=useQuery({queryKey:['warehouses'],queryFn:()=>getWarehouses().then(r=>r.data.data)});
  const products=prodD?.data||[]; const warehouses=whD?.warehouses||[];
  const {register,handleSubmit,reset,formState:{errors}}=useForm({defaultValues:{quantity:1}});

  const onSubmit=async d=>{
    setLoading(true);
    try{
      const fn=type==='add'?addStock:type==='remove'?removeStock:adjustStock;
      const payload=type==='adjust'
        ?{product_id:+d.product_id,warehouse_id:+d.warehouse_id,new_quantity:+d.quantity,notes:d.notes}
        :{product_id:+d.product_id,warehouse_id:+d.warehouse_id,quantity:+d.quantity,notes:d.notes,unit_cost:d.unit_cost?+d.unit_cost:undefined};
      await fn(payload);
      toast.success(`Stock ${type==='add'?'added':type==='remove'?'removed':'adjusted'}`);
      reset(); onSaved();
    }catch(e){toast.error(apiErr(e));}
    finally{setLoading(false);}
  };
  const titles={add:'Add Stock',remove:'Remove Stock',adjust:'Adjust Stock'};
  const variants={add:'success',remove:'danger',adjust:'primary'};
  return (
    <Modal open={open} onClose={onClose} title={titles[type]}
      footer={<><Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button><Button variant={variants[type]} loading={loading} onClick={handleSubmit(onSubmit)}>{titles[type]}</Button></>}
    >
      <div style={{display:'flex',flexDirection:'column',gap:14}}>
        <div className="fg"><label className="lbl">Product *</label><select className="sel" {...register('product_id',{required:'Required'})}><option value="">Select…</option>{products.map(p=><option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}</select>{errors.product_id&&<p className="ferr">{errors.product_id.message}</p>}</div>
        <div className="fg"><label className="lbl">Warehouse *</label><select className="sel" {...register('warehouse_id',{required:'Required'})}><option value="">Select…</option>{warehouses.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select>{errors.warehouse_id&&<p className="ferr">{errors.warehouse_id.message}</p>}</div>
        <div className="fg"><label className="lbl">{type==='adjust'?'New Quantity':'Quantity'} *</label><input className="inp" type="number" min={type==='adjust'?0:1} {...register('quantity',{required:'Required',min:{value:type==='adjust'?0:1,message:'Must be ≥ 0'}})}/>{errors.quantity&&<p className="ferr">{errors.quantity.message}</p>}</div>
        {type==='add'&&<div className="fg"><label className="lbl">Unit Cost (PKR)</label><input className="inp" type="number" min="0" step="0.01" {...register('unit_cost')} placeholder="Optional"/></div>}
        <div className="fg"><label className="lbl">Notes</label><input className="inp" {...register('notes')} placeholder="Optional…"/></div>
      </div>
    </Modal>
  );
}

export default function Inventory(){
  const qc=useQueryClient();
  const [page,setPage]=useState(1);
  const [search,setSearch]=useState('');
  const [whId,setWhId]=useState('');
  const [lowStock,setLowStock]=useState('');
  const [stockModal,setStockModal]=useState(null);

  const {data,isLoading}=useQuery({queryKey:['inventory',page,search,whId,lowStock],queryFn:()=>getInventory({page,limit:15,search,warehouse_id:whId,low_stock:lowStock}).then(r=>r.data),placeholderData:p=>p});
  const {data:whD}=useQuery({queryKey:['warehouses'],queryFn:()=>getWarehouses().then(r=>r.data.data)});
  const warehouses=whD?.warehouses||[];
  const items=data?.data||[]; const pagination=data?.pagination;

  return (
    <div style={{display:'flex',flexDirection:'column',gap:20}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12}}>
        <div><h2 style={{fontWeight:700,fontSize:20}}>Inventory</h2><p style={{fontSize:13,color:'var(--text3)'}}>{fNum(pagination?.total||0)} stock records</p></div>
        <div style={{display:'flex',gap:8}}>
          <button className="btn btn-success btn-sm" onClick={()=>setStockModal('add')}><Plus size={14}/>Add Stock</button>
          <button className="btn btn-danger btn-sm" onClick={()=>setStockModal('remove')}><Minus size={14}/>Remove</button>
          <button className="btn btn-secondary btn-sm" onClick={()=>setStockModal('adjust')}><RefreshCw size={14}/>Adjust</button>
        </div>
      </div>

      <div className="card card-sm" style={{display:'flex',gap:12,flexWrap:'wrap'}}>
        <SearchBar value={search} onChange={v=>{setSearch(v);setPage(1);}} placeholder="Search products…" style={{flex:'1 1 220px'}}/>
        <select className="sel" style={{width:170}} value={whId} onChange={e=>{setWhId(e.target.value);setPage(1);}}><option value="">All Warehouses</option>{warehouses.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select>
        <select className="sel" style={{width:140}} value={lowStock} onChange={e=>{setLowStock(e.target.value);setPage(1);}}><option value="">All Stock</option><option value="true">Low Stock Only</option></select>
      </div>

      <div className="card" style={{padding:0,overflow:'hidden'}}>
        {isLoading?<div style={{display:'flex',justifyContent:'center',padding:60}}><Spinner size={32}/></div>
          :!items.length?<EmptyState icon={Warehouse} title="No inventory records"/>
          :(
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>Product</th><th>Warehouse</th><th>On Hand</th><th>Reserved</th><th>Available</th><th>Reorder Level</th><th>Location</th><th>Status</th></tr></thead>
                <tbody>
                  {items.map(inv=>{
                    const avail=inv.quantity_on_hand-inv.quantity_reserved;
                    const isLow=inv.quantity_on_hand<=inv.reorder_level;
                    const isCrit=inv.quantity_on_hand<=5;
                    const dot=isCrit?'var(--danger)':isLow?'var(--warning)':'var(--success)';
                    return (
                      <tr key={inv.id}>
                        <td>
                          <div style={{display:'flex',alignItems:'center',gap:10}}>
                            {inv.thumbnail?<img src={inv.thumbnail} alt="" style={{width:32,height:32,borderRadius:'var(--r-sm)',objectFit:'cover'}}/>:<div style={{width:32,height:32,borderRadius:'var(--r-sm)',background:'var(--surface3)',display:'flex',alignItems:'center',justifyContent:'center'}}><Box size={14} color="var(--text3)"/></div>}
                            <div><p style={{fontWeight:600,fontSize:13}}>{inv.product_name}</p><p className="mono" style={{fontSize:11,color:'var(--text3)'}}>{inv.sku}</p></div>
                          </div>
                        </td>
                        <td style={{fontSize:13}}>{inv.warehouse_name}</td>
                        <td><span style={{fontWeight:700,color:dot}}>{fNum(inv.quantity_on_hand)}</span></td>
                        <td style={{color:'var(--text3)',fontSize:13}}>{fNum(inv.quantity_reserved)}</td>
                        <td style={{fontWeight:600}}>{fNum(avail)}</td>
                        <td style={{fontSize:13,color:'var(--text3)'}}>{fNum(inv.reorder_level)}</td>
                        <td style={{fontSize:13,color:'var(--text3)'}}>{inv.location||'—'}</td>
                        <td><span className={`badge ${isCrit?'b-danger':isLow?'b-warning':'b-success'}`}>{isCrit?'Critical':isLow?'Low Stock':'In Stock'}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        <Pagination pagination={pagination} onPageChange={setPage}/>
      </div>

      {stockModal&&<StockModal open type={stockModal} onClose={()=>setStockModal(null)} onSaved={()=>{setStockModal(null);qc.invalidateQueries({queryKey:['inventory']});qc.invalidateQueries({queryKey:['products']});}}/>}
    </div>
  );
}
