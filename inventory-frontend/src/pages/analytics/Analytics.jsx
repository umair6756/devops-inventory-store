import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getSalesReport,getInventoryReport,getSupplierReport } from '@/api/analytics';
import Spinner from '@/components/common/Spinner';
import { fCurrency,fDate,fNum } from '@/utils/format';
import { BarChart,Bar,XAxis,YAxis,CartesianGrid,Tooltip,ResponsiveContainer } from 'recharts';
import { TrendingUp,Package,Truck } from 'lucide-react';

const tabStyle=active=>({padding:'8px 18px',borderRadius:'var(--r)',fontSize:14,fontWeight:600,background:active?'var(--primary)':'transparent',color:active?'#fff':'var(--text2)',border:'1px solid',borderColor:active?'var(--primary)':'var(--border)',cursor:'pointer',transition:'all 150ms'});

export default function Analytics(){
  const [tab,setTab]=useState('sales');
  const [from,setFrom]=useState('');
  const [to,setTo]=useState('');
  const [groupBy,setGroupBy]=useState('day');

  const salesQ=useQuery({queryKey:['sales-report',from,to,groupBy],queryFn:()=>getSalesReport({from,to,group_by:groupBy}).then(r=>r.data.data),enabled:tab==='sales'});
  const invQ=useQuery({queryKey:['inv-report'],queryFn:()=>getInventoryReport().then(r=>r.data.data),enabled:tab==='inventory'});
  const supQ=useQuery({queryKey:['sup-report'],queryFn:()=>getSupplierReport().then(r=>r.data.data),enabled:tab==='suppliers'});

  return (
    <div style={{display:'flex',flexDirection:'column',gap:24}}>
      <div><h2 style={{fontWeight:700,fontSize:20}}>Analytics & Reports</h2><p style={{fontSize:13,color:'var(--text3)'}}>Detailed business insights</p></div>

      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
        {[['sales','Sales Report',TrendingUp],['inventory','Inventory Report',Package],['suppliers','Supplier Report',Truck]].map(([key,label,Icon])=>(
          <button key={key} style={tabStyle(tab===key)} onClick={()=>setTab(key)}><Icon size={15} style={{marginRight:6,verticalAlign:'middle'}}/>{label}</button>
        ))}
      </div>

      {tab==='sales'&&(
        <div style={{display:'flex',flexDirection:'column',gap:20}}>
          <div className="card card-sm" style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'center'}}>
            <div className="fg" style={{margin:0}}><label className="lbl">From</label><input type="date" className="inp" value={from} onChange={e=>setFrom(e.target.value)}/></div>
            <div className="fg" style={{margin:0}}><label className="lbl">To</label><input type="date" className="inp" value={to} onChange={e=>setTo(e.target.value)}/></div>
            <div className="fg" style={{margin:0}}><label className="lbl">Group By</label><select className="sel" value={groupBy} onChange={e=>setGroupBy(e.target.value)}><option value="day">Day</option><option value="week">Week</option><option value="month">Month</option></select></div>
          </div>
          {salesQ.isLoading?<div style={{display:'flex',justifyContent:'center',padding:60}}><Spinner size={32}/></div>:(
            <div style={{display:'flex',flexDirection:'column',gap:20}}>
              <div className="card">
                <h3 style={{fontWeight:700,marginBottom:20}}>Revenue & Orders Trend</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={salesQ.data?.sales||[]}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                    <XAxis dataKey="period" tick={{fill:'var(--text3)',fontSize:11}}/>
                    <YAxis tick={{fill:'var(--text3)',fontSize:11}} tickFormatter={v=>`${(v/1000).toFixed(0)}k`}/>
                    <Tooltip formatter={(v,n)=>[n==='revenue'?fCurrency(v):fNum(v),n]} contentStyle={{background:'var(--surface2)',border:'1px solid var(--border)',borderRadius:'var(--r)'}}/>
                    <Bar dataKey="revenue" name="revenue" fill="#6366f1" radius={[4,4,0,0]}/>
                    <Bar dataKey="order_count" name="orders" fill="#10b981" radius={[4,4,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="card" style={{padding:0,overflow:'hidden'}}>
                <div style={{padding:'16px 20px',borderBottom:'1px solid var(--border)'}}><h3 style={{fontWeight:700,fontSize:15}}>Top Selling Products</h3></div>
                <div className="tbl-wrap"><table className="tbl">
                  <thead><tr><th>#</th><th>Product</th><th>SKU</th><th>Qty Sold</th><th>Revenue</th></tr></thead>
                  <tbody>
                    {(salesQ.data?.top_items||[]).map((p,i)=>(<tr key={i}><td style={{color:'var(--text3)'}}>{i+1}</td><td style={{fontWeight:500}}>{p.name}</td><td className="mono" style={{fontSize:12}}>{p.sku}</td><td>{fNum(p.qty_sold)}</td><td style={{fontWeight:700,color:'var(--success)'}}>{fCurrency(p.revenue)}</td></tr>))}
                    {!salesQ.data?.top_items?.length&&<tr><td colSpan={5} style={{textAlign:'center',color:'var(--text3)',padding:24}}>No data for selected period</td></tr>}
                  </tbody>
                </table></div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab==='inventory'&&(invQ.isLoading?<div style={{display:'flex',justifyContent:'center',padding:60}}><Spinner size={32}/></div>:(
        <div style={{display:'flex',flexDirection:'column',gap:20}}>
          <div className="gauto">
            {[{l:'Total Products',v:fNum(invQ.data?.overview?.total_products)},{l:'Total Units',v:fNum(invQ.data?.overview?.total_units)},{l:'Stock Value',v:fCurrency(invQ.data?.overview?.total_value)}].map(({l,v})=>(
              <div key={l} className="card"><p style={{fontSize:11,color:'var(--text3)',fontWeight:700,textTransform:'uppercase',marginBottom:8}}>{l}</p><p style={{fontSize:24,fontWeight:800}}>{v}</p></div>
            ))}
          </div>
          <div className="card" style={{padding:0,overflow:'hidden'}}>
            <div style={{padding:'16px 20px',borderBottom:'1px solid var(--border)'}}><h3 style={{fontWeight:700,fontSize:15}}>Low Stock Items</h3></div>
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr><th>Product</th><th>SKU</th><th>On Hand</th><th>Reorder Level</th><th>Warehouse</th><th>Location</th></tr></thead>
              <tbody>
                {(invQ.data?.low_stock_items||[]).map((p,i)=>(<tr key={i}><td style={{fontWeight:500}}>{p.name}</td><td className="mono" style={{fontSize:12}}>{p.sku}</td><td style={{fontWeight:700,color:'var(--danger)'}}>{fNum(p.quantity_on_hand)}</td><td style={{color:'var(--text3)'}}>{fNum(p.reorder_level)}</td><td>{p.warehouse}</td><td style={{color:'var(--text3)'}}>{p.location||'—'}</td></tr>))}
                {!invQ.data?.low_stock_items?.length&&<tr><td colSpan={6} style={{textAlign:'center',color:'var(--success)',padding:24}}>✅ All stock levels are healthy</td></tr>}
              </tbody>
            </table></div>
          </div>
        </div>
      ))}

      {tab==='suppliers'&&(supQ.isLoading?<div style={{display:'flex',justifyContent:'center',padding:60}}><Spinner size={32}/></div>:(
        <div className="card" style={{padding:0,overflow:'hidden'}}>
          <div style={{padding:'16px 20px',borderBottom:'1px solid var(--border)'}}><h3 style={{fontWeight:700,fontSize:15}}>Supplier Performance</h3></div>
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr><th>Supplier</th><th>Code</th><th>Total Orders</th><th>Total Spend</th><th>Last Order</th><th>Rating</th><th>Status</th></tr></thead>
            <tbody>
              {(supQ.data?.suppliers||[]).map((s,i)=>(<tr key={i}><td style={{fontWeight:600}}>{s.company_name}</td><td className="mono" style={{fontSize:12}}>{s.code}</td><td>{fNum(s.total_orders)}</td><td style={{fontWeight:700,color:'var(--success)'}}>{fCurrency(s.total_spend)}</td><td style={{fontSize:13,color:'var(--text3)'}}>{fDate(s.last_order_date)}</td><td>{s.rating||'—'}</td><td><span className={`badge ${s.status==='active'?'b-success':s.status==='blacklisted'?'b-danger':'b-neutral'}`}>{s.status}</span></td></tr>))}
            </tbody>
          </table></div>
        </div>
      ))}
    </div>
  );
}
