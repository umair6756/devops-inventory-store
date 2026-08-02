import { useState } from 'react';
import { useQuery,useMutation,useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus,Edit2,Trash2,Package,Eye } from 'lucide-react';
import { getProducts,deleteProduct,getCategories } from '@/api/products';
import Badge from '@/components/common/Badge';
import Pagination from '@/components/common/Pagination';
import SearchBar from '@/components/common/SearchBar';
import ConfirmModal from '@/components/common/ConfirmModal';
import EmptyState from '@/components/common/EmptyState';
import Spinner from '@/components/common/Spinner';
import { fCurrency,fNum } from '@/utils/format';
import { apiErr } from '@/utils/helpers';
import ProductModal from './ProductModal';

export default function Products(){
  const qc=useQueryClient();
  const [page,setPage]=useState(1);
  const [search,setSearch]=useState('');
  const [catId,setCatId]=useState('');
  const [status,setStatus]=useState('');
  const [modal,setModal]=useState(null);
  const [sel,setSel]=useState(null);
  const [delId,setDelId]=useState(null);

  const {data,isLoading}=useQuery({queryKey:['products',page,search,catId,status],queryFn:()=>getProducts({page,limit:10,search,category_id:catId,status}).then(r=>r.data),placeholderData:p=>p});
  const {data:catD}=useQuery({queryKey:['cats'],queryFn:()=>getCategories().then(r=>r.data.data)});
  const products=data?.data||[];
  const pagination=data?.pagination;
  const cats=catD?.categories||[];

  const delM=useMutation({mutationFn:deleteProduct,onSuccess:()=>{toast.success('Deleted');qc.invalidateQueries({queryKey:['products']});setDelId(null);},onError:e=>toast.error(apiErr(e))});

  return (
    <div style={{display:'flex',flexDirection:'column',gap:20}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12}}>
        <div><h2 style={{fontWeight:700,fontSize:20}}>Products</h2><p style={{fontSize:13,color:'var(--text3)'}}>{fNum(pagination?.total||0)} products</p></div>
        <button className="btn btn-primary" onClick={()=>{setSel(null);setModal('form');}}><Plus size={16}/>Add Product</button>
      </div>

      <div className="card card-sm" style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'center'}}>
        <SearchBar value={search} onChange={v=>{setSearch(v);setPage(1);}} placeholder="Search by name, SKU, barcode…" style={{flex:'1 1 220px'}}/>
        <select className="sel" style={{width:170}} value={catId} onChange={e=>{setCatId(e.target.value);setPage(1);}}>
          <option value="">All Categories</option>{cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="sel" style={{width:130}} value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}>
          <option value="">All Status</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="discontinued">Discontinued</option>
        </select>
      </div>

      <div className="card" style={{padding:0,overflow:'hidden'}}>
        {isLoading?<div style={{display:'flex',justifyContent:'center',padding:60}}><Spinner size={32}/></div>
          :!products.length?<EmptyState icon={Package} title="No products" action={<button className="btn btn-primary btn-sm" onClick={()=>setModal('form')}><Plus size={14}/>Add Product</button>}/>
          :(
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Cost</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {products.map(p=>(
                    <tr key={p.id}>
                      <td>
                        <div style={{display:'flex',alignItems:'center',gap:10}}>
                          {p.primary_image||p.thumbnail?<img src={p.primary_image||p.thumbnail} alt="" style={{width:36,height:36,borderRadius:'var(--r-sm)',objectFit:'cover',border:'1px solid var(--border)'}}/>
                            :<div style={{width:36,height:36,borderRadius:'var(--r-sm)',background:'var(--surface3)',display:'flex',alignItems:'center',justifyContent:'center'}}><Package size={15} color="var(--text3)"/></div>}
                          <div><p style={{fontWeight:600,fontSize:14}}>{p.name}</p>{p.brand&&<p style={{fontSize:11,color:'var(--text3)'}}>{p.brand}</p>}</div>
                        </div>
                      </td>
                      <td><span className="mono" style={{fontSize:12,color:'var(--text2)'}}>{p.sku}</span></td>
                      <td style={{fontSize:13}}>{p.category_name||'—'}</td>
                      <td style={{fontWeight:600}}>{fCurrency(p.cost_price)}</td>
                      <td style={{fontWeight:600,color:'var(--success)'}}>{fCurrency(p.selling_price)}</td>
                      <td><span style={{fontWeight:700,color:p.total_stock<=5?'var(--danger)':p.total_stock<=10?'var(--warning)':'var(--text)'}}>{fNum(p.total_stock||0)}</span></td>
                      <td><Badge status={p.status}/></td>
                      <td>
                        <div style={{display:'flex',gap:4}}>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>{setSel(p);setModal('form');}}><Edit2 size={15}/></button>
                          <button className="btn btn-ghost btn-icon btn-sm" style={{color:'var(--danger)'}} onClick={()=>setDelId(p.id)}><Trash2 size={15}/></button>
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

      {modal==='form'&&<ProductModal open onClose={()=>setModal(null)} product={sel} onSaved={()=>{setModal(null);qc.invalidateQueries({queryKey:['products']});}}/>}
      <ConfirmModal open={!!delId} onClose={()=>setDelId(null)} title="Delete Product" loading={delM.isPending} message="Are you sure? This cannot be undone." onConfirm={()=>delM.mutate(delId)}/>
    </div>
  );
}
