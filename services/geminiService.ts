
import { GoogleGenAI } from "@google/genai";

/**
 * Service to handle interactions with Gemini AI
 */
export const getGeminiResponse = async (prompt: string) => {
  try {
    // Initialize GoogleGenAI strictly using the named parameter as required.
    // We create a new instance here to ensure we use the latest environment variables.
    const ai = new GoogleGenAI({apiKey: process.env.API_KEY});
    
    // Using gemini-3-pro-preview for complex travel planning and concierge reasoning.
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        systemInstruction: "You are 'Ai BNB Concierge', a luxury travel assistant for the Ai BNB platform. Be professional, helpful, and concise. Assist with travel plans, local recommendations, and general hospitality inquiries. Emphasize the ease and luxury of AI-integrated stays."
      }
    });
    
    // Access the .text property directly as per the latest @google/genai guidelines.
    const text = response.text;
    return text || "I'm sorry, I couldn't formulate a response.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
