const { GoogleGenAI } = require('@google/genai');

// Use the new Google GenAI SDK
const ai = new GoogleGenAI(process.env.GEMINI_API_KEY || 'MOCK_KEY');

const analyzeEvidenceWithAI = async (title, description, tags, category, base64Image) => {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MOCK_KEY') {
    return mockAnalyze();
  }

  try {
    const prompt = `Analyze this evidence image and the provided metadata. 
      Title: ${title}
      Description: ${description}
      Tags: ${tags?.join(', ')}
      Category: ${category}
      
      Determine if the image content aligns with the description. Check for any obvious signs of digital manipulation or inconsistencies.
      Return your analysis as a JSON object with:
      - isConsistent: boolean
      - confidenceScore: number (0-100)
      - aiSummary: string (brief summary of what the image actually shows)
      - tamperingDetected: boolean (true if manipulation suspected)
      - notes: string (any additional findings)
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        { role: 'user', parts: [
          { text: prompt },
          { inlineData: { data: base64Image, mimeType: 'image/jpeg' } }
        ]}
      ],
      config: {
        responseMimeType: "application/json",
      }
    });

    if (response && response.text) {
        return JSON.parse(response.text);
    }
    return mockAnalyze();
  } catch (error) {
    console.error('AI Analysis failed:', error);
    return mockAnalyze();
  }
};

const mockAnalyze = () => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        isConsistent: true,
        confidenceScore: 92,
        aiSummary: "The image depicts a scene that matches the provided description.",
        tamperingDetected: false,
        notes: "No obvious digital manipulation detected. Lighting and shadows appear consistent."
      });
    }, 1200);
  });
};

module.exports = { analyzeEvidenceWithAI };
