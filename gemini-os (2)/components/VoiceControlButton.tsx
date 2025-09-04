/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React from 'react';

export type VoiceStatus = 'idle' | 'listening' | 'processing' | 'error';

interface VoiceControlButtonProps {
  status: VoiceStatus;
  onClick: () => void;
  isApiSupported: boolean;
}

export const VoiceControlButton: React.FC<VoiceControlButtonProps> = ({
  status,
  onClick,
  isApiSupported,
}) => {
  if (!isApiSupported) {
    return (
      <div
        className="menu-item opacity-50 cursor-not-allowed flex items-center gap-1"
        title="Voice control is not supported in your browser.">
        <span>🎙️</span>
        <span>Voice</span>
      </div>
    );
  }

  const getStatusContent = () => {
    switch (status) {
      case 'listening':
        return (
          <div className="flex items-center text-red-500">
            <span className="animate-pulse">🔴</span>
            <span className="ml-1">Listening...</span>
          </div>
        );
      case 'processing':
        return (
          <div className="flex items-center">
            <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-500 mr-2"></div>
            <span>Processing...</span>
          </div>
        );
      case 'error':
        return (
          <div className="flex items-center text-red-500">
            <span className="font-bold">⚠️</span>
            <span className="ml-1">Error</span>
          </div>
        );
      case 'idle':
      default:
        return (
          <>
            <u>V</u>oice
          </>
        );
    }
  };

  return (
    <span
      className="menu-item cursor-pointer hover:text-blue-600"
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onClick();
      }}
      tabIndex={0}
      role="button"
      aria-label="Activate voice control">
      <div className="flex items-center gap-1">
        <span>🎙️</span>
        {getStatusContent()}
      </div>
    </span>
  );
};

export default VoiceControlButton;
