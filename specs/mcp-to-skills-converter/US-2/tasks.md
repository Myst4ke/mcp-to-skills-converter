# US-2: MCP Installer

**Priority**: P1
**Feature**: MCP to Skills Converter
**Status**: To Do

## Overview

The MCP Installer automates the process of downloading, installing, configuring, and verifying MCP servers. It handles all setup complexities including dependency resolution, configuration generation, and installation verification, ensuring MCPs are fully functional before proceeding to conversion.

### Context
After identifying the desired MCP through the MCP Finder (US-1), users need a seamless installation process that handles package download, dependency installation, configuration setup, and verification automatically. This story bridges the gap between MCP discovery and conversion.

### Decomposition Approach
- Total tasks: 35
- Backend: 12 tasks
- Frontend: 6 tasks
- Testing: 12 tasks
- Infrastructure: 5 tasks

---

## Task Summary

| ID | Title | Type | Specialty | Effort | Dependencies | Status |
|----|-------|------|-----------|--------|--------------|--------|
| TASK-2.1 | Create installation state interface | Backend | API | 2h | None | ⬜ |
| TASK-2.2 | Implement download handler with retry | Backend | API | 6h | TASK-2.1 | ⬜ |
| TASK-2.3 | Implement package extraction | Backend | API | 4h | TASK-2.2 | ⬜ |
| TASK-2.4 | Create dependency resolver | Backend | API | 6h | TASK-2.1 | ⬜ |
| TASK-2.5 | Implement package manager executor | Backend | API | 5h | TASK-2.4 | ⬜ |
| TASK-2.6 | Create MCP configuration generator | Backend | Config | 5h | TASK-2.1 | ⬜ |
| TASK-2.7 | Implement Claude Code config updater | Backend | Config | 4h | TASK-2.6 | ⬜ |
| TASK-2.8 | Create atomic config file operations | Backend | Config | 3h | TASK-2.7 | ⬜ |
| TASK-2.9 | Implement MCP verification service | Backend | API | 6h | TASK-2.3, TASK-2.5, TASK-2.7 | ⬜ |
| TASK-2.10 | Create rollback mechanism | Backend | API | 6h | TASK-2.1 | ⬜ |
| TASK-2.11 | Implement comprehensive error handler | Backend | API | 4h | TASK-2.10 | ⬜ |
| TASK-2.12 | Create installation orchestrator | Backend | API | 8h | TASK-2.2, TASK-2.4, TASK-2.6, TASK-2.9, TASK-2.10 | ⬜ |
| TASK-2.13 | Create installation progress component | Frontend | Component | 5h | TASK-2.1 | ⬜ |
| TASK-2.14 | Implement step indicator UI | Frontend | Component | 3h | TASK-2.13 | ⬜ |
| TASK-2.15 | Create error message display | Frontend | Component | 3h | TASK-2.13 | ⬜ |
| TASK-2.16 | Implement user confirmation dialogs | Frontend | Component | 4h | TASK-2.13 | ⬜ |
| TASK-2.17 | Create installation state manager | Frontend | Component | 4h | TASK-2.1, TASK-2.13 | ⬜ |
| TASK-2.18 | Implement real-time progress updates | Frontend | Component | 3h | TASK-2.17 | ⬜ |
| TASK-2.19 | Unit test download handler | Testing | Unit | 3h | TASK-2.2 | ⬜ |
| TASK-2.20 | Unit test package extraction | Testing | Unit | 2h | TASK-2.3 | ⬜ |
| TASK-2.21 | Unit test dependency resolver | Testing | Unit | 3h | TASK-2.4 | ⬜ |
| TASK-2.22 | Unit test config generator | Testing | Unit | 2h | TASK-2.6 | ⬜ |
| TASK-2.23 | Unit test rollback mechanism | Testing | Unit | 3h | TASK-2.10 | ⬜ |
| TASK-2.24 | Unit test error handler | Testing | Unit | 2h | TASK-2.11 | ⬜ |
| TASK-2.25 | Integration test full install flow | Testing | Integration | 5h | TASK-2.12 | ⬜ |
| TASK-2.26 | Integration test existing MCP scenario | Testing | Integration | 4h | TASK-2.12 | ⬜ |
| TASK-2.27 | Integration test failure recovery | Testing | Integration | 4h | TASK-2.12 | ⬜ |
| TASK-2.28 | Integration test config updates | Testing | Integration | 3h | TASK-2.7 | ⬜ |
| TASK-2.29 | Integration test verification service | Testing | Integration | 4h | TASK-2.9 | ⬜ |
| TASK-2.30 | E2E test full workflow US-1 to US-3 | Testing | E2E | 6h | TASK-2.12 | ⬜ |
| TASK-2.31 | E2E test installation cancellation | Testing | E2E | 3h | TASK-2.12 | ⬜ |
| TASK-2.32 | E2E test network interruption | Testing | E2E | 4h | TASK-2.12 | ⬜ |
| TASK-2.33 | Document installation process | Infrastructure | Documentation | 4h | TASK-2.12 | ⬜ |
| TASK-2.34 | Create troubleshooting guide | Infrastructure | Documentation | 3h | TASK-2.11 | ⬜ |
| TASK-2.35 | Add installation performance monitoring | Infrastructure | Performance | 4h | TASK-2.12 | ⬜ |

---

## Task Details

### 🔧 Backend Tasks

#### TASK-2.1: Create installation state interface

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 2h

##### Description
Define TypeScript interfaces and types for tracking MCP installation state throughout the entire process. This includes status tracking, progress monitoring, error information, and metadata about the installed MCP. These interfaces serve as the foundation for all other installation components.

##### Files Impacted
- `src/types/installation.ts` (new)

##### Acceptance Criteria
- [ ] MCPInstallation interface defined with all required fields (mcpId, name, version, source, installPath, status, progress, tools, error, installedAt)
- [ ] Installation status enum created ('pending' | 'downloading' | 'installing' | 'configuring' | 'verifying' | 'complete' | 'failed')
- [ ] Error type interface defined with code, message, and details fields
- [ ] All interfaces exported and documented with JSDoc comments

##### Dependencies
None

##### Implementation Notes
Use TypeScript strict mode. Define status as union type for type safety. Include timestamp as ISO 8601 string.

---

#### TASK-2.2: Implement download handler with retry

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 6h

##### Description
Create a robust download handler that fetches MCP packages from npm registry, GitHub, or other sources with automatic retry logic, progress tracking, and integrity verification. Handle network failures gracefully with exponential backoff and provide detailed progress updates.

##### Files Impacted
- `src/services/download-handler.ts` (new)
- `src/utils/http-client.ts` (new)

##### Acceptance Criteria
- [ ] Download function accepts source URL and destination path
- [ ] Implements retry logic with exponential backoff (3 retries max)
- [ ] Reports download progress (bytes downloaded / total size)
- [ ] Verifies package integrity using checksums when available
- [ ] Cleans up partial files on failure
- [ ] Handles HTTPS redirects correctly
- [ ] Emits progress events for UI updates

##### Dependencies
- TASK-2.1 (installation state interface)

##### Implementation Notes
Use Node.js https module or axios for downloads. Implement streaming for large files. Use fs.createWriteStream for efficient file writing.

---

#### TASK-2.3: Implement package extraction

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 4h

##### Description
Extract downloaded MCP packages (tar.gz, zip) to the local installation directory (~/.claude/mcps/<mcp-name>/). Handle different archive formats, preserve file permissions, and validate extraction success.

##### Files Impacted
- `src/services/package-extractor.ts` (new)

##### Acceptance Criteria
- [ ] Supports tar.gz and zip archive formats
- [ ] Extracts to correct target directory with proper structure
- [ ] Preserves file permissions and executable flags
- [ ] Validates extraction (file count, directory structure)
- [ ] Cleans up archive file after successful extraction
- [ ] Reports extraction progress
- [ ] Handles extraction errors with cleanup

##### Dependencies
- TASK-2.2 (download handler)

##### Implementation Notes
Use tar or adm-zip libraries. Detect format from file extension or magic bytes. Create target directory if it doesn't exist.

---

#### TASK-2.4: Create dependency resolver

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 6h

##### Description
Parse MCP package files (package.json for npm, requirements.txt for pip) to identify all dependencies. Resolve version conflicts, detect missing system dependencies, and prepare a complete dependency installation plan.

##### Files Impacted
- `src/services/dependency-resolver.ts` (new)
- `src/utils/package-parser.ts` (new)

##### Acceptance Criteria
- [ ] Parses package.json and extracts dependencies
- [ ] Parses requirements.txt for Python MCPs
- [ ] Identifies peer dependencies and dev dependencies (exclude dev)
- [ ] Detects potential version conflicts
- [ ] Returns structured dependency list with versions
- [ ] Provides warnings for conflicting dependencies
- [ ] Identifies package manager type (npm/pip)

##### Dependencies
- TASK-2.1 (installation state interface)

##### Implementation Notes
Read package.json/requirements.txt from extracted directory. Use semver for version resolution. Support both npm and pip formats.

---

#### TASK-2.5: Implement package manager executor

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 5h

##### Description
Execute package manager commands (npm install, pip install) to install MCP dependencies. Capture output, handle errors, report progress, and isolate installations to prevent conflicts with other MCPs or system packages.

##### Files Impacted
- `src/services/package-manager.ts` (new)

##### Acceptance Criteria
- [ ] Executes npm install with proper flags (--production, --prefix)
- [ ] Executes pip install with virtual environment isolation
- [ ] Captures stdout/stderr in real-time
- [ ] Reports installation progress to UI
- [ ] Handles installation failures with detailed error messages
- [ ] Supports timeout configuration (default 5 minutes)
- [ ] Returns list of installed packages

##### Dependencies
- TASK-2.4 (dependency resolver)

##### Implementation Notes
Use child_process.spawn for streaming output. Run in MCP installation directory. Set appropriate environment variables for isolation.

---

#### TASK-2.6: Create MCP configuration generator

**Type**: Backend - Config
**Priority**: P1
**Estimated Effort**: 5h

##### Description
Generate MCP-specific configuration files from templates or defaults. Create the configuration structure required for the MCP to run correctly, including command paths, arguments, and environment variables.

##### Files Impacted
- `src/services/config-generator.ts` (new)
- `src/templates/mcp-config-template.ts` (new)

##### Acceptance Criteria
- [ ] Generates MCP server entry with correct schema
- [ ] Determines command based on MCP type (node, python, etc.)
- [ ] Constructs absolute path to MCP entry point
- [ ] Sets appropriate environment variables if needed
- [ ] Validates generated config against schema
- [ ] Supports custom config overrides
- [ ] Returns config object ready for Claude Code config

##### Dependencies
- TASK-2.1 (installation state interface)

##### Implementation Notes
Use template literals for config generation. Detect entry point from package.json main field or standard locations (index.js, main.py).

---

#### TASK-2.7: Implement Claude Code config updater

**Type**: Backend - Config
**Priority**: P1
**Estimated Effort**: 4h

##### Description
Update the Claude Code configuration file (claude_desktop_config.json) to register the newly installed MCP. Read existing config, merge new MCP entry, and write back atomically to prevent corruption.

##### Files Impacted
- `src/services/config-updater.ts` (new)
- `src/utils/config-path-resolver.ts` (new)

##### Acceptance Criteria
- [ ] Locates claude_desktop_config.json in standard location
- [ ] Reads and parses existing config safely
- [ ] Adds new MCP entry to mcpServers section
- [ ] Preserves all existing MCP configurations
- [ ] Handles missing mcpServers section (creates it)
- [ ] Validates config schema before writing
- [ ] Returns success/failure status

##### Dependencies
- TASK-2.6 (config generator)

##### Implementation Notes
Use fs.readFile and fs.writeFile with UTF-8 encoding. Parse JSON with error handling. Maintain consistent formatting (JSON.stringify with 2-space indent).

---

#### TASK-2.8: Create atomic config file operations

**Type**: Backend - Config
**Priority**: P1
**Estimated Effort**: 3h

##### Description
Implement atomic file operations for configuration updates to prevent corruption if the process is interrupted. Create backups before modifications and provide rollback capability in case of errors.

##### Files Impacted
- `src/utils/atomic-file-ops.ts` (new)

##### Acceptance Criteria
- [ ] Creates backup file before modifying config
- [ ] Writes to temporary file first, then renames (atomic)
- [ ] Provides rollback function to restore backup
- [ ] Cleans up temporary files on success
- [ ] Handles permission errors gracefully
- [ ] Validates file integrity after write
- [ ] Works across platforms (Windows, macOS, Linux)

##### Dependencies
- TASK-2.7 (config updater)

##### Implementation Notes
Use fs.copyFile for backup. Use fs.writeFile + fs.rename for atomicity. Store backups with .backup extension and timestamp.

---

#### TASK-2.9: Implement MCP verification service

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 6h

##### Description
Start the installed MCP server, send initialization request, query available tools/resources, and verify the MCP responds correctly. This ensures the installation is functional before proceeding to conversion.

##### Files Impacted
- `src/services/mcp-verifier.ts` (new)
- `src/utils/mcp-protocol.ts` (new)

##### Acceptance Criteria
- [ ] Starts MCP server process using configured command
- [ ] Sends MCP initialization request following protocol
- [ ] Queries tools list and resources list
- [ ] Verifies MCP responds with valid JSON-RPC format
- [ ] Extracts tool names and counts
- [ ] Shuts down MCP gracefully after verification
- [ ] Handles startup failures with detailed error logs
- [ ] Times out after 10 seconds if no response

##### Dependencies
- TASK-2.3 (package extraction)
- TASK-2.5 (package manager executor)
- TASK-2.7 (config updater)

##### Implementation Notes
Use child_process.spawn to start MCP. Communicate via stdin/stdout using JSON-RPC. Implement timeout using setTimeout. Parse MCP protocol responses according to spec.

---

#### TASK-2.10: Create rollback mechanism

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 6h

##### Description
Implement comprehensive rollback functionality to clean up partial installations when errors occur. Remove extracted files, restore configuration backups, and leave the system in a clean state as if installation was never attempted.

##### Files Impacted
- `src/services/rollback-handler.ts` (new)

##### Acceptance Criteria
- [ ] Tracks all operations during installation (file creates, config changes)
- [ ] Removes installation directory completely on rollback
- [ ] Restores configuration backup
- [ ] Cleans up downloaded package files
- [ ] Removes partially installed dependencies (best effort)
- [ ] Logs all rollback actions for debugging
- [ ] Returns status indicating rollback success
- [ ] Handles rollback errors gracefully (best effort cleanup)

##### Dependencies
- TASK-2.1 (installation state interface)

##### Implementation Notes
Maintain operation log throughout installation. Use fs.rm with recursive: true for directory removal. Catch and log rollback errors but don't throw.

---

#### TASK-2.11: Implement comprehensive error handler

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 4h

##### Description
Create centralized error handling system that categorizes installation errors, provides user-friendly messages, suggests troubleshooting steps, and triggers appropriate rollback actions. Map technical errors to actionable user guidance.

##### Files Impacted
- `src/utils/error-handler.ts` (new)
- `src/types/error-codes.ts` (new)

##### Acceptance Criteria
- [ ] Defines error codes for all failure scenarios (NETWORK_ERROR, PERMISSION_ERROR, DEPENDENCY_ERROR, etc.)
- [ ] Maps technical errors to user-friendly messages
- [ ] Provides troubleshooting guidance for each error type
- [ ] Includes error context (file path, command, etc.) in messages
- [ ] Triggers rollback automatically on critical errors
- [ ] Logs detailed error info for debugging
- [ ] Returns structured error objects for UI display

##### Dependencies
- TASK-2.10 (rollback mechanism)

##### Implementation Notes
Use custom Error classes for different error types. Include error codes as constants. Provide i18n-ready error messages (English for now, structure for future translation).

---

#### TASK-2.12: Create installation orchestrator

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 8h

##### Description
Implement the main orchestrator service that coordinates the entire installation workflow. Sequence all installation steps, manage state transitions, emit progress events, handle errors, and ensure atomic installation (all-or-nothing).

##### Files Impacted
- `src/services/installation-orchestrator.ts` (new)

##### Acceptance Criteria
- [ ] Accepts MCP metadata from US-1 as input
- [ ] Checks for existing installation and prompts user
- [ ] Executes installation steps in correct order (download → extract → deps → config → verify)
- [ ] Updates installation state at each step
- [ ] Emits progress events for UI (0-100%)
- [ ] Handles CTRL+C interruption gracefully
- [ ] Triggers rollback on any step failure
- [ ] Returns complete installation result with tool list
- [ ] Supports dry-run mode (preview without installing)

##### Dependencies
- TASK-2.2 (download handler)
- TASK-2.4 (dependency resolver)
- TASK-2.6 (config generator)
- TASK-2.9 (verification service)
- TASK-2.10 (rollback mechanism)

##### Implementation Notes
Use async/await for sequential steps. Implement event emitter for progress updates. Use try-catch with rollback in catch block. State machine pattern for status tracking.

---

### 🎨 Frontend Tasks

#### TASK-2.13: Create installation progress component

**Type**: Frontend - Component
**Priority**: P1
**Estimated Effort**: 5h

##### Description
Build a comprehensive UI component to display installation progress in the CLI interface. Show current step, progress percentage, status messages, and visual indicators for each installation phase.

##### Files Impacted
- `src/components/InstallationProgress.tsx` (new)
- `src/styles/progress.css` (new)

##### Acceptance Criteria
- [ ] Displays installation steps (1/5, 2/5, etc.)
- [ ] Shows progress bar or spinner for current step
- [ ] Displays step status (pending/in-progress/completed/failed)
- [ ] Shows MCP name and source being installed
- [ ] Updates in real-time as installation proceeds
- [ ] Uses appropriate icons/symbols for each step
- [ ] Accessible to screen readers
- [ ] Renders properly in CLI (monospace, ANSI colors)

##### Dependencies
- TASK-2.1 (installation state interface)

##### Implementation Notes
Use React for component structure. Use chalk or similar for CLI colors. Support both interactive and non-interactive terminal modes.

---

#### TASK-2.14: Implement step indicator UI

**Type**: Frontend - Component
**Priority**: P1
**Estimated Effort**: 3h

##### Description
Create a visual step indicator showing the five installation phases with clear status for each (pending, in-progress, completed, failed). Use symbols and colors to make status immediately clear.

##### Files Impacted
- `src/components/StepIndicator.tsx` (new)

##### Acceptance Criteria
- [ ] Shows 5 steps: Download → Extract → Dependencies → Configure → Verify
- [ ] Uses checkmarks (✓) for completed steps
- [ ] Uses spinner/dots for in-progress step
- [ ] Uses crosses (✗) for failed steps
- [ ] Grays out pending steps
- [ ] Displays step numbers (1/5, 2/5, etc.)
- [ ] Updates smoothly without flickering

##### Dependencies
- TASK-2.13 (progress component)

##### Implementation Notes
Use Unicode symbols for cross-platform compatibility. Update step status based on installation state changes.

---

#### TASK-2.15: Create error message display

**Type**: Frontend - Component
**Priority**: P1
**Estimated Effort**: 3h

##### Description
Design and implement error message display component that shows user-friendly error messages, troubleshooting guidance, and actionable next steps when installation fails.

##### Files Impacted
- `src/components/ErrorDisplay.tsx` (new)

##### Acceptance Criteria
- [ ] Displays error message prominently with ❌ symbol
- [ ] Shows error category (Network, Permission, Dependency, etc.)
- [ ] Includes troubleshooting steps in bulleted list
- [ ] Provides specific command suggestions when applicable
- [ ] Shows "Retry" option for recoverable errors
- [ ] Includes link to detailed logs
- [ ] Uses clear, non-technical language
- [ ] Formats multi-line error details properly

##### Dependencies
- TASK-2.13 (progress component)

##### Implementation Notes
Parse error object from backend. Format troubleshooting steps as markdown list. Use error codes to determine display format.

---

#### TASK-2.16: Implement user confirmation dialogs

**Type**: Frontend - Component
**Priority**: P1
**Estimated Effort**: 4h

##### Description
Create interactive prompts for user decisions during installation, such as handling existing installations (Skip/Reinstall/Update), confirming risky operations, and choosing whether to proceed after warnings.

##### Files Impacted
- `src/components/ConfirmationDialog.tsx` (new)
- `src/utils/prompt-handler.ts` (new)

##### Acceptance Criteria
- [ ] Displays clear question with context
- [ ] Shows multiple choice options (y/n, Skip/Reinstall/Update/Cancel)
- [ ] Highlights default option
- [ ] Accepts keyboard input
- [ ] Validates user input
- [ ] Returns user selection to orchestrator
- [ ] Supports non-interactive mode (use defaults)
- [ ] Times out after 30 seconds with default selection

##### Dependencies
- TASK-2.13 (progress component)

##### Implementation Notes
Use inquirer or prompts library for CLI prompts. Support both arrow key selection and keyboard shortcuts (y/n).

---

#### TASK-2.17: Create installation state manager

**Type**: Frontend - Component
**Priority**: P1
**Estimated Effort**: 4h

##### Description
Implement frontend state management for installation process. Subscribe to backend events, update UI state, and provide reactive state to all UI components.

##### Files Impacted
- `src/state/installation-state.ts` (new)
- `src/hooks/useInstallation.ts` (new)

##### Acceptance Criteria
- [ ] Subscribes to installation events from orchestrator
- [ ] Maintains current installation state (status, progress, errors)
- [ ] Provides React hooks for components to access state
- [ ] Updates state atomically on events
- [ ] Handles state cleanup on completion/failure
- [ ] Supports multiple concurrent installations (future)
- [ ] Persists state for installation history

##### Dependencies
- TASK-2.1 (installation state interface)
- TASK-2.13 (progress component)

##### Implementation Notes
Use React Context API or Zustand for state management. Use EventEmitter to subscribe to backend events. Create custom hooks for common state access patterns.

---

#### TASK-2.18: Implement real-time progress updates

**Type**: Frontend - Component
**Priority**: P1
**Estimated Effort**: 3h

##### Description
Connect backend progress events to frontend UI with smooth, real-time updates. Show download progress, dependency installation progress, and step transitions without blocking or flickering.

##### Files Impacted
- `src/services/progress-updater.ts` (new)

##### Acceptance Criteria
- [ ] Receives progress events from backend (EventEmitter)
- [ ] Updates progress bar smoothly (0-100%)
- [ ] Shows download speed and ETA for downloads
- [ ] Displays package names as dependencies install
- [ ] Updates step status immediately on transitions
- [ ] Throttles updates to prevent UI thrashing (max 10 updates/sec)
- [ ] Handles rapid event streams gracefully

##### Dependencies
- TASK-2.17 (state manager)

##### Implementation Notes
Use requestAnimationFrame for smooth animations. Throttle events using lodash.throttle or custom implementation. Buffer rapid events and batch updates.

---

### ✅ Testing Tasks

#### TASK-2.19: Unit test download handler

**Type**: Testing - Unit
**Priority**: P1
**Estimated Effort**: 3h

##### Description
Write comprehensive unit tests for the download handler, mocking network requests and testing retry logic, error handling, progress reporting, and integrity verification.

##### Files Impacted
- `src/services/__tests__/download-handler.test.ts` (new)

##### Acceptance Criteria
- [ ] Tests successful download with progress tracking
- [ ] Tests retry logic on network failure (3 retries)
- [ ] Tests exponential backoff timing
- [ ] Tests partial download cleanup on failure
- [ ] Tests integrity verification with checksums
- [ ] Tests HTTPS redirect handling
- [ ] Mocks network using nock or similar
- [ ] Achieves >90% code coverage for download handler

##### Dependencies
- TASK-2.2 (download handler)

##### Implementation Notes
Use Jest as testing framework. Use nock to mock HTTP requests. Test with various file sizes and network conditions.

---

#### TASK-2.20: Unit test package extraction

**Type**: Testing - Unit
**Priority**: P1
**Estimated Effort**: 2h

##### Description
Test package extraction for both tar.gz and zip formats. Verify file structure, permissions, error handling, and cleanup behavior.

##### Files Impacted
- `src/services/__tests__/package-extractor.test.ts` (new)

##### Acceptance Criteria
- [ ] Tests extraction of tar.gz archives
- [ ] Tests extraction of zip archives
- [ ] Tests preservation of file permissions
- [ ] Tests extraction validation
- [ ] Tests cleanup of archive after extraction
- [ ] Tests error handling for corrupted archives
- [ ] Uses mock file system where appropriate
- [ ] Achieves >85% code coverage

##### Dependencies
- TASK-2.3 (package extractor)

##### Implementation Notes
Create test fixtures with sample archives. Use mock-fs for file system mocking. Test with archives containing various directory structures.

---

#### TASK-2.21: Unit test dependency resolver

**Type**: Testing - Unit
**Priority**: P1
**Estimated Effort**: 3h

##### Description
Test dependency parsing from package.json and requirements.txt, version conflict detection, and dependency list generation for both npm and pip packages.

##### Files Impacted
- `src/services/__tests__/dependency-resolver.test.ts` (new)

##### Acceptance Criteria
- [ ] Tests package.json parsing with various dependency types
- [ ] Tests requirements.txt parsing
- [ ] Tests version conflict detection
- [ ] Tests peer dependency handling
- [ ] Tests exclusion of dev dependencies
- [ ] Tests package manager type detection
- [ ] Uses sample package files as fixtures
- [ ] Achieves >90% code coverage

##### Dependencies
- TASK-2.4 (dependency resolver)

##### Implementation Notes
Create fixture files with various dependency scenarios. Test edge cases like missing dependencies section, malformed version strings.

---

#### TASK-2.22: Unit test config generator

**Type**: Testing - Unit
**Priority**: P1
**Estimated Effort**: 2h

##### Description
Test configuration generation for various MCP types (Node.js, Python), entry point detection, environment variable handling, and config validation.

##### Files Impacted
- `src/services/__tests__/config-generator.test.ts` (new)

##### Acceptance Criteria
- [ ] Tests Node.js MCP config generation
- [ ] Tests Python MCP config generation
- [ ] Tests entry point detection from package.json
- [ ] Tests environment variable inclusion
- [ ] Tests config schema validation
- [ ] Tests custom config override handling
- [ ] Verifies correct path construction
- [ ] Achieves >85% code coverage

##### Dependencies
- TASK-2.6 (config generator)

##### Implementation Notes
Mock file system for package.json reading. Validate generated config against schema. Test with various MCP structures.

---

#### TASK-2.23: Unit test rollback mechanism

**Type**: Testing - Unit
**Priority**: P1
**Estimated Effort**: 3h

##### Description
Test rollback functionality including directory removal, config restoration, and cleanup of partial installations. Verify rollback works even when some cleanup operations fail.

##### Files Impacted
- `src/services/__tests__/rollback-handler.test.ts` (new)

##### Acceptance Criteria
- [ ] Tests complete directory removal
- [ ] Tests config backup restoration
- [ ] Tests operation log tracking
- [ ] Tests partial cleanup on errors (best effort)
- [ ] Tests rollback with permission errors
- [ ] Verifies system state after rollback
- [ ] Tests idempotent rollback (can run multiple times)
- [ ] Achieves >85% code coverage

##### Dependencies
- TASK-2.10 (rollback mechanism)

##### Implementation Notes
Use mock-fs for file operations. Test various failure scenarios. Verify rollback leaves no artifacts.

---

#### TASK-2.24: Unit test error handler

**Type**: Testing - Unit
**Priority**: P1
**Estimated Effort**: 2h

##### Description
Test error categorization, message formatting, troubleshooting guidance generation, and error code mapping for all defined error types.

##### Files Impacted
- `src/utils/__tests__/error-handler.test.ts` (new)

##### Acceptance Criteria
- [ ] Tests all error code types (NETWORK_ERROR, PERMISSION_ERROR, etc.)
- [ ] Tests error message formatting
- [ ] Tests troubleshooting guidance inclusion
- [ ] Tests error context inclusion
- [ ] Tests structured error object creation
- [ ] Verifies user-friendly message quality
- [ ] Achieves >90% code coverage

##### Dependencies
- TASK-2.11 (error handler)

##### Implementation Notes
Test each error code path. Verify message clarity. Check that all error types include actionable guidance.

---

#### TASK-2.25: Integration test full install flow

**Type**: Testing - Integration
**Priority**: P1
**Estimated Effort**: 5h

##### Description
Test the complete installation workflow from start to finish using a real sample MCP. Verify all steps execute correctly, state transitions properly, and the MCP is functional after installation.

##### Files Impacted
- `src/services/__tests__/integration/full-install.test.ts` (new)
- `test-fixtures/sample-mcp/` (new - sample MCP for testing)

##### Acceptance Criteria
- [ ] Tests full workflow: download → extract → deps → config → verify
- [ ] Uses real sample MCP package (simple test MCP)
- [ ] Verifies all state transitions occur correctly
- [ ] Verifies configuration is added to Claude Code config
- [ ] Verifies MCP starts and responds after installation
- [ ] Cleans up test installation after test
- [ ] Tests with both npm and pip-based MCPs
- [ ] Run time < 60 seconds

##### Dependencies
- TASK-2.12 (installation orchestrator)

##### Implementation Notes
Create minimal test MCP with 1-2 tools. Use temporary directories for test installations. Mock Claude Code config location for testing.

---

#### TASK-2.26: Integration test existing MCP scenario

**Type**: Testing - Integration
**Priority**: P1
**Estimated Effort**: 4h

##### Description
Test installation behavior when MCP is already installed. Verify user prompts work correctly, and that Skip/Reinstall/Update options function as expected.

##### Files Impacted
- `src/services/__tests__/integration/existing-mcp.test.ts` (new)

##### Acceptance Criteria
- [ ] Tests detection of existing installation
- [ ] Tests "Skip" option (no changes made)
- [ ] Tests "Reinstall" option (removes old, installs new)
- [ ] Tests "Update" option (only updates if newer version)
- [ ] Verifies existing config is preserved when skipping
- [ ] Verifies config is updated when reinstalling
- [ ] Tests cancellation returns cleanly

##### Dependencies
- TASK-2.12 (installation orchestrator)

##### Implementation Notes
Pre-create existing installation in test setup. Mock user prompts to test each option. Verify file system state after each option.

---

#### TASK-2.27: Integration test failure recovery

**Type**: Testing - Integration
**Priority**: P1
**Estimated Effort**: 4h

##### Description
Test installation failure scenarios and verify rollback works correctly. Simulate failures at each installation step and confirm system returns to clean state.

##### Files Impacted
- `src/services/__tests__/integration/failure-recovery.test.ts` (new)

##### Acceptance Criteria
- [ ] Tests failure during download (rollback)
- [ ] Tests failure during extraction (rollback)
- [ ] Tests failure during dependency install (rollback)
- [ ] Tests failure during verification (rollback)
- [ ] Verifies rollback removes all installation artifacts
- [ ] Verifies config is restored to pre-installation state
- [ ] Tests multiple retry attempts
- [ ] Verifies error messages are clear and actionable

##### Dependencies
- TASK-2.12 (installation orchestrator)

##### Implementation Notes
Inject failures at specific points using mocks. Verify complete cleanup after each failure. Test with various error types.

---

#### TASK-2.28: Integration test config updates

**Type**: Testing - Integration
**Priority**: P1
**Estimated Effort**: 3h

##### Description
Test Claude Code configuration updates including reading existing config, merging new MCP entry, atomic writes, and backup/restore functionality.

##### Files Impacted
- `src/services/__tests__/integration/config-updates.test.ts` (new)

##### Acceptance Criteria
- [ ] Tests adding MCP to empty config
- [ ] Tests adding MCP to existing config with other MCPs
- [ ] Tests config backup creation
- [ ] Tests atomic write operation (temp file + rename)
- [ ] Tests config restoration on error
- [ ] Verifies JSON formatting is preserved
- [ ] Tests config validation before write
- [ ] Verifies existing MCPs are not affected

##### Dependencies
- TASK-2.7 (config updater)

##### Implementation Notes
Use temporary config files for testing. Verify file operations are atomic. Test with various existing config structures.

---

#### TASK-2.29: Integration test verification service

**Type**: Testing - Integration
**Priority**: P1
**Estimated Effort**: 4h

##### Description
Test MCP verification by starting a real MCP server, sending initialization requests, querying tools, and verifying responses. Test timeout and error handling.

##### Files Impacted
- `src/services/__tests__/integration/mcp-verifier.test.ts` (new)

##### Acceptance Criteria
- [ ] Tests successful MCP startup and verification
- [ ] Tests tool list extraction
- [ ] Tests MCP shutdown after verification
- [ ] Tests timeout handling (MCP doesn't respond)
- [ ] Tests malformed response handling
- [ ] Tests MCP startup failure scenarios
- [ ] Uses real test MCP for verification
- [ ] Verifies JSON-RPC protocol compliance

##### Dependencies
- TASK-2.9 (verification service)

##### Implementation Notes
Use sample test MCP that responds to protocol. Test with various response formats. Verify process cleanup even on errors.

---

#### TASK-2.30: E2E test full workflow US-1 to US-3

**Type**: Testing - E2E
**Priority**: P1
**Estimated Effort**: 6h

##### Description
Test the complete end-to-end workflow from MCP search (US-1) through installation (US-2) to conversion (US-3). Verify data flows correctly between User Stories and the entire process completes successfully.

##### Files Impacted
- `tests/e2e/full-workflow.test.ts` (new)

##### Acceptance Criteria
- [ ] Tests MCP search and selection (US-1)
- [ ] Tests installation with progress display (US-2)
- [ ] Tests tool inspection and conversion (US-3)
- [ ] Verifies data passes correctly between stages
- [ ] Tests with at least 2 different MCPs
- [ ] Verifies final skill files are created correctly
- [ ] Tests complete cleanup at end
- [ ] Total workflow time < 90 seconds

##### Dependencies
- TASK-2.12 (installation orchestrator)

##### Implementation Notes
Use Playwright or similar for E2E testing. Mock external MCP registry but use real installation. Test with simple MCPs to keep test fast.

---

#### TASK-2.31: E2E test installation cancellation

**Type**: Testing - E2E
**Priority**: P1
**Estimated Effort**: 3h

##### Description
Test user cancellation (CTRL+C) during various installation phases. Verify graceful shutdown, proper cleanup, and rollback occur when user interrupts installation.

##### Files Impacted
- `tests/e2e/cancellation.test.ts` (new)

##### Acceptance Criteria
- [ ] Tests cancellation during download
- [ ] Tests cancellation during dependency install
- [ ] Tests cancellation during verification
- [ ] Verifies SIGINT signal is handled
- [ ] Verifies partial installation is rolled back
- [ ] Verifies user sees cancellation message
- [ ] Tests resume after cancellation (start fresh)
- [ ] No orphaned processes after cancellation

##### Dependencies
- TASK-2.12 (installation orchestrator)

##### Implementation Notes
Send SIGINT signal to simulate CTRL+C. Verify cleanup completes within 5 seconds. Check for leaked file handles or processes.

---

#### TASK-2.32: E2E test network interruption

**Type**: Testing - E2E
**Priority**: P1
**Estimated Effort**: 4h

##### Description
Simulate network interruptions during download and dependency installation. Verify retry logic works, user sees appropriate messages, and installation can complete after network recovers.

##### Files Impacted
- `tests/e2e/network-interruption.test.ts` (new)

##### Acceptance Criteria
- [ ] Tests network failure during initial download
- [ ] Tests network failure during dependency install
- [ ] Verifies retry attempts occur (up to 3 times)
- [ ] Verifies exponential backoff between retries
- [ ] Tests successful completion after retry
- [ ] Tests final failure after max retries
- [ ] Verifies user sees retry messages
- [ ] Tests with various network error types (timeout, connection refused, etc.)

##### Dependencies
- TASK-2.12 (installation orchestrator)

##### Implementation Notes
Use network proxy or mock to simulate failures. Test various timing and error types. Verify state remains consistent during retries.

---

### ⚙️ Infrastructure Tasks

#### TASK-2.33: Document installation process

**Type**: Infrastructure - Documentation
**Priority**: P2
**Estimated Effort**: 4h

##### Description
Create comprehensive documentation for the installation process including architecture overview, API documentation, error codes reference, and implementation details for future maintainers.

##### Files Impacted
- `docs/installation-architecture.md` (new)
- `docs/api/installation-orchestrator.md` (new)
- `docs/error-codes.md` (new)

##### Acceptance Criteria
- [ ] Architecture diagram showing all components
- [ ] Sequence diagram for installation flow
- [ ] API documentation for all public functions
- [ ] Complete list of error codes with descriptions
- [ ] Configuration file format documentation
- [ ] State machine diagram for installation status
- [ ] Examples of successful and failed installations
- [ ] Links to related User Stories (US-1, US-3)

##### Dependencies
- TASK-2.12 (installation orchestrator)

##### Implementation Notes
Use Mermaid for diagrams. Document error codes in table format. Include code examples for common use cases.

---

#### TASK-2.34: Create troubleshooting guide

**Type**: Infrastructure - Documentation
**Priority**: P2
**Estimated Effort**: 3h

##### Description
Write user-facing troubleshooting guide covering common installation issues, their causes, and step-by-step resolution instructions. Include FAQ section.

##### Files Impacted
- `docs/troubleshooting/installation-issues.md` (new)
- `docs/faq-installation.md` (new)

##### Acceptance Criteria
- [ ] Covers all common error scenarios (network, permissions, dependencies)
- [ ] Provides step-by-step resolution for each issue
- [ ] Includes platform-specific guidance (Windows, macOS, Linux)
- [ ] FAQ section with 10+ common questions
- [ ] Links to external resources (npm docs, Python docs)
- [ ] Includes commands to check system requirements
- [ ] Search-friendly formatting with clear headings

##### Dependencies
- TASK-2.11 (error handler)

##### Implementation Notes
Organize by error type. Use consistent format: Problem → Cause → Solution. Include code blocks for commands.

---

#### TASK-2.35: Add installation performance monitoring

**Type**: Infrastructure - Performance
**Priority**: P2
**Estimated Effort**: 4h

##### Description
Implement performance monitoring and metrics collection for installation process. Track timing for each phase, download speeds, and identify bottlenecks for future optimization.

##### Files Impacted
- `src/utils/performance-monitor.ts` (new)
- `src/types/metrics.ts` (new)

##### Acceptance Criteria
- [ ] Tracks time for each installation phase
- [ ] Measures download speed and throughput
- [ ] Records dependency install time
- [ ] Tracks verification duration
- [ ] Collects aggregate statistics
- [ ] Logs performance metrics for analysis
- [ ] Identifies slow operations (> threshold)
- [ ] Provides performance summary at end

##### Dependencies
- TASK-2.12 (installation orchestrator)

##### Implementation Notes
Use performance.now() for timing. Calculate download speed from bytes/time. Log to structured format for later analysis.

---

## Dependency Graph

### Mermaid Diagram

```mermaid
graph TD
    TASK-2.1[2.1: State Interface] --> TASK-2.2[2.2: Download Handler]
    TASK-2.1 --> TASK-2.4[2.4: Dependency Resolver]
    TASK-2.1 --> TASK-2.6[2.6: Config Generator]
    TASK-2.1 --> TASK-2.10[2.10: Rollback Mechanism]
    TASK-2.1 --> TASK-2.13[2.13: Progress Component]
    TASK-2.1 --> TASK-2.17[2.17: State Manager]

    TASK-2.2 --> TASK-2.3[2.3: Package Extraction]
    TASK-2.4 --> TASK-2.5[2.5: Package Manager]
    TASK-2.6 --> TASK-2.7[2.7: Config Updater]
    TASK-2.7 --> TASK-2.8[2.8: Atomic File Ops]

    TASK-2.3 --> TASK-2.9[2.9: MCP Verifier]
    TASK-2.5 --> TASK-2.9
    TASK-2.7 --> TASK-2.9

    TASK-2.10 --> TASK-2.11[2.11: Error Handler]

    TASK-2.2 --> TASK-2.12[2.12: Orchestrator]
    TASK-2.4 --> TASK-2.12
    TASK-2.6 --> TASK-2.12
    TASK-2.9 --> TASK-2.12
    TASK-2.10 --> TASK-2.12

    TASK-2.13 --> TASK-2.14[2.14: Step Indicator]
    TASK-2.13 --> TASK-2.15[2.15: Error Display]
    TASK-2.13 --> TASK-2.16[2.16: Confirmation Dialogs]
    TASK-2.13 --> TASK-2.17

    TASK-2.17 --> TASK-2.18[2.18: Real-time Updates]

    TASK-2.2 --> TASK-2.19[2.19: Test Download]
    TASK-2.3 --> TASK-2.20[2.20: Test Extraction]
    TASK-2.4 --> TASK-2.21[2.21: Test Resolver]
    TASK-2.6 --> TASK-2.22[2.22: Test Config]
    TASK-2.10 --> TASK-2.23[2.23: Test Rollback]
    TASK-2.11 --> TASK-2.24[2.24: Test Errors]

    TASK-2.12 --> TASK-2.25[2.25: Int Test Full]
    TASK-2.12 --> TASK-2.26[2.26: Int Test Existing]
    TASK-2.12 --> TASK-2.27[2.27: Int Test Failure]
    TASK-2.7 --> TASK-2.28[2.28: Int Test Config]
    TASK-2.9 --> TASK-2.29[2.29: Int Test Verify]

    TASK-2.12 --> TASK-2.30[2.30: E2E Full Workflow]
    TASK-2.12 --> TASK-2.31[2.31: E2E Cancellation]
    TASK-2.12 --> TASK-2.32[2.32: E2E Network]

    TASK-2.12 --> TASK-2.33[2.33: Doc Process]
    TASK-2.11 --> TASK-2.34[2.34: Doc Troubleshooting]
    TASK-2.12 --> TASK-2.35[2.35: Performance Monitor]
```

### Implementation Phases

**Phase 1: Foundation (Days 1-2)**
- TASK-2.1 (State Interface) - 2h
- TASK-2.2 (Download Handler) - 6h
- TASK-2.4 (Dependency Resolver) - 6h
- TASK-2.6 (Config Generator) - 5h
- TASK-2.10 (Rollback Mechanism) - 6h

**Phase 2: Core Services (Days 3-4)**
- TASK-2.3 (Package Extraction) - 4h
- TASK-2.5 (Package Manager) - 5h
- TASK-2.7 (Config Updater) - 4h
- TASK-2.8 (Atomic File Ops) - 3h
- TASK-2.9 (MCP Verifier) - 6h
- TASK-2.11 (Error Handler) - 4h

**Phase 3: Orchestration (Day 5)**
- TASK-2.12 (Installation Orchestrator) - 8h

**Phase 4: UI Development (Days 6-7)**
- TASK-2.13 (Progress Component) - 5h
- TASK-2.14 (Step Indicator) - 3h
- TASK-2.15 (Error Display) - 3h
- TASK-2.16 (Confirmation Dialogs) - 4h
- TASK-2.17 (State Manager) - 4h
- TASK-2.18 (Real-time Updates) - 3h

**Phase 5: Unit Testing (Days 8-9)**
- TASK-2.19 through TASK-2.24 (Unit Tests) - 15h total

**Phase 6: Integration Testing (Days 10-11)**
- TASK-2.25 through TASK-2.29 (Integration Tests) - 20h total

**Phase 7: E2E Testing (Days 12-13)**
- TASK-2.30 through TASK-2.32 (E2E Tests) - 13h total

**Phase 8: Documentation (Day 14)**
- TASK-2.33 (Process Documentation) - 4h
- TASK-2.34 (Troubleshooting Guide) - 3h
- TASK-2.35 (Performance Monitoring) - 4h

### Parallelization Opportunities

**Backend Core (Parallel Group 1) - After TASK-2.1**:
- TASK-2.2 (Download Handler)
- TASK-2.4 (Dependency Resolver)
- TASK-2.6 (Config Generator)
- TASK-2.10 (Rollback Mechanism)

**Frontend Components (Parallel Group 2) - After TASK-2.13**:
- TASK-2.14 (Step Indicator)
- TASK-2.15 (Error Display)
- TASK-2.16 (Confirmation Dialogs)

**Unit Tests (Parallel Group 3) - After respective implementations**:
- All TASK-2.19 through TASK-2.24 can run in parallel

**Integration Tests (Parallel Group 4) - After TASK-2.12**:
- TASK-2.25, TASK-2.26, TASK-2.27 can run in parallel
- TASK-2.28, TASK-2.29 can run in parallel

**E2E Tests (Parallel Group 5) - After TASK-2.12**:
- All TASK-2.30 through TASK-2.32 can run in parallel

---

## Effort Estimation

### By Task Type

| Type | Tasks | Effort |
|------|-------|--------|
| Backend | 12 | 65h |
| Frontend | 6 | 26h |
| Testing | 12 | 48h |
| Infrastructure | 5 | 15h |
| **TOTAL** | **35** | **154h (19-20 days)** |

### By Developer

- **1 full-stack developer**: 19-20 days (sequential)
- **2 developers (backend + frontend)**: 12-14 days (parallel backend/frontend)
- **3 developers (backend + frontend + testing)**: 9-10 days (parallel all tracks)

### Critical Path

The critical path through the dependency graph:
1. TASK-2.1 (2h) → TASK-2.2 (6h) → TASK-2.3 (4h) → TASK-2.9 (6h) → TASK-2.12 (8h) → TASK-2.25 (5h)

Total critical path: **31 hours** (minimum possible completion time with unlimited parallelization)

---

## Implementation Notes

### Technology Stack

- **Language**: TypeScript/JavaScript
- **Runtime**: Node.js 18+
- **Package Managers**: npm (for Node MCPs), pip (for Python MCPs)
- **MCP Protocol**: Official MCP SDK (@modelcontextprotocol/sdk)
- **CLI Framework**: inquirer/prompts for user interaction
- **Testing**: Jest (unit/integration), Playwright (E2E)
- **File Operations**: fs/promises, tar, adm-zip
- **HTTP**: axios or https module
- **UI**: React + chalk for CLI rendering

### Patterns and Conventions

- **Error Handling**: Use custom Error classes for different error types
- **Async Operations**: Async/await throughout, avoid callbacks
- **State Machine**: Installation status follows defined state transitions
- **Event-Driven**: Use EventEmitter for progress updates
- **Atomicity**: All-or-nothing installation with rollback
- **Idempotency**: Operations can be safely retried

### Configuration Requirements

- Claude Code configuration location: `~/.claude/claude_desktop_config.json`
- MCP installation directory: `~/.claude/mcps/<mcp-name>/`
- Backup directory: `~/.claude/backups/`
- Log directory: `~/.claude/logs/`

### File Structure

```
src/
├── services/
│   ├── download-handler.ts
│   ├── package-extractor.ts
│   ├── dependency-resolver.ts
│   ├── package-manager.ts
│   ├── config-generator.ts
│   ├── config-updater.ts
│   ├── mcp-verifier.ts
│   ├── rollback-handler.ts
│   └── installation-orchestrator.ts
├── components/
│   ├── InstallationProgress.tsx
│   ├── StepIndicator.tsx
│   ├── ErrorDisplay.tsx
│   └── ConfirmationDialog.tsx
├── state/
│   └── installation-state.ts
├── utils/
│   ├── error-handler.ts
│   ├── atomic-file-ops.ts
│   ├── performance-monitor.ts
│   └── mcp-protocol.ts
├── types/
│   ├── installation.ts
│   ├── error-codes.ts
│   └── metrics.ts
└── templates/
    └── mcp-config-template.ts
```

---

## Risks and Attention Points

### Identified Risks

1. **Network Reliability** (Impact: High, Probability: Medium)
   - Risk: Installation fails due to network issues
   - Mitigation: Implement robust retry logic with exponential backoff, clear error messages

2. **Platform Differences** (Impact: Medium, Probability: High)
   - Risk: File paths, permissions differ across Windows/macOS/Linux
   - Mitigation: Use cross-platform paths (path.join), test on all platforms

3. **MCP Startup Failures** (Impact: High, Probability: Medium)
   - Risk: Installed MCP fails to start during verification
   - Mitigation: Capture detailed logs, provide troubleshooting guidance, allow proceeding with warning

4. **Config Corruption** (Impact: High, Probability: Low)
   - Risk: Claude Code config corrupted during update
   - Mitigation: Atomic writes with backup, validation before write

5. **Incomplete Rollback** (Impact: Medium, Probability: Low)
   - Risk: Rollback fails leaving partial artifacts
   - Mitigation: Best-effort cleanup, log all operations, manual cleanup instructions

6. **Dependency Conflicts** (Impact: Medium, Probability: Medium)
   - Risk: MCP dependencies conflict with existing packages
   - Mitigation: Isolated installation directories, clear warnings, resolution guidance

### Critical Points

**Security**:
- Verify MCP sources before download (HTTPS, trusted registries)
- Validate package integrity with checksums
- Sandbox MCP execution during verification
- Never run with elevated permissions unless necessary

**Performance**:
- Download and install should complete in < 60 seconds for typical MCP
- Use streaming for large file operations
- Throttle UI updates to prevent performance impact

**User Experience**:
- Clear progress indication at each step
- Actionable error messages with specific next steps
- Allow cancellation at any point with clean rollback
- Non-blocking UI updates

**Data Integrity**:
- Atomic config updates (backup + temp file + rename)
- Verify all operations before proceeding
- Complete rollback on any failure
- Preserve existing user data and configs

---

## Testing Strategy Summary

1. **Unit Tests**: Test each service in isolation with mocks (48% of test effort)
2. **Integration Tests**: Test service interactions with real file system and processes (42% of test effort)
3. **E2E Tests**: Test complete workflow from user perspective (27% of test effort)

**Target Coverage**: >85% overall, >90% for critical paths (orchestrator, error handling, rollback)

**Test Data**: Create minimal test MCPs with known behavior for consistent testing

---

## Definition of Done

- [ ] All 35 tasks implemented and code reviewed
- [ ] Unit tests passing with >85% coverage
- [ ] Integration tests passing with real MCPs
- [ ] E2E tests covering all acceptance criteria from User Story
- [ ] Installation completes in <60 seconds for typical MCP
- [ ] Rollback tested for all failure scenarios
- [ ] Error messages clear and actionable
- [ ] UI tested in Windows, macOS, Linux terminals
- [ ] Documentation complete (architecture, API, troubleshooting)
- [ ] Security review completed (source verification, sandboxing)
- [ ] Performance monitoring implemented
- [ ] Integration with US-1 (receives MCP metadata) verified
- [ ] Integration with US-3 (provides installation path and tools) verified

---

**Generated**: 2025-01-11
**Last Updated**: 2025-01-11
**Estimated Completion**: 19-20 days (1 developer) | 12-14 days (2 developers) | 9-10 days (3 developers)
