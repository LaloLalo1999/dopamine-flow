
import React, { useState } from 'react';
import { PlusIcon } from './icons/PlusIcon';

interface AddTaskInputProps {
    onAdd: (name: string) => void;
}

export const AddTaskInput: React.FC<AddTaskInputProps> = ({ onAdd }) => {
    const [name, setName] = useState('');

    const handleSubmit = (e?: React.FormEvent) => {
        e?.preventDefault();
        if (name.trim()) {
            onAdd(name);
            setName('');
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex items-center gap-2 mb-4 bg-slate-800 p-2 rounded-lg border border-slate-700 focus-within:border-sky-500 focus-within:ring-1 focus-within:ring-sky-500 transition-all">
            <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Add a new task..."
                className="flex-grow bg-transparent text-slate-100 placeholder-slate-500 px-3 py-2 focus:outline-none"
            />
            <button
                type="submit"
                disabled={!name.trim()}
                className="p-2 rounded-full bg-sky-500 hover:bg-sky-600 text-white disabled:opacity-50 disabled:hover:bg-sky-500 transition-colors"
                aria-label="Add task"
            >
                <PlusIcon className="w-5 h-5" />
            </button>
        </form>
    );
};
