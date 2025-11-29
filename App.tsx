
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { Task } from './types';
import { generateTasks, getResearchInfo } from './services/geminiService';
import { encode, decode, decodeAudioData } from './utils/audioUtils';
import { Header } from './components/Header';
import { TaskList } from './components/TaskList';
import { MicrophoneButton } from './components/MicrophoneButton';
import { StatusDisplay } from './components/StatusDisplay';
import { ResearchModal } from './components/ResearchModal';
import { BrainDumpInput } from './components/BrainDumpInput';
import { AddTaskInput } from './components/AddTaskInput';
import { AgentChat } from './components/AgentChat';

const App: React.FC = () => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [isListening, setIsListening] = useState<boolean>(false);
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [statusMessage, setStatusMessage] = useState<string>('Press the mic and list your tasks for the day.');
    const [researchResult, setResearchResult] = useState<{ title: string; content: string; sources: {uri: string, title: string}[] } | null>(null);
    const [isResearching, setIsResearching] = useState<boolean>(false);
    
    const userTranscriptRef = useRef<string>('');
    const sessionPromiseRef = useRef<Promise<any> | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

    const processTranscript = async (transcript: string) => {
        if (!transcript.trim()) {
            setStatusMessage('I didn\'t catch anything. Press the mic to try again or type your list.');
            return;
        }

        setIsProcessing(true);
        setStatusMessage('Organizing your thoughts...');

        try {
            const generatedTasks = await generateTasks(transcript);
            setTasks(prev => [...prev, ...generatedTasks]); // Append to existing
            setStatusMessage("Here's your action plan! Let's get started.");
        } catch (error) {
            console.error("Error generating tasks:", error);
            setStatusMessage('Sorry, I had trouble understanding. Could you try again?');
        } finally {
            setIsProcessing(false);
        }
    };

    const stopListening = useCallback(async () => {
        if (!isListening) return;

        setIsListening(false);
        setStatusMessage('Great! Processing...');
        
        if (sessionPromiseRef.current) {
            const session = await sessionPromiseRef.current;
            session.close();
            sessionPromiseRef.current = null;
        }

        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if(mediaStreamSourceRef.current) {
            mediaStreamSourceRef.current.disconnect();
            mediaStreamSourceRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
           await audioContextRef.current.close();
           audioContextRef.current = null;
        }

        await processTranscript(userTranscriptRef.current);
        userTranscriptRef.current = '';
    }, [isListening]);


    const startListening = useCallback(async () => {
        if (isListening) return;

        setIsListening(true);
        setStatusMessage('Listening... Tell me everything on your mind.');
        
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

            const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            audioContextRef.current = inputAudioContext;

            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => console.log('Session opened.'),
                    onmessage: (message: LiveServerMessage) => {
                        if (message.serverContent?.inputTranscription) {
                            const text = message.serverContent.inputTranscription.text;
                            userTranscriptRef.current += text;
                        }
                        if (message.serverContent?.turnComplete) {
                           // The full transcript is now in userTranscriptRef.current
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Live API Error:', e);
                        setStatusMessage('Connection error. Please try again.');
                        stopListening();
                    },
                    onclose: (e: CloseEvent) => {
                        console.log('Session closed.');
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    inputAudioTranscription: {},
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
                    },
                },
            });

            const source = inputAudioContext.createMediaStreamSource(stream);
            mediaStreamSourceRef.current = source;
            const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = scriptProcessor;

            scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                const l = inputData.length;
                const int16 = new Int16Array(l);
                for (let i = 0; i < l; i++) {
                    int16[i] = inputData[i] * 32768;
                }
                const pcmBlob = {
                    data: encode(new Uint8Array(int16.buffer)),
                    mimeType: 'audio/pcm;rate=16000',
                };
                if (sessionPromiseRef.current) {
                    sessionPromiseRef.current.then((session) => {
                        session.sendRealtimeInput({ media: pcmBlob });
                    });
                }
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContext.destination);

        } catch (error) {
            console.error("Failed to start listening:", error);
            setStatusMessage("I couldn't access your microphone. Please check permissions.");
            setIsListening(false);
        }
    }, [isListening, stopListening]);


    const toggleTask = (id: string) => {
        setTasks(currentTasks =>
            currentTasks.map(task =>
                task.id === id ? { ...task, completed: !task.completed } : task
            )
        );
    };

    const updateTask = (id: string, updates: Partial<Task>) => {
        setTasks(currentTasks =>
            currentTasks.map(task =>
                task.id === id ? { ...task, ...updates } : task
            )
        );
    };

    const handleAddTask = (name: string) => {
        const newTask: Task = {
            id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15),
            name: name,
            dopamineCharge: 3, // Default mid-level charge
            completed: false,
            tags: [],
            subtasks: []
        };
        setTasks(prev => [newTask, ...prev]);
    };

    const handleResearch = useCallback(async (taskTitle: string) => {
        setIsResearching(true);
        setResearchResult({ title: `Researching: ${taskTitle}`, content: 'Fetching the latest info...', sources: [] });
        try {
            const { summary, sources } = await getResearchInfo(taskTitle);
            setResearchResult({ title: `Research on: ${taskTitle}`, content: summary, sources });
        } catch (error) {
            console.error("Research failed:", error);
            setResearchResult({ title: `Research on: ${taskTitle}`, content: 'Sorry, I couldn\'t find information on that topic right now.', sources: [] });
        } finally {
            setIsResearching(false);
        }
    }, []);

    const handleClear = () => {
        setTasks([]);
        userTranscriptRef.current = '';
        setStatusMessage('Ready for a fresh start! Press the mic when you are.');
    };

    return (
        <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans relative">
            <Header />
            <main className="flex-grow container mx-auto p-4 flex flex-col">
                <StatusDisplay message={statusMessage} isProcessing={isProcessing} />
                
                {/* Initial Brain Dump Input */}
                {!isListening && tasks.length === 0 && (
                    <BrainDumpInput onProcess={processTranscript} isProcessing={isProcessing} />
                )}

                {/* Active Task List with Add Input */}
                {tasks.length > 0 && (
                    <div className="flex-grow w-full max-w-2xl mx-auto mt-6 pb-24">
                        <AddTaskInput onAdd={handleAddTask} />
                        <TaskList tasks={tasks} onToggle={toggleTask} onResearch={handleResearch} onUpdate={updateTask} />
                    </div>
                )}

                {tasks.length > 0 && !isListening && (
                     <div className="w-full max-w-2xl mx-auto flex justify-center mt-4 mb-24">
                        <button 
                            onClick={handleClear}
                            className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-full transition-colors duration-200"
                        >
                            Clear & Start Over
                        </button>
                    </div>
                )}
            </main>
            
            {/* AI Agent Chat */}
            <AgentChat tasks={tasks} setTasks={setTasks} />

            <footer className="sticky bottom-0 bg-slate-900/80 backdrop-blur-sm p-4 z-10">
                <div className="flex justify-center items-center">
                    <MicrophoneButton 
                        isListening={isListening} 
                        onClick={isListening ? stopListening : startListening}
                    />
                </div>
            </footer>
            {researchResult && (
                <ResearchModal
                    title={researchResult.title}
                    content={researchResult.content}
                    sources={researchResult.sources}
                    onClose={() => setResearchResult(null)}
                    isLoading={isResearching}
                />
            )}
        </div>
    );
};

export default App;
