import { GoogleGenerativeAI } from '@google/generative-ai';

// Mock responses for Demo Mode when the serverless API is offline or running on local dev
const MOCK_DREAMS = {
  flying: {
    title: "Flight Above the Indigo Sea",
    story: "You found yourself standing on a cliff of glowing obsidian. As the wind whispered your name, you leaned forward and let go, transcending gravity. Below, an endless ocean of liquid sapphire sparkled under three celestial moons. You drifted effortlessly through cloud-sculpted arches, feeling a profound connection to the cosmos, where every breath was light and every breeze a memory of ancient stars.",
    symbols: [
      { symbol: "Flying", meaning: "A release of limitations, representing freedom, rising above waking-life conflicts, and viewing your journey from a higher perspective." },
      { symbol: "Liquid Sapphire Ocean", meaning: "The vast depth of your subconscious mind, filled with emotional clarity and unexplored spiritual wisdom." },
      { symbol: "Three Moons", meaning: "The triple aspects of time—past, present, and future—aligning to bring intuitive balance to your life." }
    ],
    emotions: { joy: 85, curiosity: 90, peace: 95, fear: 10, hope: 88, anxiety: 15 },
    positivityScore: 88,
    reflectionQuestions: [
      "In what area of your life are you currently ready to release control and simply trust the flow?",
      "What did the height of your flight tell you about your current aspirations?",
      "How can you bring the sensation of weightlessness and ease into your waking daily routine?"
    ],
    affirmation: "I am light, I am free, and I trust the unseen winds of the cosmos to carry me exactly where I need to be.",
    imagePrompt: "A lone figure flying horizontally over a glowing, liquid sapphire bioluminescent ocean at night under three large purple moons. Studio Ghibli style, cosmic nebula sky, starry night, hand-drawn key art, cinematic lighting, dreamcore, high detail, masterpiece."
  },
  default: {
    title: "The Whispering Star Forest",
    story: "You wandered through a quiet wood where the trees stood tall and silver, their leaves humming a soft, harmonic chime. Floating glass lanterns hung from the branches, illuminating a path of soft moss. At the center of the forest stood a massive glowing stag made of pure starlight, who looked into your eyes and conveyed a message of deep, ancient peace without speaking a word.",
    symbols: [
      { symbol: "Starlight Stag", meaning: "A guide from your deep psyche, symbolizing spiritual purity, gentleness, and the silent strength of your own intuition." },
      { symbol: "Chiming Silver Leaves", meaning: "The voice of nature and subconscious messages seeking harmony and quiet expression in your waking life." },
      { symbol: "Glass Lanterns", meaning: "Constructs of light guiding your path, indicating that even in dark times, you possess the awareness to find your way." }
    ],
    emotions: { joy: 75, curiosity: 85, peace: 98, fear: 5, hope: 92, anxiety: 10 },
    positivityScore: 92,
    reflectionQuestions: [
      "What silent message did the cosmic stag convey to your heart during this encounter?",
      "Are there quiet, inner voices or intuitive guideposts in your life that you have been ignoring?",
      "What does the sanctuary of the silver forest represent for your current emotional state?"
    ],
    affirmation: "I walk forward in peace, guided by the luminous wisdom of my own soul and the gentle chimes of the universe.",
    imagePrompt: "A majestic glowing stag made of white starlight standing in a dark mystical forest of glowing silver trees, path of bioluminescent blue moss, floating glass lanterns. Interstellar meets Ghibli landscape, ethereal lighting, deep purple and cyan tones, cinematic composition."
  }
};

/**
 * Converts a file to the format Gemini API expects for inline data (Base64).
 */
export async function fileToGenerativePart(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64Data = reader.result.split(',')[1];
      resolve({
        inlineData: {
          data: base64Data,
          mimeType: file.type
        },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Direct trigger for the mock demo data.
 */
async function triggerMockFallback(dreamText) {
  await new Promise((resolve) => setTimeout(resolve, 2500)); // Simulate processing lag
  const textLower = dreamText.toLowerCase();
  if (textLower.includes("fly") || textLower.includes("flight") || textLower.includes("sky") || textLower.includes("float")) {
    return MOCK_DREAMS.flying;
  }
  return MOCK_DREAMS.default;
}

/**
 * Securely analyzes a dream by calling the serverless backend endpoint (/api/analyze).
 * Automatically falls back to Demo Mode if the API endpoint cannot be resolved (local dev).
 */
export async function analyzeDream(dreamText, imageFile = null) {
  let imagePart = null;
  if (imageFile) {
    try {
      imagePart = await fileToGenerativePart(imageFile);
    } catch (err) {
      console.warn("Failed to parse image file, sending text only.", err);
    }
  }

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        dreamText,
        image: imagePart
      })
    });

    // If local dev environment is not running vercel CLI, /api/analyze resolves to 404
    if (response.status === 404) {
      console.warn("Vercel Serverless Function not found. Falling back to local Cosmic Demo Mode.");
      return await triggerMockFallback(dreamText);
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Server responded with status code ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.warn("API Fetch request failed. Checking for local fallback...", error);
    
    // Check if network error (typical of running local vite dev server without vercel dev)
    const isNetworkError = error.message && (
      error.message.includes("Failed to fetch") || 
      error.message.includes("NetworkError") || 
      error.message.includes("connection")
    );

    if (isNetworkError) {
      console.info("Network is unreachable or offline. Running local Cosmic Demo Mode.");
      return await triggerMockFallback(dreamText);
    }

    throw new Error(error.message || "The cosmos are currently in alignment. Please try again.");
  }
}
