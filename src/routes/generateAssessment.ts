import express, { Request, Response } from 'express';
import { Groq } from 'groq-sdk';

const router = express.Router();

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const { topic, difficulty, numQuestions } = req.body;

    const prompt = `Create a ${difficulty} level assessment about ${topic} with ${numQuestions} questions. 
    Each question should have:
    1. A clear question text
    2. 4 multiple choice options
    3. The correct answer
    4. A brief explanation of the correct answer
    
    Format the response as a JSON object with the following structure:
    {
      "title": "Assessment Title",
      "description": "Brief description of the assessment",
      "questions": [
        {
          "question": "Question text",
          "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
          "correctAnswer": 0,
          "explanation": "Explanation of the correct answer"
        }
      ]
    }
    
    IMPORTANT: Your response must be a valid JSON object only, with no additional text before or after.`;

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "You are an expert assessment creator. Create detailed, well-structured assessments with clear questions and explanations. Always respond with valid JSON only."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      model: "llama-3.1-8b-instant",
      temperature: 0.7,
      max_tokens: 2000,
    });

    const response = completion.choices[0]?.message?.content;
    if (!response) {
      throw new Error('No response from Groq');
    }

    // Clean the response to ensure it's valid JSON
    let cleanedResponse = response.trim();
    if (cleanedResponse.startsWith('```json')) {
      cleanedResponse = cleanedResponse.substring(7);
    }
    if (cleanedResponse.startsWith('```')) {
      cleanedResponse = cleanedResponse.substring(3);
    }
    if (cleanedResponse.endsWith('```')) {
      cleanedResponse = cleanedResponse.substring(0, cleanedResponse.length - 3);
    }
    cleanedResponse = cleanedResponse.trim();

    try {
      const assessment = JSON.parse(cleanedResponse);
      if (!assessment.title || !assessment.description || !Array.isArray(assessment.questions)) {
        throw new Error('Invalid assessment structure');
      }
      return res.json(assessment);
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      console.error('Raw response:', response);
      // Fallback
      const fallbackAssessment = {
        title: `${topic} Assessment`,
        description: `A ${difficulty} level assessment about ${topic}`,
        questions: Array(numQuestions).fill(null).map((_, i) => ({
          question: `Question ${i + 1} about ${topic}`,
          options: ["Option 1", "Option 2", "Option 3", "Option 4"],
          correctAnswer: 0,
          explanation: "Explanation for the correct answer"
        }))
      };
      return res.json(fallbackAssessment);
    }
  } catch (error) {
    console.error('Error generating assessment:', error);
    return res.status(500).json({ error: 'Failed to generate assessment' });
  }
});

export default router; 