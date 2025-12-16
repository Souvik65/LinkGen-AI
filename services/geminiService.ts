import { GoogleGenAI } from "@google/genai";
import { LinkedInPost } from "../types";

// Helper to clean base64 string
const cleanBase64 = (base64: string) => base64.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');

export const refactorLinkedInPost = async (draft: string, imageBase64: string | null): Promise<LinkedInPost> => {
  // Initialize inside function to pick up the latest process.env.API_KEY
  // @ts-ignore: process.env.API_KEY is injected by the runtime environment
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const parts: any[] = [];
    
    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: "image/png", // Assuming PNG for simplicity, API handles standard types
          data: cleanBase64(imageBase64)
        }
      });
    }

    const promptText = `
      You are a world-class LinkedIn Ghostwriter.
      
      TASK: Rewrite the following user draft into the "High Engagement" format.
      
      USER DRAFT: "${draft}"
      ${imageBase64 ? "CONTEXT: Use the attached image to add relevant descriptive details or context to the post." : ""}

      FORMAT DEFINITION:
      The "High Engagement" Format is best for maximizing readability and engagement on LinkedIn. It uses a stronger hook, cleaner formatting, and visual anchors (emojis).

      GUIDELINES:
      
      1. STRONGER HOOK (Lines 1-2):
         - Stop the scroll immediately.
         - Use a contrarian opinion, a surprising fact, or a direct reference to the visual (e.g., "Look at this image").
         - NO generic greetings ("Hello network") or fluff.
         - Immediately follow up with a short "Rehook" line that bridges to the value (e.g., "Here is why this matters.").

      2. CLEANER FORMATTING (Readability):
         - Maximum 1-2 sentences per paragraph.
         - Heavy use of white space (line breaks).
         - HEAVY USE OF EMOJIS: Use emojis frequently (e.g., 🚀, 💡, 🧵, 👇, ❌, ✅, 📈).
         - Use emojis to start lists, emphasize key emotions, and break up text blocks.
         - Simple, conversational language (Grade 8 reading level).

      3. STRUCTURE:
         - Hook & Rehook
         - Body (The Value/Story) - broken down into simple steps or bullets (using emojis as bullets).
         - CTA (Call to Action) - End with a specific, engaging question.

      OUTPUT FORMAT:
      Return strictly a VALID JSON object.
      {
        "body": "The complete post text with \\n for line breaks.",
        "hashtags": ["#tag1", "#tag2", "#tag3"]
      }
    `;

    parts.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview", // Using Gemini 3 Pro for advanced reasoning and style adaptation
      contents: { parts },
      config: {
        tools: [{ googleSearch: {} }],
        // responseMimeType is not allowed when using googleSearch
      },
    });

    let text = response.text;
    if (!text) throw new Error("No text returned from Gemini.");
    
    // Clean up if markdown is present (though responseMimeType usually handles this)
    text = text.replace(/^```json\s*/, '').replace(/^```\s*/, '').replace(/\s*```$/, '').trim();

    let data: LinkedInPost;
    try {
      data = JSON.parse(text) as LinkedInPost;
    } catch (e) {
        // Fallback parsing
        const start = text.indexOf('{');
        const end = text.lastIndexOf('}');
        if (start !== -1 && end !== -1) {
             data = JSON.parse(text.substring(start, end + 1));
        } else {
            throw new Error("Failed to parse JSON");
        }
    }

    // Extract grounding
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (groundingChunks) {
      data.groundingUrls = groundingChunks
        .filter(chunk => chunk.web?.uri && chunk.web?.title)
        .map(chunk => ({
          title: chunk.web!.title!,
          uri: chunk.web!.uri!
        }));
    }

    return data;
  } catch (error) {
    console.error("Error refactoring post:", error);
    throw error;
  }
};

export const generateSimilarImage = async (imageBase64: string): Promise<string> => {
  // Initialize inside function to pick up the latest process.env.API_KEY
  // @ts-ignore: process.env.API_KEY is injected by the runtime environment
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    // Step 1: Analyze the reference image to get a prompt
    // We use gemini-2.5-flash for vision understanding
    const descriptionResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { 
            inlineData: { 
              mimeType: "image/png", 
              data: cleanBase64(imageBase64) 
            } 
          },
          { 
            text: "Describe this image in high detail for a professional AI image generator. Focus on the subject, composition, lighting, art style, and mood. Output ONLY the prompt description, no other text." 
          }
        ]
      }
    });

    const visualPrompt = descriptionResponse.text;
    if (!visualPrompt) throw new Error("Failed to analyze image.");

    // Step 2: Generate the new image using the description
    // Using gemini-2.5-flash-image (Nano Banana) instead of Pro
    const imageResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: visualPrompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1" // Default square for LinkedIn
          // imageSize is NOT supported in Flash Image
        }
      },
    });

    for (const part of imageResponse.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    
    throw new Error("No image data found in response");

  } catch (error) {
    console.error("Error generating similar image:", error);
    throw error;
  }
};

export const generateImageFromPrompt = async (prompt: string): Promise<string> => {
  // Initialize inside function to pick up the latest process.env.API_KEY
  // @ts-ignore: process.env.API_KEY is injected by the runtime environment
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    
    throw new Error("No image data found in response");
  } catch (error) {
    console.error("Error generating image from prompt:", error);
    throw error;
  }
};