import { GoogleGenAI, Modality } from "@google/genai";

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function generateSpeech(
    text: string, 
    voice: string,
): Promise<string | null> {
    try {
        if (!text.trim()) {
            // Prevent API calls with empty text
            return null;
        }
        
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            // FIX: The 'contents' parameter must be an array of Content objects for TTS requests.
            contents: [{ parts: [{ text }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: voice }, 
                    },
                },
            },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

        if (!base64Audio) {
            throw new Error("API response did not contain audio data.");
        }

        return base64Audio;
    } catch (error) {
        console.error("Gemini API error in generateSpeech:", error);
        if (error instanceof Error) {
            // Attempt to parse a more specific error message if it's a JSON string
            try {
                // The actual error from the API is often in a nested object.
                // This logic attempts to find and throw a more useful message.
                const errorObj = JSON.parse(error.message.substring(error.message.indexOf('{')));
                if (errorObj.error && errorObj.error.message) {
                    throw new Error(`API Error: ${errorObj.error.message}`);
                }
            } catch (e) {
                // Not a JSON error message, fall back to the original message
            }
            throw new Error(`Failed to generate speech. Please check your input and try again.`);
        }
        throw new Error("An unknown error occurred while generating speech.");
    }
}
