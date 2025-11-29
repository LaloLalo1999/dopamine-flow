
import React from 'react';
import { BoltIcon } from './icons/BoltIcon';

export const Header: React.FC = () => {
    return (
        <header className="text-center p-4 border-b border-slate-700">
            <h1 className="text-3xl sm:text-4xl font-bold text-sky-400 flex items-center justify-center gap-2">
                <BoltIcon className="w-8 h-8 text-amber-400" />
                Dopamine Flow
            </h1>
            <p className="text-slate-400 mt-1">Your AI-powered focus partner</p>
        </header>
    );
};
