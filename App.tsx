
import React, { useState, useEffect } from 'react';
import { generateSpeech } from './services/geminiService';
import { useAudioPlayer, encodePcmToMp3 } from './hooks/useAudioPlayer';
import { VOICE_OPTIONS, THEME_OPTIONS } from './constants';
import { Loader } from './components/Loader';
import { PlayIcon, StopIcon, SparklesIcon, DownloadIcon, SpeakerWaveIcon, PaintBrushIcon } from './components/icons';

export default function App(): React.ReactElement {
    const [text, setText] = useState<string>('');
    const [error, setError] = useState<string | null>(null);
    const { play, stop, isPlaying, isGenerating, setGenerating } = useAudioPlayer();
    const [mp3Blob, setMp3Blob] = useState<Blob | null>(null);
    const [selectedVoice, setSelectedVoice] = useState<string>(VOICE_OPTIONS[0].value);
    const [selectedTheme, setSelectedTheme] = useState<string>(THEME_OPTIONS[0].value);

    useEffect(() => {
        const theme = THEME_OPTIONS.find(t => t.value === selectedTheme);
        if (theme) {
            Object.entries(theme.colors).forEach(([key, value]) => {
                document.documentElement.style.setProperty(key, value);
            });
        }
    }, [selectedTheme]);

    const invalidateAudio = () => {
        if (isPlaying) {
            stop();
        }
        setMp3Blob(null);
    }

    const handlePlayStop = async () => {
        if (isPlaying) {
            stop();
            return;
        }

        if (isGenerating || !text.trim()) {
            return;
        }
        
        setError(null);
        setMp3Blob(null); // Clear previous audio blob
        setGenerating(true);

        try {
            const audioData = await generateSpeech(text, selectedVoice);
            if (audioData) {
                play(audioData);
                // Encode to MP3 in the background for download
                encodePcmToMp3(audioData)
                    .then(setMp3Blob)
                    .catch(err => {
                        console.error("Failed to encode MP3:", err);
                        // We can show a non-critical error here if needed
                    });
            } else {
                throw new Error("Received no audio data from the API.");
            }
        } catch (err) {
            console.error("Error generating speech:", err);
            setError(err instanceof Error ? err.message : "An unknown error occurred.");
        } finally {
            setGenerating(false);
        }
    };
    
    const handleDownload = () => {
        if (!mp3Blob) return;

        const url = URL.createObjectURL(mp3Blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bengali_speech_${selectedVoice}.mp3`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleVoiceChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedVoice(event.target.value);
        invalidateAudio();
    };
    
    const handleThemeChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedTheme(event.target.value);
    };

    const handleTextChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
        setText(event.target.value);
        invalidateAudio();
    }

    return (
        <>
            <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col items-center justify-center p-4">
                <div className="w-full max-w-2xl bg-gray-800/50 rounded-2xl shadow-2xl backdrop-blur-sm border border-gray-700/50 overflow-hidden">
                    <div className="p-4 sm:p-8">
                        <header className="flex items-center gap-3 mb-4 sm:mb-6">
                            <SparklesIcon className="w-8 h-8 text-[var(--color-gradient-from)]" />
                            <h1 className="text-xl sm:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-gradient-from)] to-[var(--color-gradient-to)]">
                                Bengali Speech Synthesizer
                            </h1>
                        </header>

                        <textarea
                            value={text}
                            onChange={handleTextChange}
                            placeholder="আপনার অনুপ্রেরণামূলক বাংলা পাঠ্য এখানে লিখুন..."
                            className="w-full h-40 sm:h-48 bg-gray-900/70 p-4 sm:p-6 rounded-lg border border-gray-700 text-gray-300 leading-relaxed font-sans focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-focus-ring)] resize-none"
                            aria-label="Text to synthesize"
                            disabled={isGenerating}
                        />

                        {error && (
                            <div className="mt-4 p-3 bg-red-900/50 text-red-300 border border-red-700 rounded-lg text-center">
                                <strong>Error:</strong> {error}
                            </div>
                        )}

                        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="flex flex-col">
                                <label htmlFor="voice-select" className="block text-sm font-medium text-gray-400 mb-2">
                                Select Voice
                                </label>
                                <div className="relative">
                                    <SpeakerWaveIcon className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-gray-400" />
                                    <select
                                        id="voice-select"
                                        value={selectedVoice}
                                        onChange={handleVoiceChange}
                                        disabled={isGenerating}
                                        className="w-full appearance-none rounded-lg border border-gray-600 bg-gray-700/50 py-3 pl-10 pr-4 text-white focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-focus-ring)] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {VOICE_OPTIONS.map((option) => (
                                            <option key={option.value} value={option.value}>
                                                {option.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="flex flex-col">
                                <label htmlFor="theme-select" className="block text-sm font-medium text-gray-400 mb-2">
                                    Select Theme
                                </label>
                                <div className="relative">
                                    <PaintBrushIcon className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-gray-400" />
                                    <select
                                        id="theme-select"
                                        aria-label="Select Theme"
                                        value={selectedTheme}
                                        onChange={handleThemeChange}
                                        disabled={isGenerating}
                                        className="w-full appearance-none rounded-lg border border-gray-600 bg-gray-700/50 py-3 pl-10 pr-4 text-white focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-focus-ring)] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {THEME_OPTIONS.map((option) => (
                                            <option key={option.value} value={option.value}>
                                                {option.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <footer className="bg-gray-900/30 px-4 sm:px-8 py-4 sm:py-6 border-t border-gray-700/50 flex flex-col sm:flex-row items-center gap-4">
                        <button
                            onClick={handlePlayStop}
                            disabled={isGenerating || text.trim() === ''}
                            className={`
                                w-full sm:flex-grow flex items-center justify-center gap-3 px-6 py-4 rounded-lg text-lg font-semibold transition-all duration-300
                                ${isGenerating || text.trim() === ''
                                    ? 'bg-gray-600 cursor-not-allowed text-gray-400' 
                                    : isPlaying 
                                        ? 'bg-red-600 hover:bg-red-700 text-white'
                                        : 'bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white'
                                }
                                focus:outline-none focus:ring-4 focus:ring-[var(--color-primary-focus-ring)]
                            `}
                        >
                            {isGenerating ? (
                                <>
                                    <Loader />
                                    Generating Audio...
                                </>
                            ) : isPlaying ? (
                                <>
                                    <StopIcon className="w-6 h-6" />
                                    Stop
                                </>
                            ) : (
                                <>
                                    <PlayIcon className="w-6 h-6" />
                                    Read Aloud
                                </>
                            )}
                        </button>
                        <button
                            onClick={handleDownload}
                            disabled={!mp3Blob || isGenerating}
                            aria-label="Download audio as MP3"
                            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-4 rounded-lg font-semibold transition-all duration-300 bg-gray-700 hover:bg-gray-600 text-white disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed focus:outline-none focus:ring-4 focus:ring-gray-500/50"
                        >
                            <DownloadIcon className="w-6 h-6" />
                            <span>Download</span>
                        </button>
                    </footer>
                </div>
                <p className="mt-6 text-sm text-gray-500">Powered by Gemini API</p>
                <p className="mt-1 text-sm text-gray-600 italic">Salman Sharif is the creator of this app</p>
            </div>
        </>
    );
}
