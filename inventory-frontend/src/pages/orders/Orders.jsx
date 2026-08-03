import { useState } from 'react';
import { useQuery,useMutation,useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus,Eye,Edit2,Trash2,ShoppingCart } from 'lucide-react';
import { getOrders,deleteOrder,updateStatus } from '@/api/orders';
import Badge from '@/components/common/Badge';
import SearchBar from '@/components/common/SearchBar';
import Pagination from '@/components/common/Pagination';
import ConfirmModal from '@/components/common/ConfirmModal';
import EmptyState from '@/components/common/EmptyState';
import Spinner from '@/components/common/Spinner';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import { fCurrency,fDate,fNum } from '@/utils/format';
import { ORDER_STATUS,apiErr } from '@/utils/helpers';
import OrderCreateModal from './OrderCreateModal';
import OrderDetail from './OrderDetail';

export default function Orders(){
  const qc=useQueryClient();
  const [page,setPage]=useState(1);
  const [search,setSearch]=useState('');
  const [status,setStatus]=useState('');
  const [type,setType]=useState('');
  const [modal,setModal]=useState(null);
  const [sel,setSel]=useState(null);
  const [delId,setDelId]=useState(null);
  const [statusModal,setStatusModal]=useState(null);

  const {data,isLoading}=useQuery({queryKey:['orders',page,search,status,type],queryFn:()=>getOrders({page,limit:10,search,status,order_type:type}).then(r=>r.data),placeholderData:p=>p});
  const orders=data?.data||[]; const pagination=data?.pagination;

  const delM=useMutation({mutationFn:deleteOrder,onSuccess:()=>{toast.success('Deleted');qc.invalidateQueries({queryKey:['orders']});setDelId(null);},onError:e=>toast.error(apiErr(e))});
  const statusM=useMutation({mutationFn:({id,status})=>updateStatus(id,{status}),onSuccess:()=>{toast.success('Status updated');qc.invalidateQueries({queryKey:['orders']});setStatusModal(null);},onError:e=>toast.error(apiErr(e))});

  return (
    <div style={{display:'flex',flexDirection:'column',gap:20}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12}}>
        <div><h2 style={{fontWeight:700,fontSize:20}}>Orders</h2><p style={{fontSize:13,color:'var(--text3)'}}>{fNum(pagination?.total||0)} orders</p></div>
        <button className="btn btn-primary" onClick={()=>{setSel(null);setModal('create');}}><Plus size={16}/>New Order</button>
      </div>

      <div className="card card-sm" style={{display:'flex',gap:12,flexWrap:'wrap'}}>
        <SearchBar value={search} onChange={v=>{setSearch(v);setPage(1);}} placeholder="Search order #, customer…" style={{flex:'1 1 220px'}}/>
        <select className="sel" style={{width:150}} value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">All Status</option>{ORDER_STATUS.map(s=><option key={s} value={s} style={{textTransform:'capitalize'}}>{s}</option>)}</select>
        <select className="sel" style={{width:130}} value={type} onChange={e=>{setType(e.target.value);setPage(1);}}><option value="">All Types</option><option value="sale">Sale</option><option value="purchase">Purchase</option><option value="transfer">Transfer</option></select>
      </div>

      <div className="card" style={{padding:0,overflow:'hidden'}}>
        {isLoading?<div style={{display:'flex',justifyContent:'center',padding:60}}><Spinner size={32}/></div>
          :!orders.length?<EmptyState icon={ShoppingCart} title="No orders" action={<button className="btn btn-primary btn-sm" onClick={()=>setModal('create')}><Plus size={14}/>New Order</button>}/>
          :(
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>Order #</th><th>Type</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Payment</th><th>Date</th><th>Actions</th></tr></thead>
                <tbody>
                  {orders.map(o=>(
                    <tr key={o.id}>
                      <td><span className="mono" style={{fontSize:12,fontWeight:600,color:'var(--primary-l)'}}>{o.order_number}</span></td>
                      <td style={{textTransform:'capitalize',fontSize:13}}>{o.order_type}</td>
                      <td style={{fontSize:13}}>{o.customer_name||o.supplier_name||'Walk-in'}</td>
                      <td style={{fontSize:13,color:'var(--text3)'}}>{o.item_count}</td>
                      <td style={{fontWeight:700}}>{fCurrency(o.total_amount)}</td>
                      <td><Badge status={o.status}/></td>
                      <td><Badge status={o.payment_status}/></td>
                      <td style={{fontSize:12,color:'var(--text3)'}}>{fDate(o.created_at)}</td>
                      <td>
                        <div style={{display:'flex',gap:4}}>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>{setSel(o);setModal('view');}}><Eye size={15}/></button>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>setStatusModal(o)}><Edit2 size={15}/></button>
                          {['pending','cancelled'].includes(o.status)&&<button className="btn btn-ghost btn-icon btn-sm" style={{color:'var(--danger)'}} onClick={()=>setDelId(o.id)}><Trash2 size={15}/></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        <Pagination pagination={pagination} onPageChange={setPage}/>
      </div>

      {modal==='create'&&<OrderCreateModal open onClose={()=>setModal(null)} onSaved={()=>{setModal(null);qc.invalidateQueries({queryKey:['orders']});qc.invalidateQueries({queryKey:['inventory']});}}/>}
      {modal==='view'&&sel&&<OrderDetail open order={sel} onClose={()=>setModal(null)}/>}

      {statusModal&&(
        <Modal open onClose={()=>setStatusModal(null)} title="Update Order Status" footer={<Button variant="secondary" onClick={()=>setStatusModal(null)}>Close</Button>}>
          <p style={{marginBottom:16,color:'var(--text2)',fontSize:14}}>Order: <strong>{statusModal.order_number}</strong></p>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(120px,1fr))',gap:8}}>
            {ORDER_STATUS.map(s=>(
              <button key={s} className={`btn btn-sm ${statusModal.status===s?'btn-primary':'btn-secondary'}`} style={{textTransform:'capitalize'}} disabled={statusM.isPending} onClick={()=>statusM.mutate({id:statusModal.id,status:s})}>{s}</button>
            ))}
          </div>
        </Modal>
      )}

      <ConfirmModal open={!!delId} onClose={()=>setDelId(null)} title="Delete Order" loading={delM.isPending} message="Delete this order? This cannot be undone." onConfirm={()=>delM.mutate(delId)}/>
    </div>
  );
}
