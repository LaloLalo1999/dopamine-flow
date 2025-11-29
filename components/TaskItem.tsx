
import React, { useState, useRef, useEffect } from 'react';
import { Task } from '../types';
import { BoltIcon } from './icons/BoltIcon';
import { SearchIcon } from './icons/SearchIcon';
import { PencilIcon } from './icons/PencilIcon';
import { CheckIcon } from './icons/CheckIcon';
import { XMarkIcon } from './icons/XMarkIcon';

interface TaskItemProps {
    task: Task;
    onToggle: (id: string) => void;
    onResearch: (taskTitle: string) => void;
    onUpdate: (id: string, updates: Partial<Task>) => void;
    index: number;
}

const DopamineDisplay: React.FC<{ charge: number, interactive?: boolean, onClick?: (val: number) => void }> = ({ charge, interactive, onClick }) => {
    return (
        <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((level) => (
                <div 
                    key={level} 
                    onClick={() => interactive && onClick && onClick(level)}
                    className={interactive ? "cursor-pointer transform hover:scale-110 transition-transform" : ""}
                >
                    <BoltIcon
                        className={`w-4 h-4 ${level <= charge ? 'text-amber-400' : 'text-slate-600'}`}
                    />
                </div>
            ))}
        </div>
    );
};

export const TaskItem: React.FC<TaskItemProps> = ({ task, onToggle, onResearch, onUpdate, index }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editedName, setEditedName] = useState(task.name);
    const [editedCharge, setEditedCharge] = useState(task.dopamineCharge);
    
    const inputRef = useRef<HTMLInputElement>(null);

    // Auto-focus and place cursor at the end when entering edit mode
    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
            const length = inputRef.current.value.length;
            inputRef.current.setSelectionRange(length, length);
        }
    }, [isEditing]);

    const handleSave = () => {
        if (editedName.trim()) {
            onUpdate(task.id, { name: editedName, dopamineCharge: editedCharge });
            setIsEditing(false);
        }
    };

    const handleCancel = () => {
        setEditedName(task.name);
        setEditedCharge(task.dopamineCharge);
        setIsEditing(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleSave();
        } else if (e.key === 'Escape') {
            handleCancel();
        }
    };

    return (
        <div 
            className={`flex items-center gap-4 bg-slate-800 p-4 rounded-lg shadow-md transition-all duration-300 ease-in-out ${isEditing ? 'ring-2 ring-sky-500/50' : ''}`}
            style={{ animation: `fadeInUp 0.5s ${index * 0.1}s both` }}
        >
            <input
                type="checkbox"
                checked={task.completed}
                onChange={() => onToggle(task.id)}
                disabled={isEditing}
                className="form-checkbox h-6 w-6 rounded-md bg-slate-700 border-slate-600 text-sky-500 focus:ring-sky-500 cursor-pointer disabled:opacity-50"
            />
            
            <div className="flex-grow">
                {isEditing ? (
                    <input
                        ref={inputRef}
                        type="text"
                        value={editedName}
                        onChange={(e) => setEditedName(e.target.value)}
                        onKeyDown={handleKeyDown}
                        className="w-full bg-slate-700 text-slate-100 border border-slate-600 rounded px-2 py-1 focus:outline-none focus:border-sky-500 mb-2"
                    />
                ) : (
                    <p className={`text-lg transition-colors ${task.completed ? 'line-through text-slate-500' : 'text-slate-100'}`}>
                        {task.name}
                    </p>
                )}

                <div className="flex items-center gap-2 mt-1">
                    <DopamineDisplay 
                        charge={isEditing ? editedCharge : task.dopamineCharge} 
                        interactive={isEditing}
                        onClick={setEditedCharge}
                    />
                    <span className="text-xs text-slate-400">
                        {isEditing ? 'Set Priority' : 'Dopamine Charge'}
                    </span>
                </div>
            </div>

            <div className="flex items-center gap-1">
                {isEditing ? (
                    <>
                        <button
                            onClick={handleSave}
                            className="p-2 rounded-full bg-green-900/50 hover:bg-green-700 text-green-400 transition-colors"
                            aria-label="Save changes"
                            title="Save changes"
                        >
                            <CheckIcon className="w-5 h-5" />
                        </button>
                        <button
                            onClick={handleCancel}
                            className="p-2 rounded-full bg-red-900/50 hover:bg-red-700 text-red-400 transition-colors"
                            aria-label="Cancel editing"
                            title="Cancel editing"
                        >
                            <XMarkIcon className="w-5 h-5" />
                        </button>
                    </>
                ) : (
                    <>
                        <button
                            onClick={() => setIsEditing(true)}
                            className="p-2 rounded-full hover:bg-slate-700 text-slate-400 hover:text-sky-400 transition-colors"
                            aria-label={`Edit ${task.name}`}
                            title="Edit task"
                        >
                            <PencilIcon className="w-5 h-5" />
                        </button>
                        <button
                            onClick={() => onResearch(task.name)}
                            className="p-2 rounded-full hover:bg-slate-700 text-slate-400 hover:text-sky-400 transition-colors"
                            aria-label={`Research ${task.name}`}
                            title="Research this topic"
                        >
                            <SearchIcon className="w-5 h-5" />
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

// Add keyframes to index.html or a global CSS file if you had one.
// Since we don't, we can add a style tag in the main component or just rely on browsers to handle this simple animation.
const style = document.createElement('style');
style.innerHTML = `
@keyframes fadeInUp {
    from {
        opacity: 0;
        transform: translateY(20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
`;
document.head.appendChild(style);
