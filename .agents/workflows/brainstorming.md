---
description: Structured brainstorming workflow for planning new features or applications
---

# Brainstorming Workflow

Use this workflow to systematically brainstorm and plan a new feature or application. The output is a comprehensive brainstorming document saved as an artifact.

## Steps

### 1. Define the Problem & Target Users
- Clearly state the problem being solved
- Identify the target user persona(s)
- List the core pain points the feature addresses

### 2. Brainstorm Core Features
- List all requested/desired features
- Group features into logical modules (e.g., Auth, CRUD, Reporting, AI/Insights)
- Identify MVP features vs. nice-to-haves

### 3. Explore Architecture & Tech Stack
- Confirm or propose the tech stack (frontend, backend, database, hosting)
- Sketch out the high-level system architecture
- Identify key integrations and third-party services

### 4. Evaluate Trade-offs & Risks
- Compare architectural options (e.g., serverless vs. server-based)
- Identify potential risks (cost, scalability, complexity)
- Note any open questions or decisions that need user input

### 5. Define User Stories & Acceptance Criteria
- Write user stories in "As a [user], I want to [action], so that [benefit]" format
- Define acceptance criteria for each story
- Prioritize stories (P0 = must-have, P1 = should-have, P2 = nice-to-have)

### 6. Outline Technical Approach
- Describe the data model / schema
- List key API endpoints or cloud functions
- Describe the frontend page/component structure
- Describe auth and security approach

### 7. Create Implementation Roadmap
- Break work into phases (e.g., Phase 1: Auth + CRUD, Phase 2: Reports, Phase 3: AI Insights)
- Estimate relative effort per phase
- Identify dependencies between phases

### 8. Output
- Save the brainstorming results as an artifact (e.g., `brainstorming_results.md`)
- Present to the user for review and refinement before moving to implementation planning
