
import React from 'react';
import { Task } from '../types';
import { TaskItem } from './TaskItem';

interface TaskListProps {
    tasks: Task[];
    onToggle: (id: string) => void;
    onResearch: (taskTitle: string) => void;
}

export const TaskList: React.FC<TaskListProps> = ({ tasks, onToggle, onResearch }) => {
    if (tasks.length === 0) {
        return null; // The StatusDisplay component handles the empty state message
    }

    return (
        <div className="space-y-3">
            {tasks.map((task, index) => (
                <TaskItem 
                    key={task.id} 
                    task={task} 
                    onToggle={onToggle} 
                    onResearch={onResearch}
                    index={index}
                />
            ))}
        </div>
    );
};
