
import React from 'react';
import { MicIcon } from './icons/MicIcon';
import { StopIcon } from './icons/StopIcon';

interface MicrophoneButtonProps {
    isListening: boolean;
    onClick: () => void;
}

export const MicrophoneButton: React.FC<MicrophoneButtonProps> = ({ isListening, onClick }) => {
    const buttonClass = isListening
        ? 'bg-red-500 hover:bg-red-600'
        : 'bg-sky-500 hover:bg-sky-600';

    const icon = isListening ? <StopIcon className="w-10 h-10" /> : <MicIcon className="w-10 h-10" />;
    
    return (
        <button
            onClick={onClick}
            className={`relative w-24 h-24 rounded-full flex items-center justify-center text-white transition-all duration-300 ease-in-out shadow-lg focus:outline-none focus:ring-4 focus:ring-opacity-50 ${isListening ? 'focus:ring-red-400' : 'focus:ring-sky-400'} ${buttonClass}`}
            aria-label={isListening ? 'Stop listening' : 'Start listening'}
        >
            {isListening && (
                <span className="absolute inset-0 rounded-full bg-red-400 animate-ping opacity-75"></span>
            )}
            {icon}
        </button>
    );
};
