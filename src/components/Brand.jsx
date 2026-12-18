import React from 'react';
export function BrandLogo() {
 return <img className="brand-logo" src={import.meta.env.BASE_URL+'images/nahjul-balagha-logo.png'} alt="Nahjul Balagha — The Digital Library" width="2172" height="724"/>;
}
export default function Brand({navigate}) {
 return <a className="brand" href="#" aria-label="Nahjul Balagha home" onClick={event=>{event.preventDefault();navigate('Home')}}><BrandLogo/></a>;
}
