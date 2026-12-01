// The shapes ScamShield's MCP tools actually return, as seen through the API bridge.
// Every field is optional: these come from another process over stdio, and a screen
// must render whatever arrives rather than assume a key is there.

export interface SecurityMeta {
  sensitiveDataDetected?: boolean;
  redactedTypes?: string[];
  redactionCount?: number;
  promptInjectionDetected?: boolean;
  injectionPatterns?: string[];
  riskLevel?: "LOW" | "MEDIUM" | "HIGH";
  recommendedAction?: string;
}

export interface HybridAssessment {
  mode?: "HYBRID_AI" | "RULE_BASED_FALLBACK";
  aiAvailable?: boolean;
  ruleScore?: number;
  aiScore?: number | null;
  finalRiskScore?: number;
  verdict?: string;
  reason?: string;
  scamType?: string;
  aiIndicators?: string[];
  explanation?: string;
}

/** Shared by analyze_message, check_url, check_upi, check_phone and family_guard_review. */
export interface RiskResult {
  tool?: string;
  riskScore?: number;
  verdict?: string;
  signalsDetected?: number;
  reasons?: string[];
  explanation?: string;
  detectedIndicators?: string[];
  recommendation?: string;
  disclaimer?: string;
  security?: SecurityMeta;
  hybridAssessment?: HybridAssessment;
}

/** check_upi and check_phone add their own fields; one type covers the Check screen's four tools. */
export interface CheckResult extends RiskResult {
  formatValid?: boolean;
  upiId?: string;
  url?: string;
  originalPhone?: string;
  normalizedPhone?: string;
}

export interface PayResult {
  tool?: string;
  checksPerformed?: string[];
  overallRiskScore?: number;
  overallVerdict?: string;
  individualChecks?: Record<string, RiskResult>;
  recommendation?: string;
  disclaimer?: string;
}

export interface GoldenHourResult {
  emergencySteps?: string[];
  safetyWarnings?: string[];
  disclaimer?: string;
}

export interface ComplaintResult {
  subject?: string;
  complaintDraft?: string;
  status?: string;
  safetyNote?: string;
}

export interface TrackerResult {
  acknowledgmentNumber?: string;
  currentStatus?: string;
  nextAction?: string;
  reminder?: string;
  limitation?: string;
}

export interface FamilyResult extends RiskResult {
  trustedContact?: string;
  notificationDraft?: string;
  notificationStatus?: string;
}

export interface AuditResult {
  auditStatus?: string;
  version?: string;
  totalTools?: number;
  availableTools?: string[];
  capabilities?: string[];
  safetyChecks?: string[];
  limitations?: string[];
}
