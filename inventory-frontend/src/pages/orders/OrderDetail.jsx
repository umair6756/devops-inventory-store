import { useQuery } from '@tanstack/react-query';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import Badge from '@/components/common/Badge';
import Spinner from '@/components/common/Spinner';
import { getOrder } from '@/api/orders';
import { fCurrency,fDate,fNum } from '@/utils/format';

export default function OrderDetail({open,order,onClose}){
  const {data,isLoading}=useQuery({queryKey:['order',order?.id],queryFn:()=>getOrder(order.id).then(r=>r.data.data.order),enabled:!!order?.id});
  const o=data||order;
  return (
    <Modal open={open} onClose={onClose} title={`Order — ${o?.order_number}`} size="lg" footer={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      {isLoading?<div style={{display:'flex',justifyContent:'center',padding:40}}><Spinner/></div>:(
        <div style={{display:'flex',flexDirection:'column',gap:20}}>
          <div className="g3">
            {[
              {l:'Status',v:<Badge status={o?.status}/>},{l:'Payment',v:<Badge status={o?.payment_status}/>},{l:'Type',v:<span style={{textTransform:'capitalize'}}>{o?.order_type}</span>},
              {l:'Customer',v:o?.customer_name||'Walk-in'},{l:'Warehouse',v:o?.warehouse_name},{l:'Date',v:fDate(o?.created_at)},
              {l:'Subtotal',v:fCurrency(o?.subtotal)},{l:'Tax',v:fCurrency(o?.tax_amount)},{l:'Total',v:<strong style={{color:'var(--success)'}}>{fCurrency(o?.total_amount)}</strong>},
            ].map(({l,v})=>(
              <div key={l} style={{background:'var(--surface2)',borderRadius:'var(--r)',padding:'10px 12px'}}>
                <p style={{fontSize:11,color:'var(--text3)',fontWeight:700,textTransform:'uppercase',marginBottom:4}}>{l}</p>
                <div style={{fontSize:14}}>{v}</div>
              </div>
            ))}
          </div>
          <div>
            <p style={{fontSize:12,fontWeight:700,textTransform:'uppercase',letterSpacing:'.5px',color:'var(--text3)',marginBottom:10}}>Items</p>
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Discount</th><th>Total</th></tr></thead>
              <tbody>
                {(o?.items||[]).map(it=>(
                  <tr key={it.id}><td style={{fontWeight:500}}>{it.product_name}</td><td>{fNum(it.quantity)}</td><td>{fCurrency(it.unit_price)}</td><td style={{color:'var(--text3)'}}>{it.discount||0}%</td><td style={{fontWeight:700}}>{fCurrency(it.total_price)}</td></tr>
                ))}
              </tbody>
            </table></div>
          </div>
          {o?.notes&&<div><p style={{fontSize:12,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',marginBottom:6}}>Notes</p><p style={{fontSize:14,color:'var(--text2)'}}>{o.notes}</p></div>}
        </div>
      )}
    </Modal>
  );
}
