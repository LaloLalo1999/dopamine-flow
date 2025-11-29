import { GoogleGenAI, Type } from "@google/genai";
import { Task } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

const taskGenerationSchema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        id: {
            type: Type.STRING,
            description: "A unique identifier for the task, ideally a UUID.",
        },
        name: {
          type: Type.STRING,
          description: "A clear, concise, and actionable description of the task.",
        },
        dopamineCharge: {
          type: Type.NUMBER,
          description: "A rating from 1 (low) to 5 (high) representing how engaging, rewarding, or stimulating the task is. Higher values for tasks that are fun, quick, or provide immediate satisfaction.",
        },
      },
      required: ["id", "name", "dopamineCharge"],
    },
};

export const generateTasks = async (transcript: string): Promise<Task[]> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-3-pro-preview",
            contents: `Here is a raw transcript of someone's thoughts and to-do list: "${transcript}". Please analyze it, identify all distinct tasks, and rephrase them into clear, actionable items. For each task, assign a 'dopamineCharge' score from 1 to 5. A score of 5 means the task is highly stimulating, quick, or enjoyable (e.g., 'Quickly reply to Sarah's funny text'). A score of 1 is for tasks that are difficult, tedious, or have delayed gratification (e.g., 'Start the 10-page report'). Prioritize the final list to help someone with ADHD build momentum: start with a few high-dopamine tasks, then mix in lower-dopamine ones. Ensure every task has a unique ID.`,
            config: {
                thinkingConfig: { thinkingBudget: 32768 },
                responseMimeType: "application/json",
                responseSchema: taskGenerationSchema,
            },
        });

        const jsonText = response.text.trim();
        const parsedTasks: Omit<Task, 'completed'>[] = JSON.parse(jsonText);
        
        return parsedTasks.map(task => ({ ...task, completed: false }));

    } catch (error) {
        console.error("Error in generateTasks:", error);
        throw new Error("Failed to process transcript with Gemini API.");
    }
};

export const getResearchInfo = async (topic: string): Promise<{ summary: string; sources: {uri: string, title: string}[] }> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Provide a helpful, concise summary and key information about "${topic}". This is to help someone quickly understand the topic or get started on a task related to it.`,
            config: {
                tools: [{ googleSearch: {} }],
            },
        });

        const summary = response.text;
        const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        
        const sources = rawChunks
            .filter(chunk => chunk.web && chunk.web.uri && chunk.web.title)
            .map(chunk => ({
                uri: chunk.web.uri,
                title: chunk.web.title,
            }));

        return { summary, sources };
    } catch (error) {
        console.error("Error in getResearchInfo:", error);
        throw new Error("Failed to get research info with Gemini API.");
    }
}