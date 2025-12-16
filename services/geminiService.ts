import { GoogleGenAI } from "@google/genai";
import { LinkedInPost } from "../types";

// Helper to clean base64 string
const cleanBase64 = (base64: string) => base64.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');

export const refactorLinkedInPost = async (draft: string, imageBase64: string | null): Promise<LinkedInPost[]> => {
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
      
      TASK: Rewrite the following user draft into 3 DISTINCT variations.
      
      USER DRAFT: "${draft}"
      ${imageBase64 ? "CONTEXT: Use the attached image to add relevant descriptive details or context to the post." : ""}

      Please generate the following 3 variations:

      1. "High Engagement" (The Standard)
         - Hook: Stop the scroll immediately (contrarian or surprising).
         - Format: Clean, short paragraphs, heavy white space.
         - Tone: Professional but punchy.
         - HEAVY EMOJI USE: Use emojis as bullets and emotional anchors.

      2. "Storytelling" (The Personal Angle)
         - Hook: Start "in the action" or with a personal realization.
         - Structure: Narrative arc (Situation -> Complication -> Resolution).
         - Tone: Authentic, vulnerable, relatable.
         - Moderate emoji use.

      3. "Contrarian/Bold" (The Hot Take)
         - Hook: Challenge a common industry belief immediately.
         - Structure: Myth vs. Reality.
         - Tone: Authoritative, direct, slightly provocative.
         - Strategic emoji use for emphasis.

      OUTPUT FORMAT:
      Return strictly a VALID JSON object with this exact structure:
      {
        "posts": [
          {
            "variantLabel": "High Engagement",
            "body": "...",
            "hashtags": [...]
          },
          {
            "variantLabel": "Storytelling",
            "body": "...",
            "hashtags": [...]
          },
          {
            "variantLabel": "Contrarian Take",
            "body": "...",
            "hashtags": [...]
          }
        ]
      }
    `;

    parts.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview", 
      contents: { parts },
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    let text = response.text;
    if (!text) throw new Error("No text returned from Gemini.");
    
    // Clean up markdown
    text = text.replace(/^```json\s*/, '').replace(/^```\s*/, '').replace(/\s*```$/, '').trim();

    let data: { posts: LinkedInPost[] };
    try {
      data = JSON.parse(text);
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

    // Extract grounding and apply to all posts (since grounding is per request)
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    const groundingUrls = groundingChunks
        ? groundingChunks
            .filter(chunk => chunk.web?.uri && chunk.web?.title)
            .map(chunk => ({
              title: chunk.web!.title!,
              uri: chunk.web!.uri!
            }))
        : undefined;

    return data.posts.map(post => ({
        ...post,
        groundingUrls
    }));

  } catch (error) {
    console.error("Error refactoring post:", error);
    throw error;
  }
};

export const generateSimilarImages = async (imageBase64: string): Promise<string[]> => {
  // @ts-ignore
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    // Step 1: Analyze the reference image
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
            text: "Describe this image in high detail for a professional AI image generator. Output ONLY the prompt description, no other text." 
          }
        ]
      }
    });

    const visualPrompt = descriptionResponse.text;
    if (!visualPrompt) throw new Error("Failed to analyze image.");

    // Step 2: Generate 2 variations in parallel
    // We modify the prompt slightly for the second one to ensure variety if the seed matches
    const prompts = [
        visualPrompt,
        `${visualPrompt} . Photorealistic style, dramatic lighting, 8k resolution.`
    ];

    const imagePromises = prompts.map(prompt => 
        ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [{ text: prompt }] },
            config: { imageConfig: { aspectRatio: "1:1" } },
        })
    );

    const responses = await Promise.all(imagePromises);

    const images: string[] = [];
    
    for (const res of responses) {
        for (const part of res.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                images.push(`data:image/png;base64,${part.inlineData.data}`);
            }
        }
    }

    if (images.length === 0) throw new Error("No image data found in response");
    
    return images;

  } catch (error) {
    console.error("Error generating similar images:", error);
    throw error;
  }
};

export const generateImageFromPrompt = async (prompt: string): Promise<string> => {
  // @ts-ignore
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