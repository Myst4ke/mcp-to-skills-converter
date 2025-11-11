# MCP to Skills Converter

A tool to discover, analyze, and convert Model Context Protocol (MCP) servers into Claude Code skills.

## Features

### MCP Finder (US-1)
- Search for MCPs across multiple sources (npm, GitHub, local installations)
- Fuzzy search with intelligent matching
- Parallel API queries for fast results
- Result caching for improved performance
- Interactive CLI interface
- Offline mode support

## Installation

```bash
npm install
```

## Configuration

### Environment Setup

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Edit `.env` and configure your settings:

```bash
# Required: None (all settings have sensible defaults)

# Recommended: GitHub API Token for higher rate limits
GITHUB_TOKEN=your_github_token_here
```

### Configuration Options

The MCP Finder can be configured using environment variables. All settings are optional and have sensible defaults.

#### API Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `GITHUB_TOKEN` | GitHub API token for authentication | None (optional) |
| `NPM_REGISTRY_URL` | npm registry base URL | `https://registry.npmjs.org` |
| `GITHUB_API_URL` | GitHub API base URL | `https://api.github.com` |
| `SEARCH_TIMEOUT_MS` | Request timeout in milliseconds | `5000` (5 seconds) |
| `MAX_RETRY_ATTEMPTS` | Maximum retry attempts for failed requests | `3` |
| `RETRY_BASE_DELAY_MS` | Base delay for exponential backoff | `1000` (1 second) |

**Getting a GitHub Token:**
1. Go to [GitHub Settings > Developer settings > Personal access tokens](https://github.com/settings/tokens)
2. Click "Generate new token (classic)"
3. Select scopes: `public_repo`, `read:packages`
4. Copy the token to your `.env` file

#### Search Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `MAX_SEARCH_RESULTS` | Maximum number of results to return | `5` |
| `FUZZY_SEARCH_THRESHOLD` | Fuzzy match threshold (0-1, lower = stricter) | `0.4` |
| `PARALLEL_SEARCH` | Enable parallel API queries | `true` |
| `MAX_CONCURRENT_REQUESTS` | Maximum concurrent API requests | `3` |

**Fuzzy Search Threshold Guide:**
- `0.0` = Perfect match only (no typos allowed)
- `0.2` = Very strict (minor typos allowed)
- `0.4` = Balanced (recommended, handles common typos)
- `0.6` = Lenient (allows significant variation)
- `1.0` = Match everything (not recommended)

#### Cache Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `CACHE_ENABLED` | Enable result caching | `true` |
| `CACHE_TTL_HOURS` | Cache time-to-live in hours | `24` |
| `CACHE_MAX_SIZE` | Maximum cache entries | `1000` |
| `CACHE_DIR` | Cache storage directory | `~/.mcp-finder/cache` |

**Cache Benefits:**
- Reduces API calls (respects rate limits)
- Faster repeated searches
- Works offline for cached results
- Automatic cleanup of expired entries

#### Local MCP Directories

| Variable | Description | Default |
|----------|-------------|---------|
| `LOCAL_MCP_DIRS` | Comma-separated list of directories to scan | `~/.claude/mcps/` |

**Example with multiple directories:**
```bash
LOCAL_MCP_DIRS=~/.claude/mcps/,~/projects/my-mcps/,/usr/local/mcps/
```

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
```

#### Production Setup (Performance Optimized)
```bash
GITHUB_TOKEN=ghp_xxxxxxxxxxxxx
CACHE_ENABLED=true
CACHE_TTL_HOURS=24
MAX_CONCURRENT_REQUESTS=5
PARALLEL_SEARCH=true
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
```

## Usage

### MCP Finder

The MCP Finder helps you discover Model Context Protocol servers across multiple sources with intelligent fuzzy search.

#### Quick Start

Search for MCPs:
```bash
npm run mcp-finder search "database"
```

Search with options:
```bash
# Verbose output with more results
npm run mcp-finder search "filesystem" --verbose --max-results=10

# Show similarity scores
npm run mcp-finder search "github" --show-scores

# Local-only search (offline mode)
npm run mcp-finder search "slack" --no-github --no-npm

# Use GitHub token for higher rate limits
npm run mcp-finder search "server" --github-token=ghp_your_token
```

#### Features

- **Multi-source search**: Searches npm, GitHub, and local installations simultaneously
- **Fuzzy matching**: Handles typos and partial names intelligently
- **Fast results**: Parallel queries with smart caching
- **Offline support**: Graceful fallback to local search
- **Interactive CLI**: Color-coded output with progress indicators

#### CLI Options

| Option | Description | Default |
|--------|-------------|---------|
| `--verbose` | Enable verbose output | `false` |
| `--no-color` | Disable colored output | `false` |
| `--show-scores` | Display similarity scores | `false` |
| `--max-results=N` | Maximum results to display | `5` |
| `--github-token=TOKEN` | GitHub API token | None |
| `--no-github` | Disable GitHub search | `false` |
| `--no-npm` | Disable npm search | `false` |
| `--no-local` | Disable local scan | `false` |

#### Programmatic Usage

```typescript
import { searchCommand, searchAndSelect } from './cli/search-command';

// Basic search
const results = await searchCommand('filesystem');

// Search with options
const results = await searchCommand('database', {
  verbose: true,
  maxResults: 10,
  showScores: true
});

// Interactive selection
const { selected, cancelled } = await searchAndSelect('github');
if (!cancelled) {
  console.log(`Selected: ${selected.name}`);
}
```

#### Documentation

For detailed documentation, see [docs/mcp-finder.md](docs/mcp-finder.md):
- Complete API reference
- Configuration options
- Troubleshooting guide
- Advanced examples

## Development

### Project Structure

```
mcp-to-skills-converter/
├── src/
│   ├── config/          # Configuration files
│   │   └── search-config.ts
│   ├── services/        # Core services (API, search, etc.)
│   ├── cli/            # CLI interface
│   ├── types/          # TypeScript type definitions
│   └── utils/          # Utility functions
├── tests/
│   ├── unit/           # Unit tests
│   ├── integration/    # Integration tests
│   ├── e2e/           # End-to-end tests
│   └── security/       # Security tests
├── .env.example        # Example environment configuration
└── README.md          # This file
```

### Running Tests

```bash
# Run all tests
npm test

# Run specific test suite
npm test -- --grep "fuzzy search"

# Run with coverage
npm run test:coverage
```

### Building

```bash
npm run build
```

## Troubleshooting

### Common Issues

**"GitHub API rate limit exceeded"**
- Add a GitHub token to your `.env` file
- Authenticated requests have much higher rate limits (5000/hour vs 60/hour)

**"Search takes too long"**
- Increase `SEARCH_TIMEOUT_MS` if you have slow internet
- Enable caching with `CACHE_ENABLED=true`
- Reduce `MAX_SEARCH_RESULTS` for faster responses

**"No results found"**
- Try lowering `FUZZY_SEARCH_THRESHOLD` for stricter matching
- Check your internet connection (may be in offline mode)
- Verify local MCP directories exist and contain MCPs

**"Cache not working"**
- Ensure `CACHE_DIR` is writable
- Check disk space
- Try clearing cache: `rm -rf ~/.mcp-finder/cache/`

### Debug Mode

Enable debug mode for detailed troubleshooting:
```bash
LOG_LEVEL=debug
DEBUG_API_CALLS=true
npm run mcp-finder -- search "your-query"
```

## License

MIT

## Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.
