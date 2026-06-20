import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Helper to convert inline image data format to Gemini's generative part structure.
 */
function toGenerativePart(base64Data, mimeType) {
  return {
    inlineData: {
      data: base64Data,
      mimeType: mimeType
    },
  };
}

export default async function handler(req, res) {
  // CORS Configuration Headers for production security
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  // Handle Options preflight request
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // Restrict to POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { dreamText, image } = req.body;

  if (!dreamText || dreamText.trim() === '') {
    return res.status(400).json({ error: 'Dream description text is required' });
  }

  // Retrieve API key securely from server-side environment variable
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    console.error("Deployment Error: GEMINI_API_KEY environment variable is not configured.");
    return res.status(500).json({ error: 'Gemini API services are currently offline on this server.' });
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    // Instantiate multimodal optimized model
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
      }
    });

    const prompt = `You are a mystical, cosmic dream interpreter, Jungian analyst, and Ghibli-esque storyteller.
Analyze the dream described below. You must respond with a JSON object that matches the following structure EXACTLY. Do not wrap it in markdown block like \`\`\`json or add comments, return only the raw JSON string:

{
  "title": "A mystical 3-4 word title for this dream",
  "story": "A poetic, evocative, and detailed retelling of the dream in prose (2-3 paragraphs, inspiring, emotional, and rich)",
  "symbols": [
    { "symbol": "Symbol Name", "meaning": "What this symbol represents from a Jungian, mythological, or cosmic perspective (1-2 sentences)" }
  ],
  "emotions": {
    "joy": 0-100 score,
    "curiosity": 0-100 score,
    "peace": 0-100 score,
    "fear": 0-100 score,
    "hope": 0-100 score,
    "anxiety": 0-100 score
  },
  "positivityScore": 0-100 score (percentage representing overall optimism, peace, and hope of the dream),
  "reflectionQuestions": [
    "Thought-provoking question 1 relating to the dream's hidden meaning",
    "Thought-provoking question 2",
    "Thought-provoking question 3"
  ],
  "affirmation": "A powerful, uplifting cosmic affirmation (1 sentence) matching the theme of the dream",
  "imagePrompt": "A detailed cinematic art prompt for Midjourney or Studio Ghibli. Describe a scene capturing the visual essence of this dream. Use keywords like 'cinematic lighting, Studio Ghibli key art, cosmic nebula, dreamcore, high detail, Awwwards aesthetic, masterpiece'. Use only English."
}

User's Dream Description:
"${dreamText.replace(/"/g, '\\"')}"`;

    let result;
    
    // Check if image data is present
    if (image && image.inlineData) {
      result = await model.generateContent([prompt, image]);
    } else {
      result = await model.generateContent(prompt);
    }

    const response = await result.response;
    const text = response.text();
    
    // Parse the JSON block cleanly
    let parsedResult;
    try {
      parsedResult = JSON.parse(text);
    } catch (parseError) {
      console.warn("Raw JSON parsing failed, searching for JSON block in output...", text);
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedResult = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("Could not extract a valid JSON configuration from the Gemini output.");
      }
    }

    return res.status(200).json(parsedResult);
  } catch (error) {
    console.error("Serverless Gemini Error:", error);
    return res.status(500).json({ error: error.message || "Failed to analyze your dream. The cosmos are temporarily closed." });
  }
}
