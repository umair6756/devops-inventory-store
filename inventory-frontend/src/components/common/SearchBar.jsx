import { Search, X } from 'lucide-react';
export default function SearchBar({value,onChange,placeholder='Search…',style={}}){
  return (
    <div style={{position:'relative',...style}}>
      <Search size={14} style={{position:'absolute',left:11,top:'50%',transform:'translateY(-50%)',color:'var(--text3)',pointerEvents:'none'}}/>
      <input className="inp" style={{paddingLeft:34,paddingRight:value?32:13}} placeholder={placeholder} value={value} onChange={e=>onChange(e.target.value)}/>
      {value&&<button onClick={()=>onChange('')} style={{position:'absolute',right:9,top:'50%',transform:'translateY(-50%)',background:'none',border:'none',cursor:'pointer',color:'var(--text3)',padding:2}}><X size={13}/></button>}
    </div>
  );
}
