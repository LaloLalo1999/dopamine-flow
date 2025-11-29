
import React, { useState } from 'react';

interface BrainDumpInputProps {
    onProcess: (text: string) => void;
    isProcessing: boolean;
}

export const BrainDumpInput: React.FC<BrainDumpInputProps> = ({ onProcess, isProcessing }) => {
    const [text, setText] = useState('');

    const handleSubmit = () => {
        if (!text.trim()) return;
        onProcess(text);
        setText('');
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            handleSubmit();
        }
    };

    return (
        <div className="w-full max-w-2xl mx-auto mt-6 bg-slate-800 p-6 rounded-lg shadow-lg border border-slate-700">
            <label className="block text-slate-300 mb-2 font-medium">
                Or type your list here:
            </label>
            <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="E.g., Buy milk, call mom, finish the report..."
                className="w-full bg-slate-700 text-white border border-slate-600 rounded-md p-3 focus:ring-2 focus:ring-sky-500 focus:outline-none min-h-[120px] resize-none placeholder-slate-500"
                disabled={isProcessing}
            />
            <div className="flex justify-between items-center mt-3">
                <span className="text-xs text-slate-500">Press Ctrl+Enter to submit</span>
                <button
                    onClick={handleSubmit}
                    disabled={!text.trim() || isProcessing}
                    className="bg-sky-500 hover:bg-sky-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded-full transition-colors"
                >
                    {isProcessing ? 'Processing...' : 'Organize Tasks'}
                </button>
            </div>
        </div>
    );
};
