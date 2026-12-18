import React from 'react';
export function BrandLogo({dark=false}) {
 const asset=dark?'nahjul-balagha-logo-dark.png':'nahjul-balagha-logo-transparent.png';
 return <img className="brand-logo" src={import.meta.env.BASE_URL+'images/'+asset} alt="Nahjul Balagha — The Digital Library" width="2172" height="724"/>;
}
export default function Brand({navigate,dark=false}) {
 return <a className="brand" href="#" aria-label="Nahjul Balagha home" onClick={event=>{event.preventDefault();navigate('Home')}}><BrandLogo dark={dark}/></a>;
}
