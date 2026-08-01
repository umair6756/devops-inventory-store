import { format, formatDistanceToNow, parseISO } from 'date-fns';
export const fCurrency = (v,cur='PKR') => new Intl.NumberFormat('en-PK',{style:'currency',currency:cur,maximumFractionDigits:0}).format(v||0);
export const fNum      = v => new Intl.NumberFormat('en').format(v||0);
export const fDate     = d => { if(!d) return '—'; try{ return format(typeof d==='string'?parseISO(d):d,'MMM dd, yyyy'); }catch{return '—';} };
export const fDateTime = d => { if(!d) return '—'; try{ return format(typeof d==='string'?parseISO(d):d,'MMM dd, yyyy HH:mm'); }catch{return '—';} };
export const fAgo      = d => { if(!d) return '—'; try{ return formatDistanceToNow(typeof d==='string'?parseISO(d):d,{addSuffix:true}); }catch{return '—';} };
export const fPct      = v => `${(+v||0).toFixed(1)}%`;
export const initials  = (n='') => n.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();
