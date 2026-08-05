import { ChevronLeft, ChevronRight } from 'lucide-react';
export default function Pagination({pagination,onPageChange}){
  if(!pagination||pagination.totalPages<=1) return null;
  const {page,totalPages,total,limit}=pagination;
  const from=(page-1)*limit+1, to=Math.min(page*limit,total);
  let start=Math.max(1,page-2), end=Math.min(totalPages,page+2);
  if(end-start<4){start=Math.max(1,end-4);end=Math.min(totalPages,start+4);}
  const pages=[];
  for(let i=start;i<=end;i++) pages.push(i);
  return (
    <div className="page-wrap">
      <span style={{fontSize:13,color:'var(--text3)'}}>Showing {from}–{to} of {total}</span>
      <div style={{display:'flex',gap:4,alignItems:'center'}}>
        <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>onPageChange(page-1)} disabled={!pagination.hasPrevPage}><ChevronLeft size={15}/></button>
        {start>1&&<><button className="btn btn-ghost btn-sm" onClick={()=>onPageChange(1)}>1</button><span style={{color:'var(--text3)'}}>…</span></>}
        {pages.map(p=><button key={p} className={`btn btn-sm ${p===page?'btn-primary':'btn-ghost'}`} onClick={()=>onPageChange(p)}>{p}</button>)}
        {end<totalPages&&<><span style={{color:'var(--text3)'}}>…</span><button className="btn btn-ghost btn-sm" onClick={()=>onPageChange(totalPages)}>{totalPages}</button></>}
        <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>onPageChange(page+1)} disabled={!pagination.hasNextPage}><ChevronRight size={15}/></button>
      </div>
    </div>
  );
}
