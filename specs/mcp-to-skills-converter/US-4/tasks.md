# US-4: MCP Uninstaller

**Priority**: P1 (High)
**Feature**: MCP to Skills Converter
**Status**: To Do

## Overview

This User Story implements the MCP Uninstaller component, which cleanly removes the original MCP installation after successful skill conversion. This final step completes the MCP-to-skills workflow by freeing up system resources, updating configuration, and ensuring users can seamlessly use the optimized skills without the original MCP.

### Context

After converting an MCP to skills (US-3), the original MCP becomes redundant since skills provide identical functionality with 60-80% better token efficiency. The MCP Uninstaller ensures a clean removal with safety checks, configuration updates, and rollback capabilities to prevent data loss or system instability.

### Decomposition Approach

The implementation is organized into 4 categories with a total of 12 tasks:
- **Backend**: 7 tasks (verification, removal, configuration, process management)
- **Testing**: 4 tasks (unit, integration, E2E tests)
- **Infrastructure**: 1 task (documentation)

Total estimated effort: **34 hours (4-5 days for 1 developer)**

---

## Task Summary

| ID | Title | Type | Specialty | Effort | Dependencies | Status |
|----|-------|------|-----------|--------|--------------|--------|
| TASK-4.1 | Implement skill verification before uninstall | Backend | API | 3h | None | ⬜ |
| TASK-4.2 | Create configuration backup system | Backend | Config | 2h | None | ⬜ |
| TASK-4.3 | Implement MCP process detection and termination | Backend | API | 3h | None | ⬜ |
| TASK-4.4 | Implement MCP directory removal | Backend | API | 3h | TASK-4.3 | ⬜ |
| TASK-4.5 | Implement configuration file update | Backend | Config | 4h | TASK-4.2 | ⬜ |
| TASK-4.6 | Create rollback mechanism | Backend | API | 4h | TASK-4.2, TASK-4.4, TASK-4.5 | ⬜ |
| TASK-4.7 | Create CLI interface for uninstallation | Backend | Component | 3h | TASK-4.1, TASK-4.4, TASK-4.5 | ⬜ |
| TASK-4.8 | Write unit tests for verification and backup | Testing | Unit | 3h | TASK-4.1, TASK-4.2 | ⬜ |
| TASK-4.9 | Write integration tests for uninstall workflow | Testing | Integration | 4h | TASK-4.7 | ⬜ |
| TASK-4.10 | Write E2E tests for complete uninstall | Testing | E2E | 5h | TASK-4.7 | ⬜ |
| TASK-4.11 | Write rollback and error recovery tests | Testing | Integration | 3h | TASK-4.6 | ⬜ |
| TASK-4.12 | Write uninstaller documentation | Infrastructure | Documentation | 3h | TASK-4.7 | ⬜ |

---

## Task Details

### 🔧 Backend Tasks

#### TASK-4.1: Implement skill verification before uninstall

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 3 hours

##### Description

Implement pre-uninstall verification to ensure skills were successfully generated before removing the MCP. Check that skill file exists, is valid markdown, contains all MCP tools, and is accessible to Claude Code. This prevents uninstalling an MCP when skills aren't ready, which would leave users without functionality.

##### Files Impacted

- `src/services/skill-verifier.ts` (new)
- `src/utils/file-validator.ts` (new)

##### Acceptance Criteria

- [ ] Check skill file exists at expected path
- [ ] Validate skill file is readable and well-formed markdown
- [ ] Verify all MCP tools are present in skill
- [ ] Check skill file size is reasonable (not empty or corrupt)
- [ ] Return verification result with specific errors if any
- [ ] Provide actionable error messages for failures

##### Dependencies

None

##### Implementation Notes

Read skill file, parse markdown, extract tool list, compare against MCP tool manifest. Use markdown parser to validate structure. Check file permissions for accessibility.

---

#### TASK-4.2: Create configuration backup system

**Type**: Backend - Config
**Priority**: P1
**Estimated Effort**: 2 hours

##### Description

Implement atomic configuration backup before making changes to Claude Code config. Create timestamped backup files, store original MCP entry separately, and provide restore capability. This ensures rollback is possible if configuration update fails or user wants to undo uninstallation.

##### Files Impacted

- `src/services/config-backup.ts` (new)
- `src/utils/file-system.ts` (modified)

##### Acceptance Criteria

- [ ] Create backup with timestamp in filename
- [ ] Store in `.claude/backups/` directory
- [ ] Backup includes full config and isolated MCP entry
- [ ] Verify backup file after creation
- [ ] Provide restore function from backup
- [ ] Clean up old backups (keep last 10)

##### Dependencies

None

##### Implementation Notes

Use atomic write operations (write to temp file, then rename). Include metadata in backup (timestamp, MCP name, reason). Implement cleanup to prevent backup accumulation.

---

#### TASK-4.3: Implement MCP process detection and termination

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 3 hours

##### Description

Implement cross-platform process detection to find running MCP servers and gracefully terminate them before uninstallation. Try graceful shutdown (SIGTERM) first, then forceful if needed (SIGKILL). Handle platform differences (Windows vs Unix). This prevents file-in-use errors during deletion.

##### Files Impacted

- `src/services/process-manager.ts` (new)
- `src/utils/platform-utils.ts` (new)

##### Acceptance Criteria

- [ ] Detect MCP process by name or command pattern
- [ ] Send SIGTERM for graceful shutdown
- [ ] Wait up to 5 seconds for termination
- [ ] Send SIGKILL if process doesn't terminate
- [ ] Verify process is stopped before proceeding
- [ ] Handle platform-specific differences (Windows/macOS/Linux)

##### Dependencies

None

##### Implementation Notes

Use `ps` command or Windows `tasklist` to find processes. Use `child_process.spawn` for cross-platform kill. On Windows, use `taskkill`. Implement timeout with exponential polling.

---

#### TASK-4.4: Implement MCP directory removal

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 3 hours

##### Description

Implement recursive directory deletion for MCP installation with safety checks, permission handling, and disk space tracking. Remove entire MCP directory including subdirectories and files. Calculate freed space for user feedback. Handle permission errors gracefully with actionable messages.

##### Files Impacted

- `src/services/mcp-remover.ts` (new)
- `src/utils/file-system.ts` (modified)

##### Acceptance Criteria

- [ ] Calculate directory size before deletion
- [ ] Delete directory recursively with all contents
- [ ] Handle permission errors with clear messages
- [ ] Verify directory no longer exists after deletion
- [ ] Return freed disk space amount
- [ ] Handle files-in-use errors gracefully

##### Dependencies

- TASK-4.3

##### Implementation Notes

Use `rimraf` or `fs.rm` with `recursive: true`. Check permissions before attempting deletion. On permission error, provide `sudo` guidance. Calculate size with `du` command or recursive stat.

---

#### TASK-4.5: Implement configuration file update

**Type**: Backend - Config
**Priority**: P1
**Estimated Effort**: 4 hours

##### Description

Implement atomic configuration file update to remove MCP entry from Claude Code config. Parse JSON, remove specific MCP server entry, validate resulting JSON, and write atomically (temp file + rename). Handle edge cases like malformed JSON, multiple MCPs, and locked files.

##### Files Impacted

- `src/services/config-updater.ts` (new)
- `src/utils/json-parser.ts` (new)

##### Acceptance Criteria

- [ ] Read and parse claude_desktop_config.json
- [ ] Locate and remove specific MCP entry
- [ ] Preserve other MCP entries unchanged
- [ ] Validate JSON structure after modification
- [ ] Write atomically (temp file then rename)
- [ ] Handle malformed JSON with recovery options

##### Dependencies

- TASK-4.2

##### Implementation Notes

Use JSON schema validation. Implement atomic write with `fs.writeFile` to temp then `fs.rename`. Pretty-print JSON with 2-space indentation. Handle file locking with retry logic (max 3 attempts).

---

#### TASK-4.6: Create rollback mechanism

**Type**: Backend - API
**Priority**: P1
**Estimated Effort**: 4 hours

##### Description

Implement comprehensive rollback system to undo partial uninstallations in case of errors. Track operations performed, restore from backups if needed, and provide clear rollback status. This ensures system remains in consistent state even if uninstallation fails midway.

##### Files Impacted

- `src/services/uninstall-rollback.ts` (new)
- `src/services/mcp-uninstaller.ts` (modified)

##### Acceptance Criteria

- [ ] Track each operation in uninstall workflow
- [ ] Restore config from backup on failure
- [ ] Provide rollback for directory deletion (warn if not possible)
- [ ] Clear rollback status messages
- [ ] Automatic rollback on critical errors
- [ ] Manual rollback command for user-initiated undo

##### Dependencies

- TASK-4.2, TASK-4.4, TASK-4.5

##### Implementation Notes

Use transaction-like pattern: begin, commit, rollback. Store operation log in memory. Config restore is straightforward; directory restore requires warning (can't undelete). Implement compensating transactions.

---

#### TASK-4.7: Create CLI interface for uninstallation

**Type**: Backend - Component
**Priority**: P1
**Estimated Effort**: 3 hours

##### Description

Implement command-line interface for MCP uninstallation with progress indicators, status messages, and user confirmations. Display 4-step progress (verification, backup, removal, config update) with visual feedback. Handle user cancellation and provide clear next steps after completion.

##### Files Impacted

- `src/cli/uninstall-command.ts` (new)
- `src/utils/cli-formatter.ts` (modified)

##### Acceptance Criteria

- [ ] Display 4-step progress with checkmarks
- [ ] Show detailed status for each step
- [ ] Confirm before destructive operations
- [ ] Display freed disk space
- [ ] Show skill usage instructions after completion
- [ ] Handle cancellation gracefully

##### Dependencies

- TASK-4.1, TASK-4.4, TASK-4.5

##### Implementation Notes

Use ora for spinners, chalk for colors. Implement progress bar with step indicators. Confirm destructive actions with inquirer prompts. Show summary with skill usage examples.

---

### ✅ Testing Tasks

#### TASK-4.8: Write unit tests for verification and backup

**Type**: Testing - Unit
**Priority**: P1
**Estimated Effort**: 3 hours

##### Description

Create comprehensive unit tests for skill verification and configuration backup logic. Test valid/invalid skill files, backup creation and restoration, error handling, and edge cases. Achieve >90% code coverage for verification and backup modules.

##### Files Impacted

- `tests/unit/skill-verifier.test.ts` (new)
- `tests/unit/config-backup.test.ts` (new)

##### Acceptance Criteria

- [ ] Test skill file exists check
- [ ] Test skill file validity (well-formed, has tools)
- [ ] Test backup creation with timestamp
- [ ] Test backup restoration
- [ ] Test backup cleanup (keep last 10)
- [ ] Test error scenarios (missing file, corrupt file)
- [ ] Achieve >90% code coverage

##### Dependencies

- TASK-4.1, TASK-4.2

##### Implementation Notes

Use mock file system for testing. Create fixture skill files (valid and invalid). Test timestamp generation. Verify backup file contents match original.

---

#### TASK-4.9: Write integration tests for uninstall workflow

**Type**: Testing - Integration
**Priority**: P1
**Estimated Effort**: 4 hours

##### Description

Create integration tests for complete uninstall workflow including process termination, directory deletion, and config update. Use test MCPs and verify each step completes successfully. Test error scenarios with mocked failures.

##### Files Impacted

- `tests/integration/uninstall-workflow.test.ts` (new)

##### Acceptance Criteria

- [ ] Test complete successful uninstall
- [ ] Test with running MCP process
- [ ] Test config update with multiple MCPs
- [ ] Test permission errors (simulated)
- [ ] Test file-in-use scenarios
- [ ] Verify config backup and restoration

##### Dependencies

- TASK-4.7

##### Implementation Notes

Create test MCP installation. Use temp directories for testing. Mock process manager for cross-platform compatibility. Verify all files removed and config updated.

---

#### TASK-4.10: Write E2E tests for complete uninstall

**Type**: Testing - E2E
**Priority**: P1
**Estimated Effort**: 5 hours

##### Description

Create end-to-end tests simulating complete user workflow from skill conversion to MCP uninstallation. Test full conversion pipeline followed by uninstallation, verify skills work after MCP removed, and test various failure scenarios.

##### Files Impacted

- `tests/e2e/conversion-and-uninstall.test.ts` (new)

##### Acceptance Criteria

- [ ] Test full workflow: install → convert → uninstall
- [ ] Verify skills work after MCP removed
- [ ] Test with real-looking MCP and skill files
- [ ] Test user cancellation at various steps
- [ ] Test skill verification failure
- [ ] Test config restoration on error
- [ ] Mock CLI input/output

##### Dependencies

- TASK-4.7

##### Implementation Notes

Use mock-stdin for CLI simulation. Create complete test MCP with multiple tools. Verify skill invocation after uninstall. Test with mock conversion output from US-3.

---

#### TASK-4.11: Write rollback and error recovery tests

**Type**: Testing - Integration
**Priority**: P1
**Estimated Effort**: 3 hours

##### Description

Create focused tests for rollback mechanism and error recovery scenarios. Test partial uninstall failures, automatic rollback, manual rollback, and system state consistency after rollback.

##### Files Impacted

- `tests/integration/rollback.test.ts` (new)

##### Acceptance Criteria

- [ ] Test automatic rollback on config update failure
- [ ] Test automatic rollback on directory deletion failure
- [ ] Test manual rollback command
- [ ] Test system state after rollback (config restored, MCP still present)
- [ ] Test multiple rollback attempts
- [ ] Test rollback when backup missing

##### Dependencies

- TASK-4.6

##### Implementation Notes

Simulate failures at each step. Verify config is restored from backup. Check MCP files remain if rollback occurred. Test rollback idempotency.

---

### ⚙️ Infrastructure Tasks

#### TASK-4.12: Write uninstaller documentation

**Type**: Infrastructure - Documentation
**Priority**: P2
**Estimated Effort**: 3 hours

##### Description

Create comprehensive documentation for MCP uninstaller including usage guide, rollback procedures, troubleshooting, and safety information. Update main README with uninstall workflow. Document backup and restore procedures.

##### Files Impacted

- `docs/mcp-uninstaller.md` (new)
- `README.md` (modified)

##### Acceptance Criteria

- [ ] Usage guide with examples
- [ ] Rollback procedure documented
- [ ] Troubleshooting section (permission errors, etc.)
- [ ] Safety information (backups, verification)
- [ ] Command reference
- [ ] README updated with uninstall workflow

##### Dependencies

- TASK-4.7

##### Implementation Notes

Include screenshots of CLI output. Document all error messages and resolutions. Provide examples for common scenarios. Add FAQ section.

---

## Dependency Graph

### Mermaid Diagram

```mermaid
graph TD
    TASK4.1[Skill Verification] --> TASK4.7[CLI Interface]
    TASK4.2[Config Backup] --> TASK4.5[Config Update]
    TASK4.2 --> TASK4.6[Rollback Mechanism]
    TASK4.3[Process Termination] --> TASK4.4[Directory Removal]

    TASK4.4 --> TASK4.6
    TASK4.4 --> TASK4.7
    TASK4.5 --> TASK4.6
    TASK4.5 --> TASK4.7

    TASK4.1 --> TASK4.8[Unit Tests]
    TASK4.2 --> TASK4.8
    TASK4.7 --> TASK4.9[Integration Tests]
    TASK4.7 --> TASK4.10[E2E Tests]
    TASK4.7 --> TASK4.12[Documentation]
    TASK4.6 --> TASK4.11[Rollback Tests]
```

### Implementation Phases

**Phase 1: Safety Mechanisms** (8 hours)
- TASK-4.1: Skill verification (3h)
- TASK-4.2: Config backup (2h)
- TASK-4.3: Process termination (3h)

**Phase 2: Core Removal** (11 hours)
- TASK-4.4: Directory removal (3h)
- TASK-4.5: Config update (4h)
- TASK-4.6: Rollback mechanism (4h)

**Phase 3: User Interface** (3 hours)
- TASK-4.7: CLI interface (3h)

**Phase 4: Testing & Documentation** (12 hours)
- TASK-4.8: Unit tests (3h)
- TASK-4.9: Integration tests (4h)
- TASK-4.10: E2E tests (5h)
- TASK-4.11: Rollback tests (3h - can parallel)
- TASK-4.12: Documentation (3h - can parallel)

### Parallelization Opportunities

**Group A: Safety Mechanisms** (can run in parallel)
- TASK-4.1: Skill verification
- TASK-4.2: Config backup
- TASK-4.3: Process termination

**Group B: Testing** (can run in parallel after implementation)
- TASK-4.8: Unit tests
- TASK-4.9: Integration tests
- TASK-4.11: Rollback tests

**Group C: Documentation** (can run alongside testing)
- TASK-4.12: Documentation

**Optimal parallelization**: 2 developers could complete in ~3 days
- Developer 1: Safety mechanisms, core removal, CLI
- Developer 2: Testing, documentation
- Collaborate: Rollback mechanism

---

## Effort Estimation

### By Task Type

| Type | Tasks | Effort |
|------|-------|--------|
| Backend | 7 | 22h |
| Testing | 4 | 15h |
| Infrastructure | 1 | 3h |
| **TOTAL** | **12** | **40h (5 days)** |

### By Developer

- **1 developer**: 5 days (sequential with some parallel testing)
- **2 developers** (backend + testing split): 3 days (parallel implementation and testing)

### By Priority

- **P1 tasks**: 11 tasks, 37 hours (critical path)
- **P2 tasks**: 1 task, 3 hours (documentation, can defer)

---

## Implementation Notes

### Technology Stack

- **Language**: TypeScript
- **Runtime**: Node.js 18+
- **Dependencies**:
  - `rimraf` or `fs.rm`: Recursive directory deletion
  - `chalk`: Colored CLI output
  - `ora`: Loading spinners
  - `inquirer`: User prompts
- **Testing**: Jest, mock-fs, mock-stdin

### Patterns and Conventions

- **Transaction pattern**: Begin, execute, commit/rollback
- **Atomic operations**: All file writes via temp + rename
- **Error handling**: Try-catch with specific error types
- **Type safety**: Strict TypeScript, no `any` types
- **Backup strategy**: Always backup before destructive ops

### Configuration Requirements

- Claude Code config path: `~/.claude/claude_desktop_config.json`
- MCP installation path: `~/.claude/mcps/<mcp-name>/`
- Skill path: `~/.claude/skills/<skill-name>.md`
- Backup directory: `~/.claude/backups/`

---

## Risks and Attention Points

### Identified Risks

1. **Data Loss** (High Impact)
   - **Risk**: Accidental deletion of user data or config
   - **Mitigation**: Always backup config, verify before delete, rollback capability

2. **Process Termination Failure** (Medium Impact)
   - **Risk**: MCP process won't stop, blocking file deletion
   - **Mitigation**: Graceful then forceful kill, clear error messages, manual instructions

3. **Config File Corruption** (Medium Impact)
   - **Risk**: Malformed JSON after update breaks Claude Code
   - **Mitigation**: Backup before modify, validate after modify, automatic rollback on error

4. **Permission Issues** (Low Impact)
   - **Risk**: Insufficient permissions to delete files
   - **Mitigation**: Check permissions early, provide elevation instructions, rollback partial changes

### Critical Points

**Safety**:
- NEVER delete without backup
- NEVER modify config without validation
- Always verify skills exist before uninstalling MCP
- Provide clear rollback instructions

**Reliability**:
- Atomic operations for all file changes
- Transaction-like workflow with rollback
- Verify each step before proceeding
- Test rollback extensively

**User Experience**:
- Clear progress indicators for 4 steps
- Actionable error messages with solutions
- Confirm before destructive operations
- Display skill usage after completion

**Platform Compatibility**:
- Handle Windows vs Unix path differences
- Cross-platform process management
- Different permission models
- File system case sensitivity

---

## Next Steps

1. **Review this task breakdown** for completeness and accuracy
2. **Verify dependencies** on US-3 (MCP Translator) outputs
3. **Assign tasks** to developers based on expertise
4. **Start with Phase 1** (safety mechanisms)
5. **After manual verification**, create GitHub issues:
   ```
   /spec-create-issues mcp-to-skills-converter/US-4
   ```

---

**Generated**: 2025-11-11
**Last Updated**: 2025-11-11
