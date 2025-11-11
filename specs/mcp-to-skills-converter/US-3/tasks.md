# US-3: MCP Translator

**Priority**: P1 (High)
**Feature**: MCP to Skills Converter
**Status**: To Do

## Overview

The MCP Translator is the core component of the MCP-to-skills conversion feature. It discovers tools from installed MCP servers, analyzes their schemas, generates Claude Code skill files with comprehensive documentation, and validates that the converted skills maintain 100% feature parity with the original MCP tools.

### Context

After an MCP is installed (US-2), users need an automated way to convert MCP tools into Claude Code skills to achieve 60-80% token reduction while preserving full functionality. This User Story implements the intelligence layer that bridges MCP protocol operations with Claude Code skill format, ensuring seamless conversion and validation.

### Decomposition Approach

- **Total tasks**: 25
- **Backend**: 10 tasks (MCP protocol, tool discovery, skill generation, validation)
- **Frontend**: 3 tasks (CLI progress display, user prompts, error formatting)
- **Testing**: 6 tasks (unit, integration, E2E, security tests)
- **Infrastructure**: 6 tasks (TypeScript setup, dependencies, documentation, monitoring, CI/CD)

---

## Task Summary

| ID | Title | Type | Specialty | Effort | Dependencies | Status |
|----|-------|------|-----------|--------|--------------|--------|
| TASK-3.1 | Define MCPTool and ToolSchema data models | Backend | Database | 3h | None | ⬜ |
| TASK-3.2 | Implement MCP server lifecycle management | Backend | API | 6h | TASK-3.1 | ⬜ |
| TASK-3.3 | Implement MCP tool discovery via tools/list | Backend | API | 5h | TASK-3.2 | ⬜ |
| TASK-3.4 | Create tool schema analyzer | Backend | API | 6h | TASK-3.3 | ⬜ |
| TASK-3.5 | Implement skill file name generator with sanitization | Backend | API | 3h | None | ⬜ |
| TASK-3.6 | Create skill template engine | Backend | API | 8h | TASK-3.4, TASK-3.5 | ⬜ |
| TASK-3.7 | Implement skill file writer | Backend | API | 4h | TASK-3.6 | ⬜ |
| TASK-3.8 | Create tool validation framework | Backend | API | 7h | TASK-3.7 | ⬜ |
| TASK-3.9 | Implement token usage estimation | Backend | API | 4h | TASK-3.7 | ⬜ |
| TASK-3.10 | Create conversion orchestrator | Backend | API | 6h | TASK-3.2, TASK-3.3, TASK-3.4, TASK-3.6, TASK-3.7, TASK-3.8, TASK-3.9 | ⬜ |
| TASK-3.11 | Create progress display component | Frontend | Component | 5h | TASK-3.10 | ⬜ |
| TASK-3.12 | Implement interactive user prompts | Frontend | Component | 4h | TASK-3.11 | ⬜ |
| TASK-3.13 | Create error display formatting | Frontend | Component | 3h | TASK-3.11 | ⬜ |
| TASK-3.14 | Write unit tests for schema analyzer | Testing | Unit | 4h | TASK-3.4 | ⬜ |
| TASK-3.15 | Write unit tests for template engine | Testing | Unit | 5h | TASK-3.6 | ⬜ |
| TASK-3.16 | Write integration tests for MCP tool discovery | Testing | Integration | 6h | TASK-3.3 | ⬜ |
| TASK-3.17 | Write integration tests for skill generation | Testing | Integration | 6h | TASK-3.7 | ⬜ |
| TASK-3.18 | Write E2E tests for complete conversion workflow | Testing | E2E | 8h | TASK-3.10, TASK-3.11, TASK-3.12 | ⬜ |
| TASK-3.19 | Write security tests for MCP interaction | Testing | Security | 5h | TASK-3.2, TASK-3.3, TASK-3.5 | ⬜ |
| TASK-3.20 | Setup TypeScript configuration for MCP Translator | Infrastructure | Config | 2h | None | ⬜ |
| TASK-3.21 | Install and configure MCP SDK dependencies | Infrastructure | Config | 2h | TASK-3.20 | ⬜ |
| TASK-3.22 | Create API documentation for MCP Translator | Infrastructure | Documentation | 4h | TASK-3.10 | ⬜ |
| TASK-3.23 | Add inline code documentation and JSDoc comments | Infrastructure | Documentation | 6h | TASK-3.10 | ⬜ |
| TASK-3.24 | Setup performance monitoring and logging | Infrastructure | Performance | 4h | TASK-3.10 | ⬜ |
| TASK-3.25 | Create CI/CD pipeline configuration | Infrastructure | Config | 3h | TASK-3.18, TASK-3.20 | ⬜ |

---

## Task Details

### 🔧 Backend Tasks

#### TASK-3.1: Define MCPTool and ToolSchema data models

**Type**: Backend - Database
**Priority**: P1
**Estimated Effort**: 3 hours

##### Description
Create TypeScript interfaces for MCPTool schema representation, including inputSchema, outputSchema, parameters, and metadata. These models will serve as the foundation for tool discovery and skill generation, ensuring type safety throughout the conversion pipeline.

##### Files Impacted
- `src/models/mcp-tool.ts` (new)
- `src/models/tool-schema.ts` (new)

##### Acceptance Criteria
- [ ] MCPTool interface matches MCP protocol specification with name, description, inputSchema, outputSchema
- [ ] Proper TypeScript types for inputSchema with properties, required fields, and type definitions
- [ ] OutputSchema interface supports various return types (string, object, array, primitive types)
- [ ] Models include validation methods for schema completeness checking
- [ ] Support for optional parameters with default values
- [ ] Type definitions for complex nested parameter structures

##### Dependencies
- None

##### Implementation Notes
- Follow MCP protocol JSON-RPC 2.0 specification
- Use TypeScript strict mode for type safety
- Include JSDoc comments for all interfaces

---

#### TASK-3.2: Implement MCP server lifecycle management

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 6 hours

##### Description
Create service to start, connect to, and gracefully shutdown MCP server processes. Must handle server initialization, health checks, and proper cleanup on errors or completion. This is critical for reliable MCP communication throughout the conversion workflow.

##### Files Impacted
- `src/services/mcp-server-manager.ts` (new)
- `src/utils/process-manager.ts` (new)

##### Acceptance Criteria
- [ ] Start MCP server subprocess successfully using Node.js child_process
- [ ] Verify MCP server is running with health check (ping or tools/list)
- [ ] Handle server startup failures with retry logic (max 3 retries)
- [ ] Gracefully shutdown MCP with proper cleanup (SIGTERM, then SIGKILL if needed)
- [ ] Timeout handling for unresponsive servers (30 second timeout)
- [ ] Capture and log server stdout/stderr for debugging
- [ ] Prevent zombie processes with proper signal handling

##### Dependencies
- TASK-3.1 (requires MCPTool models for type definitions)

##### Implementation Notes
- Use Node.js spawn() for subprocess management
- Implement Promise-based API for async operations
- Handle Windows vs Unix path and process differences

---

#### TASK-3.3: Implement MCP tool discovery via tools/list

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 5 hours

##### Description
Create service to query MCP server for available tools using JSON-RPC tools/list request. Parse response and extract tool schemas into MCPTool data models. This implements the first step of the conversion workflow.

##### Files Impacted
- `src/services/mcp-tool-discovery.ts` (new)
- `src/utils/json-rpc-client.ts` (new)

##### Acceptance Criteria
- [ ] Send tools/list JSON-RPC request to MCP server via stdio/HTTP
- [ ] Parse JSON-RPC response into MCPTool objects with validation
- [ ] Handle empty tool lists gracefully with warning message
- [ ] Cache tool metadata for conversion process in memory
- [ ] Extract all tool properties (name, description, parameters, returns)
- [ ] Handle JSON-RPC errors (method not found, server error, timeout)
- [ ] Support pagination if MCP returns tools in batches

##### Dependencies
- TASK-3.2 (requires running MCP server)

##### Implementation Notes
- Follow JSON-RPC 2.0 specification strictly
- Implement request ID tracking for async responses
- Add timeout of 5 seconds per request (per requirements)

---

#### TASK-3.4: Create tool schema analyzer

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 6 hours

##### Description
Analyze tool schemas to extract parameter types, required fields, defaults, and complex nested structures. Generate human-readable documentation from schema definitions. This transforms raw JSON schemas into developer-friendly descriptions.

##### Files Impacted
- `src/services/schema-analyzer.ts` (new)
- `src/utils/type-formatter.ts` (new)

##### Acceptance Criteria
- [ ] Parse inputSchema and extract all parameters with types
- [ ] Identify required vs optional parameters from schema
- [ ] Handle complex nested parameter types (objects, arrays, unions)
- [ ] Generate readable parameter descriptions from schema metadata
- [ ] Detect and flag incomplete schemas with specific warnings
- [ ] Convert JSON Schema types to TypeScript/JavaScript types
- [ ] Extract default values and format them correctly
- [ ] Handle edge cases: missing descriptions, unknown types, circular references

##### Dependencies
- TASK-3.3 (requires discovered tool schemas)

##### Implementation Notes
- Support JSON Schema draft-07 specification
- Create type mapping: string, number, boolean, object, array, null
- Implement recursive schema traversal for nested structures

---

#### TASK-3.5: Implement skill file name generator with sanitization

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 3 hours

##### Description
Create utility to generate skill file names following `mcp-<name>.md` convention. Handle special characters, duplicates, and filesystem safety. Ensures generated skill files have valid, predictable names.

##### Files Impacted
- `src/utils/skill-name-generator.ts` (new)
- `src/utils/file-system-utils.ts` (new)

##### Acceptance Criteria
- [ ] Generate skill names following mcp-<name>.md convention
- [ ] Sanitize special characters for filesystem safety (remove/replace: / \ : * ? " < > |)
- [ ] Handle duplicate names by appending incremental numbers (-2, -3, etc.)
- [ ] Validate name length for filesystem limits (max 255 chars on most systems)
- [ ] Support backup naming for existing files with timestamp (YYYY-MM-DD-HHmmss)
- [ ] Convert spaces to hyphens for URL-friendly names
- [ ] Handle case sensitivity issues (Windows vs Unix)

##### Dependencies
- None (utility function)

##### Implementation Notes
- Use path.join() for cross-platform path handling
- Test on Windows, macOS, and Linux filesystems
- Preserve MCP package scope if present (@org/mcp-name)

---

#### TASK-3.6: Create skill template engine

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 8 hours

##### Description
Build template engine to generate skill markdown content with proper structure, including metadata section, tool documentation, usage examples, and error handling. This is the most complex backend task, responsible for creating human-readable, well-documented skill files.

##### Files Impacted
- `src/services/skill-template-engine.ts` (new)
- `src/templates/skill-template.md` (new)
- `src/utils/markdown-generator.ts` (new)

##### Acceptance Criteria
- [ ] Generate skill overview section with MCP description and capabilities
- [ ] Create "When to Use This Skill" section with usage guidance
- [ ] Generate tool documentation with parameters, returns, and descriptions
- [ ] Include usage examples with proper command syntax for each tool
- [ ] Generate MCP invocation code (JSON-RPC calls) for each tool
- [ ] Include error handling documentation with common errors
- [ ] Format markdown with proper headings, code blocks, and lists
- [ ] Support splitting large MCPs (50+ tools) into multiple skills by category
- [ ] Add implementation details section (MCP location, tool count, version)
- [ ] Generate table of contents for skills with many tools

##### Dependencies
- TASK-3.4 (requires analyzed schemas)
- TASK-3.5 (requires skill naming)

##### Implementation Notes
- Use template literals for markdown generation
- Follow Claude Code skill format specification
- Implement categorization logic for large MCPs (group by domain/function)
- Escape markdown special characters in tool descriptions

---

#### TASK-3.7: Implement skill file writer

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 4 hours

##### Description
Write generated skill content to `~/.claude/skills/` directory. Handle existing files with backup creation and user prompts for overwrite confirmation. Ensures safe file operations without data loss.

##### Files Impacted
- `src/services/skill-file-writer.ts` (new)
- `src/utils/backup-manager.ts` (new)

##### Acceptance Criteria
- [ ] Write skill files to ~/.claude/skills/ directory (expand ~ correctly)
- [ ] Create directory if it doesn't exist (mkdir -p equivalent)
- [ ] Check for existing skill files before writing
- [ ] Create timestamped backups of existing files (skill-name.md.backup.2025-01-XX-HHmmss)
- [ ] Prompt user for overwrite/backup/cancel options (interactive CLI)
- [ ] Set appropriate file permissions (644 on Unix, readable on Windows)
- [ ] Handle write errors gracefully (disk full, permissions, read-only filesystem)
- [ ] Atomic write operations (write to temp file, then rename)

##### Dependencies
- TASK-3.6 (requires generated skill content)

##### Implementation Notes
- Use fs.promises for async file operations
- Implement readline or inquirer for user prompts
- Test with different file system permissions scenarios

---

#### TASK-3.8: Create tool validation framework

**Type**: Backend - API
**Priority**: P2
**Estimated Effort**: 7 hours

##### Description
Build framework to test each MCP tool invocation with sample parameters. Compare outputs between direct MCP calls and generated skill calls to ensure feature parity. This validates the core requirement of 100% functionality preservation.

##### Files Impacted
- `src/services/tool-validator.ts` (new)
- `src/utils/sample-data-generator.ts` (new)

##### Acceptance Criteria
- [ ] Generate sample parameters for each tool based on schema (use defaults, examples, or type-appropriate values)
- [ ] Invoke tool via direct MCP call (baseline)
- [ ] Invoke tool via generated skill (test subject)
- [ ] Compare outputs for equality (deep comparison for objects/arrays)
- [ ] Measure performance overhead (must be < 100ms per requirement)
- [ ] Report validation results with pass/fail status per tool
- [ ] Handle tools requiring authentication with warnings (document setup needed)
- [ ] Handle tools with side effects gracefully (detect and warn, don't execute)
- [ ] Support dry-run mode for testing without side effects

##### Dependencies
- TASK-3.7 (requires written skill file)

##### Implementation Notes
- Implement smart sample data generation (use faker.js or similar)
- Handle read-only tools separately from write tools
- Create validation report format for CLI display

---

#### TASK-3.9: Implement token usage estimation

**Type**: Backend - API
**Priority**: P2
**Estimated Effort**: 4 hours

##### Description
Calculate and report estimated token savings by comparing MCP direct usage vs skill-based usage. Provide metrics on context reduction to demonstrate value proposition.

##### Files Impacted
- `src/services/token-estimator.ts` (new)
- `src/utils/token-counter.ts` (new)

##### Acceptance Criteria
- [ ] Count tokens in original MCP tool definitions (using Claude tokenizer or approximation)
- [ ] Count tokens in generated skill file
- [ ] Calculate percentage reduction (target: 60-80%)
- [ ] Estimate tokens saved per invocation vs full MCP context
- [ ] Report savings in user-friendly format ("75% reduction, ~1200 tokens saved")
- [ ] Account for skill invocation overhead
- [ ] Provide breakdown by tool if requested

##### Dependencies
- TASK-3.7 (requires skill file)

##### Implementation Notes
- Use tiktoken library or approximation (1 token ≈ 4 chars)
- Compare full MCP schema JSON vs skill markdown size
- Document assumptions in calculation

---

#### TASK-3.10: Create conversion orchestrator

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 6 hours

##### Description
Main orchestrator that coordinates the entire conversion workflow: tool discovery, schema analysis, skill generation, validation, and reporting. Implements the 4-step process shown in UI requirements and integrates with US-2 and US-4.

##### Files Impacted
- `src/services/mcp-translator.ts` (new)
- `src/controllers/translation-controller.ts` (new)

##### Acceptance Criteria
- [ ] Orchestrate 4-step conversion workflow (Discovery, Analysis, Generation, Validation)
- [ ] Handle errors at each step with rollback capability
- [ ] Emit progress events for UI display (EventEmitter pattern)
- [ ] Support cancellation mid-process (AbortController)
- [ ] Return complete conversion report with all metrics
- [ ] Integration with US-2: receive MCP installation path and metadata
- [ ] Integration with US-4: provide skill file path and tool list for uninstaller
- [ ] Implement retry logic for transient failures
- [ ] Clean up resources on success or failure

##### Dependencies
- TASK-3.2 (MCP lifecycle)
- TASK-3.3 (tool discovery)
- TASK-3.4 (schema analysis)
- TASK-3.6 (skill generation)
- TASK-3.7 (file writing)
- TASK-3.8 (validation)
- TASK-3.9 (token estimation)

##### Implementation Notes
- Use async/await for workflow steps
- Implement state machine for progress tracking
- Define clear interface contract with US-2 and US-4

---

### 🎨 Frontend Tasks

#### TASK-3.11: Create progress display component

**Type**: Frontend - Component
**Priority**: P1
**Estimated Effort**: 5 hours

##### Description
Build CLI progress display that shows the 4-step conversion workflow with real-time updates, tool discovery progress, and validation results. Must match the UI requirements specification exactly to provide clear user feedback.

##### Files Impacted
- `src/ui/conversion-progress.ts` (new)
- `src/ui/formatters/progress-formatter.ts` (new)

##### Acceptance Criteria
- [ ] Display 4-step progress header: Discovery, Analysis, Generation, Validation
- [ ] Show checkmarks (✓) for completed steps, current step indicator
- [ ] List discovered tools with their schemas (name, parameters, returns)
- [ ] Display skill file location and tool count
- [ ] Show validation results for each tool (✓ success, ✗ failure)
- [ ] Display token savings estimate prominently
- [ ] Provide next steps and commands (view skill, test skill, proceed to uninstall)
- [ ] Support real-time updates via event subscription
- [ ] Use colors for visual hierarchy (green for success, red for errors, yellow for warnings)

##### Dependencies
- TASK-3.10 (requires orchestrator events)

##### Implementation Notes
- Use chalk for terminal colors
- Use ora or cli-spinner for progress indicators
- Subscribe to orchestrator progress events
- Match exact format from US-3 UI requirements

---

#### TASK-3.12: Implement interactive user prompts

**Type**: Frontend - Component
**Priority**: P1
**Estimated Effort**: 4 hours

##### Description
Create interactive CLI prompts for user decisions: overwrite existing files, handle validation failures, split large MCPs, and proceed to uninstall. Ensures user has control over critical decisions during conversion.

##### Files Impacted
- `src/ui/prompts/conversion-prompts.ts` (new)
- `src/ui/prompt-handlers.ts` (new)

##### Acceptance Criteria
- [ ] Prompt for existing skill file with options: overwrite, backup and replace, cancel
- [ ] Prompt for validation failures with options: exclude tool, include with warning, retry
- [ ] Prompt for large MCP splitting (50+ tools) with yes/no and category selection
- [ ] Prompt to proceed to MCP uninstall with y/n confirmation
- [ ] Handle user input validation (ensure valid choices)
- [ ] Provide clear, actionable prompt messages with context
- [ ] Support default options (Enter key behavior)
- [ ] Allow keyboard navigation for multi-choice prompts

##### Dependencies
- TASK-3.11 (works with progress display)

##### Implementation Notes
- Use inquirer.js for interactive prompts
- Implement prompt templates for consistency
- Handle Ctrl+C gracefully (cancel operation)

---

#### TASK-3.13: Create error display formatting

**Type**: Frontend - Component
**Priority**: P2
**Estimated Effort**: 3 hours

##### Description
Format and display error messages for various failure scenarios: MCP startup failures, tool discovery errors, validation failures, and file system errors. Provides actionable error information to users.

##### Files Impacted
- `src/ui/formatters/error-formatter.ts` (new)
- `src/ui/error-display.ts` (new)

##### Acceptance Criteria
- [ ] Format MCP startup errors with retry instructions and troubleshooting
- [ ] Display tool discovery failures with specific error details
- [ ] Show validation errors with tool-specific information and suggestions
- [ ] Format file system errors (permissions, disk space, path issues)
- [ ] Provide actionable error messages ("To fix: chmod +x ~/.claude/skills")
- [ ] Include troubleshooting tips for common errors
- [ ] Support error codes for documentation lookup
- [ ] Use consistent error format across all error types

##### Dependencies
- TASK-3.11 (integrates with progress display)

##### Implementation Notes
- Use chalk for error coloring (red for errors, yellow for warnings)
- Create error message templates
- Include error codes from backend services

---

### ✅ Testing Tasks

#### TASK-3.14: Write unit tests for schema analyzer

**Type**: Testing - Unit
**Priority**: P1
**Estimated Effort**: 4 hours

##### Description
Test schema parsing, parameter extraction, type conversion, and documentation generation for various tool schema structures including edge cases. Ensures schema analysis is robust and handles all MCP tool variations.

##### Files Impacted
- `tests/unit/schema-analyzer.test.ts` (new)
- `tests/fixtures/sample-schemas.json` (new)

##### Acceptance Criteria
- [ ] Test simple parameter schema parsing (string, number, boolean types)
- [ ] Test complex nested parameter types (objects with nested objects, arrays)
- [ ] Test optional vs required parameter detection
- [ ] Test incomplete schema handling with appropriate warnings
- [ ] Test default value extraction and formatting
- [ ] Test edge cases: empty schema, missing properties, unknown types
- [ ] Achieve 90%+ code coverage for schema analyzer module
- [ ] Test error handling for malformed schemas

##### Dependencies
- TASK-3.4 (requires schema analyzer implementation)

##### Implementation Notes
- Use Jest or Mocha for testing framework
- Create comprehensive fixture file with diverse schemas
- Test against real MCP tool schemas for authenticity

---

#### TASK-3.15: Write unit tests for template engine

**Type**: Testing - Unit
**Priority**: P1
**Estimated Effort**: 5 hours

##### Description
Test skill markdown generation, tool documentation formatting, example generation, and edge cases like very long descriptions or special characters. Validates template engine produces correct, well-formatted skill files.

##### Files Impacted
- `tests/unit/skill-template-engine.test.ts` (new)
- `tests/fixtures/expected-skills.md` (new)

##### Acceptance Criteria
- [ ] Test skill metadata generation (name, description, when to use)
- [ ] Test tool documentation formatting with parameters and returns
- [ ] Test parameter documentation with examples and default values
- [ ] Test error handling section generation
- [ ] Test markdown syntax correctness (valid headings, lists, code blocks)
- [ ] Test special character escaping (markdown syntax, backticks, asterisks)
- [ ] Test splitting logic for large MCPs (50+ tools)
- [ ] Achieve 85%+ code coverage for template engine

##### Dependencies
- TASK-3.6 (requires template engine implementation)

##### Implementation Notes
- Use snapshot testing for markdown output
- Create expected output fixtures for comparison
- Test with real MCP tools (filesystem, fetch, etc.)

---

#### TASK-3.16: Write integration tests for MCP tool discovery

**Type**: Testing - Integration
**Priority**: P1
**Estimated Effort**: 6 hours

##### Description
Test complete MCP connection, tool discovery, and schema extraction workflow using real MCP servers or mock MCPs. Validates integration between MCP protocol and tool discovery service.

##### Files Impacted
- `tests/integration/mcp-discovery.test.ts` (new)
- `tests/mocks/mock-mcp-server.ts` (new)

##### Acceptance Criteria
- [ ] Test MCP server startup and connection via stdio
- [ ] Test tools/list request and response parsing
- [ ] Test handling of MCPs with 0 tools (empty response)
- [ ] Test handling of MCPs with 1 tool (minimal case)
- [ ] Test handling of MCPs with many tools (20+ tools)
- [ ] Test MCP server failure scenarios (crash, timeout, invalid response)
- [ ] Test timeout handling (5 second limit per requirement)
- [ ] Use mock MCP server for predictable testing environment

##### Dependencies
- TASK-3.3 (requires tool discovery implementation)

##### Implementation Notes
- Create mock MCP server using Node.js
- Use real MCP SDK for authentic testing
- Test with different MCP transports (stdio, HTTP)

---

#### TASK-3.17: Write integration tests for skill generation

**Type**: Testing - Integration
**Priority**: P1
**Estimated Effort**: 6 hours

##### Description
Test end-to-end skill file generation from MCP tools, including file writing, backup creation, and validation. Ensures complete skill generation pipeline works correctly.

##### Files Impacted
- `tests/integration/skill-generation.test.ts` (new)
- `tests/fixtures/sample-mcps/` (new directory)

##### Acceptance Criteria
- [ ] Test complete workflow from tools array to written skill file
- [ ] Test skill file content correctness (all sections present, proper format)
- [ ] Test existing file backup creation with timestamps
- [ ] Test file permissions on Unix systems (644)
- [ ] Test large MCP splitting logic (create multiple skill files)
- [ ] Verify generated skills are valid markdown (parseable)
- [ ] Test with various MCP types: simple, complex, large
- [ ] Test error handling: disk full, permissions denied, read-only filesystem

##### Dependencies
- TASK-3.7 (requires skill file writer)

##### Implementation Notes
- Use temporary directory for test output
- Clean up test files after each test
- Test on multiple platforms (Windows, macOS, Linux)

---

#### TASK-3.18: Write E2E tests for complete conversion workflow

**Type**: Testing - E2E
**Priority**: P2
**Estimated Effort**: 8 hours

##### Description
Test complete MCP-to-skill conversion workflow with real MCPs, including user interactions, progress display, validation, and integration with US-2 and US-4. This is the most comprehensive test suite, validating the entire feature end-to-end.

##### Files Impacted
- `tests/e2e/conversion-workflow.test.ts` (new)
- `tests/e2e/test-mcps/` (new directory)

##### Acceptance Criteria
- [ ] Test full conversion with @modelcontextprotocol/server-filesystem (real MCP)
- [ ] Test conversion with multiple tool types (read, write, list operations)
- [ ] Test user prompt interactions (mock stdin for prompts)
- [ ] Test validation pass/fail scenarios with reporting
- [ ] Test integration with installer output from US-2 (receive MCP path)
- [ ] Test output format for uninstaller US-4 (skill path, tool list)
- [ ] Verify token savings calculation accuracy (60-80% range)
- [ ] Test progress display updates in real-time
- [ ] Test cancellation mid-process (Ctrl+C handling)

##### Dependencies
- TASK-3.10 (requires orchestrator)
- TASK-3.11 (requires progress display)
- TASK-3.12 (requires prompts)

##### Implementation Notes
- Use real MCP packages for authentic testing
- Mock user input for automated testing
- Capture stdout for progress display validation
- Test complete feature workflow from start to finish

---

#### TASK-3.19: Write security tests for MCP interaction

**Type**: Testing - Security
**Priority**: P2
**Estimated Effort**: 5 hours

##### Description
Test security aspects: MCP response validation, file path sanitization, safe subprocess handling, and protection against malicious MCP responses. Ensures the converter is secure against malicious MCPs.

##### Files Impacted
- `tests/security/mcp-security.test.ts` (new)
- `tests/security/malicious-responses.json` (new)

##### Acceptance Criteria
- [ ] Test handling of malformed JSON-RPC responses (invalid JSON, wrong schema)
- [ ] Test file path traversal prevention (../../etc/passwd attempts)
- [ ] Test subprocess command injection prevention (shell metacharacters)
- [ ] Test handling of excessively large tool schemas (10MB+)
- [ ] Test timeout enforcement for hung MCPs (30 second max)
- [ ] Test privilege escalation prevention (sandbox MCP subprocess)
- [ ] Test denial of service protection (CPU/memory limits)
- [ ] Test handling of malicious tool names (XSS attempts in markdown)

##### Dependencies
- TASK-3.2 (MCP lifecycle)
- TASK-3.3 (tool discovery)
- TASK-3.5 (file name sanitization)

##### Implementation Notes
- Create fixtures with malicious payloads
- Test against OWASP top 10 vulnerabilities
- Verify sandboxing and isolation mechanisms

---

### ⚙️ Infrastructure Tasks

#### TASK-3.20: Setup TypeScript configuration for MCP Translator

**Type**: Infrastructure - Config
**Priority**: P1
**Estimated Effort**: 2 hours

##### Description
Configure TypeScript compiler options, module resolution, and type definitions for Node.js, MCP SDK, and testing frameworks. Ensures type safety and proper build configuration.

##### Files Impacted
- `tsconfig.json` (modification)
- `package.json` (modification)
- `.eslintrc.json` (modification)

##### Acceptance Criteria
- [ ] TypeScript strict mode enabled (strict: true)
- [ ] Node.js type definitions included (@types/node)
- [ ] MCP SDK types configured properly
- [ ] Source maps enabled for debugging (sourceMap: true)
- [ ] ESLint rules for code quality (no-any, explicit-function-return-type)
- [ ] Build output directory configured (dist/ or build/)
- [ ] Module resolution set to Node16 or NodeNext
- [ ] Include/exclude patterns for source and test files

##### Dependencies
- None (foundation task)

##### Implementation Notes
- Use latest stable TypeScript version (5.x)
- Configure for Node.js ESM modules
- Set up path aliases for clean imports (@/models, @/services)

---

#### TASK-3.21: Install and configure MCP SDK dependencies

**Type**: Infrastructure - Config
**Priority**: P1
**Estimated Effort**: 2 hours

##### Description
Add MCP SDK, JSON-RPC client, and related dependencies to project. Configure package manager and lock file for reproducible builds.

##### Files Impacted
- `package.json` (modification)
- `package-lock.json` (modification)

##### Acceptance Criteria
- [ ] MCP SDK installed with correct version (@modelcontextprotocol/sdk)
- [ ] JSON-RPC client library added (or use MCP SDK's built-in client)
- [ ] Markdown generation library installed (marked or remark)
- [ ] File system utilities configured (fs-extra)
- [ ] Testing libraries installed (Jest or Mocha, @types/jest)
- [ ] Development dependencies configured (typescript, eslint, prettier)
- [ ] CLI utilities added (chalk, inquirer, ora)
- [ ] Lock file committed for reproducibility

##### Dependencies
- TASK-3.20 (requires tsconfig.json)

##### Implementation Notes
- Use npm or pnpm for package management
- Pin major versions for stability
- Separate dependencies from devDependencies

---

#### TASK-3.22: Create API documentation for MCP Translator

**Type**: Infrastructure - Documentation
**Priority**: P2
**Estimated Effort**: 4 hours

##### Description
Document MCP Translator API, service interfaces, data models, and usage examples for developers and integrators. Provides comprehensive reference for maintaining and extending the translator.

##### Files Impacted
- `docs/mcp-translator-api.md` (new)
- `docs/skill-format-spec.md` (new)
- `README.md` (modification)

##### Acceptance Criteria
- [ ] Document all public service interfaces (MCPTranslator, ToolDiscovery, SkillGenerator, etc.)
- [ ] Provide code examples for each service usage
- [ ] Document MCPTool data model with all fields
- [ ] Document generated skill format specification
- [ ] Include error handling guide with error codes
- [ ] Add troubleshooting section for common issues
- [ ] Document integration points with US-2 and US-4
- [ ] Include sequence diagrams for conversion workflow

##### Dependencies
- TASK-3.10 (requires completed orchestrator)

##### Implementation Notes
- Use markdown for documentation
- Include runnable code examples
- Generate diagrams with Mermaid

---

#### TASK-3.23: Add inline code documentation and JSDoc comments

**Type**: Infrastructure - Documentation
**Priority**: P2
**Estimated Effort**: 6 hours

##### Description
Add comprehensive JSDoc comments to all services, utilities, and data models. Document parameters, return types, and error conditions for IDE autocomplete and generated documentation.

##### Files Impacted
- All source files in `src/` (modifications)

##### Acceptance Criteria
- [ ] JSDoc comments for all public methods and functions
- [ ] Parameter descriptions and types using @param
- [ ] Return type documentation using @returns
- [ ] Error throw documentation using @throws
- [ ] Usage examples in complex methods using @example
- [ ] Generate API documentation from JSDoc (using TypeDoc)
- [ ] Document private methods for maintainability
- [ ] Include @see references for related methods

##### Dependencies
- TASK-3.10 (requires all services completed)

##### Implementation Notes
- Use TypeDoc for documentation generation
- Follow JSDoc standard conventions
- Include @since tags for versioning

---

#### TASK-3.24: Setup performance monitoring and logging

**Type**: Infrastructure - Performance
**Priority**: P2
**Estimated Effort**: 4 hours

##### Description
Implement logging for conversion workflow, performance metrics tracking, and diagnostic output for troubleshooting. Ensures conversion meets performance requirements and provides debugging information.

##### Files Impacted
- `src/utils/logger.ts` (new)
- `src/utils/performance-monitor.ts` (new)

##### Acceptance Criteria
- [ ] Log each conversion step with timing information
- [ ] Track tool discovery time (must be < 5s per requirement)
- [ ] Track skill generation time (must be < 10s per requirement)
- [ ] Track validation time per tool (must be < 3s per requirement)
- [ ] Log errors with stack traces and context
- [ ] Support debug/info/warn/error log levels
- [ ] Output performance report at completion
- [ ] Configurable log output (console, file, both)

##### Dependencies
- TASK-3.10 (requires orchestrator for integration)

##### Implementation Notes
- Use winston or pino for logging
- Implement performance.now() for precise timing
- Create performance metrics interface for reporting

---

#### TASK-3.25: Create CI/CD pipeline configuration

**Type**: Infrastructure - Config
**Priority**: P2
**Estimated Effort**: 3 hours

##### Description
Setup automated testing, linting, and build pipeline for continuous integration and deployment. Ensures code quality and prevents regressions.

##### Files Impacted
- `.github/workflows/test.yml` (new)
- `.github/workflows/lint.yml` (new)

##### Acceptance Criteria
- [ ] Automated test execution on pull requests
- [ ] Linting checks enforced (ESLint, Prettier)
- [ ] TypeScript compilation verification
- [ ] Code coverage reporting (upload to Codecov or similar)
- [ ] Run E2E tests with mock MCPs in CI
- [ ] Build artifact creation and validation
- [ ] Run on multiple Node.js versions (18.x, 20.x)
- [ ] Run on multiple OSes (Ubuntu, Windows, macOS)

##### Dependencies
- TASK-3.18 (requires E2E tests)
- TASK-3.20 (requires TypeScript config)

##### Implementation Notes
- Use GitHub Actions for CI/CD
- Cache node_modules for faster builds
- Run tests in parallel when possible

---

## Dependency Graph

### Mermaid Diagram

```mermaid
graph TD
    %% Backend Foundation
    TASK-3.1[TASK-3.1: Data Models] --> TASK-3.2[TASK-3.2: MCP Lifecycle]
    TASK-3.2 --> TASK-3.3[TASK-3.3: Tool Discovery]
    TASK-3.3 --> TASK-3.4[TASK-3.4: Schema Analyzer]

    %% Parallel: Name Generator
    TASK-3.5[TASK-3.5: Name Generator]

    %% Skill Generation
    TASK-3.4 --> TASK-3.6[TASK-3.6: Template Engine]
    TASK-3.5 --> TASK-3.6
    TASK-3.6 --> TASK-3.7[TASK-3.7: File Writer]

    %% Validation & Estimation (Parallel)
    TASK-3.7 --> TASK-3.8[TASK-3.8: Validation]
    TASK-3.7 --> TASK-3.9[TASK-3.9: Token Estimation]

    %% Orchestrator
    TASK-3.2 --> TASK-3.10[TASK-3.10: Orchestrator]
    TASK-3.3 --> TASK-3.10
    TASK-3.4 --> TASK-3.10
    TASK-3.6 --> TASK-3.10
    TASK-3.7 --> TASK-3.10
    TASK-3.8 --> TASK-3.10
    TASK-3.9 --> TASK-3.10

    %% Frontend
    TASK-3.10 --> TASK-3.11[TASK-3.11: Progress Display]
    TASK-3.11 --> TASK-3.12[TASK-3.12: User Prompts]
    TASK-3.11 --> TASK-3.13[TASK-3.13: Error Display]

    %% Testing
    TASK-3.4 --> TASK-3.14[TASK-3.14: Schema Tests]
    TASK-3.6 --> TASK-3.15[TASK-3.15: Template Tests]
    TASK-3.3 --> TASK-3.16[TASK-3.16: Discovery Tests]
    TASK-3.7 --> TASK-3.17[TASK-3.17: Generation Tests]
    TASK-3.10 --> TASK-3.18[TASK-3.18: E2E Tests]
    TASK-3.11 --> TASK-3.18
    TASK-3.12 --> TASK-3.18
    TASK-3.2 --> TASK-3.19[TASK-3.19: Security Tests]
    TASK-3.3 --> TASK-3.19
    TASK-3.5 --> TASK-3.19

    %% Infrastructure
    TASK-3.20[TASK-3.20: TypeScript Config]
    TASK-3.20 --> TASK-3.21[TASK-3.21: Dependencies]
    TASK-3.10 --> TASK-3.22[TASK-3.22: API Docs]
    TASK-3.10 --> TASK-3.23[TASK-3.23: Inline Docs]
    TASK-3.10 --> TASK-3.24[TASK-3.24: Monitoring]
    TASK-3.18 --> TASK-3.25[TASK-3.25: CI/CD]
    TASK-3.20 --> TASK-3.25
```

### Implementation Phases

**Phase 1: Foundation (2-3 days)**
- TASK-3.20 (TypeScript config) → TASK-3.21 (Dependencies)
- TASK-3.1 (Data models) → TASK-3.2 (MCP lifecycle) → TASK-3.3 (Tool discovery)
- TASK-3.5 (Name generator) - parallel

**Phase 2: Core Conversion Logic (3-4 days)**
- TASK-3.4 (Schema analyzer)
- TASK-3.6 (Template engine)
- TASK-3.7 (File writer)
- TASK-3.8 (Validation) + TASK-3.9 (Token estimation) - parallel

**Phase 3: Orchestration & UI (2-3 days)**
- TASK-3.10 (Orchestrator)
- TASK-3.11 (Progress display) → TASK-3.12 (Prompts) + TASK-3.13 (Errors) - parallel

**Phase 4: Testing (3-4 days)**
- TASK-3.14 (Schema tests) + TASK-3.15 (Template tests) + TASK-3.16 (Discovery tests) - parallel
- TASK-3.17 (Generation tests) + TASK-3.19 (Security tests) - parallel
- TASK-3.18 (E2E tests)

**Phase 5: Documentation & CI/CD (2 days)**
- TASK-3.22 (API docs) + TASK-3.23 (Inline docs) + TASK-3.24 (Monitoring) - parallel
- TASK-3.25 (CI/CD)

### Parallelization Opportunities

**Can run completely in parallel:**
- Infrastructure setup (TASK-3.20, TASK-3.21) with Backend foundation
- Name generator (TASK-3.5) with Schema analyzer (TASK-3.4)
- Validation (TASK-3.8) with Token estimation (TASK-3.9)
- User prompts (TASK-3.12) with Error display (TASK-3.13)
- Multiple testing tasks (TASK-3.14, TASK-3.15, TASK-3.16, TASK-3.17, TASK-3.19)
- Documentation tasks (TASK-3.22, TASK-3.23, TASK-3.24)

**Critical path (longest sequential chain):**
TASK-3.1 → TASK-3.2 → TASK-3.3 → TASK-3.4 → TASK-3.6 → TASK-3.7 → TASK-3.10 → TASK-3.11 → TASK-3.18
(~47 hours on critical path)

---

## Effort Estimation

### By Task Type

| Type | Tasks | Effort |
|------|-------|--------|
| Backend | 10 | 52h |
| Frontend | 3 | 12h |
| Testing | 6 | 34h |
| Infrastructure | 6 | 21h |
| **TOTAL** | **25** | **119h (~15 days)** |

### By Developer

**Single full-stack developer (sequential execution):**
- Total effort: 119 hours
- Calendar time: ~15 working days (3 weeks)
- Accounts for some parallelization of independent tasks

**Two developers (parallel execution):**
- Developer 1 (Backend + Frontend): 64 hours (~8 days)
- Developer 2 (Testing + Infrastructure): 55 hours (~7 days)
- Calendar time: ~8-9 working days (2 weeks)

**Three developers (maximum parallelization):**
- Developer 1 (Backend): 52 hours (~7 days)
- Developer 2 (Frontend + Testing): 46 hours (~6 days)
- Developer 3 (Infrastructure): 21 hours (~3 days)
- Calendar time: ~7 working days (1.5 weeks)

---

## Implementation Notes

### Technology Stack

**Core Technologies:**
- **Language**: TypeScript 5.x with strict mode
- **Runtime**: Node.js 18+ (ESM modules)
- **MCP Protocol**: @modelcontextprotocol/sdk for JSON-RPC 2.0 communication
- **File Operations**: fs-extra for enhanced file system operations
- **CLI UI**: chalk (colors), ora (spinners), inquirer (prompts)
- **Markdown**: marked or remark for generation and parsing
- **Testing**: Jest with ts-jest for unit/integration, Playwright for E2E
- **Logging**: winston or pino for structured logging
- **Build**: TypeScript compiler with ESM output

### Patterns and Conventions

**Service Layer Pattern:**
- Each major component is a service (ToolDiscovery, SkillGenerator, etc.)
- Services expose async APIs with Promise-based returns
- Services emit events for progress tracking

**Error Handling:**
- Use custom error classes (MCPConnectionError, SchemaParseError, etc.)
- Propagate errors with context (original error + operation details)
- Graceful degradation where possible (warnings instead of failures)

**Testing Strategy:**
- Unit tests for pure functions (schema parsing, name generation)
- Integration tests for service combinations (discovery + analysis)
- E2E tests for complete workflows (UI + backend)
- Mock external dependencies (MCP servers, file system)

**Code Organization:**
```
src/
├── models/          # Data models (MCPTool, ToolSchema)
├── services/        # Business logic (MCPTranslator, ToolDiscovery)
├── utils/           # Utilities (logger, file-system-utils)
├── ui/              # CLI components (progress, prompts, errors)
├── templates/       # Skill markdown templates
└── controllers/     # Orchestration (TranslationController)

tests/
├── unit/            # Unit tests for individual modules
├── integration/     # Integration tests for service combinations
├── e2e/             # End-to-end workflow tests
├── security/        # Security and vulnerability tests
├── fixtures/        # Test data (sample schemas, MCPs)
└── mocks/           # Mock implementations (MockMCPServer)
```

### Configuration Requirements

**Environment Variables:**
- `CLAUDE_SKILLS_DIR`: Override default ~/.claude/skills/ path
- `MCP_TIMEOUT`: Override default MCP operation timeout (30s)
- `LOG_LEVEL`: Set logging level (debug/info/warn/error)
- `TOKEN_ESTIMATION_MODE`: Method for token counting (tiktoken/approximation)

**Package.json Scripts:**
- `npm run build`: Compile TypeScript to JavaScript
- `npm test`: Run all tests with coverage
- `npm run test:unit`: Run unit tests only
- `npm run test:integration`: Run integration tests
- `npm run test:e2e`: Run E2E tests
- `npm run lint`: Run ESLint and Prettier
- `npm run docs`: Generate API documentation

**Integration Points:**
- **US-2 Input**: Receives MCP installation path and package metadata
- **US-4 Output**: Provides skill file path, tool list, and MCP cleanup instructions

---

## Risks and Attention Points

### Identified Risks

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| MCP protocol changes break tool discovery | High | Medium | Version detection, graceful degradation, extensive testing |
| Complex nested schemas cause parsing errors | Medium | Medium | Recursive schema traversal with depth limits, error recovery |
| Large MCPs (100+ tools) cause memory issues | Medium | Low | Streaming processing, pagination, skill splitting |
| Validation framework has false positives | High | Medium | Comprehensive test suite, manual review option |
| Token estimation is inaccurate | Low | Medium | Use Claude tokenizer library, document assumptions |
| File system permissions cause write failures | Medium | High | Check permissions early, provide clear error messages |
| MCP subprocess hangs indefinitely | Medium | Medium | Implement timeouts (30s), force kill if needed |
| Generated skills don't follow Claude Code format | High | Low | Use official skill templates, validation, E2E testing |

### Critical Points

**Security:**
- Sanitize all MCP responses before processing (prevent injection)
- Validate file paths to prevent traversal attacks
- Sandbox MCP subprocess execution (limited permissions)
- Escape markdown special characters in generated skills
- Implement rate limiting for MCP requests

**Performance:**
- Meet timing requirements: discovery < 5s, generation < 10s, validation < 3s per tool
- Optimize schema parsing for large MCPs (streaming, lazy loading)
- Cache MCP responses to avoid redundant requests
- Use async/await for non-blocking operations

**User Experience:**
- Provide clear, actionable progress updates at each step
- Handle errors gracefully with recovery options
- Offer user control over critical decisions (overwrite, split, proceed)
- Display token savings prominently to demonstrate value
- Ensure CLI output is clean and readable

**Maintainability:**
- Comprehensive inline documentation (JSDoc)
- Modular architecture (easy to extend with new features)
- Extensive test coverage (>80% overall)
- Clear separation of concerns (services, UI, utilities)
- Version generated skills (metadata for future updates)

---

**Generated**: 2025-01-11
**Last Updated**: 2025-01-11
**Status**: Ready for Implementation
**Estimated Completion**: 15 days (1 developer) | 8 days (2 developers) | 7 days (3 developers)
