import { SVGAttributes } from 'react';

/**
 * Marca de FutbolPro: el círculo central y la línea de medio campo. Geometría
 * del campo en lugar de un balón genérico.
 */
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="1.5" y="1.5" width="29" height="29" rx="3" stroke="currentColor" strokeWidth="2" />
            <path d="M16 1.5V30.5" stroke="currentColor" strokeWidth="2" />
            <circle cx="16" cy="16" r="6.5" stroke="currentColor" strokeWidth="2" />
            <circle cx="16" cy="16" r="2.25" fill="currentColor" />
        </svg>
    );
}
