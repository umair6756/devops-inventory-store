import { useState } from 'react';
import { useQuery,useMutation,useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus,Edit2,Trash2,Truck,Star } from 'lucide-react';
import { getSuppliers,deleteSupplier } from '@/api/suppliers';
import SearchBar from '@/components/common/SearchBar';
import Pagination from '@/components/common/Pagination';
import ConfirmModal from '@/components/common/ConfirmModal';
import Badge from '@/components/common/Badge';
import EmptyState from '@/components/common/EmptyState';
import Spinner from '@/components/common/Spinner';
import { apiErr } from '@/utils/helpers';
import SupplierModal from './SupplierModal';

export default function Suppliers(){
  const qc=useQueryClient();
  const [page,setPage]=useState(1);
  const [search,setSearch]=useState('');
  const [status,setStatus]=useState('');
  const [modal,setModal]=useState(false);
  const [sel,setSel]=useState(null);
  const [delId,setDelId]=useState(null);

  const {data,isLoading}=useQuery({queryKey:['suppliers',page,search,status],queryFn:()=>getSuppliers({page,limit:10,search,status}).then(r=>r.data),placeholderData:p=>p});
  const suppliers=data?.data||[]; const pagination=data?.pagination;

  const delM=useMutation({mutationFn:deleteSupplier,onSuccess:()=>{toast.success('Deleted');qc.invalidateQueries({queryKey:['suppliers']});setDelId(null);},onError:e=>toast.error(apiErr(e))});

  return (
    <div style={{display:'flex',flexDirection:'column',gap:20}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12}}>
        <div><h2 style={{fontWeight:700,fontSize:20}}>Suppliers</h2><p style={{fontSize:13,color:'var(--text3)'}}>{pagination?.total||0} suppliers</p></div>
        <button className="btn btn-primary" onClick={()=>{setSel(null);setModal(true);}}><Plus size={16}/>Add Supplier</button>
      </div>
      <div className="card card-sm" style={{display:'flex',gap:12,flexWrap:'wrap'}}>
        <SearchBar value={search} onChange={v=>{setSearch(v);setPage(1);}} placeholder="Search suppliers…" style={{flex:'1 1 220px'}}/>
        <select className="sel" style={{width:140}} value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">All Status</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="blacklisted">Blacklisted</option></select>
      </div>
      <div className="card" style={{padding:0,overflow:'hidden'}}>
        {isLoading?<div style={{display:'flex',justifyContent:'center',padding:60}}><Spinner size={32}/></div>
          :!suppliers.length?<EmptyState icon={Truck} title="No suppliers" action={<button className="btn btn-primary btn-sm" onClick={()=>setModal(true)}><Plus size={14}/>Add</button>}/>
          :(
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>Supplier</th><th>Contact</th><th>Email</th><th>Phone</th><th>Rating</th><th>Orders</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {suppliers.map(s=>(
                    <tr key={s.id}>
                      <td><p style={{fontWeight:600}}>{s.company_name}</p><p className="mono" style={{fontSize:11,color:'var(--text3)'}}>{s.code}</p></td>
                      <td style={{fontSize:13}}>{s.contact_person}</td>
                      <td style={{fontSize:13,color:'var(--text2)'}}>{s.email}</td>
                      <td style={{fontSize:13}}>{s.phone}</td>
                      <td>{s.rating?<div style={{display:'flex',alignItems:'center',gap:4}}><Star size={12} color="var(--warning)" fill="var(--warning)"/><span style={{fontSize:13,fontWeight:600}}>{s.rating}</span></div>:<span style={{color:'var(--text3)',fontSize:13}}>—</span>}</td>
                      <td style={{fontSize:13}}>{s.total_orders||0}</td>
                      <td><Badge status={s.status}/></td>
                      <td>
                        <div style={{display:'flex',gap:4}}>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>{setSel(s);setModal(true);}}><Edit2 size={15}/></button>
                          <button className="btn btn-ghost btn-icon btn-sm" style={{color:'var(--danger)'}} onClick={()=>setDelId(s.id)}><Trash2 size={15}/></button>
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
      {modal&&<SupplierModal open onClose={()=>setModal(false)} supplier={sel} onSaved={()=>{setModal(false);qc.invalidateQueries({queryKey:['suppliers']});}}/>}
      <ConfirmModal open={!!delId} onClose={()=>setDelId(null)} title="Delete Supplier" loading={delM.isPending} message="Delete this supplier?" onConfirm={()=>delM.mutate(delId)}/>
    </div>
  );
}
