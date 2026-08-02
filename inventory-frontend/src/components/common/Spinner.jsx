export default function Spinner({size=24,className=''}){
  return <span className={`spin ${className}`} style={{display:'inline-block',width:size,height:size,border:'2px solid var(--border)',borderTopColor:'var(--primary)',borderRadius:'50%'}} />;
}
