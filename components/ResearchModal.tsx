
import React from 'react';
import { SpinnerIcon } from './icons/SpinnerIcon';

interface ResearchModalProps {
    title: string;
    content: string;
    sources: { uri: string; title: string }[];
    onClose: () => void;
    isLoading: boolean;
}

export const ResearchModal: React.FC<ResearchModalProps> = ({ title, content, sources, onClose, isLoading }) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-50 transition-opacity duration-300">
            <div className="bg-slate-800 rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col animate-modal-pop">
                <header className="flex justify-between items-center p-4 border-b border-slate-700">
                    <h2 className="text-xl font-bold text-sky-400">{title}</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-white">&times;</button>
                </header>
                <main className="p-6 overflow-y-auto">
                    {isLoading ? (
                         <div className="flex flex-col items-center justify-center h-48">
                            <SpinnerIcon className="w-8 h-8 text-sky-500" />
                            <p className="mt-4 text-slate-300">Finding the latest info...</p>
                        </div>
                    ) : (
                        <>
                            <div className="prose prose-invert prose-p:text-slate-300 prose-headings:text-slate-100">
                                <p>{content}</p>
                            </div>
                            {sources.length > 0 && (
                                <div className="mt-6">
                                    <h3 className="text-lg font-semibold text-slate-200 mb-2">Sources:</h3>
                                    <ul className="list-disc list-inside space-y-1">
                                        {sources.map((source, index) => (
                                            <li key={index}>
                                                <a 
                                                    href={source.uri} 
                                                    target="_blank" 
                                                    rel="noopener noreferrer"
                                                    className="text-sky-400 hover:underline"
                                                >
                                                    {source.title || 'Untitled Source'}
                                                </a>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </>
                    )}
                </main>
                <footer className="p-4 border-t border-slate-700 text-right">
                    <button 
                        onClick={onClose} 
                        className="bg-sky-500 hover:bg-sky-600 text-white font-bold py-2 px-4 rounded-md transition-colors"
                    >
                        Close
                    </button>
                </footer>
            </div>
            <style>{`
                @keyframes modal-pop {
                    from { opacity: 0; transform: scale(0.95); }
                    to { opacity: 1; transform: scale(1); }
                }
                .animate-modal-pop { animation: modal-pop 0.2s ease-out forwards; }
            `}</style>
        </div>
    );
};
