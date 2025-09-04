/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, {useEffect} from 'react';

interface ToastProps {
  message: string;
  type: 'info' | 'success' | 'error';
  onClose: () => void;
}

const typeClasses = {
  info: 'bg-blue-500',
  success: 'bg-green-500',
  error: 'bg-red-500',
};

const typeIcons = {
  info: 'ℹ️',
  success: '✅',
  error: '❌',
};

export const Toast: React.FC<ToastProps> = ({message, type, onClose}) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4000); // Auto-dismiss after 4 seconds

    return () => {
      clearTimeout(timer);
    };
  }, [onClose]);

  return (
    <div
      className={`fixed bottom-5 right-5 z-50 flex items-center p-4 pr-10 rounded-lg shadow-lg text-white text-base ${typeClasses[type]} animate-fade-in-up`}
      role="alert"
      aria-live="assertive">
      <span className="mr-3 text-xl">{typeIcons[type]}</span>
      <p>{message}</p>
      <button
        onClick={onClose}
        className="absolute top-1 right-1 p-1 text-2xl leading-none hover:opacity-75"
        aria-label="Close">
        &times;
      </button>
    </div>
  );
};

// Add keyframes for animation in a global style or here if not possible elsewhere
// Since we can't edit index.html directly from here, a style tag can be a workaround.
const styles = `
@keyframes fade-in-up {
  0% {
    opacity: 0;
    transform: translateY(20px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}
.animate-fade-in-up {
  animation: fade-in-up 0.5s ease-out forwards;
}
`;

// Inject styles into the head
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style');
  styleSheet.type = 'text/css';
  styleSheet.innerText = styles;
  document.head.appendChild(styleSheet);
}
