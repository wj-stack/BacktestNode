import React from 'react';

const LanguageIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 21l5.25-11.25L21 21m-9-3h7.5M3 5.621a48.474 48.474 0 0 1 6-.371m0 0c1.12 0 2.233.038 3.334.114M9 5.25V3m3.334 2.364C13.18 7.061 14.285 7 15 7c.715 0 1.418.061 2.112.184m2.112 2.112a48.471 48.471 0 0 1 2.757 0m-10.749 2.572c.422.074 1.125.149 2.01.149.885 0 1.588-.075 2.01-.149m-2.01.149c-.339 0-.673-.021-.996-.062M12 15a48.447 48.447 0 0 0-6.046-3.153m6.046 3.153a48.447 48.447 0 0 1 6.046-3.153m-12.092 0c-.339 0-.673.021-.996.062a48.447 48.447 0 0 0-2.062-1.523m13.048-3.962A48.447 48.447 0 0 1 12 15m-2.062-1.523a48.447 48.447 0 0 0-2.062 1.523" />
    </svg>
);

export default LanguageIcon;