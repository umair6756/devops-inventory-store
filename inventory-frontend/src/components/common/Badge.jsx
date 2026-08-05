import { statusClass } from '@/utils/helpers';
export default function Badge({status,children,cls}){
  return <span className={`badge ${cls||statusClass(status)}`}>{children||status}</span>;
}
