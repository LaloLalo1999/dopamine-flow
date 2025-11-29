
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
          description: "A rating from 1 (low) to 5 (high). 5 = fun/quick/urgent. 1 = tedious/difficult.",
        },
        tags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Short, categorized labels (e.g., 'Work', 'Home', 'Urgent', 'Health')."
        },
        subtasks: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    id: { type: Type.STRING },
                    name: { type: Type.STRING },
                    completed: { type: Type.BOOLEAN }
                },
                required: ["id", "name", "completed"]
            },
            description: "Breakdown of larger tasks into smaller steps."
        }
      },
      required: ["id", "name", "dopamineCharge", "tags", "subtasks"],
    },
};

export const generateTasks = async (transcript: string): Promise<Task[]> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-3-pro-preview",
            contents: `Here is a raw transcript of thoughts/tasks: "${transcript}". Analyze it, identify tasks, and break them down. Assign a 'dopamineCharge' (1-5). Add relevant tags. If a task is complex, add subtasks. Ensure every task and subtask has a unique ID.`,
            config: {
                thinkingConfig: { thinkingBudget: 32768 },
                responseMimeType: "application/json",
                responseSchema: taskGenerationSchema,
            },
        });

        const jsonText = response.text.trim();
        const parsedTasks: any[] = JSON.parse(jsonText);
        
        // Ensure data integrity ensures completed defaults to false if missing
        return parsedTasks.map(task => ({
            ...task,
            completed: false,
            tags: task.tags || [],
            subtasks: (task.subtasks || []).map((st: any) => ({ ...st, completed: false }))
        }));

    } catch (error) {
        console.error("Error in generateTasks:", error);
        throw new Error("Failed to process transcript with Gemini API.");
    }
};

export const getResearchInfo = async (topic: string): Promise<{ summary: string; sources: {uri: string, title: string}[] }> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-3-pro-preview",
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
