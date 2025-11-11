/**
 * npm Registry Search Service
 *
 * Implements service to query npm registry API for MCP packages,
 * parse responses into MCPSearchResult format, and handle errors gracefully.
 * Includes rate limiting respect, timeout handling, and response caching.
 *
 * @module npm-registry
 */

import { AxiosInstance } from 'axios';
import { MCPSearchResult } from '../types/mcp-search.js';
import { createHttpClient, get, HttpClientError } from '../utils/http-client.js';

/**
 * npm package search response structure
 */
interface NpmSearchResponse {
  objects: Array<{
    package: {
      name: string;
      version: string;
      description?: string;
      keywords?: string[];
      author?: {
        name?: string;
        email?: string;
        username?: string;
      };
      date?: string;
      links?: {
        npm?: string;
        homepage?: string;
        repository?: string;
        bugs?: string;
      };
      publisher?: {
        username?: string;
        email?: string;
      };
    };
    score: {
      final: number;
      detail: {
        quality: number;
        popularity: number;
        maintenance: number;
      };
    };
    searchScore?: number;
  }>;
  total: number;
  time: string;
}

/**
 * npm Registry configuration
 */
export interface NpmRegistryConfig {
  /** npm registry base URL */
  registryUrl: string;
  /** Request timeout in milliseconds */
  timeoutMs: number;
  /** Maximum number of retry attempts */
  maxRetryAttempts: number;
  /** Base delay for exponential backoff in milliseconds */
  retryBaseDelayMs: number;
  /** Cache TTL in hours */
  cacheTtlHours: number;
}

/**
 * Cache entry structure
 */
interface CacheEntry {
  data: MCPSearchResult[];
  timestamp: number;
  expiresAt: number;
}

/**
 * In-memory cache for search results
 */
class SearchCache {
  private cache = new Map<string, CacheEntry>();
  private readonly maxSize = 1000;

  /**
   * Generate cache key from search query
   */
  private getCacheKey(query: string): string {
    return `npm:${query.toLowerCase().trim()}`;
  }

  /**
   * Get cached results if not expired
   */
  get(query: string): MCPSearchResult[] | null {
    const key = this.getCacheKey(query);
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    // Check if entry has expired
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  /**
   * Store results in cache
   */
  set(query: string, data: MCPSearchResult[], ttlHours: number): void {
    const key = this.getCacheKey(query);
    const now = Date.now();
    const ttlMs = ttlHours * 60 * 60 * 1000;

    // Implement LRU eviction if cache is full
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      // Remove oldest entry
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(key, {
      data,
      timestamp: now,
      expiresAt: now + ttlMs,
    });
  }

  /**
   * Clear all cached entries
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getStats(): { size: number; maxSize: number } {
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
    };
  }
}

/**
 * npm Registry Search Service
 */
export class NpmRegistryService {
  private httpClient: AxiosInstance;
  private cache: SearchCache;
  private config: NpmRegistryConfig;

  constructor(config: NpmRegistryConfig) {
    this.config = config;
    this.httpClient = createHttpClient({
      timeoutMs: config.timeoutMs,
      maxRetryAttempts: config.maxRetryAttempts,
      retryBaseDelayMs: config.retryBaseDelayMs,
    });
    this.cache = new SearchCache();
  }

  /**
   * Search npm registry for MCP packages
   *
   * @param query - Search query string
   * @returns Array of MCPSearchResult objects
   *
   * @example
   * ```typescript
   * const service = new NpmRegistryService(config);
   * const results = await service.search('filesystem');
   * console.log(`Found ${results.length} packages`);
   * ```
   */
  async search(query: string): Promise<MCPSearchResult[]> {
    // Validate query
    if (!query || query.trim().length === 0) {
      throw new Error('Search query cannot be empty');
    }

    const trimmedQuery = query.trim();

    // Check cache first
    const cached = this.cache.get(trimmedQuery);
    if (cached) {
      return cached;
    }

    try {
      // Build search URL with MCP-specific filters
      const searchUrl = this.buildSearchUrl(trimmedQuery);

      // Make API request
      const response = await get<NpmSearchResponse>(this.httpClient, searchUrl);

      // Parse response into MCPSearchResult format
      const results = this.parseResponse(response.data);

      // Cache successful results
      this.cache.set(trimmedQuery, results, this.config.cacheTtlHours);

      return results;
    } catch (error) {
      if (error instanceof HttpClientError) {
        // Transform HTTP errors into user-friendly messages
        if (error.isRateLimit) {
          throw new Error(
            'npm registry rate limit exceeded. Please try again in a few minutes.'
          );
        }
        if (error.isTimeout) {
          throw new Error(
            'npm registry request timed out. Please check your network connection and try again.'
          );
        }
        if (error.isNetworkError) {
          throw new Error(
            'Unable to reach npm registry. Please check your network connection.'
          );
        }
        // Generic HTTP error
        throw new Error(
          `npm registry error: ${error.message}`
        );
      }
      // Unexpected error
      throw new Error(
        `Unexpected error searching npm registry: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Build npm registry search URL with MCP-specific filters
   */
  private buildSearchUrl(query: string): string {
    const baseUrl = `${this.config.registryUrl}/-/v1/search`;

    // Search for packages with "mcp" in keywords or name
    // Use encodeURIComponent to properly escape special characters
    const searchText = encodeURIComponent(`${query} keywords:mcp`);

    // Parameters:
    // - text: search query
    // - size: limit results (we'll get more than needed for filtering)
    const params = new URLSearchParams({
      text: searchText,
      size: '50', // Get more results for better filtering
    });

    return `${baseUrl}?${params.toString()}`;
  }

  /**
   * Parse npm API response into MCPSearchResult format
   */
  private parseResponse(response: NpmSearchResponse): MCPSearchResult[] {
    if (!response.objects || !Array.isArray(response.objects)) {
      return [];
    }

    return response.objects
      .map((obj) => {
        const pkg = obj.package;

        // Extract author name
        let author: string | undefined;
        if (pkg.author?.name) {
          author = pkg.author.name;
        } else if (pkg.author?.username) {
          author = pkg.author.username;
        } else if (pkg.publisher?.username) {
          author = pkg.publisher.username;
        }

        // Parse last updated date
        let lastUpdated: Date | undefined;
        if (pkg.date) {
          try {
            lastUpdated = new Date(pkg.date);
          } catch {
            // Ignore invalid dates
          }
        }

        // Estimate downloads from popularity score
        // npm API doesn't return exact download counts in search results
        const downloads = obj.score?.detail?.popularity
          ? Math.round(obj.score.detail.popularity * 10000)
          : undefined;

        const result: MCPSearchResult = {
          name: pkg.name,
          description: pkg.description || 'No description available',
          version: pkg.version,
          source: 'npm',
          installed: false, // Will be updated by local scanner later
          metadata: {
            author,
            license: undefined, // License not included in search response
            homepage: pkg.links?.homepage || pkg.links?.repository || pkg.links?.npm,
            keywords: pkg.keywords || [],
            repository: pkg.links?.repository,
            lastUpdated,
            downloads,
          },
        };

        return result;
      })
      .filter((result) => {
        // Filter out packages that don't seem to be MCPs
        // Must have "mcp" in name or keywords
        const nameHasMcp = result.name.toLowerCase().includes('mcp');
        const keywordsHaveMcp = result.metadata?.keywords?.some(
          (k) => k.toLowerCase().includes('mcp')
        );
        return nameHasMcp || keywordsHaveMcp;
      });
  }

  /**
   * Clear the search cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; maxSize: number } {
    return this.cache.getStats();
  }
}

/**
 * Create npm registry service with default configuration
 */
export function createNpmRegistryService(config?: Partial<NpmRegistryConfig>): NpmRegistryService {
  const defaultConfig: NpmRegistryConfig = {
    registryUrl: 'https://registry.npmjs.org',
    timeoutMs: 5000,
    maxRetryAttempts: 3,
    retryBaseDelayMs: 1000,
    cacheTtlHours: 24,
  };

  return new NpmRegistryService({ ...defaultConfig, ...config });
}
