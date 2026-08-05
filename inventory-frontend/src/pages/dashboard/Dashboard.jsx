import { useQuery } from '@tanstack/react-query';
import { getDashboard } from '@/api/analytics';
import StatCard from '@/components/common/StatCard';
import Spinner from '@/components/common/Spinner';
import Badge from '@/components/common/Badge';
import { fCurrency,fDate,fNum } from '@/utils/format';
import { Package,ShoppingCart,DollarSign,AlertTriangle,Warehouse } from 'lucide-react';
import { AreaChart,Area,XAxis,YAxis,CartesianGrid,Tooltip,ResponsiveContainer,BarChart,Bar,PieChart,Pie,Cell } from 'recharts';

const COLORS=['#6366f1','#10b981','#f59e0b','#ef4444','#3b82f6','#8b5cf6'];
const TT=({active,payload,label})=>{
  if(!active||!payload?.length) return null;
  return <div style={{background:'var(--surface2)',border:'1px solid var(--border)',borderRadius:'var(--r)',padding:'9px 13px'}}>
    <p style={{fontSize:12,color:'var(--text3)',marginBottom:3}}>{label}</p>
    {payload.map((p,i)=><p key={i} style={{fontSize:13,fontWeight:600,color:p.color}}>{p.name}: {typeof p.value==='number'&&p.name?.toLowerCase().includes('rev')?fCurrency(p.value):fNum(p.value)}</p>)}
  </div>;
};

export default function Dashboard(){
  const {data,isLoading}=useQuery({queryKey:['dashboard'],queryFn:()=>getDashboard().then(r=>r.data.data),refetchInterval:60000});
  if(isLoading) return <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:400}}><Spinner size={36}/></div>;
  const {summary={},recent_orders=[],top_products=[],revenue_by_month=[],orders_by_status=[],category_breakdown=[]}=data||{};
  return (
    <div style={{display:'flex',flexDirection:'column',gap:24}}>
      {/* KPIs */}
      <div className="gauto">
        <StatCard title="Total Products"  value={summary.total_products}  icon={Package}       color="primary"/>
        <StatCard title="Total Orders"    value={summary.total_orders}    icon={ShoppingCart}  color="info"/>
        <StatCard title="Total Revenue"   value={summary.total_revenue}   icon={DollarSign}    color="success" fmt={fCurrency}/>
        <StatCard title="Stock Value"     value={summary.stock_value}     icon={Warehouse}     color="warning" fmt={fCurrency}/>
        <StatCard title="Low Stock Items" value={summary.low_stock_items} icon={AlertTriangle} color="danger"/>
      </div>

      {/* Revenue Chart */}
      <div className="card">
        <h3 style={{fontWeight:700,fontSize:16,marginBottom:6}}>Revenue Overview (12 months)</h3>
        <p style={{fontSize:13,color:'var(--text3)',marginBottom:20}}>Monthly revenue trend</p>
        <ResponsiveContainer width="100%" height={230}>
          <AreaChart data={revenue_by_month}>
            <defs>
              <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#6366f1" stopOpacity={.28}/>
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
            <XAxis dataKey="month" tick={{fill:'var(--text3)',fontSize:11}} axisLine={false} tickLine={false}/>
            <YAxis tick={{fill:'var(--text3)',fontSize:11}} axisLine={false} tickLine={false} tickFormatter={v=>`${(v/1000).toFixed(0)}k`}/>
            <Tooltip content={<TT/>}/>
            <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#6366f1" strokeWidth={2.5} fill="url(#rg)"/>
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Two columns */}
      <div className="g2">
        <div className="card">
          <h3 style={{fontWeight:700,fontSize:16,marginBottom:18}}>Orders by Status</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={orders_by_status} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={75}>
                {orders_by_status.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
              </Pie>
              <Tooltip formatter={v=>[fNum(v)]}/>
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3 style={{fontWeight:700,fontSize:16,marginBottom:18}}>Inventory by Category</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={category_breakdown.slice(0,5)} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false}/>
              <XAxis type="number" tick={{fill:'var(--text3)',fontSize:11}} axisLine={false} tickLine={false}/>
              <YAxis type="category" dataKey="category" tick={{fill:'var(--text2)',fontSize:12}} axisLine={false} tickLine={false} width={90}/>
              <Tooltip content={<TT/>}/>
              <Bar dataKey="total_stock" name="Stock" fill="#6366f1" radius={[0,4,4,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tables */}
      <div className="g2">
        <div className="card" style={{padding:0,overflow:'hidden'}}>
          <div style={{padding:'18px 20px 14px',borderBottom:'1px solid var(--border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <h3 style={{fontWeight:700,fontSize:15}}>Recent Orders</h3>
            <a href="/orders" style={{fontSize:13,color:'var(--primary-l)'}}>View all →</a>
          </div>
          {recent_orders.map(o=>(
            <div key={o.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'11px 20px',borderBottom:'1px solid var(--border)'}}>
              <div>
                <p style={{fontSize:13,fontWeight:600,fontFamily:'var(--mono)'}}>{o.order_number}</p>
                <p style={{fontSize:12,color:'var(--text3)'}}>{o.customer_name||'Walk-in'} · {fDate(o.created_at)}</p>
              </div>
              <div style={{textAlign:'right'}}>
                <p style={{fontSize:13,fontWeight:700}}>{fCurrency(o.total_amount)}</p>
                <Badge status={o.status}/>
              </div>
            </div>
          ))}
          {!recent_orders.length&&<p style={{padding:20,color:'var(--text3)',fontSize:13}}>No orders yet</p>}
        </div>

        <div className="card" style={{padding:0,overflow:'hidden'}}>
          <div style={{padding:'18px 20px 14px',borderBottom:'1px solid var(--border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <h3 style={{fontWeight:700,fontSize:15}}>Top Products</h3>
            <a href="/products" style={{fontSize:13,color:'var(--primary-l)'}}>View all →</a>
          </div>
          {top_products.map((p,i)=>(
            <div key={p.id} style={{display:'flex',alignItems:'center',gap:11,padding:'11px 20px',borderBottom:'1px solid var(--border)'}}>
              <span style={{width:22,height:22,borderRadius:'50%',background:'var(--primary-m)',color:'var(--primary-l)',fontSize:11,fontWeight:700,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>{i+1}</span>
              {p.thumbnail?<img src={p.thumbnail} alt="" style={{width:34,height:34,borderRadius:'var(--r-sm)',objectFit:'cover',border:'1px solid var(--border)'}}/>:<div style={{width:34,height:34,borderRadius:'var(--r-sm)',background:'var(--surface3)',display:'flex',alignItems:'center',justifyContent:'center'}}><Package size={15} color="var(--text3)"/></div>}
              <div style={{flex:1,minWidth:0}}>
                <p style={{fontSize:13,fontWeight:600,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{p.name}</p>
                <p style={{fontSize:12,color:'var(--text3)'}}>{fNum(p.total_sold)} sold</p>
              </div>
              <span style={{fontSize:13,fontWeight:700,color:'var(--success)'}}>{fCurrency(p.revenue)}</span>
            </div>
          ))}
          {!top_products.length&&<p style={{padding:20,color:'var(--text3)',fontSize:13}}>No sales data yet</p>}
        </div>
      </div>
    </div>
  );
}
