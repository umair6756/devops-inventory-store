import clsx from 'clsx';
export default function Button({children,variant='primary',size='',icon,loading=false,className='',style={},...p}){
  return (
    <button className={clsx('btn',`btn-${variant}`,size&&`btn-${size}`,className)} disabled={loading||p.disabled} style={style} {...p}>
      {loading
        ? <span className="spin" style={{width:14,height:14,border:'2px solid currentColor',borderTopColor:'transparent',borderRadius:'50%',display:'inline-block'}} />
        : <>{icon&&icon}{children}</>
      }
    </button>
  );
}
