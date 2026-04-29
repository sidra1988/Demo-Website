import { GoogleGenAI, Type } from "@google/genai";

const apiKey = import.meta.env.VITE_GEMINI_API_KEY || (typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : '');
const ai = new GoogleGenAI({ apiKey });

export async function generateQuestion(role: string, previousQuestions: string[] = []) {
  const prompt = `Act as a professional interviewer for the role of ${role}. 
  Generate one interview question at medium difficulty. 
  The question should be either Technical, Behavioral, HR, or Situational.
  Avoid these previous questions: ${previousQuestions.join(', ')}.
  Return only the question text.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
  });

  return response.text;
}

export interface EvaluationResult {
  technicalAccuracyScore: number;
  communicationScore: number;
  confidenceScore: number;
  overallScore: number;
  feedback: string;
  improvementSuggestions: string[];
  idealAnswer: string;
}

export async function evaluateAnswer(question: string, answer: string, role: string): Promise<EvaluationResult> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Evaluate the following interview answer for the role of ${role}.

    Question:
    ${question}

    Answer:
    ${answer}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          technicalAccuracyScore: { type: Type.NUMBER, description: "Score out of 100" },
          communicationScore: { type: Type.NUMBER, description: "Score out of 100" },
          confidenceScore: { type: Type.NUMBER, description: "Score out of 100" },
          overallScore: { type: Type.NUMBER, description: "Average or weighted score out of 100" },
          feedback: { type: Type.STRING },
          improvementSuggestions: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING } 
          },
          idealAnswer: { type: Type.STRING }
        },
        required: ["technicalAccuracyScore", "communicationScore", "confidenceScore", "overallScore", "feedback", "improvementSuggestions", "idealAnswer"]
      }
    }
  });

  return JSON.parse(response.text);
}
