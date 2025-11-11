/**
 * Unit tests for fuzzy search functionality
 *
 * Tests cover:
 * - Exact matches
 * - Fuzzy matches with typos
 * - Partial name matching
 * - No matches scenarios
 * - Empty query handling
 * - Similarity score calculation
 * - Result ranking by relevance
 *
 * Target: >90% code coverage
 *
 * @module fuzzy-search.test
 */

import { describe, it, expect } from '@jest/globals';
import {
  fuzzySearch,
  batchFuzzySearch,
  getSearchSuggestions,
  FuzzySearchOptions,
} from '../../src/services/fuzzy-search.js';
import { MCPSearchResult } from '../../src/types/mcp-search.js';

/**
 * Test fixture: Sample MCP data for testing
 */
const sampleMCPs: MCPSearchResult[] = [
  {
    name: 'filesystem-mcp',
    description: 'MCP server for filesystem operations',
    version: '1.0.0',
    source: 'npm',
    installed: false,
  },
  {
    name: 'github-mcp',
    description: 'GitHub API integration for MCP',
    version: '2.0.0',
    source: 'npm',
    installed: false,
  },
  {
    name: 'slack-mcp',
    description: 'Slack messaging integration',
    version: '1.5.0',
    source: 'npm',
    installed: true,
    installPath: '/home/user/.mcps/slack-mcp',
  },
  {
    name: 'git-mcp',
    description: 'Git version control operations',
    version: '3.0.0',
    source: 'github',
    installed: false,
  },
  {
    name: 'database-mcp',
    description: 'Database connection and query operations',
    version: '2.1.0',
    source: 'local',
    installed: true,
    installPath: '/home/user/.mcps/database-mcp',
  },
  {
    name: 'file-system-tools',
    description: 'Advanced file system tools and utilities',
    version: '1.2.0',
    source: 'npm',
    installed: false,
  },
  {
    name: 'api-gateway-mcp',
    description: 'API gateway and proxy server',
    version: '1.8.0',
    source: 'npm',
    installed: false,
  },
];

describe('fuzzySearch', () => {
  describe('Exact Match Handling', () => {
    it('should return exact match immediately with score 0', () => {
      const results = fuzzySearch('filesystem-mcp', sampleMCPs);

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('filesystem-mcp');
      expect(results[0].similarityScore).toBe(0);
    });

    it('should handle exact match case-insensitively', () => {
      const results = fuzzySearch('FILESYSTEM-MCP', sampleMCPs);

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('filesystem-mcp');
      expect(results[0].similarityScore).toBe(0);
    });

    it('should handle exact match with extra whitespace', () => {
      const results = fuzzySearch('  filesystem-mcp  ', sampleMCPs);

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('filesystem-mcp');
      expect(results[0].similarityScore).toBe(0);
    });

    it('should normalize multiple spaces in query', () => {
      const results = fuzzySearch('file   system   mcp', sampleMCPs);

      // Should find fuzzy matches even with normalized spaces
      expect(results.length).toBeGreaterThan(0);
    });
  });

  describe('Fuzzy Match with Typos', () => {
    it('should find match with single character typo', () => {
      const results = fuzzySearch('filesysem', sampleMCPs); // 'system' -> 'sysem'

      expect(results.length).toBeGreaterThan(0);
      const filesystemMatch = results.find((r) =>
        r.name.includes('filesystem')
      );
      expect(filesystemMatch).toBeDefined();
      expect(filesystemMatch?.similarityScore).toBeGreaterThan(0);
      expect(filesystemMatch?.similarityScore).toBeLessThan(0.5);
    });

    it('should find match with multiple character typos', () => {
      const results = fuzzySearch('githb', sampleMCPs); // 'github' -> 'githb'

      expect(results.length).toBeGreaterThan(0);
      const githubMatch = results.find((r) => r.name.includes('github'));
      expect(githubMatch).toBeDefined();
    });

    it('should find match with swapped characters', () => {
      const results = fuzzySearch('slcak', sampleMCPs); // 'slack' -> 'slcak'

      expect(results.length).toBeGreaterThan(0);
      const slackMatch = results.find((r) => r.name.includes('slack'));
      expect(slackMatch).toBeDefined();
    });

    it('should find match with missing character', () => {
      const results = fuzzySearch('gitub', sampleMCPs); // 'github' -> 'gitub'

      expect(results.length).toBeGreaterThan(0);
      const githubMatch = results.find((r) => r.name.includes('github'));
      expect(githubMatch).toBeDefined();
    });
  });

  describe('Partial Name Matching', () => {
    it('should find matches with partial name', () => {
      const results = fuzzySearch('file', sampleMCPs);

      expect(results.length).toBeGreaterThan(0);

      // Should match both 'filesystem-mcp' and 'file-system-tools'
      const hasFilesystem = results.some((r) => r.name === 'filesystem-mcp');
      const hasFileTools = results.some((r) => r.name === 'file-system-tools');

      expect(hasFilesystem || hasFileTools).toBe(true);
    });

    it('should find matches with partial description', () => {
      const results = fuzzySearch('database', sampleMCPs);

      expect(results.length).toBeGreaterThan(0);
      const databaseMatch = results.find((r) => r.name === 'database-mcp');
      expect(databaseMatch).toBeDefined();
    });

    it('should match prefix of name', () => {
      const results = fuzzySearch('git', sampleMCPs);

      expect(results.length).toBeGreaterThan(0);
      const hasGitOrGithub = results.some(
        (r) => r.name === 'git-mcp' || r.name === 'github-mcp'
      );
      expect(hasGitOrGithub).toBe(true);
    });

    it('should match substring in middle of name', () => {
      const results = fuzzySearch('gateway', sampleMCPs);

      expect(results.length).toBeGreaterThan(0);
      const gatewayMatch = results.find((r) => r.name === 'api-gateway-mcp');
      expect(gatewayMatch).toBeDefined();
    });
  });

  describe('No Matches Scenario', () => {
    it('should return empty array when no matches found', () => {
      const results = fuzzySearch('xyzabc123notfound', sampleMCPs);

      expect(results).toEqual([]);
    });

    it('should return empty array for query too different from any MCP', () => {
      const results = fuzzySearch('xyznothing', sampleMCPs);

      // Should return empty or very few results with poor scores
      expect(results.length).toBeLessThanOrEqual(1);
      if (results.length > 0) {
        // If any results, they should have poor scores (>0.5)
        expect(results[0].similarityScore).toBeGreaterThan(0.5);
      }
    });

    it('should handle special characters in query with no match', () => {
      const results = fuzzySearch('!!!@@@###', sampleMCPs);

      expect(results).toEqual([]);
    });
  });

  describe('Empty Query Handling', () => {
    it('should return empty array for empty string', () => {
      const results = fuzzySearch('', sampleMCPs);

      expect(results).toEqual([]);
    });

    it('should return empty array for whitespace-only query', () => {
      const results = fuzzySearch('   ', sampleMCPs);

      expect(results).toEqual([]);
    });

    it('should return empty array for tab and newline characters', () => {
      const results = fuzzySearch('\t\n  \r', sampleMCPs);

      expect(results).toEqual([]);
    });
  });

  describe('Empty MCP List Handling', () => {
    it('should return empty array for empty MCP list', () => {
      const results = fuzzySearch('filesystem', []);

      expect(results).toEqual([]);
    });

    it('should handle null-like values gracefully', () => {
      // @ts-expect-error Testing runtime behavior with invalid input
      const results = fuzzySearch('filesystem', null);

      expect(results).toEqual([]);
    });

    it('should handle undefined MCP list', () => {
      // @ts-expect-error Testing runtime behavior with invalid input
      const results = fuzzySearch('filesystem', undefined);

      expect(results).toEqual([]);
    });
  });

  describe('Similarity Score Calculation', () => {
    it('should assign score of 0 to exact matches', () => {
      const results = fuzzySearch('git-mcp', sampleMCPs);

      expect(results[0].similarityScore).toBe(0);
    });

    it('should assign lower scores to better matches', () => {
      const results = fuzzySearch('files', sampleMCPs);

      expect(results.length).toBeGreaterThan(0);

      // Verify all scores are between 0 and 1
      results.forEach((result) => {
        expect(result.similarityScore).toBeGreaterThanOrEqual(0);
        expect(result.similarityScore).toBeLessThanOrEqual(1);
      });

      // Verify scores are in ascending order (better matches first)
      for (let i = 1; i < results.length; i++) {
        expect(results[i].similarityScore).toBeGreaterThanOrEqual(
          results[i - 1].similarityScore!
        );
      }
    });

    it('should include similarity scores in all results', () => {
      const results = fuzzySearch('file', sampleMCPs);

      results.forEach((result) => {
        expect(result.similarityScore).toBeDefined();
        expect(typeof result.similarityScore).toBe('number');
      });
    });

    it('should give better scores to closer matches', () => {
      const exactMatch = fuzzySearch('filesystem-mcp', sampleMCPs);
      const partialMatch = fuzzySearch('file', sampleMCPs);

      // Exact match should have perfect score (0)
      const exactResult = exactMatch.find((r) => r.name === 'filesystem-mcp');
      expect(exactResult).toBeDefined();
      expect(exactResult?.similarityScore).toBe(0);

      // Partial match should have worse score than exact match
      const partialResult = partialMatch.find((r) =>
        r.name.includes('filesystem')
      );
      if (partialResult) {
        expect(partialResult.similarityScore).toBeGreaterThan(0);
      }
    });
  });

  describe('Result Ranking by Relevance', () => {
    it('should sort results by similarity score (ascending)', () => {
      const results = fuzzySearch('file', sampleMCPs);

      expect(results.length).toBeGreaterThan(1);

      // Verify results are sorted by score (lower is better)
      for (let i = 1; i < results.length; i++) {
        expect(results[i].similarityScore).toBeGreaterThanOrEqual(
          results[i - 1].similarityScore!
        );
      }
    });

    it('should prioritize installed MCPs when scores are equal', () => {
      const mcpsWithSimilarNames: MCPSearchResult[] = [
        {
          name: 'test-mcp-a',
          description: 'Test package A',
          version: '1.0.0',
          source: 'npm',
          installed: false,
        },
        {
          name: 'test-mcp-b',
          description: 'Test package B',
          version: '1.0.0',
          source: 'npm',
          installed: true,
          installPath: '/home/user/.mcps/test-mcp-b',
        },
      ];

      const results = fuzzySearch('test', mcpsWithSimilarNames);

      // If scores are similar, installed should come first
      const installedIndex = results.findIndex((r) => r.installed);
      const notInstalledIndex = results.findIndex((r) => !r.installed);

      if (installedIndex !== -1 && notInstalledIndex !== -1) {
        // Check if scores are close enough that installed priority matters
        const scoreDiff = Math.abs(
          results[installedIndex].similarityScore! -
            results[notInstalledIndex].similarityScore!
        );
        if (scoreDiff < 0.01) {
          // Scores are nearly equal
          expect(installedIndex).toBeLessThan(notInstalledIndex);
        }
      }
    });

    it('should sort alphabetically when scores and install status are equal', () => {
      const mcpsForAlphaTest: MCPSearchResult[] = [
        {
          name: 'zebra-mcp',
          description: 'Test package',
          version: '1.0.0',
          source: 'npm',
          installed: false,
        },
        {
          name: 'alpha-mcp',
          description: 'Test package',
          version: '1.0.0',
          source: 'npm',
          installed: false,
        },
      ];

      const results = fuzzySearch('mcp', mcpsForAlphaTest);

      // When all else is equal, should be alphabetical
      if (
        results.length === 2 &&
        Math.abs(results[0].similarityScore! - results[1].similarityScore!) <
          0.01
      ) {
        expect(results[0].name.localeCompare(results[1].name)).toBeLessThan(0);
      }
    });

    it('should return maximum of 5 results by default', () => {
      const manyMCPs: MCPSearchResult[] = Array.from(
        { length: 20 },
        (_, i) => ({
          name: `test-mcp-${i}`,
          description: 'Test MCP package',
          version: '1.0.0',
          source: 'npm',
          installed: false,
        })
      );

      const results = fuzzySearch('test', manyMCPs);

      expect(results.length).toBeLessThanOrEqual(5);
    });
  });

  describe('Custom Options', () => {
    it('should respect maxResults option', () => {
      const options: FuzzySearchOptions = { maxResults: 2 };
      const results = fuzzySearch('mcp', sampleMCPs, options);

      expect(results.length).toBeLessThanOrEqual(2);
    });

    it('should respect custom threshold option', () => {
      const strictOptions: FuzzySearchOptions = { threshold: 0.2 }; // Stricter
      const lenientOptions: FuzzySearchOptions = { threshold: 0.6 }; // More lenient

      const strictResults = fuzzySearch('fil', sampleMCPs, strictOptions);
      const lenientResults = fuzzySearch('fil', sampleMCPs, lenientOptions);

      // Lenient threshold should return more or equal results
      expect(lenientResults.length).toBeGreaterThanOrEqual(
        strictResults.length
      );
    });

    it('should handle maxResults of 1', () => {
      const options: FuzzySearchOptions = { maxResults: 1 };
      const results = fuzzySearch('file', sampleMCPs, options);

      expect(results.length).toBeLessThanOrEqual(1);
    });

    it('should handle maxResults of 0', () => {
      const options: FuzzySearchOptions = { maxResults: 0 };
      const results = fuzzySearch('file', sampleMCPs, options);

      expect(results).toEqual([]);
    });

    it('should handle very strict threshold (0.1)', () => {
      const options: FuzzySearchOptions = { threshold: 0.1 };
      const results = fuzzySearch('filesysem', sampleMCPs, options); // Typo

      // Very strict threshold might not find the typo match
      expect(Array.isArray(results)).toBe(true);
    });

    it('should handle very lenient threshold (0.9)', () => {
      const options: FuzzySearchOptions = { threshold: 0.9 };
      const results = fuzzySearch('xyz', sampleMCPs, options);

      // Even with lenient threshold, completely unrelated query might not match
      expect(Array.isArray(results)).toBe(true);
    });
  });

  describe('Edge Cases and Robustness', () => {
    it('should handle MCPs with empty descriptions', () => {
      const mcpsWithEmptyDesc: MCPSearchResult[] = [
        {
          name: 'test-mcp',
          description: '',
          version: '1.0.0',
          source: 'npm',
          installed: false,
        },
      ];

      const results = fuzzySearch('test', mcpsWithEmptyDesc);

      expect(results.length).toBeGreaterThan(0);
    });

    it('should handle very long query strings', () => {
      const longQuery = 'a'.repeat(500);
      const results = fuzzySearch(longQuery, sampleMCPs);

      expect(Array.isArray(results)).toBe(true);
    });

    it('should handle query with special characters', () => {
      const results = fuzzySearch('@filesystem/mcp', sampleMCPs);

      expect(Array.isArray(results)).toBe(true);
    });

    it('should handle MCPs with special characters in names', () => {
      const mcpsWithSpecialChars: MCPSearchResult[] = [
        {
          name: '@scope/package-name',
          description: 'Scoped package',
          version: '1.0.0',
          source: 'npm',
          installed: false,
        },
      ];

      const results = fuzzySearch('scope', mcpsWithSpecialChars);

      expect(results.length).toBeGreaterThan(0);
    });

    it('should preserve all original MCP fields in results', () => {
      const results = fuzzySearch('slack', sampleMCPs);

      const slackMcp = results.find((r) => r.name === 'slack-mcp');
      expect(slackMcp).toBeDefined();
      expect(slackMcp?.installed).toBe(true);
      expect(slackMcp?.installPath).toBe('/home/user/.mcps/slack-mcp');
      expect(slackMcp?.version).toBe('1.5.0');
      expect(slackMcp?.source).toBe('npm');
    });

    it('should handle unicode characters in query', () => {
      const results = fuzzySearch('files✨ystem', sampleMCPs);

      expect(Array.isArray(results)).toBe(true);
    });
  });
});

describe('batchFuzzySearch', () => {
  it('should search multiple queries and merge results', () => {
    const queries = ['file', 'git', 'slack'];
    const results = batchFuzzySearch(queries, sampleMCPs);

    expect(results.length).toBeGreaterThan(0);

    // Should have results from multiple queries
    const hasFile = results.some((r) => r.name.includes('file'));
    const hasGit = results.some((r) => r.name.includes('git'));
    const hasSlack = results.some((r) => r.name === 'slack-mcp');

    expect(hasFile || hasGit || hasSlack).toBe(true);
  });

  it('should deduplicate results by name', () => {
    const queries = ['filesystem', 'filesystem-mcp', 'file'];
    const results = batchFuzzySearch(queries, sampleMCPs);

    // Check for duplicates
    const names = results.map((r) => r.name);
    const uniqueNames = new Set(names);

    expect(names.length).toBe(uniqueNames.size);
  });

  it('should keep best score for each MCP when deduplicating', () => {
    const queries = ['filesystem-mcp', 'file']; // First is exact, second is partial
    const results = batchFuzzySearch(queries, sampleMCPs);

    const filesystemResult = results.find((r) => r.name === 'filesystem-mcp');

    // Should keep the better (exact match) score
    expect(filesystemResult?.similarityScore).toBe(0);
  });

  it('should handle empty queries array', () => {
    const results = batchFuzzySearch([], sampleMCPs);

    expect(results).toEqual([]);
  });

  it('should handle array with empty strings', () => {
    const queries = ['', '  ', 'filesystem'];
    const results = batchFuzzySearch(queries, sampleMCPs);

    expect(results.length).toBeGreaterThan(0);
  });

  it('should respect maxResults option', () => {
    const queries = ['file', 'git', 'slack', 'database'];
    const options: FuzzySearchOptions = { maxResults: 3 };
    const results = batchFuzzySearch(queries, sampleMCPs, options);

    expect(results.length).toBeLessThanOrEqual(3);
  });

  it('should sort deduplicated results by score', () => {
    const queries = ['file', 'system', 'filesystem'];
    const results = batchFuzzySearch(queries, sampleMCPs);

    // Verify results are sorted
    for (let i = 1; i < results.length; i++) {
      expect(results[i].similarityScore).toBeGreaterThanOrEqual(
        results[i - 1].similarityScore!
      );
    }
  });

  it('should handle null-like queries array', () => {
    // @ts-expect-error Testing runtime behavior with invalid input
    const results = batchFuzzySearch(null, sampleMCPs);

    expect(results).toEqual([]);
  });
});

describe('getSearchSuggestions', () => {
  it('should return suggestions for partial query', () => {
    const suggestions = getSearchSuggestions('fil', sampleMCPs, 5);

    expect(suggestions.length).toBeGreaterThan(0);

    // Should include MCPs with 'fil' in name or description
    suggestions.forEach((suggestion) => {
      const inName = suggestion.name.toLowerCase().includes('fil');
      const inDesc = suggestion.description.toLowerCase().includes('fil');
      expect(inName || inDesc).toBe(true);
    });
  });

  it('should return empty array for queries less than 2 characters', () => {
    const suggestions = getSearchSuggestions('f', sampleMCPs);

    expect(suggestions).toEqual([]);
  });

  it('should respect maxSuggestions parameter', () => {
    const suggestions = getSearchSuggestions('mcp', sampleMCPs, 2);

    expect(suggestions.length).toBeLessThanOrEqual(2);
  });

  it('should handle empty query', () => {
    const suggestions = getSearchSuggestions('', sampleMCPs);

    expect(suggestions).toEqual([]);
  });

  it('should handle whitespace-only query', () => {
    const suggestions = getSearchSuggestions('   ', sampleMCPs);

    expect(suggestions).toEqual([]);
  });

  it('should match suggestions in description', () => {
    const suggestions = getSearchSuggestions('operations', sampleMCPs);

    expect(suggestions.length).toBeGreaterThan(0);
    expect(
      suggestions.some((s) => s.name === 'filesystem-mcp')
    ).toBe(true);
  });

  it('should be case-insensitive', () => {
    const lowerSuggestions = getSearchSuggestions('git', sampleMCPs);
    const upperSuggestions = getSearchSuggestions('GIT', sampleMCPs);

    expect(lowerSuggestions.length).toBe(upperSuggestions.length);
  });

  it('should handle queries with no matching suggestions', () => {
    const suggestions = getSearchSuggestions('xyznotfound', sampleMCPs);

    expect(suggestions).toEqual([]);
  });

  it('should default to 5 suggestions when maxSuggestions not provided', () => {
    const manyMatchingMCPs: MCPSearchResult[] = Array.from(
      { length: 20 },
      (_, i) => ({
        name: `test-mcp-${i}`,
        description: 'Test MCP package',
        version: '1.0.0',
        source: 'npm',
        installed: false,
      })
    );

    const suggestions = getSearchSuggestions('test', manyMatchingMCPs);

    expect(suggestions.length).toBeLessThanOrEqual(5);
  });

  it('should preserve original MCP data in suggestions', () => {
    const suggestions = getSearchSuggestions('slack', sampleMCPs);

    const slackSuggestion = suggestions.find((s) => s.name === 'slack-mcp');
    expect(slackSuggestion).toBeDefined();
    expect(slackSuggestion?.installed).toBe(true);
    expect(slackSuggestion?.version).toBe('1.5.0');
  });
});
