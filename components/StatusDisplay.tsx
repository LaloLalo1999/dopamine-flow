
import React from 'react';
import { SpinnerIcon } from './icons/SpinnerIcon';

interface StatusDisplayProps {
    message: string;
    isProcessing: boolean;
}

export const StatusDisplay: React.FC<StatusDisplayProps> = ({ message, isProcessing }) => {
    return (
        <div className="text-center w-full max-w-2xl mx-auto p-4 bg-slate-800/50 rounded-lg">
            {isProcessing && (
                <div className="flex justify-center items-center mb-2">
                    <SpinnerIcon className="w-6 h-6 mr-3" />
                </div>
            )}
            <p className="text-slate-300 text-lg">
                {message}
            </p>
        </div>
    );
};
