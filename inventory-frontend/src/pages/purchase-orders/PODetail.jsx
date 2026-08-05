import { useQuery } from '@tanstack/react-query';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import Badge from '@/components/common/Badge';
import Spinner from '@/components/common/Spinner';
import { getPurchaseOrder } from '@/api/suppliers';
import { fCurrency,fDate,fNum } from '@/utils/format';

export default function PODetail({open,po,onClose}){
  const {data,isLoading}=useQuery({queryKey:['po',po?.id],queryFn:()=>getPurchaseOrder(po.id).then(r=>r.data.data.purchase_order),enabled:!!po?.id});
  const p=data||po;
  return (
    <Modal open={open} onClose={onClose} title={`Purchase Order — ${p?.po_number}`} size="lg" footer={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      {isLoading?<div style={{display:'flex',justifyContent:'center',padding:40}}><Spinner/></div>:(
        <div style={{display:'flex',flexDirection:'column',gap:20}}>
          <div className="g3">
            {[{l:'Status',v:<Badge status={p?.status}/>},{l:'Supplier',v:p?.supplier_name},{l:'Warehouse',v:p?.warehouse_name},
              {l:'Expected',v:fDate(p?.expected_date)},{l:'Created',v:fDate(p?.created_at)},{l:'Total',v:<strong style={{color:'var(--success)'}}>{fCurrency(p?.total_amount)}</strong>}].map(({l,v})=>(
              <div key={l} style={{background:'var(--surface2)',borderRadius:'var(--r)',padding:'10px 12px'}}>
                <p style={{fontSize:11,color:'var(--text3)',fontWeight:700,textTransform:'uppercase',marginBottom:4}}>{l}</p>
                <div style={{fontSize:14}}>{v}</div>
              </div>
            ))}
          </div>
          <div>
            <p style={{fontSize:12,fontWeight:700,textTransform:'uppercase',letterSpacing:'.5px',color:'var(--text3)',marginBottom:10}}>Items</p>
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr><th>Product</th><th>Ordered</th><th>Received</th><th>Unit Cost</th><th>Total</th></tr></thead>
              <tbody>
                {(p?.items||[]).map(it=>(
                  <tr key={it.id}><td style={{fontWeight:500}}>{it.product_name}</td><td>{fNum(it.quantity_ordered)} {it.unit}</td><td>{fNum(it.quantity_received)} {it.unit}</td><td>{fCurrency(it.unit_cost)}</td><td style={{fontWeight:700}}>{fCurrency(it.total_cost)}</td></tr>
                ))}
              </tbody>
            </table></div>
          </div>
          {p?.notes&&<div><p style={{fontSize:12,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',marginBottom:6}}>Notes</p><p style={{fontSize:14,color:'var(--text2)'}}>{p.notes}</p></div>}
        </div>
      )}
    </Modal>
  );
}
