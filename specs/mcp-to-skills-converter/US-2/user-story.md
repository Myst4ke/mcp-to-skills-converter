# User Story: MCP Installer

**Feature**: [MCP to Skills Converter](../feature.md)

## User Story
As a **Claude Code user**,
I want to **automatically install a selected MCP server with all its dependencies**,
So that **it's ready for inspection and conversion to skills**.

## Background and Context

After identifying the desired MCP through the MCP Finder (US-1), users need a seamless installation process that handles all setup complexities automatically. The MCP Installer downloads the MCP from its source, installs dependencies, configures it for local use, and verifies successful installation before proceeding to conversion. This step ensures the MCP is fully functional and ready for tool inspection.

## Functional Requirements

### Core Functionality

1. **MCP Download and Installation**
   - Description: Download MCP package from identified source and install to local directory
   - Business Rules:
     - Install to standard Claude Code MCP directory: `~/.claude/mcps/`
     - Create isolated directory per MCP: `~/.claude/mcps/<mcp-name>/`
     - Preserve existing installations (no overwrites without confirmation)
   - Edge Cases:
     - MCP already installed → prompt user to skip, reinstall, or update
     - Insufficient disk space → display error with space requirements
     - Download interrupted → cleanup partial files and allow retry

2. **Dependency Resolution and Installation**
   - Description: Install all required dependencies (npm packages, system libraries, etc.)
   - Business Rules:
     - Parse package.json or requirements file for dependencies
     - Use package manager (npm, pip, etc.) based on MCP type
     - Install dependencies in isolated environment
   - Edge Cases:
     - Conflicting dependencies → attempt resolution, warn user if unable
     - Missing system dependencies → display installation instructions
     - Network failure during install → rollback and cleanup

3. **MCP Configuration**
   - Description: Generate and apply necessary configuration for MCP to run locally
   - Business Rules:
     - Create config file from template or defaults
     - Set appropriate permissions for MCP files
     - Register MCP with Claude Code (add to config)
   - Edge Cases:
     - Custom config required → use sensible defaults, allow editing
     - Permission errors → display sudo instructions if needed
     - Config file conflicts → backup existing and create new

4. **Installation Verification**
   - Description: Test that MCP is correctly installed and functional
   - Business Rules:
     - Attempt to start MCP server
     - Query available tools/methods
     - Verify MCP responds correctly
   - Edge Cases:
     - MCP fails to start → display error logs and troubleshooting steps
     - MCP starts but no tools found → warn user and allow proceeding
     - Timeout during verification → retry once, then fail gracefully

### User Interface Requirements

**Installation Progress Display**:
```
Installing MCP: @modelcontextprotocol/server-filesystem

[1/5] Downloading MCP package...
✓ Downloaded 2.3 MB

[2/5] Extracting files...
✓ Extracted to ~/.claude/mcps/server-filesystem/

[3/5] Installing dependencies...
✓ npm install completed (12 packages)

[4/5] Configuring MCP...
✓ Configuration created
✓ Added to Claude Code settings

[5/5] Verifying installation...
✓ MCP server started successfully
✓ Found 8 tools: read_file, write_file, list_directory, ...

✅ Installation complete!

MCP: @modelcontextprotocol/server-filesystem
Location: ~/.claude/mcps/server-filesystem/
Tools: 8 available
Status: Ready for conversion

Proceed to conversion? (y/n):
```

**Components**:
- Progress bar or step indicator
- Real-time status messages
- Error messages with actionable guidance
- Success confirmation with summary

### API/Integration Requirements

**Package Manager Integration**:
- npm CLI: Install Node.js-based MCPs
- pip CLI: Install Python-based MCPs
- Execute via child process with output capture

**File System Operations**:
- Create directories with proper permissions
- Write configuration files
- Copy/extract package files

**Claude Code Configuration**:
- Read existing `claude_desktop_config.json`
- Add MCP entry with proper schema
- Write updated config atomically (backup first)

**MCP Protocol**:
- Start MCP server process
- Send initialization request
- Query tools/resources list
- Gracefully shutdown after verification

## Non-Functional Requirements

### Performance
- Download speed: Limited by network bandwidth
- Installation time: < 60 seconds for typical MCP
- Verification: < 10 seconds to start and test MCP

### Security
- Verify package integrity (checksums if available)
- Validate source authenticity (HTTPS, trusted registries)
- Sandbox MCP execution during verification
- Warn user about untrusted sources

### Reliability
- Atomic installation (all-or-nothing, no partial installs)
- Rollback capability if installation fails
- Preserve existing data and configurations
- Handle interruptions gracefully (CTRL+C)

### Accessibility
- Clear progress indicators for screen readers
- Detailed error messages with solutions
- Keyboard-only interaction

## Acceptance Criteria

### Scenario 1: Successful New Installation
**Given** I have selected an MCP that is not installed
**When** the installation process runs
**Then** the MCP is downloaded to `~/.claude/mcps/<mcp-name>/`
**And** all dependencies are installed successfully
**And** configuration is created and registered with Claude Code
**And** installation is verified by starting the MCP
**And** I see a success message with tool count

### Scenario 2: MCP Already Installed
**Given** I have selected an MCP that is already installed locally
**When** the installer detects existing installation
**Then** I am prompted with options: Skip, Reinstall, Update, Cancel
**And** if I choose "Skip", installation is bypassed
**And** if I choose "Reinstall", existing installation is removed first
**And** if I choose "Update", only newer version is installed

### Scenario 3: Download Failure with Retry
**Given** network connection fails during MCP download
**When** the download is interrupted
**Then** partial files are cleaned up
**And** I am prompted to retry or cancel
**And** if I retry, download resumes or restarts
**And** if I cancel, no changes are made to system

### Scenario 4: Dependency Installation Failure
**Given** MCP has dependencies that fail to install
**When** dependency installation fails
**Then** the error message includes specific dependency name
**And** I receive troubleshooting guidance (e.g., "Run: npm install -g <package>")
**And** installation is rolled back
**And** I can retry after resolving the issue

### Scenario 5: Verification Failure
**Given** MCP installation completes but fails verification
**When** MCP server fails to start or respond
**Then** I see the error log from MCP startup
**And** I receive troubleshooting steps
**And** I can choose to: retry verification, proceed anyway, or cancel
**And** if I proceed anyway, a warning is displayed

### Scenario 6: Insufficient Permissions
**Given** the installer lacks permissions for required directories
**When** a permission error occurs
**Then** I see clear error message indicating the issue
**And** I receive instructions (e.g., "Run with sudo" or "Change directory permissions")
**And** installation is rolled back
**And** I can retry after fixing permissions

## Technical Notes

### Data Model

**Installation State**:
```typescript
interface MCPInstallation {
  mcpId: string;
  name: string;
  version: string;
  source: string;
  installPath: string;
  status: 'pending' | 'downloading' | 'installing' | 'configuring' | 'verifying' | 'complete' | 'failed';
  progress: number;  // 0-100
  tools: string[];   // Available tools after installation
  error?: {
    code: string;
    message: string;
    details: string;
  };
  installedAt: string;  // ISO timestamp
}
```

**Configuration Entry** (in `claude_desktop_config.json`):
```json
{
  "mcpServers": {
    "server-filesystem": {
      "command": "node",
      "args": ["/Users/username/.claude/mcps/server-filesystem/index.js"],
      "env": {}
    }
  }
}
```

### Dependencies

**System Requirements**:
- Node.js (for Node-based MCPs)
- Python (for Python-based MCPs)
- npm or pip (package managers)

**External Libraries**:
- `child_process` - Execute package manager commands
- `fs/promises` - File system operations
- `axios` or `https` - Download MCP packages
- `tar` or `unzip` - Extract archives

### Integration Points

**Input**: MCP metadata from US-1 (MCP Finder)
**Output**: Installed MCP path and tool list to US-3 (MCP Translator)

**Claude Code Config**: Update `claude_desktop_config.json` with new MCP entry

## Testing Strategy

### Unit Tests

- Directory creation and permission handling
- Configuration file generation
- Dependency parsing from package.json
- Error handling for various failure modes
- Rollback functionality

### Integration Tests

- Install sample MCP from npm
- Install sample MCP from GitHub
- Verify Claude Code config update
- Test rollback on failure
- Handle existing installation scenarios

### E2E Tests

- Complete installation flow from search to verification
- Installation with network interruption
- Installation with permission errors
- Reinstall over existing MCP
- Cancel during installation

## Definition of Done

- [ ] Code implemented for download, install, configure, verify
- [ ] Unit tests written and passing (coverage > 80%)
- [ ] Integration tests with real MCPs passing
- [ ] E2E tests covering all acceptance criteria
- [ ] Rollback functionality tested
- [ ] Error handling for all failure scenarios
- [ ] Progress UI tested for clarity
- [ ] Documentation updated with installation details
- [ ] Security review completed (package verification)
- [ ] Performance benchmarks met (< 60s install)
- [ ] Code review completed and approved
- [ ] Integration with US-1 and US-3 verified

## Open Questions

1. Should we support installing specific versions or always use latest?
2. How should we handle MCPs that require system-level dependencies (e.g., database drivers)?
3. Should we provide a "dry run" mode to preview installation steps?
4. What cleanup policy should we use for failed installations?
5. Should we support installing MCPs from local file paths (not just online)?

## Related Stories

- **Depends on**: [US-1: MCP Finder](../US-1/user-story.md) - Requires selected MCP information
- **Blocks**: [US-3: MCP Translator](../US-3/user-story.md) - Must install MCP before conversion
- **Related to**: Feature requirements RF-MCP-004, RF-MCP-005

---

**Priority**: P1 (High)
**Story Points**: 5
**Status**: Ready for Dev
**Owner**: Product Owner
**Created**: 2025-11-11
**Last Updated**: 2025-11-11
