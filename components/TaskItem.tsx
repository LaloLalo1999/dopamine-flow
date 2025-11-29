
import React from 'react';
import { Task } from '../types';
import { BoltIcon } from './icons/BoltIcon';
import { SearchIcon } from './icons/SearchIcon';

interface TaskItemProps {
    task: Task;
    onToggle: (id: string) => void;
    onResearch: (taskTitle: string) => void;
    index: number;
}

const DopamineDisplay: React.FC<{ charge: number }> = ({ charge }) => {
    const bolts = Array.from({ length: 5 }, (_, i) => (
        <BoltIcon
            key={i}
            className={`w-4 h-4 ${i < charge ? 'text-amber-400' : 'text-slate-600'}`}
        />
    ));
    return <div className="flex items-center gap-0.5">{bolts}</div>;
};

export const TaskItem: React.FC<TaskItemProps> = ({ task, onToggle, onResearch, index }) => {
    return (
        <div 
            className="flex items-center gap-4 bg-slate-800 p-4 rounded-lg shadow-md transition-all duration-300 ease-in-out"
            style={{ animation: `fadeInUp 0.5s ${index * 0.1}s both` }}
        >
            <input
                type="checkbox"
                checked={task.completed}
                onChange={() => onToggle(task.id)}
                className="form-checkbox h-6 w-6 rounded-md bg-slate-700 border-slate-600 text-sky-500 focus:ring-sky-500 cursor-pointer"
            />
            <div className="flex-grow">
                <p className={`text-lg transition-colors ${task.completed ? 'line-through text-slate-500' : 'text-slate-100'}`}>
                    {task.name}
                </p>
                <div className="flex items-center gap-2 mt-1">
                    <DopamineDisplay charge={task.dopamineCharge} />
                    <span className="text-xs text-slate-400">Dopamine Charge</span>
                </div>
            </div>
            <button
                onClick={() => onResearch(task.name)}
                className="p-2 rounded-full hover:bg-slate-700 text-slate-400 hover:text-sky-400 transition-colors"
                aria-label={`Research ${task.name}`}
            >
                <SearchIcon className="w-5 h-5" />
            </button>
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
