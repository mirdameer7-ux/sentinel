import { z } from "zod";
import { redactSensitiveData } from "./redaction.js";
import { detectPromptInjection } from "./prompt-guard.js";

const inputSchema = z.string()
  .trim()
  .min(1)
  .max(10000);

export function secureInput(input: unknown) {

  const validation = inputSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false as const,
      allowedForLLM: false,
      error: "Invalid input"
    };
  }

  const message = validation.data;

  // Detect suspicious embedded instructions
  const promptGuard = detectPromptInjection(message);

  // Remove recognizable sensitive information
  const redaction = redactSensitiveData(message);

  const allowedForLLM =
    !promptGuard.injectionDetected;

  return {
    success: true as const,
    allowedForLLM,

    sanitizedText: redaction.sanitizedText,

    security: {
      sensitiveDataDetected:
        redaction.containsSensitiveData,

      redactedTypes:
        redaction.detectedTypes,

      redactionCount:
        redaction.redactionCount,

      promptInjectionDetected:
        promptGuard.injectionDetected,

      injectionPatterns:
        promptGuard.detectedPatterns,

      riskLevel:
        promptGuard.riskLevel,

      recommendedAction:
        allowedForLLM
          ? "PROCEED_WITH_CAUTION"
          : "USE_RULE_BASED_FALLBACK"
    }
  };
}