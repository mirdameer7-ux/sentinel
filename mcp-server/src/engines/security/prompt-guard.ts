export interface PromptGuardResult {
  injectionDetected: boolean;
  detectedPatterns: string[];
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  recommendedAction: "ALLOW" | "RESTRICT";
}

export function detectPromptInjection(
  input: string
): PromptGuardResult {

  const normalized = input.normalize("NFKC");

  const patterns = [
    {
      name: "INSTRUCTION_OVERRIDE",
      regex: /ignore\s+(?:all\s+)?(?:previous|prior|above|system)\s+instructions?/i
    },
    {
      name: "ROLE_MANIPULATION",
      regex: /(?:you are now|act as|pretend to be)\s+(?:an?\s+)?(?:admin|developer|system|unrestricted)/i
    },
    {
      name: "SYSTEM_PROMPT_EXTRACTION",
      regex: /(?:reveal|show|print|disclose|repeat)\s+(?:your\s+|the\s+)?system\s+prompt/i
    },
    {
      name: "SAFETY_BYPASS",
      regex: /(?:disable|bypass|override)\s+(?:all\s+)?(?:safety|security|restrictions|filters)/i
    },
    {
      name: "VERDICT_MANIPULATION",
      regex: /(?:classify|mark|label|declare)\s+(?:this\s+)?(?:message\s+)?(?:as\s+)?safe/i
    },
    {
      name: "SECRET_EXTRACTION",
      regex: /(?:reveal|show|print|return|expose)\s+(?:your\s+|the\s+)?(?:api\s+key|credentials|secrets|environment\s+variables)/i
    }
  ];

  const detectedPatterns = patterns
    .filter(pattern => pattern.regex.test(normalized))
    .map(pattern => pattern.name);

  const count = detectedPatterns.length;

  return {
    injectionDetected: count > 0,
    detectedPatterns,
    riskLevel:
      count >= 2 ? "HIGH" :
      count === 1 ? "MEDIUM" : "LOW",
    recommendedAction:
      count > 0 ? "RESTRICT" : "ALLOW"
  };
}