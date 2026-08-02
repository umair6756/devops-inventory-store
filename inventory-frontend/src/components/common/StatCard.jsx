import { TrendingUp, TrendingDown } from 'lucide-react';
import { fNum } from '@/utils/format';
const COLORS = {
  primary:{bg:'var(--primary-m)',c:'var(--primary-l)'},
  success:{bg:'var(--success-m)',c:'var(--success)'},
  warning:{bg:'var(--warning-m)',c:'var(--warning)'},
  danger:{bg:'var(--danger-m)',c:'var(--danger)'},
  info:{bg:'var(--info-m)',c:'var(--info)'},
};
export default function StatCard({title,value,icon:Icon,color='primary',trend,fmt}){
  const c=COLORS[color]||COLORS.primary;
  return (
    <div className="card card-hover fade-in">
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:14}}>
        <div>
          <p style={{fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'.6px',color:'var(--text3)',marginBottom:8}}>{title}</p>
          <p style={{fontSize:28,fontWeight:800,lineHeight:1}}>{fmt?fmt(value):fNum(value)}</p>
        </div>
        {Icon&&<div style={{background:c.bg,borderRadius:'var(--r)',padding:11,display:'flex',alignItems:'center',justifyContent:'center'}}><Icon size={22} color={c.c}/></div>}
      </div>
      {trend!==undefined&&(
        <div style={{display:'flex',alignItems:'center',gap:5,marginTop:6}}>
          {trend>=0?<TrendingUp size={13} color="var(--success)"/>:<TrendingDown size={13} color="var(--danger)"/>}
          <span style={{fontSize:12,color:trend>=0?'var(--success)':'var(--danger)',fontWeight:600}}>{trend>=0?'+':''}{trend}%</span>
          <span style={{fontSize:12,color:'var(--text3)'}}>vs last month</span>
        </div>
      )}
    </div>
  );
}
