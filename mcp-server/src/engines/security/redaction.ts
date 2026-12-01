export interface RedactionResult {
  sanitizedText: string;
  detectedTypes: string[];
  redactionCount: number;
  containsSensitiveData: boolean;
}

export function redactSensitiveData(
  input: string
): RedactionResult {
  let sanitizedText = input;
  let redactionCount = 0;

  const detectedTypes = new Set<string>();

  const patterns = [
    {
      type: "OTP",
      regex: /\b(OTP|one[- ]time password)\s*(?:is\s*)?[:=-]?\s*\d{4,8}\b/gi,
      replacement: "[REDACTED_OTP]"
    },
    {
      type: "PIN",
      regex: /\b(?:UPI\s+PIN|ATM\s+PIN|PIN)\s*(?:is\s*)?[:=-]?\s*\d{4,6}\b/gi,
      replacement: "[REDACTED_PIN]"
    },
    {
      type: "CVV",
      regex: /\bCVV\s*(?:is\s*)?[:=-]?\s*\d{3,4}\b/gi,
      replacement: "[REDACTED_CVV]"
    },
    {
      type: "CARD_NUMBER",
      regex: /\b(?:\d[ -]?){12,18}\d\b/g,
      replacement: "[REDACTED_CARD]"
    },
    {
      type: "PASSWORD",
      regex: /\bpassword\s*(?:is\s+|[:=-]\s*)[^\s,;]+/gi,
      replacement: "[REDACTED_PASSWORD]"
    },
    {
      type: "AADHAAR",
      regex: /\b(?:Aadhaar|Aadhar|UID)\s*(?:number\s*)?(?:is\s*)?[:=-]?\s*\d{4}\s?\d{4}\s?\d{4}\b/gi,
      replacement: "[REDACTED_AADHAAR]"
    }
  ];

  for (const pattern of patterns) {
    sanitizedText = sanitizedText.replace(
      pattern.regex,
      () => {
        detectedTypes.add(pattern.type);
        redactionCount++;
        return pattern.replacement;
      }
    );
  }

  return {
    sanitizedText,
    detectedTypes: [...detectedTypes],
    redactionCount,
    containsSensitiveData: redactionCount > 0
  };
}