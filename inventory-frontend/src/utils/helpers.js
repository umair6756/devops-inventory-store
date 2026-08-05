export const statusClass = s => {
  const m = {
    active:'b-success',inactive:'b-neutral',suspended:'b-danger',blacklisted:'b-danger',discontinued:'b-neutral',
    pending:'b-warning',confirmed:'b-info',processing:'b-primary',shipped:'b-info',delivered:'b-success',cancelled:'b-danger',returned:'b-warning',
    draft:'b-neutral',sent:'b-info',received:'b-success',partial:'b-warning',
    unpaid:'b-danger',paid:'b-success',refunded:'b-warning',
    info:'b-info',warning:'b-warning',error:'b-danger',success:'b-success',alert:'b-warning',
  };
  return m[s]||'b-neutral';
};
export const apiErr = e => {
  const r = e?.response?.data;
  if(!r) return e?.message||'Something went wrong';
  if(r.errors?.length) return r.errors.map(x=>x.message||x.msg).join(', ');
  return r.message||'Something went wrong';
};
export const ROLES         = ['admin','manager','staff','viewer'];
export const ORDER_STATUS  = ['pending','confirmed','processing','shipped','delivered','cancelled','returned'];
export const PO_STATUS     = ['draft','sent','confirmed','partial','received','cancelled'];
export const PAY_METHODS   = ['cash','bank_transfer','cheque','credit','other'];
export const STOCK_TYPES   = ['purchase','sale','adjustment','transfer_in','transfer_out','return','damage','expired'];
