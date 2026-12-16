import React from 'react';
import image from './gakuro-fantasia-debug-card.webp';

export default function FantasiaCardArt(){
 return <img loading="lazy" decoding="async" src={image} alt="" className="h-7 w-16 md:h-10 md:w-24 rounded-lg object-cover object-[center_35%]" />;
}
