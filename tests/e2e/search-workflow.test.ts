/**
 * E2E tests for complete search workflow
 *
 * Tests the complete user journey from search query to MCP selection:
 * - Complete search workflow (query → results → selection)
 * - Search with exact match
 * - Search with typo (fuzzy match)
 * - Search with no results
 * - User cancellation
 * - Offline mode (local only)
 * - Invalid input handling
 *
 * Uses mocked services and inquirer for CLI interaction testing
 *
 * @module search-workflow.test
 */

import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import inquirer from 'inquirer';
import {
  searchCommand,
  searchAndSelect,
  SearchCommandOptions,
} from '../../src/cli/search-command.js';
import { MCPSearchResult } from '../../src/types/mcp-search.js';
import * as mcpFinder from '../../src/services/mcp-finder.js';

// Mock dependencies
jest.mock('../../src/services/mcp-finder.js');
jest.mock('inquirer');
jest.mock('ora', () => {
  return {
    __esModule: true,
    default: jest.fn(() => ({
      start: jest.fn().mockReturnThis(),
      succeed: jest.fn().mockReturnThis(),
      fail: jest.fn().mockReturnThis(),
      stop: jest.fn().mockReturnThis(),
    })),
  };
});
jest.mock('chalk', () => {
  return {
    __esModule: true,
    default: {
      cyan: jest.fn((str: string) => str),
      bold: {
        cyan: jest.fn((str: string) => str),
        green: jest.fn((str: string) => str),
      },
      gray: jest.fn((str: string) => str),
      dim: jest.fn((str: string) => str),
      bgRed: { white: { bold: jest.fn((str: string) => str) } },
      bgBlue: { white: { bold: jest.fn((str: string) => str) } },
      bgGreen: { white: { bold: jest.fn((str: string) => str) } },
      bgGray: { white: { bold: jest.fn((str: string) => str) } },
      yellow: jest.fn((str: string) => str),
      red: jest.fn((str: string) => str),
      blue: { underline: jest.fn((str: string) => str) },
    },
  };
});

/**
 * Test fixture: Sample MCP search results
 */
const mockSearchResults: MCPSearchResult[] = [
  {
    name: 'filesystem-mcp',
    description: 'MCP server for filesystem operations',
    version: '1.0.0',
    source: 'npm',
    installed: false,
    similarityScore: 0,
  },
  {
    name: 'file-system-tools',
    description: 'Advanced file system tools and utilities',
    version: '1.2.0',
    source: 'github',
    installed: false,
    similarityScore: 0.15,
  },
  {
    name: 'github-mcp',
    description: 'GitHub API integration for MCP',
    version: '2.0.0',
    source: 'npm',
    installed: true,
    installPath: '/home/user/.mcps/github-mcp',
    similarityScore: 0.3,
  },
  {
    name: 'slack-mcp',
    description: 'Slack messaging integration',
    version: '1.5.0',
    source: 'local',
    installed: true,
    installPath: '/home/user/.mcps/slack-mcp',
    similarityScore: 0.4,
  },
  {
    name: 'database-mcp',
    description: 'Database connection and query operations',
    version: '2.1.0',
    source: 'npm',
    installed: false,
    similarityScore: 0.5,
  },
];

/**
 * Single MCP for exact match testing
 */
const exactMatchResult: MCPSearchResult[] = [
  {
    name: 'filesystem-mcp',
    description: 'MCP server for filesystem operations',
    version: '1.0.0',
    source: 'npm',
    installed: false,
    similarityScore: 0,
  },
];

/**
 * Results with fuzzy match (typo correction)
 */
const fuzzyMatchResults: MCPSearchResult[] = [
  {
    name: 'filesystem-mcp',
    description: 'MCP server for filesystem operations',
    version: '1.0.0',
    source: 'npm',
    installed: false,
    similarityScore: 0.12, // Close match despite typo
  },
  {
    name: 'file-system-tools',
    description: 'Advanced file system tools and utilities',
    version: '1.2.0',
    source: 'github',
    installed: false,
    similarityScore: 0.18,
  },
];

/**
 * Local-only results for offline mode testing
 */
const localOnlyResults: MCPSearchResult[] = [
  {
    name: 'slack-mcp',
    description: 'Slack messaging integration',
    version: '1.5.0',
    source: 'local',
    installed: true,
    installPath: '/home/user/.mcps/slack-mcp',
    similarityScore: 0,
  },
  {
    name: 'local-mcp-tools',
    description: 'Locally installed MCP tools',
    version: '1.0.0',
    source: 'local',
    installed: true,
    installPath: '/home/user/.mcps/local-mcp-tools',
    similarityScore: 0.2,
  },
];

describe('E2E: Complete Search Workflow', () => {
  let consoleLogSpy: jest.SpiedFunction<typeof console.log>;
  let consoleErrorSpy: jest.SpiedFunction<typeof console.error>;
  let mockFindMCPs: jest.MockedFunction<typeof mcpFinder.findMCPs>;
  let mockInquirerPrompt: jest.MockedFunction<typeof inquirer.prompt>;

  beforeEach(() => {
    // Spy on console methods
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    // Mock mcp-finder
    mockFindMCPs = mcpFinder.findMCPs as jest.MockedFunction<typeof mcpFinder.findMCPs>;
    mockFindMCPs.mockResolvedValue(mockSearchResults);

    // Mock inquirer
    mockInquirerPrompt = inquirer.prompt as jest.MockedFunction<typeof inquirer.prompt>;

    // Clear all mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  describe('Complete Search Workflow (Query → Results → Selection)', () => {
    it('should execute complete workflow with successful selection', async () => {
      // Mock user selecting the first option (index 0)
      mockInquirerPrompt.mockResolvedValueOnce({ selection: 0 });
      // Mock confirmation
      mockInquirerPrompt.mockResolvedValueOnce({ confirmed: true });

      const result = await searchAndSelect('filesystem', {
        noColor: true,
      });

      // Verify search was called with correct query
      expect(mockFindMCPs).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          maxResults: 5,
        })
      );

      // Verify user was prompted for selection
      expect(mockInquirerPrompt).toHaveBeenCalledTimes(2);

      // Verify correct MCP was selected
      expect(result.selected).not.toBeNull();
      expect(result.selected?.name).toBe('filesystem-mcp');
      expect(result.cancelled).toBe(false);
      expect(result.selectedIndex).toBe(0);
    });

    it('should display search results before prompting for selection', async () => {
      mockInquirerPrompt.mockResolvedValueOnce({ selection: 0 });
      mockInquirerPrompt.mockResolvedValueOnce({ confirmed: true });

      await searchAndSelect('filesystem', { noColor: true });

      // Verify search results were displayed
      expect(consoleLogSpy).toHaveBeenCalled();

      // Verify results display includes MCP names
      const logOutput = consoleLogSpy.mock.calls.map((call) => call[0]).join(' ');
      expect(logOutput).toContain('filesystem-mcp');
    });

    it('should show loading indicator during search', async () => {
      // Mock delayed search response
      mockFindMCPs.mockImplementation(
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve(mockSearchResults), 100);
          })
      );

      // Search without selection to test loading indicator
      const searchPromise = searchCommand('filesystem', { noColor: true });

      // Give time for spinner to start
      await new Promise((resolve) => setTimeout(resolve, 50));

      await searchPromise;

      expect(mockFindMCPs).toHaveBeenCalled();
    });

    it('should handle multi-step selection with confirmation', async () => {
      mockFindMCPs.mockResolvedValue(mockSearchResults);
      // User selects option 2
      mockInquirerPrompt.mockResolvedValueOnce({ selection: 1 });
      // User confirms
      mockInquirerPrompt.mockResolvedValueOnce({ confirmed: true });

      const result = await searchAndSelect('filesystem', { noColor: true });

      expect(result.selected?.name).toBe('file-system-tools');
      expect(result.selectedIndex).toBe(1);
      expect(mockInquirerPrompt).toHaveBeenCalledTimes(2);
    });

    it('should allow user to change selection after rejecting confirmation', async () => {
      mockFindMCPs.mockResolvedValue(mockSearchResults);
      // First selection
      mockInquirerPrompt.mockResolvedValueOnce({ selection: 0 });
      // Reject confirmation
      mockInquirerPrompt.mockResolvedValueOnce({ confirmed: false });
      // Second selection
      mockInquirerPrompt.mockResolvedValueOnce({ selection: 1 });
      // Accept confirmation
      mockInquirerPrompt.mockResolvedValueOnce({ confirmed: true });

      const result = await searchAndSelect('filesystem', {
        noColor: true,
        requireConfirmation: true,
      });

      // Should have final selection (second choice)
      expect(result.selected?.name).toBe('file-system-tools');
      expect(mockInquirerPrompt).toHaveBeenCalledTimes(4);
    });
  });

  describe('Search with Exact Match', () => {
    it('should find exact match immediately with score 0', async () => {
      mockFindMCPs.mockResolvedValue(exactMatchResult);

      const results = await searchCommand('filesystem-mcp', { noColor: true });

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('filesystem-mcp');
      expect(results[0].similarityScore).toBe(0);
    });

    it('should prioritize exact match in results', async () => {
      mockFindMCPs.mockResolvedValue(exactMatchResult);
      // Mock user selection
      mockInquirerPrompt.mockResolvedValueOnce({ selection: 0 });
      // Mock confirmation
      mockInquirerPrompt.mockResolvedValueOnce({ confirmed: true });

      const result = await searchAndSelect('filesystem-mcp', { noColor: true });

      expect(result.selected?.name).toBe('filesystem-mcp');
      expect(result.selected?.similarityScore).toBe(0);
    });

    it('should handle exact match case-insensitively', async () => {
      mockFindMCPs.mockResolvedValue(exactMatchResult);

      const results = await searchCommand('FILESYSTEM-MCP', { noColor: true });

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('filesystem-mcp');
    });
  });

  describe('Search with Typo (Fuzzy Match)', () => {
    it('should find matches despite typos in query', async () => {
      mockFindMCPs.mockResolvedValue(fuzzyMatchResults);

      // Query with typo: 'filesysem' instead of 'filesystem'
      const results = await searchCommand('filesysem', { noColor: true });

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].name).toContain('filesystem');
    });

    it('should show similarity scores when enabled', async () => {
      mockFindMCPs.mockResolvedValue(fuzzyMatchResults);

      const results = await searchCommand('filesysem', {
        noColor: true,
        showScores: true,
      });

      expect(results[0].similarityScore).toBeDefined();
      expect(results[0].similarityScore).toBeGreaterThan(0);
    });

    it('should rank fuzzy matches by similarity', async () => {
      mockFindMCPs.mockResolvedValue(fuzzyMatchResults);

      const results = await searchCommand('filesysem', { noColor: true });

      // Results should be sorted by score (lower is better)
      for (let i = 1; i < results.length; i++) {
        expect(results[i].similarityScore).toBeGreaterThanOrEqual(
          results[i - 1].similarityScore!
        );
      }
    });

    it('should allow selection of fuzzy matched results', async () => {
      mockFindMCPs.mockResolvedValue(fuzzyMatchResults);
      // Mock user selection
      mockInquirerPrompt.mockResolvedValueOnce({ selection: 0 });
      // Mock confirmation
      mockInquirerPrompt.mockResolvedValueOnce({ confirmed: true });

      const result = await searchAndSelect('filesysem', { noColor: true });

      expect(result.selected).not.toBeNull();
      expect(result.selected?.name).toContain('filesystem');
    });
  });

  describe('Search with No Results', () => {
    it('should handle empty results gracefully', async () => {
      mockFindMCPs.mockResolvedValue([]);

      const results = await searchCommand('xyznotfound123', { noColor: true });

      expect(results).toEqual([]);
      expect(consoleLogSpy).toHaveBeenCalled();
    });

    it('should display helpful message when no results found', async () => {
      mockFindMCPs.mockResolvedValue([]);

      await searchCommand('xyznotfound123', { noColor: true });

      const logOutput = consoleLogSpy.mock.calls.map((call) => call[0]).join('\n');
      expect(logOutput.toLowerCase()).toMatch(/no.*results?|not.*found|0.*results?/i);
    });

    it('should automatically cancel selection when no results', async () => {
      mockFindMCPs.mockResolvedValue([]);

      const result = await searchAndSelect('xyznotfound123', { noColor: true });

      expect(result.selected).toBeNull();
      expect(result.cancelled).toBe(true);
      expect(result.selectedIndex).toBe(-1);
      // Should not prompt user when no results
      expect(mockInquirerPrompt).not.toHaveBeenCalled();
    });

    it('should suggest trying different query when no results', async () => {
      mockFindMCPs.mockResolvedValue([]);

      await searchCommand('xyznotfound123', { noColor: true });

      const logOutput = consoleLogSpy.mock.calls.map((call) => call[0]).join('\n');
      // Should include helpful suggestions
      expect(logOutput).toBeTruthy();
    });
  });

  describe('User Cancellation', () => {
    it('should handle user cancelling selection', async () => {
      mockFindMCPs.mockResolvedValue(mockSearchResults);
      // User selects cancel option
      mockInquirerPrompt.mockResolvedValueOnce({ selection: -1 });

      const result = await searchAndSelect('filesystem', {
        noColor: true,
        allowCancel: true,
      });

      expect(result.cancelled).toBe(true);
      expect(result.selected).toBeNull();
      expect(result.selectedIndex).toBe(-1);
    });

    it('should display cancellation message', async () => {
      mockFindMCPs.mockResolvedValue(mockSearchResults);
      mockInquirerPrompt.mockResolvedValueOnce({ selection: -1 });

      await searchAndSelect('filesystem', {
        noColor: true,
        allowCancel: true,
      });

      // Check that cancellation message appeared in logs or no error was thrown
      expect(consoleLogSpy).toHaveBeenCalled();
    });

    it('should not throw error on cancellation', async () => {
      mockFindMCPs.mockResolvedValue(mockSearchResults);
      mockInquirerPrompt.mockResolvedValueOnce({ selection: -1 });

      await expect(
        searchAndSelect('filesystem', {
          noColor: true,
          allowCancel: true,
        })
      ).resolves.toBeDefined();
    });

    it('should handle Ctrl+C interruption', async () => {
      mockFindMCPs.mockResolvedValue(mockSearchResults);
      // Simulate user pressing Ctrl+C
      mockInquirerPrompt.mockRejectedValueOnce(
        new Error('User force closed the prompt')
      );

      const result = await searchAndSelect('filesystem', { noColor: true });

      expect(result.cancelled).toBe(true);
      expect(result.selected).toBeNull();
    });
  });

  describe('Offline Mode (Local Only)', () => {
    it('should search only local sources when offline', async () => {
      mockFindMCPs.mockResolvedValue(localOnlyResults);

      const results = await searchCommand('slack', {
        includeNpm: false,
        includeGitHub: false,
        includeLocal: true,
        noColor: true,
      });

      expect(mockFindMCPs).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          includeNpm: false,
          includeGitHub: false,
          includeLocal: true,
        })
      );

      expect(results).toEqual(localOnlyResults);
    });

    it('should only show installed MCPs in offline mode', async () => {
      mockFindMCPs.mockResolvedValue(localOnlyResults);

      const results = await searchCommand('mcp', {
        includeNpm: false,
        includeGitHub: false,
        includeLocal: true,
        noColor: true,
      });

      expect(results.every((mcp) => mcp.installed)).toBe(true);
      expect(results.every((mcp) => mcp.source === 'local')).toBe(true);
    });

    it('should work without network in local-only mode', async () => {
      mockFindMCPs.mockResolvedValue(localOnlyResults);

      const results = await searchCommand('slack', {
        includeNpm: false,
        includeGitHub: false,
        includeLocal: true,
        noColor: true,
      });

      expect(results.length).toBeGreaterThan(0);
      expect(mockFindMCPs).toHaveBeenCalledTimes(1);
    });

    it('should allow selection of local MCPs in offline mode', async () => {
      mockFindMCPs.mockResolvedValue(localOnlyResults);
      // Mock user selection
      mockInquirerPrompt.mockResolvedValueOnce({ selection: 0 });
      // Mock confirmation
      mockInquirerPrompt.mockResolvedValueOnce({ confirmed: true });

      const result = await searchAndSelect('slack', {
        includeNpm: false,
        includeGitHub: false,
        includeLocal: true,
        noColor: true,
        requireConfirmation: true,
      });

      expect(result.selected).not.toBeNull();
      expect(result.selected?.installed).toBe(true);
      expect(result.selected?.source).toBe('local');
    });

    it('should show install paths for local MCPs', async () => {
      mockFindMCPs.mockResolvedValue(localOnlyResults);

      await searchCommand('slack', {
        includeNpm: false,
        includeGitHub: false,
        includeLocal: true,
        noColor: true,
      });

      // Verify results with local source were displayed
      const logOutput = consoleLogSpy.mock.calls.map((call) => call[0]).join('\n');
      expect(logOutput).toContain('local');
    });
  });

  describe('Invalid Input Handling', () => {
    it('should reject empty query', async () => {
      await expect(searchCommand('', { noColor: true })).rejects.toThrow();
      expect(mockFindMCPs).not.toHaveBeenCalled();
    });

    it('should reject whitespace-only query', async () => {
      await expect(searchCommand('   ', { noColor: true })).rejects.toThrow();
      expect(mockFindMCPs).not.toHaveBeenCalled();
    });

    it('should reject excessively long query', async () => {
      const longQuery = 'a'.repeat(200);
      await expect(searchCommand(longQuery, { noColor: true })).rejects.toThrow();
      expect(mockFindMCPs).not.toHaveBeenCalled();
    });

    it('should reject query with suspicious patterns', async () => {
      // The validation should reject the query before calling findMCPs
      await expect(searchCommand('filesystem<script>', { noColor: true })).rejects.toThrow();

      // Should not call findMCPs with dangerous query
      expect(mockFindMCPs).not.toHaveBeenCalled();
    });

    it('should display clear error message for invalid query', async () => {
      await expect(searchCommand('', { noColor: true })).rejects.toThrow();

      expect(consoleErrorSpy).toHaveBeenCalled();
      const errorOutput = consoleErrorSpy.mock.calls.map((call) => call[0]).join('\n');
      expect(errorOutput).toBeTruthy();
    });

    it('should handle search service errors gracefully', async () => {
      mockFindMCPs.mockRejectedValue(new Error('Network error'));

      await expect(searchCommand('filesystem', { noColor: true })).rejects.toThrow(
        'Network error'
      );

      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    it('should recover from validation errors without crashing', async () => {
      const invalidQueries = ['', '   ', 'a'.repeat(200)];

      for (const query of invalidQueries) {
        await expect(searchCommand(query, { noColor: true })).rejects.toThrow();
      }

      // Process should still be operational
      mockFindMCPs.mockResolvedValue(mockSearchResults);
      await expect(
        searchCommand('valid-query', { noColor: true })
      ).resolves.toBeDefined();
    });
  });

  describe('Edge Cases and Integration', () => {
    it('should handle maxResults configuration', async () => {
      const manyResults = Array.from({ length: 20 }, (_, i) => ({
        name: `mcp-${i}`,
        description: `Test MCP ${i}`,
        version: '1.0.0',
        source: 'npm' as const,
        installed: false,
        similarityScore: i * 0.01,
      }));

      mockFindMCPs.mockResolvedValue(manyResults.slice(0, 3));

      const results = await searchCommand('mcp', {
        maxResults: 3,
        noColor: true,
      });

      expect(mockFindMCPs).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ maxResults: 3 })
      );
    });

    it('should preserve MCP metadata through workflow', async () => {
      const mcpWithMetadata: MCPSearchResult[] = [
        {
          name: 'test-mcp',
          description: 'Test MCP',
          version: '1.0.0',
          source: 'npm',
          installed: true,
          installPath: '/test/path',
          similarityScore: 0,
          metadata: {
            author: 'Test Author',
            license: 'MIT',
            homepage: 'https://example.com',
            downloads: 1000,
            stars: 50,
          },
        },
      ];

      mockFindMCPs.mockResolvedValue(mcpWithMetadata);
      // Mock user selection
      mockInquirerPrompt.mockResolvedValueOnce({ selection: 0 });
      // Mock confirmation
      mockInquirerPrompt.mockResolvedValueOnce({ confirmed: true });

      const result = await searchAndSelect('test', { noColor: true, requireConfirmation: true });

      expect(result.selected?.installPath).toBe('/test/path');
      expect(result.selected?.name).toBe('test-mcp');
    });

    it('should handle mixed installed and not-installed results', async () => {
      const mixedResults = [
        { ...mockSearchResults[0], installed: true, installPath: '/path1' },
        { ...mockSearchResults[1], installed: false },
        { ...mockSearchResults[2], installed: true, installPath: '/path2' },
      ];

      mockFindMCPs.mockResolvedValue(mixedResults);

      const results = await searchCommand('filesystem', { noColor: true });

      const installedCount = results.filter((r) => r.installed).length;
      expect(installedCount).toBeGreaterThan(0);
      expect(installedCount).toBeLessThan(results.length);
    });

    it('should support verbose mode for debugging', async () => {
      mockFindMCPs.mockResolvedValue(mockSearchResults);

      await searchCommand('filesystem', {
        verbose: true,
        noColor: true,
      });

      expect(mockFindMCPs).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ verbose: true })
      );
    });

    it('should handle search with all source types', async () => {
      const multiSourceResults = [
        { ...mockSearchResults[0], source: 'npm' as const },
        { ...mockSearchResults[1], source: 'github' as const },
        { ...mockSearchResults[3], source: 'local' as const },
      ];

      mockFindMCPs.mockResolvedValue(multiSourceResults);

      const results = await searchCommand('mcp', {
        includeNpm: true,
        includeGitHub: true,
        includeLocal: true,
        noColor: true,
      });

      const sources = new Set(results.map((r) => r.source));
      expect(sources.size).toBeGreaterThan(1);
    });

    it('should work end-to-end without color output', async () => {
      mockFindMCPs.mockResolvedValue(mockSearchResults);
      mockInquirerPrompt.mockResolvedValueOnce({ selection: 0 });
      mockInquirerPrompt.mockResolvedValueOnce({ confirmed: true });

      const result = await searchAndSelect('filesystem', { noColor: true });

      expect(result.selected).toBeDefined();
      // Verify no ANSI color codes in console output
      const allLogs = consoleLogSpy.mock.calls.map((call) => call[0]).join('');
      expect(allLogs).not.toMatch(/\u001b\[\d+m/); // No ANSI codes
    });
  });

  describe('Performance and Timeout', () => {
    it('should handle slow search responses', async () => {
      mockFindMCPs.mockImplementation(
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve(mockSearchResults), 200);
          })
      );

      const startTime = Date.now();
      await searchCommand('filesystem', { noColor: true });
      const duration = Date.now() - startTime;

      expect(duration).toBeGreaterThanOrEqual(200);
      expect(mockFindMCPs).toHaveBeenCalled();
    }, 10000);

    it('should not block on search operations', async () => {
      let searchStarted = false;
      let searchCompleted = false;

      mockFindMCPs.mockImplementation(async () => {
        searchStarted = true;
        await new Promise((resolve) => setTimeout(resolve, 100));
        searchCompleted = true;
        return mockSearchResults;
      });

      const searchPromise = searchCommand('filesystem', { noColor: true });

      // Wait a bit for search to start
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(searchStarted).toBe(true);
      expect(searchCompleted).toBe(false);

      await searchPromise;
      expect(searchCompleted).toBe(true);
    });
  });
});
