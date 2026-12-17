import React from 'react';
import {Home,ChevronRight} from 'lucide-react';
export default function Breadcrumbs({items=[],navigate}) {
 return <nav className="breadcrumbs" aria-label="Breadcrumb"><button aria-label="Go to home" onClick={()=>navigate('Home')}><Home size={16}/></button>{items.map((item,i)=><React.Fragment key={i}><ChevronRight size={13}/>{item.action?<button onClick={item.action}>{item.label}</button>:<span aria-current="page">{item.label}</span>}</React.Fragment>)}</nav>;
}
