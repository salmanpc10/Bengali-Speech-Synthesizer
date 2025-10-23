
import { useState, useRef, useCallback } from 'react';

// Since lamejs is loaded from a script tag, we declare it globally for TypeScript
declare const lamejs: any;

// --- Audio Decoding Utilities ---

/**
 * Decodes a base64 string into a Uint8Array.
 * This is a required step before processing the raw audio data.
 */
function decodeBase64(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

/**
 * Decodes raw PCM audio data (as a Uint8Array) into an AudioBuffer.
 * The Gemini TTS API returns raw PCM data, not a standard audio file format.
 * This function manually constructs an AudioBuffer from that raw data.
 * @param data The raw audio data.
 * @param ctx The AudioContext to use for creating the buffer.
 * @param sampleRate The sample rate of the audio (Gemini TTS is 24000).
 * @param numChannels The number of audio channels (Gemini TTS is 1).
 * @returns A promise that resolves to an AudioBuffer.
 */
async function decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
): Promise<AudioBuffer> {
    // The raw data is 16-bit PCM, so we create a Int16Array view on the buffer.
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            // Normalize the 16-bit integer to a float between -1.0 and 1.0
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
    }
    return buffer;
}

/**
 * Encodes raw PCM audio data into an MP3 blob using lamejs.
 * @param base64Audio The base64 encoded string of raw 16-bit PCM audio data.
 * @returns A promise that resolves to an MP3 Blob.
 */
export function encodePcmToMp3(base64Audio: string): Promise<Blob> {
    return new Promise((resolve) => {
        const pcmData = decodeBase64(base64Audio);
        const pcmInt16 = new Int16Array(pcmData.buffer);

        const mp3encoder = new lamejs.Mp3Encoder(1, 24000, 128); // Mono, 24000 Hz sample rate, 128 kbps bitrate
        const samples = pcmInt16;
        
        const sampleBlockSize = 1152; // Standard block size for MP3 encoding
        const mp3Data = [];

        for (let i = 0; i < samples.length; i += sampleBlockSize) {
            const sampleChunk = samples.subarray(i, i + sampleBlockSize);
            const mp3buf = mp3encoder.encodeBuffer(sampleChunk);
            if (mp3buf.length > 0) {
                mp3Data.push(new Int8Array(mp3buf));
            }
        }
        
        const mp3buf = mp3encoder.flush(); // Flush any remaining data
        if (mp3buf.length > 0) {
            mp3Data.push(new Int8Array(mp3buf));
        }

        const blob = new Blob(mp3Data, { type: 'audio/mpeg' });
        resolve(blob);
    });
}


export const useAudioPlayer = () => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [isGenerating, setGenerating] = useState(false);
    const audioContextRef = useRef<AudioContext | null>(null);
    const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

    const play = useCallback(async (base64Audio: string) => {
        if (!audioContextRef.current) {
            // Gemini TTS output is at 24000Hz. Using the correct sample rate is crucial.
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        
        // Browsers may suspend the AudioContext after a period of inactivity.
        if (audioContextRef.current.state === 'suspended') {
            await audioContextRef.current.resume();
        }

        // Stop any currently playing audio before starting new playback
        if (sourceNodeRef.current) {
            sourceNodeRef.current.stop();
            sourceNodeRef.current.disconnect();
        }

        const audioData = decodeBase64(base64Audio);
        const audioBuffer = await decodeAudioData(audioData, audioContextRef.current, 24000, 1);
        
        const source = audioContextRef.current.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContextRef.current.destination);
        
        source.onended = () => {
            setIsPlaying(false);
            sourceNodeRef.current = null;
        };
        
        source.start(0);
        sourceNodeRef.current = source;
        setIsPlaying(true);
        setGenerating(false);

    }, []);

    const stop = useCallback(() => {
        if (sourceNodeRef.current) {
            sourceNodeRef.current.stop();
            // onended will handle state changes
        }
    }, []);

    return { play, stop, isPlaying, isGenerating, setGenerating };
};
