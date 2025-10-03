import React from 'react';

const SignalIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.82m5.84-2.56a12.02 12.02 0 0 1-8.25 10.43M15.59 14.37a12.02 12.02 0 0 0-8.25 10.43m0 0v-4.82m8.25 4.82a6 6 0 0 0-5.84-7.38m5.84 2.56a12.02 12.02 0 0 0-8.25-10.43m0 0V4.5a12.02 12.02 0 0 1 8.25 10.43m-8.25 0h4.82" />
    </svg>
);

export default SignalIcon;