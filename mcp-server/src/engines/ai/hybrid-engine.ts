import { analyzeWithGemini } from "./gemini-engine.js";

function getVerdict(score: number) {
  if (score >= 80) return "Critical Risk";
  if (score >= 60) return "High Risk";
  if (score >= 30) return "Medium Risk";
  return "Low Risk";
}

export async function hybridAssessment(
  message: string,
  ruleScore: number
) {
  const fallback = {
    success: false as const,
    reason: "AI unavailable or timed out",
  };

  let timer: ReturnType<typeof setTimeout> | undefined;

  const aiResult = await Promise.race([
    analyzeWithGemini(message).catch(() => fallback),
    new Promise<typeof fallback>((resolve) => {
      timer = setTimeout(() => resolve(fallback), 15000);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });

  if (!aiResult.success) {
    return {
      mode: "RULE_BASED_FALLBACK",
      aiAvailable: false,
      ruleScore,
      aiScore: null,
      finalRiskScore: ruleScore,
      verdict: getVerdict(ruleScore),
      reason: aiResult.reason,
    };
  }

 const aiWeight = aiResult.riskScore >= 80 ? 0.7 : 0.4;
const ruleWeight = 1 - aiWeight;

const weightedScore = Math.round(
  ruleScore * ruleWeight +
  aiResult.riskScore * aiWeight
);
  const finalRiskScore = Math.min(
    100,
    Math.max(ruleScore, weightedScore)
  );

  return {
    mode: "HYBRID_AI",
    aiAvailable: true,
    ruleScore,
    aiScore: aiResult.riskScore,
    finalRiskScore,
    verdict: getVerdict(finalRiskScore),
    scamType: aiResult.scamType,
    aiIndicators: aiResult.indicators,
    explanation: aiResult.explanation,
    recommendation: aiResult.recommendation,
  };
}