# User Story: MCP Finder

**Feature**: [MCP to Skills Converter](../feature.md)

## User Story
As a **Claude Code user**,
I want to **search for and find MCP servers by name or description**,
So that **I can identify the correct MCP to convert into a skill for more efficient usage**.

## Background and Context

Users need a simple way to discover MCP servers without knowing the exact name or spelling. The MCP Finder provides fuzzy search capabilities across online MCP repositories and local installations, presenting users with relevant matches and requesting confirmation for ambiguous results. This is the first step in the MCP-to-skill conversion workflow.

## Functional Requirements

### Core Functionality

1. **Fuzzy Search Implementation**
   - Description: Accept user input (MCP name/description) and search across available sources using fuzzy matching algorithms
   - Business Rules:
     - Match threshold: 60% similarity minimum
     - Return top 5 matches sorted by relevance
     - Consider both name and description fields
   - Edge Cases:
     - Exact match found → return immediately without other suggestions
     - No matches above threshold → display helpful message with suggestions
     - Multiple exact matches → request user clarification

2. **Online Repository Search**
   - Description: Query public MCP registries and repositories (e.g., GitHub, npm, official MCP registry)
   - Business Rules:
     - Search across multiple sources in parallel
     - Timeout after 5 seconds per source
     - Cache results for 24 hours
   - Edge Cases:
     - Repository unavailable → skip and try other sources
     - API rate limits → use cached results if available
     - Network error → gracefully fallback to local search only

3. **Local MCP Discovery**
   - Description: Scan local Claude Code MCP installations for matching MCPs
   - Business Rules:
     - Search in standard MCP installation directories
     - Read MCP manifest files for metadata
     - Include already-installed MCPs in results with status indicator
   - Edge Cases:
     - No local MCPs installed → search online only
     - Corrupt MCP metadata → skip and log warning
     - Permission errors → display warning and continue

4. **User Confirmation Flow**
   - Description: Present matches to user and request confirmation before proceeding
   - Business Rules:
     - Display: name, description, source, version, install status
     - Allow user to select from list or cancel
     - Confirm selection before returning result
   - Edge Cases:
     - User cancels → exit gracefully without error
     - Ambiguous selection → re-prompt with clarification
     - Only one match → still show confirmation prompt

### User Interface Requirements

**Command Line Interface**:
```
> /mcp-find "filesystem tools"

Searching for MCP servers...

Found 3 matches:

1. @modelcontextprotocol/server-filesystem
   Description: MCP server for filesystem operations (read, write, list)
   Source: npm registry
   Version: 0.2.0
   Status: Not installed

2. filesystem-mcp
   Description: Advanced filesystem MCP with permissions support
   Source: GitHub (username/filesystem-mcp)
   Version: 1.0.1
   Status: Installed locally

3. file-operations-mcp
   Description: Basic file operations MCP server
   Source: npm registry
   Version: 0.5.3
   Status: Not installed

Select MCP to install (1-3) or 'c' to cancel:
```

**Components**:
- Search input prompt
- Results list with numbered options
- Selection prompt with validation
- Confirmation message

**Interactions**:
- User types search query
- System displays results
- User selects by number
- System confirms selection

**Accessibility**:
- Clear, readable output formatting
- Keyboard-only navigation
- Screen reader compatible text

### API/Integration Requirements

**MCP Registry API**:
- Endpoint: Query MCP registries (npm, GitHub API)
- Data Format: JSON responses with MCP metadata
- Authentication: API tokens for rate limit increase (optional)
- Error Handling: Graceful degradation if APIs unavailable

**Local File System**:
- Read MCP manifest files (package.json, mcp.json)
- Scan standard MCP directories
- Permission handling for protected directories

## Non-Functional Requirements

### Performance
- Search response time: < 3 seconds for typical queries
- Handle up to 1000 MCPs in registry without performance degradation
- Fuzzy matching: < 100ms for local comparison

### Security
- Validate MCP sources before displaying (trusted registries only)
- Sanitize user input to prevent injection attacks
- Use HTTPS for all remote queries
- Display security warnings for unofficial sources

### Accessibility
- CLI output readable by screen readers
- Clear error messages with actionable guidance
- Support for keyboard-only interaction

## Acceptance Criteria

### Scenario 1: Exact Match Found
**Given** I am a Claude Code user
**When** I search for "filesystem" and an exact match exists
**Then** the system displays the exact match as the top result
**And** I can confirm the selection to proceed

### Scenario 2: Fuzzy Match with Typo
**Given** I search for "filesysem" (misspelled)
**When** the fuzzy matching algorithm runs
**Then** the system finds "filesystem" MCP with high confidence
**And** displays it as the top suggestion
**And** requests confirmation before proceeding

### Scenario 3: Multiple Matches
**Given** I search for "file"
**When** multiple MCPs match the query
**Then** the system displays up to 5 matches sorted by relevance
**And** shows metadata for each (name, description, source, version)
**And** allows me to select one or cancel

### Scenario 4: No Matches Found
**Given** I search for "nonexistent-mcp-xyz"
**When** no matches exceed the similarity threshold
**Then** the system displays "No matches found" message
**And** suggests checking spelling or trying different keywords
**And** provides link to MCP registry for manual browsing

### Scenario 5: Local MCP Already Installed
**Given** I search for an MCP that is already installed locally
**When** the search completes
**Then** the system displays the local MCP with "Installed locally" status
**And** indicates it can skip installation step
**And** allows proceeding directly to conversion

### Scenario 6: Network Error Fallback
**Given** online MCP registries are unavailable
**When** I perform a search
**Then** the system searches local MCPs only
**And** displays a warning about limited results
**And** suggests retrying when network is available

## Technical Notes

### Data Model

**MCP Search Result**:
```typescript
interface MCPSearchResult {
  id: string;              // Unique identifier
  name: string;            // Package name
  description: string;     // Short description
  source: 'npm' | 'github' | 'local' | 'registry';
  sourceUrl: string;       // URL to MCP source
  version: string;         // Latest version
  installed: boolean;      // Is it already installed?
  installPath?: string;    // Local path if installed
  similarity: number;      // Match score (0-1)
  metadata?: {
    author: string;
    license: string;
    downloads?: number;
    lastUpdated: string;
  };
}
```

### Dependencies

**External Libraries**:
- `fuse.js` - Fuzzy search implementation
- `axios` or `fetch` - HTTP requests for registry APIs
- `fs/promises` - File system operations

**MCP Registries**:
- npm registry API: `https://registry.npmjs.org`
- GitHub API: `https://api.github.com`
- Official MCP registry (if available)

### Integration Points

**Output**: Selected MCP information passed to US-2 (MCP Installer)

**Input**: User query string

## Testing Strategy

### Unit Tests

- Fuzzy matching algorithm accuracy
- Search result ranking and sorting
- Input validation and sanitization
- Error handling for network failures

### Integration Tests

- Query npm registry and parse responses
- Query GitHub API and handle rate limits
- Scan local file system for installed MCPs
- End-to-end search workflow with mocked APIs

### E2E Tests

- User searches for known MCP and selects it
- User searches with typo and finds correct match
- User cancels search and exits gracefully
- System handles offline mode correctly

## Definition of Done

- [x] Code implemented with fuzzy search algorithm
- [ ] Unit tests written and passing (coverage > 80%)
- [ ] Integration tests with mocked registries passing
- [ ] E2E tests covering all acceptance criteria
- [ ] Error handling for network and file system errors
- [ ] CLI interface tested for usability
- [ ] Documentation updated with search usage examples
- [ ] Security review completed (input sanitization, HTTPS)
- [ ] Performance benchmarks met (< 3s search time)
- [ ] Code review completed and approved
- [ ] Integration with US-2 verified (data handoff)

## Open Questions

1. Which MCP registries should be supported initially? (npm, GitHub, official registry?)
2. Should we support private/custom MCP registries?
3. What is the preferred caching strategy for search results?
4. Should we display download counts or popularity metrics to help users choose?
5. How should we handle MCP versions (latest vs specific version selection)?

## Related Stories

- **Blocks**: [US-2: MCP Installer](../US-2/user-story.md) - Cannot install until MCP is found
- **Related to**: Feature requirements RF-MCP-001, RF-MCP-002, RF-MCP-003

---

**Priority**: P1 (High)
**Story Points**: 5
**Status**: Ready for Dev
**Owner**: Product Owner
**Created**: 2025-11-11
**Last Updated**: 2025-11-11
