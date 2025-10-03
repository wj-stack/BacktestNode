import React from 'react';

const EyeIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639l4.418-4.418a1.012 1.012 0 0 1 1.415 0l4.418 4.418a1.012 1.012 0 0 1 0 .639l-4.418 4.418a1.012 1.012 0 0 1-1.415 0l-4.418-4.418Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 8.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 1 1 3.536 3.536L6.5 21.036H3v-3.572L16.732 3.732Z" />
    </svg>
);

export default EyeIcon;
