# User Story: MCP Uninstaller

**Feature**: [MCP to Skills Converter](../feature.md)

## User Story
As a **Claude Code user**,
I want to **cleanly uninstall the original MCP after successful skill conversion**,
So that **I can use the optimized skills exclusively and free up system resources**.

## Background and Context

After converting an MCP to skills (US-3), the original MCP is no longer needed for daily use since skills provide the same functionality with better token efficiency. The MCP Uninstaller removes the MCP installation, updates Claude Code configuration to remove the MCP entry, and ensures users can seamlessly use the new skills. This completes the conversion workflow and provides a clean final state.

## Functional Requirements

### Core Functionality

1. **Pre-Uninstall Verification**
   - Description: Verify that skills were successfully generated before uninstalling MCP
   - Business Rules:
     - Check that skill file exists and is valid
     - Confirm all MCP tools have corresponding skill implementations
     - Ensure skills are accessible to Claude Code
   - Edge Cases:
     - Skill file missing → abort uninstall and report error
     - Skill file corrupt → offer to regenerate before uninstalling
     - Partial conversion → warn user and request confirmation

2. **MCP Removal**
   - Description: Delete MCP files and directories from local installation
   - Business Rules:
     - Remove MCP directory: `~/.claude/mcps/<mcp-name>/`
     - Delete all subdirectories and files
     - Preserve logs or error files for debugging (optional)
   - Edge Cases:
     - Permission errors → request elevated privileges or manual deletion
     - Files in use → attempt to stop MCP process first
     - Shared dependencies → warn about potential impact on other MCPs

3. **Configuration Update**
   - Description: Remove MCP entry from Claude Code configuration files
   - Business Rules:
     - Backup `claude_desktop_config.json` before modification
     - Remove MCP server entry from `mcpServers` object
     - Validate JSON after modification
     - Reload Claude Code configuration (if possible)
   - Edge Cases:
     - Config file malformed → offer to fix or manual edit
     - Multiple MCP entries → only remove specified MCP
     - Config file locked → wait and retry or request manual edit

4. **Skill Activation Confirmation**
   - Description: Verify that generated skills are active and usable
   - Business Rules:
     - Test skill invocation
     - Confirm skills appear in Claude Code skill list
     - Display usage instructions for new skills
   - Edge Cases:
     - Skills not loaded → provide reload instructions
     - Skill invocation fails → offer to reinstall MCP
     - Skill path issues → display troubleshooting guidance

### User Interface Requirements

**Uninstallation Progress Display**:
```
Uninstalling MCP: @modelcontextprotocol/server-filesystem

[1/4] Verifying skill conversion...
✓ Skill file exists: ~/.claude/skills/mcp-filesystem.md
✓ All 8 tools converted successfully
✓ Skills are accessible

[2/4] Backing up configuration...
✓ Backed up: ~/.claude/claude_desktop_config.json.backup

[3/4] Removing MCP files...
✓ Stopped MCP server process
✓ Deleted: ~/.claude/mcps/server-filesystem/
✓ Freed 15.2 MB disk space

[4/4] Updating Claude Code configuration...
✓ Removed MCP entry from config
✓ Configuration validated
✓ Claude Code updated

✅ Uninstallation complete!

MCP Removed: @modelcontextprotocol/server-filesystem
Skill Available: mcp-filesystem (8 tools)

Next steps:
1. Use the skill: /mcp-filesystem
2. View skill documentation: cat ~/.claude/skills/mcp-filesystem.md
3. List available skills: /skills

Note: If skills don't appear, restart Claude Code.
```

**Components**:
- Progress indicator
- Verification results
- Backup confirmation
- Removal status
- Success summary with usage instructions

### API/Integration Requirements

**File System Operations**:
- Delete MCP directory recursively
- Create configuration backup
- Verify file deletion

**Claude Code Configuration**:
- Read `claude_desktop_config.json`
- Parse JSON and remove MCP entry
- Write updated JSON atomically
- Validate JSON structure

**Process Management**:
- Detect running MCP processes
- Gracefully stop MCP server
- Verify process termination

## Non-Functional Requirements

### Performance
- Uninstallation time: < 30 seconds
- Configuration update: < 2 seconds
- Skill verification: < 5 seconds

### Reliability
- Atomic operations (backup before modify)
- Rollback capability if errors occur
- Data preservation (no user data loss)

### Safety
- Always create backups before destructive operations
- Confirm with user before irreversible actions
- Provide undo/restore mechanism

### Accessibility
- Clear progress messages
- Detailed error information
- Actionable guidance for issues

## Acceptance Criteria

### Scenario 1: Successful Clean Uninstall
**Given** skills have been generated successfully
**When** I run the MCP Uninstaller
**Then** the skill file is verified to exist
**And** Claude Code config is backed up
**And** MCP directory is completely removed
**And** MCP entry is removed from config
**And** I see confirmation that skills are ready to use

### Scenario 2: Verification Failure
**Given** the skill file is missing or invalid
**When** pre-uninstall verification runs
**Then** I see an error message explaining the issue
**And** uninstallation is aborted
**And** I am offered options: regenerate skill, skip verification, or cancel
**And** MCP remains installed until issue is resolved

### Scenario 3: Configuration Backup and Recovery
**Given** configuration update fails for any reason
**When** the error occurs
**Then** the backup configuration is automatically restored
**And** I see an error message with details
**And** MCP remains in working state
**And** I can retry after resolving the issue

### Scenario 4: Running MCP Process
**Given** the MCP server is currently running
**When** uninstallation begins
**Then** the system attempts to stop the MCP gracefully
**And** if graceful stop fails, forceful termination is attempted
**And** I am informed if the process cannot be stopped
**And** I receive guidance (e.g., "Restart Claude Code and retry")

### Scenario 5: Permission Issues
**Given** I lack permissions to delete MCP files
**When** the deletion is attempted
**Then** I see a clear permission error message
**And** I receive instructions (e.g., "Run with elevated privileges")
**And** partial deletions are rolled back
**And** I can retry with proper permissions

### Scenario 6: Post-Uninstall Skill Usage
**Given** MCP has been uninstalled successfully
**When** I invoke the generated skill
**Then** the skill executes correctly
**And** it provides the same functionality as the original MCP
**And** I see no errors related to missing MCP
**And** token usage is reduced compared to MCP

## Technical Notes

### Data Model

**Uninstallation State**:
```typescript
interface UninstallState {
  mcpName: string;
  skillPath: string;
  mcpPath: string;
  configBackupPath: string;
  status: 'verifying' | 'backing_up' | 'removing' | 'updating' | 'complete' | 'failed';
  stepsCompleted: string[];
  error?: {
    step: string;
    message: string;
    recoverable: boolean;
  };
  rollbackAvailable: boolean;
}
```

**Configuration Backup**:
```typescript
interface ConfigBackup {
  originalPath: string;
  backupPath: string;
  timestamp: string;
  mcpEntry: Record<string, any>;
}
```

### Dependencies

**File System**:
- `fs/promises` - Async file operations
- `rimraf` or recursive delete - Remove directories
- Atomic file writes for config updates

**Process Management**:
- `child_process` - Detect and stop processes
- Process signals (SIGTERM, SIGKILL)
- Platform-specific process management

**JSON Parsing**:
- `JSON.parse` and `JSON.stringify`
- JSON validation libraries
- Schema validation for config

### Integration Points

**Input**: Installed MCP path and skill path from US-3
**Output**: Completion status and skill usage instructions

**Claude Code**: Configuration update may require Claude Code restart

## Testing Strategy

### Unit Tests

- File deletion with various scenarios
- JSON parsing and modification
- Backup and restore logic
- Error handling for each step

### Integration Tests

- Uninstall real test MCP
- Verify config updates
- Test skill usage after MCP removal
- Rollback on failure scenarios

### E2E Tests

- Complete workflow from installation to uninstallation
- Uninstall with running MCP process
- Uninstall with permission errors
- Verify skills work after MCP removal

## Definition of Done

- [ ] Code implemented for all uninstallation steps
- [ ] Verification logic to check skill validity
- [ ] Backup and rollback mechanisms
- [ ] Unit tests written and passing (coverage > 80%)
- [ ] Integration tests with real MCPs passing
- [ ] E2E tests covering all acceptance criteria
- [ ] Error handling for all failure scenarios
- [ ] Rollback tested for various failure points
- [ ] Documentation updated with uninstall process
- [ ] Security review completed (data preservation)
- [ ] Performance benchmarks met (< 30s)
- [ ] Code review completed and approved
- [ ] Integration with US-3 verified

## Open Questions

1. Should we keep MCP logs for debugging after uninstallation?
2. What should happen if the user wants to reinstall the MCP later?
3. Should we provide a "soft uninstall" that disables but doesn't delete MCP?
4. How should we handle shared MCP dependencies used by multiple MCPs?
5. Should we automatically restart Claude Code after uninstallation?

## Related Stories

- **Depends on**: [US-3: MCP Translator](../US-3/user-story.md) - Requires generated skills before uninstalling
- **Related to**: Feature requirements RF-MCP-010, RF-MCP-011, RF-MCP-012

---

**Priority**: P1 (High)
**Story Points**: 3
**Status**: Ready for Dev
**Owner**: Product Owner
**Created**: 2025-11-11
**Last Updated**: 2025-11-11
