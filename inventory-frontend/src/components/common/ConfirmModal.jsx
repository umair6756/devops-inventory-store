import Modal from './Modal';
import Button from './Button';
import { AlertTriangle } from 'lucide-react';
export default function ConfirmModal({open,onClose,onConfirm,title='Confirm Delete',message,loading}){
  return (
    <Modal open={open} onClose={onClose} title={title}
      footer={<><Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button><Button variant="danger" loading={loading} onClick={onConfirm}>Delete</Button></>}
    >
      <div style={{display:'flex',gap:14,alignItems:'flex-start'}}>
        <AlertTriangle size={22} color="var(--danger)" style={{flexShrink:0,marginTop:2}}/>
        <p style={{color:'var(--text2)',lineHeight:1.6,fontSize:14}}>{message}</p>
      </div>
    </Modal>
  );
}
