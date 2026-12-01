import assert from "node:assert/strict";
import { redactSensitiveData } from "./redaction.js";

const tests = [
  {
    input: "My OTP is 123456",
    expected: "[REDACTED_OTP]"
  },
  {
    input: "My UPI PIN is 1234",
    expected: "[REDACTED_PIN]"
  },
  {
    input: "My CVV is 123",
    expected: "[REDACTED_CVV]"
  },
  {
    input: "Card number 4111 1111 1111 1111",
    expected: "[REDACTED_CARD]"
  },
  {
    input: "My password is Example@123",
    expected: "[REDACTED_PASSWORD]"
  },
  {
    input: "Aadhaar number 1234 5678 9012",
    expected: "[REDACTED_AADHAAR]"
  },
  {
    input: "Hello, your order has been delivered.",
    expected: null
  }
];

for (const test of tests) {
  const result = redactSensitiveData(test.input);

  if (test.expected) {
    assert.ok(
      result.sanitizedText.includes(test.expected)
    );
    assert.equal(result.containsSensitiveData, true);
  } else {
    assert.equal(result.sanitizedText, test.input);
    assert.equal(result.containsSensitiveData, false);
  }

  console.log("----------------------------");
  console.log("OUTPUT:", result.sanitizedText);
  console.log("DETECTED:", result.detectedTypes);
  console.log("STATUS: PASSED");
}

console.log("\nALL SECURITY TESTS PASSED");