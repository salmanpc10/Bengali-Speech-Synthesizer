
import React, { FC, ChangeEvent } from 'react';
import { CloseIcon } from './icons';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    speakingRate: number;
    setSpeakingRate: (rate: number) => void;
    pitch: number;
    setPitch: (pitch: number) => void;
    invalidateAudio: () => void;
}

interface SliderProps {
    label: string;
    id: string;
    min: number;
    max: number;
    step: number;
    value: number;
    onChange: (e: ChangeEvent<HTMLInputElement>) => void;
}

const StyledSlider: FC<SliderProps> = ({ label, id, min, max, step, value, onChange }) => (
    <div>
        <div className="flex justify-between items-center mb-2">
            <label htmlFor={id} className="font-medium text-gray-300">{label}</label>
            <span className="px-2 py-1 text-sm rounded-md bg-gray-900/50 text-white font-mono">{value.toFixed(1)}</span>
        </div>
        <input
            id={id}
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={onChange}
            className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer"
            style={{
                '--thumb-color': 'var(--color-primary)',
                '--thumb-hover-color': 'var(--color-primary-hover)'
            } as React.CSSProperties}
        />
        <style>{`
            input[type=range]::-webkit-slider-thumb {
                -webkit-appearance: none;
                appearance: none;
                width: 20px;
                height: 20px;
                background: var(--thumb-color);
                border-radius: 50%;
                cursor: pointer;
                margin-top: -7px;
                transition: background-color 0.2s;
            }
            input[type=range]::-moz-range-thumb {
                width: 20px;
                height: 20px;
                background: var(--thumb-color);
                border-radius: 50%;
                cursor: pointer;
                border: none;
            }
            input[type=range]::-webkit-slider-thumb:hover {
                background: var(--thumb-hover-color);
            }
            input[type=range]::-moz-range-thumb:hover {
                background: var(--thumb-hover-color);
            }
             input[type=range]:focus::-webkit-slider-thumb {
                box-shadow: 0 0 0 4px var(--color-primary-focus-ring);
            }
            input[type=range]:focus::-moz-range-thumb {
                box-shadow: 0 0 0 4px var(--color-primary-focus-ring);
            }
        `}</style>
    </div>
);


export const SettingsModal: FC<SettingsModalProps> = ({ 
    isOpen, 
    onClose,
    speakingRate,
    setSpeakingRate,
    pitch,
    setPitch,
    invalidateAudio
}) => {
    if (!isOpen) return null;

    const handleRateChange = (e: ChangeEvent<HTMLInputElement>) => {
        setSpeakingRate(parseFloat(e.target.value));
        invalidateAudio();
    };

    const handlePitchChange = (e: ChangeEvent<HTMLInputElement>) => {
        setPitch(parseFloat(e.target.value));
        invalidateAudio();
    };

    return (
        <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-modal-title"
        >
            <div 
                className="relative w-full max-w-md bg-gray-800/80 rounded-2xl shadow-2xl border border-gray-700/50 p-6 sm:p-8"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex justify-between items-center mb-6">
                    <h2 id="settings-modal-title" className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-gradient-from)] to-[var(--color-gradient-to)]">
                        Audio Settings
                    </h2>
                    <button onClick={onClose} className="p-1 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors" aria-label="Close settings">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </div>
                
                <div className="space-y-6">
                    <StyledSlider 
                        label="Speaking Rate"
                        id="speaking-rate"
                        min={0.5}
                        max={2.0}
                        step={0.1}
                        value={speakingRate}
                        onChange={handleRateChange}
                    />
                     <StyledSlider 
                        label="Pitch"
                        id="pitch"
                        min={-20}
                        max={20}
                        step={1}
                        value={pitch}
                        onChange={handlePitchChange}
                    />
                </div>
            </div>
        </div>
    );
};
