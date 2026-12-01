# Samarthan (ScamShield)

### MCP-Powered Scam Prevention Assistant

![Status](https://img.shields.io/badge/Status-Hackathon_MVP-green)
![AI](https://img.shields.io/badge/AI-Gemini-blue)
![Documentation](https://img.shields.io/badge/Docs-Auto_Generated-purple)

**Team Code Catalysts | wHACKiest 2026**

## Project Overview

ScamShield is a hackathon prototype that combines
Model Context Protocol tools, heuristic fraud detection,
and Gemini-assisted risk analysis.

## Core Features

- Suspicious message, URL, phone and UPI risk assessment.
- Before You Pay risk evaluation.
- Golden-Hour cybercrime response guidance.
- Bank complaint and Family Guard alert drafts.
- Simulated payment protection and QR scanning.
- AI-powered repository documentation.

## Limitations

- Payment demonstrations are simulated.
- Risk scores are advisory, not verified fraud determinations.
- Complaint and family alert drafts are not automatically sent.
- No guarantee of fraud prevention or fund recovery.

## Repository Intelligence

| Metric | Value |
|---|---:|
| Commits analyzed | 16 |
| Git author identities | 3 |
| Discovered modules | 4 |
| High impact | 3 |
| Medium impact | 4 |
| Low impact | 9 |

## Repository Architecture

- **api-server/** — Express REST API bridge.
- **brownie-readme-agent/** — Intelligent commit classification and documentation.
- **frontend/** — ScamShield Pay user interface.
- **mcp-server/** — MCP tools and fraud detection engine.

## Intelligent Commit Changelog

### AI & MCP

- **[Medium]** `f58603d` — Add UPI payment demo as an MCP application with associated source files and tests.
  - Modules: repo-root, mcp-server
  - Author: Claude | 2026-12-01
  - Changed files: 14
- **[Medium]** `7d95407` — Enable Gemini AI and adaptive hybrid fraud detection.
  - Modules: mcp-server
  - Author: Saksham Ranjan | 2026-12-01
  - Changed files: 4

### Feature

- **[High]** `b55655c` — Add ScamShield Pay frontend with payment protection, QR scanning, and Gemini engine updates.
  - Modules: frontend, mcp-server
  - Author: Saksham Ranjan | 2026-12-01
  - Changed files: 23
- **[Low]** `5274909` — Add README generation and commit classification script for brownie-readme-agent.
  - Modules: brownie-readme-agent
  - Author: ashaz732 | 2026-12-01
  - Changed files: 1
- **[Medium]** `7ef45c7` — Add Express REST API endpoints in a new api-server module.
  - Modules: api-server
  - Author: Saksham Ranjan | 2026-12-01
  - Changed files: 2
- **[Medium]** `2e0574f` — Enhance scam detection and cross-category risk correlation in the MCP server.
  - Modules: mcp-server
  - Author: Saksham Ranjan | 2026-11-26
  - Changed files: 1
- **[High]** `48035a3` — Initial ScamShield MVP implementation with MCP tools and fraud detection engine.
  - Modules: repo-root, mcp-server
  - Author: Saksham Ranjan | 2026-11-24
  - Changed files: 9

### Configuration

- **[Low]** `f8868c3` — Initialize package.json for brownie-readme-agent.
  - Modules: brownie-readme-agent
  - Author: ashaz732 | 2026-12-01
  - Changed files: 1

### Maintenance

- **[Low]** `3619f66` — Delete brownie-readme-agent module.
  - Modules: brownie-readme-agent
  - Author: ashaz732 | 2026-12-01
  - Changed files: 1
- **[Low]** `d9d3d01` — Create brownie-readme-agent module.
  - Modules: brownie-readme-agent
  - Author: ashaz732 | 2026-12-01
  - Changed files: 1

### Security

- **[High]** `ede97c2` — Integrate hybrid AI security, prompt guards, redaction, and MCP API bridge.
  - Modules: repo-root, api-server, mcp-server
  - Author: Saksham Ranjan | 2026-12-01
  - Changed files: 20

### Documentation

- **[Low]** `f749384` — Add MVP section and source code link to README.
  - Modules: repo-root
  - Author: Saksham Ranjan | 2026-11-24
  - Changed files: 1
- **[Low]** `d5bc7f1` — Fix heading formatting in README.md.
  - Modules: repo-root
  - Author: ashaz732 | 2026-11-24
  - Changed files: 1
- **[Low]** `12596cd` — Add YouTube project demo link to README.
  - Modules: repo-root
  - Author: Saksham Ranjan | 2026-11-24
  - Changed files: 1
- **[Low]** `ae6319a` — Improve README design and documentation.
  - Modules: repo-root
  - Author: Saksham Ranjan | 2026-11-24
  - Changed files: 1
- **[Low]** `5d71456` — Add project documentation and setup instructions to README.
  - Modules: repo-root
  - Author: Saksham Ranjan | 2026-11-24
  - Changed files: 1

## Contributor Breakdown

| Git author | Commits | High impact | Modules |
|---|---:|---:|---|
| Saksham Ranjan | 10 | 3 | frontend, mcp-server, api-server, repo-root |
| ashaz732 | 5 | 0 | brownie-readme-agent, repo-root |
| Claude | 1 | 0 | repo-root, mcp-server |

> Contributor identities and counts are extracted from Git.
> Impact labels and summaries are AI assessments.
> Merge commits are excluded.

## Regenerate Documentation

```bash
cd brownie-readme-agent
npm install
npm run generate
```

Configure GEMINI_API_KEY in mcp-server/.env before running.

## Documentation Pipeline

Git Evidence → Module Detection → Gemini Classification
→ Zod Validation → Contributor Analytics → Markdown Generation

---

Generated by Brownie README Agent V2.
