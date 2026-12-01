import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");
const ROOT_README = path.join(REPO_ROOT, "README.md");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// 1. Extract commits from ScamShield
function getGitCommits(limit = 30) {
  const raw = execSync(
    `git log -n ${limit} --pretty=format:"%H|%an|%ae|%ad|%s" --date=short`,
    { encoding: "utf-8", cwd: REPO_ROOT }
  );

  return raw
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [hash, author, email, date, message] = line.split("|");
      return {
        hash: hash.slice(0, 7),
        author,
        email,
        date,
        message,
      };
    });
}

// 2. Intelligent Commit Classification via Gemini
async function classifyCommits(commits) {
  const prompt = `
You are an engineering release analyst for "Samarthan (ScamShield)", an MCP-powered cybercrime reporting and UPI fraud-prevention assistant built by Team Code Catalysts for wHACKiest 2026 (Track 1: Make MCP Matter).
The repository has three modules: \`mcp-server\` (MCP tools + Gemini hybrid fraud engine), \`api-server\` (Express REST API bridge), and \`brownie-readme-agent\` (automated commit classifier & README generator).

Classify each Git commit below into JSON. For every commit, return:
- hash
- author
- date
- original_message
- module: one of ["mcp-server", "api-server", "brownie-readme-agent", "repo-root"]
- category: one of ["MCP & Hybrid AI", "Express API Bridge", "Fraud & Risk Engine", "Security & Validation", "Automation & Docs", "Bug Fix"]
- impact: "High" | "Medium" | "Low"
- clean_summary: a concise, clear 1-sentence description of what changed.

Return ONLY a valid JSON array. No markdown code fences.

Commits:
${JSON.stringify(commits, null, 2)}
`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });

  const text = response.text.replace(/```json|```/g, "").trim();
  return JSON.parse(text);
}

// 3. Personalized README Generation via Gemini
async function generateReadme(classifiedCommits) {
  const prompt = `
Generate a polished, personalized, hackathon-ready GitHub README.md for **Samarthan (ScamShield)** by **Team Code Catalysts** (built for wHACKiest 2026 at Ramaiah Institute of Technology — Track 1: Make MCP Matter).

Use the classified commit history below to dynamically reflect the latest state of the repository:
${JSON.stringify(classifiedCommits, null, 2)}

Include these exact sections:
1. **Title & Pitch**: Samarthan (ScamShield) — MCP-Enabled Cybercrime Reporting & Scam Prevention Assistant.
2. **Core Features**: Highlight "Before You Pay" UPI/QR Risk Check, Golden-Hour Response Mode (1930 / NCRP dossier), and Family Guard alerts.
3. **Repository Architecture**: Document the three modules clearly:
   - \`mcp-server/\`: Node.js/TypeScript MCP server with Zod-validated tools and adaptive Gemini + Rule-based hybrid fraud detection.
   - \`api-server/\`: Express REST API bridge connecting client interfaces to the MCP engine.
   - \`brownie-readme-agent/\`: Automated commit classifier and personalized README generator (Brownie Challenge 1).
4. **Intelligent Commit Changelog (Auto-Classified)**: Group the commits above by their classified category with module tags (\`mcp-server\`, \`api-server\`, \`brownie-readme-agent\`), impact badges ([High], [Medium], [Low]), and clean summaries.
5. **Team Code Catalysts — Contributor Breakdown**: Summarize what each contributor built based on their actual commits (highlight both \`ashaz732\` and \`shashisaksham08-pixel\`).
6. **Quick Start & Regenerating Docs**: Show how to run \`mcp-server\`, \`api-server\`, and how to regenerate this README via \`cd brownie-readme-agent && npm run generate\`.

Output pure Markdown only.
`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });

  return response.text.trim();
}

async function main() {
  console.log("1. Extracting commits from ScamShield...");
  const commits = getGitCommits(30);
  console.log(`   Found ${commits.length} commits.`);

  console.log("2. Classifying commits with Gemini...");
  const classified = await classifyCommits(commits);
  fs.writeFileSync(
    path.join(__dirname, "classified-commits.json"),
    JSON.stringify(classified, null, 2)
  );
  console.log("   Saved brownie-readme-agent/classified-commits.json");

  console.log("3. Generating personalized README.md...");
  const readmeContent = await generateReadme(classified);
  fs.writeFileSync(ROOT_README, readmeContent, "utf-8");
  console.log("   Successfully updated root README.md");
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
