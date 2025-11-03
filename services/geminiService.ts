import { GoogleGenAI, Type } from '@google/genai';
import { Module, QuizQuestion, AiMessage } from '../types';

// ✅ Use Vite's environment variable system
// Make sure your .env file contains: VITE_API_KEY=your_google_api_key
const ai = new GoogleGenAI({
  apiKey: import.meta.env.VITE_API_KEY
});

interface GeneratedContent {
  description: string;
  modules: Omit<Module, 'id'>[];
}

// ---------------------- Generate Course Content ----------------------
export const generateCourseContent = async (topic: string): Promise<GeneratedContent> => {
  try {
    const prompt = `Generate course content for a corporate e-learning platform. The topic is "${topic}".
The target audience is employees of Zamzam Bank, an Islamic financial institution.
The content should be professional, informative, and suitable for professional development in Islamic finance.
Provide a course description and 3 modules. Each module should have a title and detailed content.
Format the module content using simple HTML tags like <p>, <strong>, <ul>, and <li> for better readability.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            description: { type: Type.STRING },
            modules: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  content: { type: Type.STRING },
                },
                required: ['title', 'content'],
              },
            },
          },
          required: ['description', 'modules'],
        },
      },
    });

    const jsonStr = response.text.trim();
    return JSON.parse(jsonStr);
  } catch (error: any) {
    console.error("Gemini API Error (generateCourseContent):", error);
    throw new Error(error?.message || "Failed to generate course content from AI.");
  }
};

// ---------------------- Generate Course from Text ----------------------
export const generateCourseFromText = async (documentText: string): Promise<GeneratedContent> => {
  try {
    const prompt = `You are an expert instructional designer for Zamzam Bank, an Islamic financial institution.
Based on the following textbook content, create a comprehensive e-learning course for bank employees.
Return a JSON object with:
1. "description" — a summary of the course.
2. "modules" — an array of 3–5 modules with "title" and "content" fields formatted using HTML tags.

Textbook Content:
---
${documentText.substring(0, 30000)}
---`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            description: { type: Type.STRING },
            modules: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  content: { type: Type.STRING },
                },
                required: ['title', 'content'],
              },
            },
          },
          required: ['description', 'modules'],
        },
      },
    });

    const jsonStr = response.text.trim();
    return JSON.parse(jsonStr);
  } catch (error: any) {
    console.error("Gemini API Error (generateCourseFromText):", error);
    throw new Error(error?.message || "Failed to generate course from text.");
  }
};

// ---------------------- Generate Quiz ----------------------
export const generateQuiz = async (courseContent: string): Promise<QuizQuestion[]> => {
  try {
    const prompt = `Based on the following course content, generate 3 multiple-choice questions with 4 options each and one correct answer.

Course Content:
---
${courseContent}
---`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              correctAnswer: { type: Type.STRING },
            },
            required: ['question', 'options', 'correctAnswer'],
          },
        },
      },
    });

    const jsonStr = response.text.trim();
    return JSON.parse(jsonStr);
  } catch (error: any) {
    console.error("Gemini API Error (generateQuiz):", error);
    throw new Error(error?.message || "Failed to generate quiz from AI.");
  }
};

// ---------------------- AI Chat ----------------------
export const getAiChatResponse = async (
  history: AiMessage[],
  courseContext?: { title: string; description: string; modules: string }
): Promise<string> => {
  try {
    let systemInstruction =
      "You are a helpful assistant for Zamzam Bank's e-learning platform specializing in Islamic Finance Banking (IFB). Be professional and clear.";

    if (courseContext) {
      systemInstruction += `\n\nThe user is viewing the course "${courseContext.title}". Description: "${courseContext.description}". Modules:\n${courseContext.modules}`;
    }

    const contents = history.map(h => ({
      role: h.role,
      parts: [{ text: h.text }],
    }));

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents,
      config: { systemInstruction },
    });

    return response.text;
  } catch (error: any) {
    console.error("Gemini API Error (getAiChatResponse):", error);
    throw new Error(error?.message || "Error connecting to AI service.");
  }
};

// ---------------------- Discussion Topics ----------------------
export const analyzeDiscussionTopics = async (discussionText: string): Promise<string[]> => {
  try {
    const prompt = `Analyze the following discussion comments from a corporate e-learning course on Islamic Finance.
Identify and list up to 5 main topics or keywords in a JSON array of strings. Example: ["Topic 1", "Topic 2"]. 

Discussion Text:
---
${discussionText}
---`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
    });

    const jsonStr = response.text.trim();
    return JSON.parse(jsonStr);
  } catch (error: any) {
    console.error("Gemini API Error (analyzeDiscussionTopics):", error);
    throw new Error(error?.message || "Failed to analyze discussion topics.");
  }
};
