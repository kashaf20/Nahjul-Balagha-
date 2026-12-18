import React from 'react';
export function BrandLogo({dark=false,priority=true}) {
 const asset=dark?'nahjul-balagha-logo-dark-660.webp':'nahjul-balagha-logo-light-660.webp';
 return <img className="brand-logo" src={import.meta.env.BASE_URL+'images/'+asset} alt="Nahjul Balagha — The Digital Library" width="660" height="220" loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'low'} decoding="async"/>;
}
export default function Brand({navigate,dark=false,priority=true}) {
 return <a className="brand" href="#" aria-label="Nahjul Balagha home" onClick={event=>{event.preventDefault();navigate('Home')}}><BrandLogo dark={dark} priority={priority}/></a>;
}
