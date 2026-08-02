import { useEffect } from 'react';
import { X } from 'lucide-react';
import clsx from 'clsx';
export default function Modal({open,onClose,title,children,footer,size=''}){
  useEffect(()=>{
    document.body.style.overflow = open ? 'hidden' : '';
    return ()=>{ document.body.style.overflow=''; };
  },[open]);
  if(!open) return null;
  return (
    <div className="overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className={clsx('modal',size&&`modal-${size}`)}>
        <div className="modal-hd">
          <h3 style={{fontSize:18,fontWeight:700}}>{title}</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><X size={18}/></button>
        </div>
        <div className="modal-bd">{children}</div>
        {footer&&<div className="modal-ft">{footer}</div>}
      </div>
    </div>
  );
}
