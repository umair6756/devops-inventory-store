import { useState } from 'react';
import { useQuery,useMutation,useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus,Eye,Edit2,Trash2,ArrowLeftRight } from 'lucide-react';
import { getPurchaseOrders,deletePurchaseOrder,updatePOStatus } from '@/api/suppliers';
import Badge from '@/components/common/Badge';
import SearchBar from '@/components/common/SearchBar';
import Pagination from '@/components/common/Pagination';
import ConfirmModal from '@/components/common/ConfirmModal';
import EmptyState from '@/components/common/EmptyState';
import Spinner from '@/components/common/Spinner';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import { fCurrency,fDate } from '@/utils/format';
import { PO_STATUS,apiErr } from '@/utils/helpers';
import POCreateModal from './POCreateModal';
import PODetail from './PODetail';

export default function PurchaseOrders(){
  const qc=useQueryClient();
  const [page,setPage]=useState(1);
  const [search,setSearch]=useState('');
  const [status,setStatus]=useState('');
  const [modal,setModal]=useState(null);
  const [sel,setSel]=useState(null);
  const [delId,setDelId]=useState(null);
  const [statusModal,setStatusModal]=useState(null);

  const {data,isLoading}=useQuery({queryKey:['pos',page,search,status],queryFn:()=>getPurchaseOrders({page,limit:10,search,status}).then(r=>r.data),placeholderData:p=>p});
  const pos=data?.data||[]; const pagination=data?.pagination;

  const delM=useMutation({mutationFn:deletePurchaseOrder,onSuccess:()=>{toast.success('Deleted');qc.invalidateQueries({queryKey:['pos']});setDelId(null);},onError:e=>toast.error(apiErr(e))});
  const statusM=useMutation({mutationFn:({id,status})=>updatePOStatus(id,{status}),onSuccess:()=>{toast.success('Status updated');qc.invalidateQueries({queryKey:['pos']});setStatusModal(null);},onError:e=>toast.error(apiErr(e))});

  return (
    <div style={{display:'flex',flexDirection:'column',gap:20}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12}}>
        <div><h2 style={{fontWeight:700,fontSize:20}}>Purchase Orders</h2><p style={{fontSize:13,color:'var(--text3)'}}>{pagination?.total||0} purchase orders</p></div>
        <button className="btn btn-primary" onClick={()=>{setSel(null);setModal('create');}}><Plus size={16}/>New PO</button>
      </div>
      <div className="card card-sm" style={{display:'flex',gap:12,flexWrap:'wrap'}}>
        <SearchBar value={search} onChange={v=>{setSearch(v);setPage(1);}} placeholder="Search PO number, supplier…" style={{flex:'1 1 220px'}}/>
        <select className="sel" style={{width:150}} value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">All Status</option>{PO_STATUS.map(s=><option key={s} value={s} style={{textTransform:'capitalize'}}>{s}</option>)}</select>
      </div>
      <div className="card" style={{padding:0,overflow:'hidden'}}>
        {isLoading?<div style={{display:'flex',justifyContent:'center',padding:60}}><Spinner size={32}/></div>
          :!pos.length?<EmptyState icon={ArrowLeftRight} title="No purchase orders" action={<button className="btn btn-primary btn-sm" onClick={()=>setModal('create')}><Plus size={14}/>New PO</button>}/>
          :(
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>PO #</th><th>Supplier</th><th>Warehouse</th><th>Items</th><th>Total</th><th>Status</th><th>Expected</th><th>Actions</th></tr></thead>
                <tbody>
                  {pos.map(p=>(
                    <tr key={p.id}>
                      <td><span className="mono" style={{fontSize:12,fontWeight:600,color:'var(--primary-l)'}}>{p.po_number}</span></td>
                      <td style={{fontSize:13,fontWeight:500}}>{p.supplier_name}</td>
                      <td style={{fontSize:13}}>{p.warehouse_name}</td>
                      <td style={{fontSize:13,color:'var(--text3)'}}>{p.item_count}</td>
                      <td style={{fontWeight:700}}>{fCurrency(p.total_amount)}</td>
                      <td><Badge status={p.status}/></td>
                      <td style={{fontSize:12,color:'var(--text3)'}}>{fDate(p.expected_date)}</td>
                      <td>
                        <div style={{display:'flex',gap:4}}>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>{setSel(p);setModal('view');}}><Eye size={15}/></button>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>setStatusModal(p)}><Edit2 size={15}/></button>
                          {['draft','cancelled'].includes(p.status)&&<button className="btn btn-ghost btn-icon btn-sm" style={{color:'var(--danger)'}} onClick={()=>setDelId(p.id)}><Trash2 size={15}/></button>}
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
      {modal==='create'&&<POCreateModal open onClose={()=>setModal(null)} onSaved={()=>{setModal(null);qc.invalidateQueries({queryKey:['pos']});}}/>}
      {modal==='view'&&sel&&<PODetail open po={sel} onClose={()=>setModal(null)}/>}
      {statusModal&&(
        <Modal open onClose={()=>setStatusModal(null)} title="Update PO Status" footer={<Button variant="secondary" onClick={()=>setStatusModal(null)}>Close</Button>}>
          <p style={{marginBottom:16,color:'var(--text2)',fontSize:14}}>PO: <strong>{statusModal.po_number}</strong></p>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(110px,1fr))',gap:8}}>
            {PO_STATUS.map(s=>(<button key={s} className={`btn btn-sm ${statusModal.status===s?'btn-primary':'btn-secondary'}`} style={{textTransform:'capitalize'}} disabled={statusM.isPending} onClick={()=>statusM.mutate({id:statusModal.id,status:s})}>{s}</button>))}
          </div>
        </Modal>
      )}
      <ConfirmModal open={!!delId} onClose={()=>setDelId(null)} title="Delete Purchase Order" loading={delM.isPending} message="Delete this purchase order?" onConfirm={()=>delM.mutate(delId)}/>
    </div>
  );
}
