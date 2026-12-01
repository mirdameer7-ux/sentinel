import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("Gemini API key missing");
  }

  const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    timeout: 10000,
  },
});

  const response = await ai.models.generateContent({
    model: "gemini-3.8-flash",
    contents: "Explain what a UPI scam is in two sentences.",
  });

  console.log("GEMINI CONNECTION SUCCESSFUL");
  console.log(response.text);
}

main().catch(console.error);
