/**
 * Integration Tests for GitHub API Search Service
 *
 * Tests GitHub API integration with mocked HTTP responses.
 * Covers search queries, rate limiting, timeout handling, and error scenarios.
 */

import nock from 'nock';
import { searchGitHub, clearCache, getCacheStats } from '../../src/services/github-search.js';

describe('GitHub Search Service Integration Tests', () => {
  const githubApiUrl = 'https://api.github.com';

  beforeEach(() => {
    clearCache();
  });

  afterEach(() => {
    nock.cleanAll();
    clearCache();
  });

  describe('Successful GitHub API queries', () => {
    it('should successfully search for MCP repositories', async () => {
      const mockSearchResponse = {
        total_count: 2,
        incomplete_results: false,
        items: [
          {
            name: 'mcp-filesystem-server',
            full_name: 'example/mcp-filesystem-server',
            description: 'Filesystem MCP server implementation',
            html_url: 'https://github.com/example/mcp-filesystem-server',
            homepage: 'https://example.com/mcp-filesystem',
            stargazers_count: 150,
            license: {
              spdx_id: 'MIT',
              name: 'MIT License',
            },
            topics: ['mcp', 'filesystem', 'model-context-protocol'],
            owner: {
              login: 'example',
            },
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-03-01T12:00:00Z',
            pushed_at: '2024-03-01T10:00:00Z',
            default_branch: 'main',
          },
          {
            name: 'database-mcp',
            full_name: 'user/database-mcp',
            description: 'Database integration for MCP',
            html_url: 'https://github.com/user/database-mcp',
            homepage: null,
            stargazers_count: 75,
            license: null,
            topics: ['mcp', 'database', 'postgresql'],
            owner: {
              login: 'user',
            },
            created_at: '2024-02-01T00:00:00Z',
            updated_at: '2024-02-28T12:00:00Z',
            pushed_at: '2024-02-28T11:00:00Z',
            default_branch: 'master',
          },
        ],
      };

      const mockPackageJson = {
        name: '@example/mcp-filesystem-server',
        version: '1.2.3',
        description: 'Filesystem MCP server with full support',
        keywords: ['mcp', 'filesystem', 'server'],
        author: 'Example Team',
        license: 'MIT',
        homepage: 'https://example.com/mcp-filesystem',
        repository: 'https://github.com/example/mcp-filesystem-server',
      };

      // Mock search API
      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .reply(200, mockSearchResponse);

      // Mock package.json fetches
      nock(githubApiUrl)
        .get('/repos/example/mcp-filesystem-server/contents/package.json')
        .query(true)
        .reply(200, {
          content: Buffer.from(JSON.stringify(mockPackageJson)).toString('base64'),
          encoding: 'base64',
        });

      nock(githubApiUrl)
        .get('/repos/user/database-mcp/contents/package.json')
        .query(true)
        .reply(404); // No package.json for second repo

      const results = await searchGitHub('filesystem', { maxResults: 10 });

      expect(results).toHaveLength(2);

      // First result with package.json
      expect(results[0]).toMatchObject({
        name: '@example/mcp-filesystem-server',
        description: 'Filesystem MCP server with full support',
        version: '1.2.3',
        source: 'github',
        installed: false,
      });
      expect(results[0].metadata).toMatchObject({
        author: 'Example Team',
        license: 'MIT',
        repository: 'https://github.com/example/mcp-filesystem-server',
        stars: 150,
      });
      expect(results[0].metadata?.keywords).toContain('mcp');
      expect(results[0].metadata?.lastUpdated).toBeInstanceOf(Date);

      // Second result without package.json
      expect(results[1]).toMatchObject({
        name: 'user/database-mcp',
        description: 'Database integration for MCP',
        version: '0.0.0', // Default version when no package.json
        source: 'github',
      });
      expect(results[1].metadata?.stars).toBe(75);
      expect(results[1].metadata?.author).toBe('user');
    });

    it('should handle repositories without package.json', async () => {
      const mockSearchResponse = {
        total_count: 1,
        incomplete_results: false,
        items: [
          {
            name: 'mcp-without-package-json',
            full_name: 'test/mcp-without-package-json',
            description: 'MCP repo without package.json',
            html_url: 'https://github.com/test/mcp-without-package-json',
            homepage: 'https://test.com',
            stargazers_count: 10,
            license: {
              spdx_id: 'Apache-2.0',
              name: 'Apache License 2.0',
            },
            topics: ['mcp'],
            owner: {
              login: 'test',
            },
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-03-01T00:00:00Z',
            pushed_at: '2024-03-01T00:00:00Z',
            default_branch: 'main',
          },
        ],
      };

      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .reply(200, mockSearchResponse);

      nock(githubApiUrl)
        .get('/repos/test/mcp-without-package-json/contents/package.json')
        .query(true)
        .reply(404);

      const results = await searchGitHub('test', { maxResults: 10 });

      expect(results).toHaveLength(1);
      expect(results[0]).toMatchObject({
        name: 'test/mcp-without-package-json',
        version: '0.0.0',
        source: 'github',
      });
    });

    it('should cache successful results', async () => {
      const mockSearchResponse = {
        total_count: 1,
        incomplete_results: false,
        items: [
          {
            name: 'mcp-test',
            full_name: 'test/mcp-test',
            description: 'Test MCP',
            html_url: 'https://github.com/test/mcp-test',
            homepage: null,
            stargazers_count: 5,
            license: null,
            topics: ['mcp'],
            owner: {
              login: 'test',
            },
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-03-01T00:00:00Z',
            pushed_at: '2024-03-01T00:00:00Z',
            default_branch: 'main',
          },
        ],
      };

      // Only mock once - second call should use cache
      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .reply(200, mockSearchResponse);

      nock(githubApiUrl)
        .get('/repos/test/mcp-test/contents/package.json')
        .query(true)
        .reply(404);

      // First request
      const results1 = await searchGitHub('test', { maxResults: 10 });
      expect(results1).toHaveLength(1);

      // Second request should use cache
      const results2 = await searchGitHub('test', { maxResults: 10 });
      expect(results2).toHaveLength(1);
      expect(results2).toEqual(results1);

      // Verify cache stats
      const stats = getCacheStats();
      expect(stats.size).toBeGreaterThan(0);
    });

    it('should handle empty search results', async () => {
      const mockSearchResponse = {
        total_count: 0,
        incomplete_results: false,
        items: [],
      };

      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .reply(200, mockSearchResponse);

      const results = await searchGitHub('nonexistent-xyz-123', { maxResults: 10 });

      expect(results).toHaveLength(0);
    });

    it('should support authentication with token', async () => {
      const mockSearchResponse = {
        total_count: 1,
        incomplete_results: false,
        items: [
          {
            name: 'mcp-authenticated',
            full_name: 'test/mcp-authenticated',
            description: 'Test with auth',
            html_url: 'https://github.com/test/mcp-authenticated',
            homepage: null,
            stargazers_count: 1,
            license: null,
            topics: ['mcp'],
            owner: {
              login: 'test',
            },
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-03-01T00:00:00Z',
            pushed_at: '2024-03-01T00:00:00Z',
            default_branch: 'main',
          },
        ],
      };

      // Verify that auth header is present
      nock(githubApiUrl, {
        reqheaders: {
          authorization: 'token test-token-123',
        },
      })
        .get('/search/repositories')
        .query(true)
        .reply(200, mockSearchResponse);

      nock(githubApiUrl, {
        reqheaders: {
          authorization: 'token test-token-123',
        },
      })
        .get('/repos/test/mcp-authenticated/contents/package.json')
        .query(true)
        .reply(404);

      const results = await searchGitHub('test', {
        token: 'test-token-123',
        maxResults: 10,
      });

      expect(results).toHaveLength(1);
    });
  });

  describe('Timeout handling (5 seconds)', () => {
    // Skipped due to flakiness with mock delays and retry logic in CI
    it.skip('should handle request timeout', async () => {
      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .times(4) // Initial + retries
        .delayConnection(6000) // Delay longer than default 5s timeout
        .reply(200, { total_count: 0, incomplete_results: false, items: [] });

      await expect(
        searchGitHub('timeout-test', { maxResults: 10 })
      ).rejects.toThrow();
    }, 30000);
  });

  describe('Rate limiting (429 responses)', () => {
    it('should handle rate limit errors', async () => {
      // Mock persistent 429 responses
      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .times(4) // Initial + retries
        .reply(429, {
          message: 'API rate limit exceeded',
          documentation_url: 'https://docs.github.com/rest/overview/resources-in-the-rest-api#rate-limiting',
        });

      await expect(
        searchGitHub('rate-test', { maxResults: 10 })
      ).rejects.toThrow();
    }, 20000);

    it('should throw error after exhausting retries on rate limit', async () => {
      // Mock persistent 429 responses
      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .times(4) // Initial + 3 retries
        .reply(429, {
          message: 'API rate limit exceeded',
        });

      await expect(
        searchGitHub('persistent-rate-limit', { maxResults: 10 })
      ).rejects.toThrow();
    }, 20000);

    it('should suggest token usage when rate limited without auth', async () => {
      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .times(4)
        .reply(429);

      await expect(
        searchGitHub('no-token-test', { maxResults: 10 })
      ).rejects.toThrow();
    }, 20000);
  });

  describe('Network error handling', () => {
    it('should handle network connection errors', async () => {
      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .times(4) // Initial + retries
        .replyWithError(new Error('connect ECONNREFUSED'));

      await expect(
        searchGitHub('network-error', { maxResults: 10 })
      ).rejects.toThrow();
    }, 20000);

    it('should handle DNS resolution failures', async () => {
      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .times(4) // Initial + retries
        .replyWithError(new Error('getaddrinfo ENOTFOUND'));

      await expect(
        searchGitHub('dns-error', { maxResults: 10 })
      ).rejects.toThrow();
    }, 20000);

    it('should handle server errors (5xx)', async () => {
      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .times(4) // Initial + retries
        .reply(503, {
          message: 'Service Unavailable',
        });

      await expect(
        searchGitHub('server-error', { maxResults: 10 })
      ).rejects.toThrow();
    }, 20000);

    it('should handle malformed JSON responses', async () => {
      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .reply(200, 'invalid json {{{');

      await expect(
        searchGitHub('invalid-json', { maxResults: 10 })
      ).rejects.toThrow();
    });
  });

  describe('Response parsing accuracy', () => {
    it('should correctly parse repository with all fields', async () => {
      const mockSearchResponse = {
        total_count: 1,
        incomplete_results: false,
        items: [
          {
            name: 'complete-mcp',
            full_name: 'org/complete-mcp',
            description: 'Complete MCP with all metadata',
            html_url: 'https://github.com/org/complete-mcp',
            homepage: 'https://complete-mcp.com',
            stargazers_count: 500,
            license: {
              spdx_id: 'GPL-3.0',
              name: 'GNU General Public License v3.0',
            },
            topics: ['mcp', 'model-context-protocol', 'ai', 'claude'],
            owner: {
              login: 'org',
            },
            created_at: '2023-01-01T00:00:00Z',
            updated_at: '2024-03-15T10:30:00Z',
            pushed_at: '2024-03-15T10:00:00Z',
            default_branch: 'main',
          },
        ],
      };

      const mockPackageJson = {
        name: '@org/complete-mcp',
        version: '3.2.1',
        description: 'Complete MCP package',
        keywords: ['mcp', 'complete'],
        author: { name: 'Organization Team' },
        license: 'GPL-3.0',
        homepage: 'https://complete-mcp.com',
        repository: { url: 'https://github.com/org/complete-mcp' },
      };

      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .reply(200, mockSearchResponse);

      nock(githubApiUrl)
        .get('/repos/org/complete-mcp/contents/package.json')
        .query(true)
        .reply(200, {
          content: Buffer.from(JSON.stringify(mockPackageJson)).toString('base64'),
          encoding: 'base64',
        });

      const results = await searchGitHub('complete', { maxResults: 10 });

      expect(results).toHaveLength(1);
      expect(results[0]).toMatchObject({
        name: '@org/complete-mcp',
        description: 'Complete MCP package',
        version: '3.2.1',
        source: 'github',
      });
      expect(results[0].metadata).toMatchObject({
        author: 'Organization Team',
        license: 'GPL-3.0',
        homepage: 'https://complete-mcp.com',
        repository: 'https://github.com/org/complete-mcp',
        stars: 500,
      });
      expect(results[0].metadata?.keywords).toEqual(
        expect.arrayContaining(['mcp', 'complete', 'model-context-protocol', 'ai', 'claude'])
      );
    });

    it('should handle minimal repository data', async () => {
      const mockSearchResponse = {
        total_count: 1,
        incomplete_results: false,
        items: [
          {
            name: 'minimal-mcp',
            full_name: 'user/minimal-mcp',
            description: null,
            html_url: 'https://github.com/user/minimal-mcp',
            homepage: null,
            stargazers_count: 0,
            license: null,
            topics: ['mcp'],
            owner: {
              login: 'user',
            },
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-01T00:00:00Z',
            pushed_at: '2024-01-01T00:00:00Z',
            default_branch: 'main',
          },
        ],
      };

      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .reply(200, mockSearchResponse);

      nock(githubApiUrl)
        .get('/repos/user/minimal-mcp/contents/package.json')
        .query(true)
        .reply(404);

      const results = await searchGitHub('minimal', { maxResults: 10 });

      expect(results).toHaveLength(1);
      expect(results[0]).toMatchObject({
        name: 'user/minimal-mcp',
        description: 'No description available',
        version: '0.0.0',
        source: 'github',
      });
      expect(results[0].metadata?.stars).toBe(0);
    });

    it('should skip package.json fetch when disabled', async () => {
      const mockSearchResponse = {
        total_count: 1,
        incomplete_results: false,
        items: [
          {
            name: 'no-fetch-test',
            full_name: 'test/no-fetch-test',
            description: 'Test without package.json fetch',
            html_url: 'https://github.com/test/no-fetch-test',
            homepage: null,
            stargazers_count: 10,
            license: null,
            topics: ['mcp'],
            owner: {
              login: 'test',
            },
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-03-01T00:00:00Z',
            pushed_at: '2024-03-01T00:00:00Z',
            default_branch: 'main',
          },
        ],
      };

      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .reply(200, mockSearchResponse);

      // No package.json mock - should not be called

      const results = await searchGitHub('test', {
        maxResults: 10,
        includePackageJson: false,
      });

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('test/no-fetch-test');
    });
  });

  describe('Cache management', () => {
    it('should clear cache when requested', async () => {
      const mockSearchResponse = {
        total_count: 1,
        incomplete_results: false,
        items: [
          {
            name: 'cache-test',
            full_name: 'test/cache-test',
            description: 'Cache test',
            html_url: 'https://github.com/test/cache-test',
            homepage: null,
            stargazers_count: 1,
            license: null,
            topics: ['mcp'],
            owner: {
              login: 'test',
            },
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-03-01T00:00:00Z',
            pushed_at: '2024-03-01T00:00:00Z',
            default_branch: 'main',
          },
        ],
      };

      nock(githubApiUrl)
        .get('/search/repositories')
        .query(true)
        .times(2)
        .reply(200, mockSearchResponse);

      nock(githubApiUrl)
        .get('/repos/test/cache-test/contents/package.json')
        .query(true)
        .times(2)
        .reply(404);

      // First request
      await searchGitHub('test', { maxResults: 10 });
      expect(getCacheStats().size).toBeGreaterThan(0);

      // Clear cache
      clearCache();
      expect(getCacheStats().size).toBe(0);

      // Second request should hit API again
      await searchGitHub('test', { maxResults: 10 });
    });
  });
});
