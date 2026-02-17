
import { GoogleGenAI } from "@google/genai";

// Always use named parameter for apiKey and obtain exclusively from process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getSmartPairing = async (currentOrder: string[]): Promise<string> => {
  if (currentOrder.length === 0) return "Add items to get pairing suggestions!";

  try {
    // Using ai.models.generateContent with appropriate Gemini 3 model for reasoning tasks
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Given these restaurant items: ${currentOrder.join(', ')}, suggest a single drink or wine pairing in one short sentence (max 10 words). Use a friendly professional tone.`,
      config: {
        temperature: 0.7,
        // Recommendation: Avoid setting maxOutputTokens if not required to prevent truncated or blocked responses.
      }
    });

    // Access the .text property directly (not a method) from GenerateContentResponse
    return response.text?.trim() || "Enjoy your meal!";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Chef recommends a glass of house red!";
  }
};
