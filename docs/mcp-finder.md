# MCP Finder Documentation

## Table of Contents

1. [Overview](#overview)
2. [Installation](#installation)
3. [Quick Start](#quick-start)
4. [CLI Usage](#cli-usage)
5. [Programmatic API](#programmatic-api)
6. [Configuration](#configuration)
7. [Search Sources](#search-sources)
8. [Advanced Features](#advanced-features)
9. [Troubleshooting](#troubleshooting)
10. [Examples](#examples)

---

## Overview

MCP Finder is a powerful search tool that helps you discover Model Context Protocol (MCP) servers across multiple sources. It provides:

- **Fuzzy search** with intelligent matching for typos and partial names
- **Multi-source search** across npm registry, GitHub repositories, and local installations
- **Parallel queries** for fast results
- **Smart caching** to reduce API calls and improve performance
- **Offline mode** with graceful fallback to local search
- **Interactive CLI** with intuitive selection prompts

### Key Features

- Search 3+ sources simultaneously (npm, GitHub, local)
- Fuzzy matching with configurable threshold (handles typos)
- Return top 5 results sorted by relevance
- Cache results for 24 hours (configurable)
- Handle API rate limits with exponential backoff
- Security: Input validation and sanitization
- Works offline with local-only search

---

## Installation

### Prerequisites

- Node.js 18 or higher
- npm or yarn

### Install Dependencies

```bash
npm install
```

### Build the Project

```bash
npm run build
```

### Environment Setup

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. (Optional) Add your GitHub token for higher rate limits:
```bash
GITHUB_TOKEN=your_github_token_here
```

See [Configuration](#configuration) for all available options.

---

## Quick Start

### Basic Search (CLI)

```bash
npm run mcp-finder search "filesystem"
```

Output:
```
Searching for MCPs matching "filesystem"...
✔ Search completed

Found 3 results for "filesystem"
────────────────────────────────────────────────────────────────────────────────

1. @modelcontextprotocol/server-filesystem
   A filesystem MCP server for reading and writing files
   Source: npm | Version: 0.1.0 | Status: Not installed

2. mcp-server-filesystem
   Local filesystem access for Model Context Protocol
   Source: github | Version: 1.0.0 | Status: Not installed

3. filesystem-mcp
   Filesystem operations for Claude Code
   Source: local | Version: 0.2.0 | Status: Installed
   Path: /home/user/.claude/mcps/filesystem-mcp
```

### Search with Options

```bash
# Verbose mode with more results
npm run mcp-finder search "database" --verbose --max-results=10

# Show similarity scores
npm run mcp-finder search "github" --show-scores

# Local-only search (offline mode)
npm run mcp-finder search "slack" --no-github --no-npm

# Disable colored output
npm run mcp-finder search "api" --no-color
```

### Programmatic Usage

```typescript
import { searchCommand } from './cli/search-command';

// Basic search
const results = await searchCommand('filesystem');
console.log(`Found ${results.length} MCPs`);

// Search with options
const results = await searchCommand('github', {
  verbose: true,
  maxResults: 10,
  showScores: true,
  includeLocal: false
});
```

---

## CLI Usage

### Command Syntax

```bash
npm run mcp-finder search <query> [options]
```

### Available Options

| Option | Description | Default |
|--------|-------------|---------|
| `--verbose` | Enable verbose output with detailed logs | `false` |
| `--no-color` | Disable colored terminal output | `false` |
| `--show-scores` | Display similarity scores for results | `false` |
| `--max-results=N` | Maximum number of results to display | `5` |
| `--github-token=TOKEN` | GitHub API token for authentication | None |
| `--no-github` | Disable GitHub search | `false` |
| `--no-npm` | Disable npm registry search | `false` |
| `--no-local` | Disable local MCP scanning | `false` |

### CLI Examples

#### Basic Search

```bash
# Search for filesystem-related MCPs
npm run mcp-finder search "filesystem"

# Search with typo (fuzzy matching handles it)
npm run mcp-finder search "filessystem"
```

#### Verbose Mode

```bash
npm run mcp-finder search "database" --verbose
```

Output includes detailed logs:
```
Searching for MCPs matching "database"...
[DEBUG] Validating query: "database"
[DEBUG] Query validated and sanitized
[DEBUG] Starting parallel search across 3 sources
[DEBUG] npm search started
[DEBUG] GitHub search started
[DEBUG] Local scan started
[DEBUG] npm search completed: 2 results
[DEBUG] GitHub search completed: 3 results
[DEBUG] Local scan completed: 1 result
[DEBUG] Merging and deduplicating results
[DEBUG] Applying fuzzy matching
[DEBUG] Sorting by relevance
✔ Search completed
```

#### Custom Result Limit

```bash
# Show top 10 results instead of default 5
npm run mcp-finder search "server" --max-results=10
```

#### Show Similarity Scores

```bash
npm run mcp-finder search "filesytem" --show-scores
```

Output:
```
Found 3 results for "filesytem"

1. filesystem-mcp (Score: 0.92)
   Filesystem operations for Claude Code

2. server-filesystem (Score: 0.78)
   A filesystem MCP server
```

#### Source-Specific Searches

```bash
# Local-only (offline mode)
npm run mcp-finder search "slack" --no-github --no-npm

# npm-only
npm run mcp-finder search "database" --no-github --no-local

# GitHub-only
npm run mcp-finder search "api" --no-npm --no-local
```

#### Authenticated GitHub Search

```bash
# Use GitHub token for higher rate limits
npm run mcp-finder search "server" --github-token=ghp_yourtokenhere
```

Or set it in `.env`:
```bash
GITHUB_TOKEN=ghp_yourtokenhere
npm run mcp-finder search "server"
```

---

## Programmatic API

### Import

```typescript
import { searchCommand, searchAndSelect } from './cli/search-command';
import { findMCPs } from './services/mcp-finder';
import type { MCPSearchResult } from './types/mcp-search';
```

### `searchCommand(query, options)`

Execute MCP search and return results.

**Parameters:**
- `query` (string): Search query
- `options` (SearchCommandOptions): Optional configuration

**Returns:** `Promise<MCPSearchResult[]>`

**Example:**

```typescript
const results = await searchCommand('filesystem', {
  verbose: false,
  maxResults: 5,
  includeGitHub: true,
  includeNpm: true,
  includeLocal: true,
  showScores: false,
  noColor: false
});

results.forEach(result => {
  console.log(`${result.name}: ${result.description}`);
});
```

### `searchAndSelect(query, options)`

Execute search with interactive selection prompt.

**Parameters:**
- `query` (string): Search query
- `options` (SearchCommandOptions): Optional configuration

**Returns:** `Promise<SelectionResult>`

**Example:**

```typescript
const { selected, cancelled, selectedIndex } = await searchAndSelect('filesystem', {
  requireConfirmation: true,
  allowCancel: true
});

if (cancelled) {
  console.log('User cancelled search');
  return;
}

console.log(`Selected: ${selected.name}`);
console.log(`Installation URL: ${selected.installUrl}`);
```

### `findMCPs(query, config)`

Core search function (lower-level API).

**Parameters:**
- `query` (string): Search query
- `config` (MCPFinderConfig): Finder configuration

**Returns:** `Promise<MCPSearchResult[]>`

**Example:**

```typescript
import { findMCPs } from './services/mcp-finder';

const results = await findMCPs('database', {
  maxResults: 10,
  verbose: true,
  githubToken: process.env.GITHUB_TOKEN,
  includeGitHub: true,
  includeNpm: true,
  includeLocal: true,
  enableCache: true,
  fallbackToLocal: true
});
```

### Type Definitions

#### `MCPSearchResult`

```typescript
interface MCPSearchResult {
  /** Unique identifier for the MCP */
  id: string;
  /** MCP name */
  name: string;
  /** Short description */
  description: string;
  /** Source where MCP was found */
  source: 'npm' | 'github' | 'local';
  /** Version number */
  version?: string;
  /** Installation status */
  installed: boolean;
  /** Local installation path (if installed) */
  installPath?: string;
  /** Installation URL (npm package, GitHub repo) */
  installUrl?: string;
  /** Author information */
  author?: string;
  /** Last update timestamp */
  lastUpdated?: string;
  /** Similarity score (0-1) */
  score?: number;
  /** Additional metadata */
  metadata?: Record<string, unknown>;
}
```

#### `SearchCommandOptions`

```typescript
interface SearchCommandOptions {
  /** Enable verbose output */
  verbose?: boolean;
  /** Disable color output */
  noColor?: boolean;
  /** Maximum number of results (default: 5) */
  maxResults?: number;
  /** GitHub token for authentication */
  githubToken?: string;
  /** Enable GitHub search (default: true) */
  includeGitHub?: boolean;
  /** Enable npm search (default: true) */
  includeNpm?: boolean;
  /** Enable local scan (default: true) */
  includeLocal?: boolean;
  /** Show similarity scores */
  showScores?: boolean;
  /** Enable interactive selection prompt (default: false) */
  interactive?: boolean;
  /** Require confirmation before returning selection (default: true) */
  requireConfirmation?: boolean;
  /** Allow cancellation in selection (default: true) */
  allowCancel?: boolean;
}
```

#### `SelectionResult`

```typescript
interface SelectionResult {
  /** Selected MCP (null if cancelled) */
  selected: MCPSearchResult | null;
  /** Whether user cancelled selection */
  cancelled: boolean;
  /** Index of selected result (0-based, -1 if cancelled) */
  selectedIndex: number;
}
```

---

## Configuration

### Environment Variables

Create a `.env` file in the project root (copy from `.env.example`):

#### API Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `GITHUB_TOKEN` | GitHub API token for authentication | None (optional) |
| `NPM_REGISTRY_URL` | npm registry base URL | `https://registry.npmjs.org` |
| `GITHUB_API_URL` | GitHub API base URL | `https://api.github.com` |
| `SEARCH_TIMEOUT_MS` | Request timeout in milliseconds | `5000` |
| `MAX_RETRY_ATTEMPTS` | Maximum retry attempts for failed requests | `3` |
| `RETRY_BASE_DELAY_MS` | Base delay for exponential backoff | `1000` |

#### Search Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `MAX_SEARCH_RESULTS` | Maximum number of results to return | `5` |
| `FUZZY_SEARCH_THRESHOLD` | Fuzzy match threshold (0-1, lower = stricter) | `0.4` |
| `PARALLEL_SEARCH` | Enable parallel API queries | `true` |
| `MAX_CONCURRENT_REQUESTS` | Maximum concurrent API requests | `3` |

#### Cache Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `CACHE_ENABLED` | Enable result caching | `true` |
| `CACHE_TTL_HOURS` | Cache time-to-live in hours | `24` |
| `CACHE_MAX_SIZE` | Maximum cache entries | `1000` |
| `CACHE_DIR` | Cache storage directory | `~/.mcp-finder/cache` |

#### Local Scanner Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `LOCAL_MCP_DIRS` | Comma-separated list of directories to scan | `~/.claude/mcps/` |

#### Logging Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `LOG_LEVEL` | Log level: debug, info, warn, error | `info` |
| `DEBUG_API_CALLS` | Enable detailed API call logging | `false` |
| `LOG_FILE_PATH` | Log file path | `~/.mcp-finder/logs/mcp-finder.log` |

### Configuration Examples

#### Development Setup (Verbose Logging)

```bash
LOG_LEVEL=debug
DEBUG_API_CALLS=true
CACHE_ENABLED=false
FUZZY_SEARCH_THRESHOLD=0.6
```

#### Production Setup (Performance Optimized)

```bash
GITHUB_TOKEN=ghp_xxxxxxxxxxxxx
CACHE_ENABLED=true
CACHE_TTL_HOURS=24
MAX_CONCURRENT_REQUESTS=5
PARALLEL_SEARCH=true
FUZZY_SEARCH_THRESHOLD=0.4
```

#### Offline Mode (Local Only)

```bash
CACHE_ENABLED=true
SEARCH_TIMEOUT_MS=1000
# Will fallback to local search when APIs timeout
```

#### Rate-Limited Environment

```bash
MAX_CONCURRENT_REQUESTS=1
RETRY_BASE_DELAY_MS=2000
MAX_RETRY_ATTEMPTS=5
SEARCH_TIMEOUT_MS=10000
```

### Fuzzy Search Threshold Guide

The `FUZZY_SEARCH_THRESHOLD` controls how strict the matching is:

| Value | Behavior | Use Case |
|-------|----------|----------|
| `0.0` | Perfect match only | Exact name searches |
| `0.2` | Very strict | Minor typos allowed |
| `0.4` | **Balanced (recommended)** | Common typos handled |
| `0.6` | Lenient | Significant variation allowed |
| `1.0` | Match everything | Not recommended |

**Examples:**
- Query: "filesytem" (typo)
  - Threshold 0.2: No match
  - Threshold 0.4: Matches "filesystem"
  - Threshold 0.6: Matches "filesystem", "file-system", "fs"

### Getting a GitHub Token

1. Go to [GitHub Settings > Developer settings > Personal access tokens](https://github.com/settings/tokens)
2. Click "Generate new token (classic)"
3. Name: "MCP Finder"
4. Expiration: Choose your preference
5. Scopes: Select `public_repo` and `read:packages`
6. Generate token and copy to `.env`:
   ```bash
   GITHUB_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```

**Benefits of GitHub Token:**
- **Unauthenticated**: 60 requests/hour
- **Authenticated**: 5,000 requests/hour

---

## Search Sources

MCP Finder searches across three sources simultaneously:

### 1. npm Registry

**What it searches:**
- npm packages with "mcp" in keywords or name
- Public packages only
- Uses npm's search API

**API Endpoint:**
```
https://registry.npmjs.org/-/v1/search?text=<query>+keywords:mcp
```

**Example results:**
- `@modelcontextprotocol/server-filesystem`
- `mcp-server-github`
- `@acme/mcp-database`

**Configuration:**
```bash
NPM_REGISTRY_URL=https://registry.npmjs.org
```

### 2. GitHub Repositories

**What it searches:**
- GitHub repositories with "mcp" or "model-context-protocol" topics
- Searches in repository name, description, and README
- Public repositories only

**API Endpoint:**
```
https://api.github.com/search/repositories?q=<query>+topic:mcp
```

**Example results:**
- `github.com/modelcontextprotocol/servers`
- `github.com/user/custom-mcp-server`

**Configuration:**
```bash
GITHUB_API_URL=https://api.github.com
GITHUB_TOKEN=ghp_xxxxxxxxxxxxx  # Optional, for higher rate limits
```

**Rate Limits:**
- Unauthenticated: 60 requests/hour
- Authenticated: 5,000 requests/hour

### 3. Local Installations

**What it scans:**
- Local directories for installed MCPs
- Reads `package.json` or `mcp.json` metadata
- Detects installation status and version

**Default directories:**
- `~/.claude/mcps/`
- `~/.config/claude/mcps/`

**Custom directories:**
```bash
LOCAL_MCP_DIRS=~/.claude/mcps/,~/projects/my-mcps/,/usr/local/mcps/
```

**Example results:**
- Local MCPs with `installed: true`
- Include full installation path
- Show actual version from package.json

### Source Priority

When deduplicating results:
1. **Local** installations are prioritized (show installed status)
2. **npm** packages (official source for versions)
3. **GitHub** repositories (development versions)

---

## Advanced Features

### Fuzzy Matching

Handles typos and partial matches intelligently.

**Examples:**
| Query | Matches |
|-------|---------|
| "filesytem" | "filesystem", "file-system" |
| "databse" | "database", "db-base" |
| "ghithub" | "github", "git-hub" |
| "fs" | "filesystem", "file-server" (partial match) |

**Configuration:**
```bash
FUZZY_SEARCH_THRESHOLD=0.4  # 0 = strict, 1 = loose
```

### Result Caching

Reduces API calls and improves performance.

**How it works:**
1. Query hash used as cache key
2. Results cached for 24 hours (configurable)
3. Cache invalidated after TTL expires
4. LRU eviction when max size reached

**Benefits:**
- Faster repeated searches (no API calls)
- Respects API rate limits
- Works offline for cached queries

**Configuration:**
```bash
CACHE_ENABLED=true
CACHE_TTL_HOURS=24
CACHE_MAX_SIZE=1000
CACHE_DIR=~/.mcp-finder/cache
```

**Clear cache:**
```bash
rm -rf ~/.mcp-finder/cache/
```

### Error Handling & Retry Logic

Robust error handling with graceful degradation.

**Features:**
- Exponential backoff for rate limits
- Timeout handling (5 seconds default)
- Partial results if some sources fail
- Fallback to local search if all online sources fail

**Retry configuration:**
```bash
MAX_RETRY_ATTEMPTS=3
RETRY_BASE_DELAY_MS=1000  # 1s, 2s, 4s backoff
```

**Example scenario:**
```
[INFO] Searching across 3 sources...
[WARN] npm search timed out after 5s
[WARN] GitHub API rate limit exceeded, retrying in 2s...
[SUCCESS] GitHub search completed
[SUCCESS] Local scan completed
[INFO] Returning results from 2/3 sources
```

### Offline Mode

Automatically falls back to local search when online sources unavailable.

**Triggers offline mode:**
- No internet connection
- All API sources timeout
- Network errors

**Example:**
```bash
npm run mcp-finder search "filesystem" --no-github --no-npm
```

Output:
```
Searching for MCPs matching "filesystem"...
✔ Search completed (local only)

Found 1 result for "filesystem"

1. filesystem-mcp (local)
   Filesystem operations for Claude Code
   Status: Installed
   Path: /home/user/.claude/mcps/filesystem-mcp
```

### Input Validation & Security

All inputs are validated and sanitized before processing.

**Validation rules:**
- Length: 1-100 characters
- Special characters sanitized
- Malicious patterns rejected
- SQL injection protection
- XSS prevention

**Example:**
```typescript
// Dangerous input rejected
await searchCommand('"; DROP TABLE --'); // Error: Invalid characters

// Safe input accepted
await searchCommand('file system'); // OK
```

---

## Troubleshooting

### Common Issues

#### "GitHub API rate limit exceeded"

**Symptoms:**
```
Error: GitHub API rate limit exceeded. Try again later.
```

**Solutions:**
1. Add GitHub token to `.env`:
   ```bash
   GITHUB_TOKEN=ghp_yourtokenhere
   ```
2. Use cache to reduce API calls:
   ```bash
   CACHE_ENABLED=true
   ```
3. Wait for rate limit reset (60 min for unauthenticated)

#### "Search takes too long"

**Symptoms:**
- Search hangs or times out
- Takes more than 10 seconds

**Solutions:**
1. Increase timeout:
   ```bash
   SEARCH_TIMEOUT_MS=10000  # 10 seconds
   ```
2. Enable caching:
   ```bash
   CACHE_ENABLED=true
   ```
3. Reduce concurrent requests:
   ```bash
   MAX_CONCURRENT_REQUESTS=1
   ```
4. Use local-only search:
   ```bash
   npm run mcp-finder search "query" --no-github --no-npm
   ```

#### "No results found"

**Symptoms:**
```
Found 0 results for "your-query"
```

**Solutions:**
1. Check spelling (fuzzy match has limits)
2. Try broader terms:
   ```bash
   # Instead of "mcp-server-filesystem-advanced"
   npm run mcp-finder search "filesystem"
   ```
3. Lower fuzzy threshold for stricter matching:
   ```bash
   FUZZY_SEARCH_THRESHOLD=0.2
   ```
4. Check internet connection (or use local-only)
5. Verify local MCP directories exist:
   ```bash
   ls ~/.claude/mcps/
   ```

#### "Cache not working"

**Symptoms:**
- Search always hits APIs (slow)
- Cache statistics show 0% hit rate

**Solutions:**
1. Verify cache enabled:
   ```bash
   CACHE_ENABLED=true
   ```
2. Check cache directory is writable:
   ```bash
   mkdir -p ~/.mcp-finder/cache
   chmod 755 ~/.mcp-finder/cache
   ```
3. Check disk space:
   ```bash
   df -h ~/.mcp-finder/
   ```
4. Clear corrupted cache:
   ```bash
   rm -rf ~/.mcp-finder/cache/
   ```

#### "Permission denied" (local scan)

**Symptoms:**
```
Error: EACCES: permission denied, scandir '/home/user/.claude/mcps'
```

**Solutions:**
1. Check directory permissions:
   ```bash
   ls -la ~/.claude/mcps/
   ```
2. Fix permissions:
   ```bash
   chmod 755 ~/.claude/mcps/
   ```
3. Use custom directory:
   ```bash
   LOCAL_MCP_DIRS=~/my-mcps/
   ```

#### "Invalid query" error

**Symptoms:**
```
Error: Invalid search query: Query too short
```

**Solutions:**
1. Use at least 1 character:
   ```bash
   npm run mcp-finder search "db"  # OK
   ```
2. Avoid special characters:
   ```bash
   # Bad: "; DROP TABLE --"
   # Good: "database server"
   ```
3. Check query length (max 100 chars)

### Debug Mode

Enable verbose logging for troubleshooting:

```bash
LOG_LEVEL=debug
DEBUG_API_CALLS=true
npm run mcp-finder search "your-query" --verbose
```

Output includes:
```
[DEBUG] Validating query: "filesystem"
[DEBUG] Query validated: sanitized="filesystem"
[DEBUG] Cache lookup: key="search:filesystem:5"
[DEBUG] Cache miss
[DEBUG] Starting parallel search
[DEBUG] npm: Request to https://registry.npmjs.org/-/v1/search?text=filesystem+keywords:mcp
[DEBUG] npm: Response time: 234ms
[DEBUG] npm: Results: 2
[DEBUG] GitHub: Request to https://api.github.com/search/repositories?q=filesystem+topic:mcp
[DEBUG] GitHub: Response time: 456ms
[DEBUG] GitHub: Results: 3
[DEBUG] Local: Scanning /home/user/.claude/mcps/
[DEBUG] Local: Found 1 MCP
[DEBUG] Merging results: 6 total
[DEBUG] Deduplicating: 6 -> 4 unique
[DEBUG] Fuzzy matching: 4 results
[DEBUG] Sorting by score
[DEBUG] Returning top 5 results
[DEBUG] Cache store: key="search:filesystem:5" ttl=24h
```

### Logs Location

Check logs for detailed error information:

```bash
# Default location
tail -f ~/.mcp-finder/logs/mcp-finder.log

# Custom location (from .env)
tail -f $LOG_FILE_PATH
```

### Performance Profiling

Check search performance:

```bash
# Enable timing logs
LOG_LEVEL=debug
npm run mcp-finder search "query" --verbose
```

Look for:
- API response times
- Cache hit/miss ratio
- Fuzzy matching duration
- Total search time

**Target performance:**
- Total search time: < 3 seconds
- Fuzzy matching: < 100ms
- Cache hit: < 10ms

---

## Examples

### Example 1: Basic Search

```bash
npm run mcp-finder search "filesystem"
```

### Example 2: Search with GitHub Token

```bash
export GITHUB_TOKEN=ghp_xxxxxxxxxxxxx
npm run mcp-finder search "database" --verbose
```

### Example 3: Local-Only Search (Offline)

```bash
npm run mcp-finder search "slack" --no-github --no-npm
```

### Example 4: Programmatic Search

```typescript
import { searchCommand } from './cli/search-command';

async function findFilesystemMCP() {
  try {
    const results = await searchCommand('filesystem', {
      maxResults: 3,
      includeLocal: true,
      verbose: false
    });

    if (results.length === 0) {
      console.log('No MCPs found');
      return;
    }

    console.log(`Found ${results.length} MCPs:`);
    results.forEach((mcp, index) => {
      console.log(`${index + 1}. ${mcp.name}`);
      console.log(`   ${mcp.description}`);
      console.log(`   Source: ${mcp.source} | Installed: ${mcp.installed}`);
    });
  } catch (error) {
    console.error('Search failed:', error.message);
  }
}

findFilesystemMCP();
```

### Example 5: Interactive Selection

```typescript
import { searchAndSelect } from './cli/search-command';

async function selectAndInstallMCP() {
  const { selected, cancelled } = await searchAndSelect('database', {
    requireConfirmation: true,
    allowCancel: true
  });

  if (cancelled) {
    console.log('User cancelled search');
    return;
  }

  console.log(`Installing ${selected.name}...`);
  console.log(`From: ${selected.installUrl}`);

  // Proceed with installation...
}

selectAndInstallMCP();
```

### Example 6: Custom Configuration

```typescript
import { findMCPs } from './services/mcp-finder';

async function customSearch() {
  const results = await findMCPs('github', {
    maxResults: 10,
    verbose: true,
    githubToken: process.env.GITHUB_TOKEN,
    includeGitHub: true,
    includeNpm: false,
    includeLocal: true,
    enableCache: false,
    fallbackToLocal: false,
    retry: {
      maxAttempts: 5,
      baseDelayMs: 2000
    }
  });

  return results;
}
```

### Example 7: Error Handling

```typescript
import { searchCommand } from './cli/search-command';

async function robustSearch(query: string) {
  try {
    const results = await searchCommand(query, {
      includeGitHub: true,
      includeNpm: true,
      includeLocal: true,
      fallbackToLocal: true // Enable fallback
    });

    if (results.length === 0) {
      console.log('No results found. Try:');
      console.log('- Checking your spelling');
      console.log('- Using broader search terms');
      console.log('- Verifying internet connection');
      return [];
    }

    return results;
  } catch (error) {
    if (error.message.includes('rate limit')) {
      console.error('GitHub rate limit exceeded. Add GITHUB_TOKEN to .env');
    } else if (error.message.includes('timeout')) {
      console.error('Search timed out. Check your internet connection');
    } else if (error.message.includes('Invalid query')) {
      console.error('Invalid search query. Use 1-100 characters');
    } else {
      console.error('Search failed:', error.message);
    }
    return [];
  }
}
```

### Example 8: Batch Search

```typescript
import { searchCommand } from './cli/search-command';

async function batchSearch(queries: string[]) {
  const allResults: Map<string, MCPSearchResult[]> = new Map();

  for (const query of queries) {
    console.log(`Searching for "${query}"...`);

    try {
      const results = await searchCommand(query, {
        maxResults: 5,
        verbose: false
      });

      allResults.set(query, results);

      // Respect rate limits
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      console.error(`Failed to search "${query}":`, error.message);
      allResults.set(query, []);
    }
  }

  return allResults;
}

// Usage
batchSearch(['filesystem', 'database', 'github', 'slack'])
  .then(results => {
    results.forEach((mcps, query) => {
      console.log(`\n${query}: ${mcps.length} results`);
    });
  });
```

---

## Additional Resources

- **GitHub Repository**: [github.com/your-org/mcp-to-skills-converter](https://github.com/your-org/mcp-to-skills-converter)
- **Issue Tracker**: Report bugs and feature requests
- **Model Context Protocol**: [Official MCP Specification](https://modelcontextprotocol.io)
- **npm Registry**: [npmjs.com](https://npmjs.com)
- **GitHub API Docs**: [docs.github.com/rest](https://docs.github.com/rest)

---

## Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Add tests for new features
4. Submit a pull request

See `CONTRIBUTING.md` for detailed guidelines.

---

## License

MIT License - see `LICENSE` file for details.
