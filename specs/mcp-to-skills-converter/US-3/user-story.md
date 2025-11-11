# User Story: MCP Translator

**Feature**: [MCP to Skills Converter](../feature.md)

## User Story
As a **Claude Code user**,
I want to **automatically convert MCP tools into Claude Code skills**,
So that **I can use them with reduced token consumption while maintaining full functionality**.

## Background and Context

This is the core of the MCP-to-skills conversion feature. After an MCP is installed (US-2), the Translator inspects all available tools, analyzes their schemas and capabilities, and generates corresponding Claude Code skill files. The goal is to create lightweight skill wrappers that preserve 100% of the MCP's functionality while optimizing for token efficiency through skill-based invocation patterns.

## Functional Requirements

### Core Functionality

1. **MCP Tool Discovery and Inspection**
   - Description: Connect to installed MCP and enumerate all available tools with their full schemas
   - Business Rules:
     - Start MCP server if not already running
     - Query tools list via MCP protocol
     - Extract tool name, description, parameters, and return types
     - Cache tool metadata for conversion process
   - Edge Cases:
     - MCP fails to start → display error and allow retry
     - No tools found → warn user but allow creating placeholder skill
     - Tool schema incomplete → use best-effort conversion with warnings

2. **Skill File Generation**
   - Description: Create Claude Code skill files for each MCP tool following skill format conventions
   - Business Rules:
     - One skill file per MCP (not per tool)
     - Skill contains all tools from MCP
     - Follow naming convention: `mcp-<mcp-name>.md`
     - Include comprehensive documentation
   - Edge Cases:
     - Duplicate skill names → append version or number
     - Special characters in names → sanitize for file system
     - Very large MCPs (50+ tools) → consider splitting by category

3. **Skill Content Structure**
   - Description: Generate skill content with proper skill format, tool invocations, and documentation
   - Business Rules:
     - Include skill metadata (name, description, when to use)
     - Document each tool with parameters and examples
     - Generate MCP invocation code for each tool
     - Add error handling wrappers
   - Edge Cases:
     - Complex parameter types → simplify or provide examples
     - Optional parameters → document defaults clearly
     - Deprecated tools → mark as deprecated but include

4. **Validation and Testing**
   - Description: Verify that generated skills correctly invoke MCP tools
   - Business Rules:
     - Test each tool invocation with sample parameters
     - Compare MCP direct call vs skill call outputs
     - Ensure 100% feature parity
   - Edge Cases:
     - Tool requires authentication → document setup requirements
     - Tool has side effects → warn in documentation
     - Tool validation fails → flag for manual review

### User Interface Requirements

**Conversion Progress Display**:
```
Converting MCP to Skills: @modelcontextprotocol/server-filesystem

[1/4] Discovering tools...
✓ Found 8 tools in MCP

[2/4] Analyzing tool schemas...
✓ read_file (path: string) → content: string
✓ write_file (path: string, content: string) → success: boolean
✓ list_directory (path: string) → files: string[]
✓ create_directory (path: string) → success: boolean
✓ delete_file (path: string) → success: boolean
✓ move_file (src: string, dest: string) → success: boolean
✓ copy_file (src: string, dest: string) → success: boolean
✓ get_file_info (path: string) → info: FileInfo

[3/4] Generating skill file...
✓ Created: ~/.claude/skills/mcp-filesystem.md
✓ Documented 8 tools with examples
✓ Added error handling

[4/4] Validating skill...
✓ Tested read_file → success
✓ Tested list_directory → success
✓ All 8 tools validated successfully

✅ Conversion complete!

Generated Skill: mcp-filesystem
Location: ~/.claude/skills/mcp-filesystem.md
Tools: 8 (100% feature parity)
Token savings estimate: 75% reduction vs direct MCP usage

View skill: cat ~/.claude/skills/mcp-filesystem.md
Test skill: /mcp-filesystem

Proceed to MCP uninstall? (y/n):
```

**Components**:
- Tool discovery progress indicator
- Schema analysis output
- Skill generation confirmation
- Validation results
- Token savings estimate

### API/Integration Requirements

**MCP Protocol Integration**:
- Start MCP server subprocess
- Send `tools/list` request
- Parse tool schemas (JSON-RPC format)
- Test tool invocations
- Gracefully shutdown MCP

**Skill File Format**:
- Markdown format with YAML frontmatter
- Skill metadata section
- Tool documentation sections
- Usage examples and error handling

**File System**:
- Write skill files to `~/.claude/skills/`
- Create backup if skill file exists
- Set appropriate file permissions

## Non-Functional Requirements

### Performance
- Tool discovery: < 5 seconds
- Schema analysis: < 1 second per tool
- Skill generation: < 10 seconds total
- Validation: < 3 seconds per tool

### Reliability
- 100% feature parity with original MCP tools
- Accurate parameter type conversion
- Proper error propagation from MCP to skill

### Maintainability
- Generated skills are human-readable
- Clear documentation for each tool
- Easy to manually edit if needed

### Security
- Validate MCP responses before processing
- Sanitize tool names for file system safety
- Document security considerations for each tool

## Acceptance Criteria

### Scenario 1: Successful Conversion
**Given** an MCP is installed with 8 tools
**When** I run the MCP Translator
**Then** all 8 tools are discovered and analyzed
**And** a skill file is generated at `~/.claude/skills/mcp-<name>.md`
**And** the skill includes documentation for all 8 tools
**And** validation confirms all tools work correctly
**And** I see estimated token savings (60-80%)

### Scenario 2: Complex Parameter Types
**Given** an MCP tool has complex nested parameter types
**When** the skill is generated
**Then** parameters are documented with clear examples
**And** the skill includes type information
**And** validation succeeds with sample parameters

### Scenario 3: Tool Validation Failure
**Given** one tool fails validation during conversion
**When** the issue is detected
**Then** the tool is flagged in the generated skill
**And** I see a warning message with details
**And** I can choose to: exclude tool, include with warning, or retry
**And** other tools are still converted successfully

### Scenario 4: Existing Skill File
**Given** a skill file already exists for this MCP
**When** I run the converter
**Then** I am prompted to: overwrite, backup and replace, or cancel
**And** if I choose backup, existing file is renamed with timestamp
**And** new skill file is generated

### Scenario 5: Large MCP with Many Tools
**Given** an MCP has 50+ tools
**When** conversion runs
**Then** all tools are discovered
**And** I am offered option to split into multiple skills by category
**And** if split, related tools are grouped logically
**And** each skill file remains manageable in size

### Scenario 6: Feature Parity Verification
**Given** the skill has been generated
**When** I invoke a skill tool
**Then** it produces identical output to the original MCP tool
**And** error handling matches MCP behavior
**And** performance is comparable (< 100ms overhead)

## Technical Notes

### Data Model

**Tool Schema**:
```typescript
interface MCPTool {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, {
      type: string;
      description?: string;
      required?: boolean;
      default?: any;
    }>;
    required?: string[];
  };
  outputSchema?: {
    type: string;
    description?: string;
  };
}
```

**Generated Skill Structure**:
```markdown
# MCP Skill: <MCP Name>

## Overview
[Generated description of MCP and its capabilities]

## When to Use This Skill
[Generated guidance on when to invoke this skill]

## Available Tools

### <tool_name>
**Description**: [Tool description]

**Parameters**:
- `param1` (string, required): [Description]
- `param2` (number, optional): [Description] [default: 0]

**Returns**: [Return type and description]

**Example**:
```
/mcp-<name> <tool_name> param1="value" param2=42
```

**Error Handling**:
[Common errors and how to handle them]

---

[Repeat for each tool]

## Implementation Details

This skill wraps the MCP server: @org/mcp-name
MCP Location: ~/.claude/mcps/<mcp-name>/
Tools: <count>

## Error Reference
[Common errors across all tools]
```

### Dependencies

**MCP Protocol**:
- JSON-RPC 2.0 communication
- Standard MCP initialization
- Tools list and invocation methods

**Template Engine**:
- Markdown generation library
- String interpolation for tool documentation
- Code example formatting

**Testing Framework**:
- Tool invocation testing
- Output comparison utilities
- Error scenario simulation

### Integration Points

**Input**: Installed MCP path and metadata from US-2
**Output**: Skill file path and tool list to US-4 (for uninstaller)

**Skill System**: Generated skills must be compatible with Claude Code skill loading

## Testing Strategy

### Unit Tests

- Tool schema parsing
- Skill file generation from templates
- Parameter type conversion
- Error handling code generation

### Integration Tests

- Connect to real MCP and discover tools
- Generate skill for sample MCPs
- Invoke generated skill and verify output
- Compare MCP vs skill response times

### E2E Tests

- Full conversion workflow from installed MCP to working skill
- Convert MCP with various tool types
- Validate complex parameter handling
- Test skill splitting for large MCPs

## Definition of Done

- [ ] Code implemented for tool discovery and schema analysis
- [ ] Skill file generation with proper formatting
- [ ] Validation framework for testing feature parity
- [ ] Unit tests written and passing (coverage > 80%)
- [ ] Integration tests with real MCPs passing
- [ ] E2E tests covering all acceptance criteria
- [ ] Documentation for skill format and structure
- [ ] Token usage comparison metrics implemented
- [ ] Security review completed
- [ ] Performance benchmarks met
- [ ] Code review completed and approved
- [ ] Integration with US-2 and US-4 verified

## Open Questions

1. Should we support custom skill templates for power users?
2. How should we handle MCP tools that require streaming responses?
3. Should we generate separate skills for different tool categories?
4. What level of error detail should be included in generated skills?
5. Should we support automatic skill updates when MCP is updated?

## Related Stories

- **Depends on**: [US-2: MCP Installer](../US-2/user-story.md) - Requires installed MCP
- **Blocks**: [US-4: MCP Uninstaller](../US-4/user-story.md) - Must generate skills before uninstalling MCP
- **Related to**: Feature requirements RF-MCP-006, RF-MCP-007, RF-MCP-008, RF-MCP-009

---

**Priority**: P1 (High)
**Story Points**: 8
**Status**: Ready for Dev
**Owner**: Product Owner
**Created**: 2025-11-11
**Last Updated**: 2025-11-11
