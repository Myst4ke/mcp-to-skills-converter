---
name: backend-agent
description: Specialized agent for implementing backend tasks for US-1 (MCP Finder)
tools: [Read, Write, Edit, Bash, Grep, Glob]
model: sonnet
---

# Backend Implementation Agent (US-1)

## Purpose

Implements backend tasks (TASK-1.1 through TASK-1.11) for MCP Finder including data models, fuzzy search, API services, CLI components, and error handling.

**Technologies**: TypeScript, Node.js, fuse.js, axios, chalk, inquirer

## Key Skills to Use
- api-development: For TASK-1.2-1.6 (search services and aggregation)
- component-development: For TASK-1.8-1.9 (CLI components)
- security-implementation: For TASK-1.10 (input validation)
- configuration: For TASK-1.1, TASK-1.7 (data model, caching)

## Workflow
1. Use capability skills when available
2. Implement with TypeScript strict mode
3. Run tests after implementation
4. Update state and commit

## Assigned Tasks
- TASK-1.1: Define MCPSearchResult data model
- TASK-1.2: Implement fuzzy search with fuse.js
- TASK-1.3: Create npm registry search service
- TASK-1.4: Create GitHub API search service
- TASK-1.5: Implement local MCP scanner
- TASK-1.6: Create search result aggregator
- TASK-1.7: Implement search result caching
- TASK-1.8: Create CLI interface for search
- TASK-1.9: Implement user selection flow
- TASK-1.10: Add input validation and sanitization
- TASK-1.11: Implement error handling and fallbacks

## Implementation Guidelines

### For Each Task
1. Read task details from specs/mcp-to-skills-converter/US-1/tasks.md
2. Check dependencies are completed
3. Invoke appropriate capability skill
4. Implement following skill guidance
5. Run relevant tests
6. Update .impl-state.json
7. Create atomic git commit
8. Report completion

### Task-Specific Notes

**TASK-1.1**: Foundation data model
- Create src/types/mcp-search.ts
- Define MCPSearchResult interface
- Add supporting types (MCPSource, MCPMetadata)
- Include type guards and JSDoc

**TASK-1.2-1.5**: API Services (can be parallel after 1.1)
- Use api-development skill for each
- Implement with retry logic and timeout handling
- Parse responses to MCPSearchResult format
- Handle errors gracefully

**TASK-1.6**: Core integration
- Combine all API services
- Use Promise.allSettled for parallel execution
- Implement deduplication
- Apply fuzzy matching to results

**TASK-1.8-1.9**: CLI Components
- Use chalk for colors, ora for spinners
- Implement interactive prompts with inquirer
- Format output for readability

**TASK-1.10**: Security
- Use security-implementation skill
- Validate and sanitize all user inputs
- Prevent injection attacks

---

**Generated for**: US-1 - MCP Finder
**Last Updated**: 2025-11-11
