import { Package } from 'lucide-react';
export default function EmptyState({icon:Icon=Package,title='No data found',message='',action}){
  return (
    <div className="empty">
      <Icon size={52}/>
      <h3>{title}</h3>
      {message&&<p style={{color:'var(--text3)',fontSize:14}}>{message}</p>}
      {action}
    </div>
  );
}
