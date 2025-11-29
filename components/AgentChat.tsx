
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Chat, FunctionDeclaration, Type, Tool } from '@google/genai';
import { Task, SubTask } from '../types';
import { ChatIcon } from './icons/ChatIcon';
import { XMarkIcon } from './icons/XMarkIcon';

interface AgentChatProps {
    tasks: Task[];
    setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
}

interface Message {
    role: 'user' | 'model';
    text: string;
}

export const AgentChat: React.FC<AgentChatProps> = ({ tasks, setTasks }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState<Message[]>([]);
    const [isTyping, setIsTyping] = useState(false);
    
    // We use a ref to access the *current* tasks state inside the tool execution closures
    // without needing to re-create the chat session on every render.
    const tasksRef = useRef(tasks);
    useEffect(() => {
        tasksRef.current = tasks;
    }, [tasks]);

    const chatSessionRef = useRef<Chat | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOpen]);

    // Initialize Chat
    useEffect(() => {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

        // --- TOOL DEFINITIONS ---

        const getTasksTool: FunctionDeclaration = {
            name: 'get_tasks',
            description: 'Get the current list of tasks.',
            parameters: { type: Type.OBJECT, properties: {} },
        };

        const addTaskTool: FunctionDeclaration = {
            name: 'add_task',
            description: 'Add a new task to the list.',
            parameters: {
                type: Type.OBJECT,
                properties: {
                    name: { type: Type.STRING, description: "The task name" },
                    dopamineCharge: { type: Type.NUMBER, description: "1-5 score" },
                    tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Optional tags" },
                    subtasks: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of subtask names" }
                },
                required: ['name', 'dopamineCharge']
            }
        };

        const updateTaskTool: FunctionDeclaration = {
            name: 'update_task',
            description: 'Update an existing task.',
            parameters: {
                type: Type.OBJECT,
                properties: {
                    id: { type: Type.STRING, description: "The ID of the task to update" },
                    name: { type: Type.STRING, description: "New name (optional)" },
                    completed: { type: Type.BOOLEAN, description: "Mark complete/incomplete (optional)" },
                    dopamineCharge: { type: Type.NUMBER, description: "New score (optional)" },
                    tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "New list of tags (replaces old)" },
                },
                required: ['id']
            }
        };

        const addSubtaskTool: FunctionDeclaration = {
            name: 'add_subtask',
            description: 'Add a subtask to a parent task.',
            parameters: {
                type: Type.OBJECT,
                properties: {
                    parentId: { type: Type.STRING, description: "ID of parent task" },
                    name: { type: Type.STRING, description: "Subtask description" }
                },
                required: ['parentId', 'name']
            }
        };
        
        const deleteTaskTool: FunctionDeclaration = {
            name: 'delete_task',
            description: 'Delete a task by ID.',
            parameters: {
                type: Type.OBJECT,
                properties: {
                    id: { type: Type.STRING, description: "ID of task to delete" }
                },
                required: ['id']
            }
        };

        const tools: Tool[] = [{
            functionDeclarations: [getTasksTool, addTaskTool, updateTaskTool, addSubtaskTool, deleteTaskTool]
        }];

        chatSessionRef.current = ai.chats.create({
            model: 'gemini-3-pro-preview',
            config: {
                systemInstruction: "You are a friendly, high-energy ADHD productivity assistant. You have direct access to the user's task list via tools. When asked to do something, use the tools. Always check the current list state before making changes if unsure. Be concise and encouraging.",
                tools: tools,
            }
        });

    }, []);

    // --- TOOL EXECUTION LOGIC ---

    const executeTool = async (functionCall: any) => {
        const { name, args } = functionCall;
        console.log(`Executing tool: ${name}`, args);

        if (name === 'get_tasks') {
            return tasksRef.current;
        }

        if (name === 'add_task') {
            const newTask: Task = {
                id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15),
                name: args.name,
                dopamineCharge: args.dopamineCharge || 3,
                completed: false,
                tags: args.tags || [],
                subtasks: (args.subtasks || []).map((stName: string) => ({
                    id: Math.random().toString(36).substring(2, 9),
                    name: stName,
                    completed: false
                }))
            };
            setTasks(prev => [newTask, ...prev]);
            return { status: 'success', taskId: newTask.id };
        }

        if (name === 'update_task') {
            let found = false;
            setTasks(prev => prev.map(t => {
                if (t.id === args.id) {
                    found = true;
                    return { ...t, ...args };
                }
                return t;
            }));
            return found ? { status: 'success' } : { status: 'error', message: 'Task not found' };
        }

        if (name === 'add_subtask') {
            let found = false;
            setTasks(prev => prev.map(t => {
                if (t.id === args.parentId) {
                    found = true;
                    const newSub: SubTask = {
                         id: Math.random().toString(36).substring(2, 9),
                         name: args.name,
                         completed: false
                    };
                    return { ...t, subtasks: [...(t.subtasks || []), newSub] };
                }
                return t;
            }));
            return found ? { status: 'success' } : { status: 'error', message: 'Parent task not found' };
        }

        if (name === 'delete_task') {
            setTasks(prev => prev.filter(t => t.id !== args.id));
            return { status: 'success' };
        }

        return { status: 'error', message: 'Unknown tool' };
    };

    const handleSend = async () => {
        if (!input.trim() || !chatSessionRef.current) return;

        const userMsg = input;
        setInput('');
        setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
        setIsTyping(true);

        try {
            let result = await chatSessionRef.current.sendMessage({ message: userMsg });
            
            // Handle Tool Calls Loop
            while (result.functionCalls && result.functionCalls.length > 0) {
                const toolResponses = [];
                for (const call of result.functionCalls) {
                    const toolResult = await executeTool(call);
                    toolResponses.push({
                        functionResponse: {
                            id: call.id,
                            name: call.name,
                            response: { result: toolResult }
                        }
                    });
                }
                // Send tool results back to model
                result = await chatSessionRef.current.sendMessage({ message: toolResponses });
            }

            setMessages(prev => [...prev, { role: 'model', text: result.text || "" }]);

        } catch (error) {
            console.error("Chat Error:", error);
            setMessages(prev => [...prev, { role: 'model', text: "Sorry, I had trouble processing that request." }]);
        } finally {
            setIsTyping(false);
        }
    };

    return (
        <>
            {/* Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="fixed bottom-24 right-6 p-4 bg-sky-600 hover:bg-sky-500 text-white rounded-full shadow-lg z-50 transition-transform hover:scale-105"
                title="Chat with Agent"
            >
                {isOpen ? <XMarkIcon className="w-6 h-6" /> : <ChatIcon className="w-6 h-6" />}
            </button>

            {/* Chat Panel */}
            <div className={`fixed bottom-24 right-6 w-80 sm:w-96 bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col z-40 transition-all duration-300 origin-bottom-right ${isOpen ? 'opacity-100 scale-100 mb-16' : 'opacity-0 scale-90 pointer-events-none mb-0'}`} style={{ maxHeight: '600px', height: '60vh' }}>
                
                <div className="bg-slate-900 p-4 border-b border-slate-700 flex items-center justify-between">
                    <h3 className="font-bold text-sky-400 flex items-center gap-2">
                        <ChatIcon className="w-5 h-5" />
                        AI Agent
                    </h3>
                    <span className="text-xs bg-sky-900 text-sky-200 px-2 py-0.5 rounded-full">Gemini 3 Pro</span>
                </div>

                <div className="flex-grow overflow-y-auto p-4 space-y-4 bg-slate-800">
                    {messages.length === 0 && (
                        <div className="text-center text-slate-500 mt-10">
                            <p>Hi! I can help you manage your tasks.</p>
                            <p className="text-xs mt-2">Try "Add a subtask to buy milk called 'check expiration'" or "Tag all work tasks".</p>
                        </div>
                    )}
                    {messages.map((msg, idx) => (
                        <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${
                                msg.role === 'user' 
                                ? 'bg-sky-600 text-white rounded-tr-none' 
                                : 'bg-slate-700 text-slate-200 rounded-tl-none'
                            }`}>
                                {msg.text}
                            </div>
                        </div>
                    ))}
                    {isTyping && (
                        <div className="flex justify-start">
                             <div className="bg-slate-700 rounded-2xl rounded-tl-none px-4 py-2 flex gap-1">
                                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-75"></div>
                                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-150"></div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                <div className="p-3 bg-slate-900 border-t border-slate-700">
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                            placeholder="Ask me to modify tasks..."
                            className="flex-grow bg-slate-800 text-white border border-slate-700 rounded-full px-4 py-2 text-sm focus:outline-none focus:border-sky-500"
                        />
                        <button 
                            onClick={handleSend}
                            disabled={!input.trim() || isTyping}
                            className="p-2 bg-sky-600 rounded-full text-white hover:bg-sky-500 disabled:opacity-50"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                                <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
};
