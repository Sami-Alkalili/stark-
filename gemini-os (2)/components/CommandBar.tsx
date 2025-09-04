/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, {useState} from 'react';

interface CommandBarProps {
  onCommandSubmit: (command: string) => void;
}

export const CommandBar: React.FC<CommandBarProps> = ({onCommandSubmit}) => {
  const [inputValue, setInputValue] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      onCommandSubmit(inputValue.trim());
      setInputValue('');
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex-grow flex items-center ml-4 mr-4">
      <input
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        placeholder="Type a command (e.g., 'open Notepad') and press Enter"
        className="w-full bg-gray-200/80 border border-gray-300 rounded-md py-1 px-3 text-sm text-gray-800 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
        aria-label="Command input"
      />
    </form>
  );
};
