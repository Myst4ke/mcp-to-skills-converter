# Functional Specification Management

This project uses the Functional Spec Planner plugin for managing Product Owner specifications and generating development tasks.

## Directory Structure

```
./specs/              # Generated specifications (DO NOT EDIT MANUALLY)
├── <feature>/
│   ├── feature.md
│   ├── user-stories.md
│   └── <user-story>/
│       ├── user-story.md
│       ├── tasks.md
│       ├── dependencies.json
│       └── github-issues.json

./docs/po_input/      # Product Owner input documents
└── <feature>.md      # Raw PO specifications

./templates/          # Template files for reference
├── feature-template.md
├── user-story-template.md
└── po-input-guide.md
```

## Quick Start

1. **Product Owner creates specification**:
   - Write functional spec in `./docs/po_input/<feature-name>.md`
   - See `./templates/po-input-guide.md` for guidance

2. **Parse specification**:
   ```bash
   /spec-parse docs/po_input/<feature-name>.md
   ```

3. **Generate tasks for User Story**:
   ```bash
   /spec-generate-tasks <feature>/<user-story>
   ```

4. **Review tasks** in `./specs/<feature>/<user-story>/tasks.md`

5. **Create GitHub issues**:
   ```bash
   /spec-create-issues <feature>/<user-story>
   ```

## Commands

- `/spec-help` - Show interactive help guide
- `/spec-init` - Initialize project (this command)
- `/spec-parse <file>` - Parse PO document
- `/spec-generate-tasks <path>` - Generate tasks
- `/spec-create-issues <path>` - Create GitHub issues
- `/spec-full-pipeline <file>` - Complete workflow
- `/spec-update <file>` - Regenerate after changes

## Getting Help

Run `/spec-help` for detailed guidance and examples.
