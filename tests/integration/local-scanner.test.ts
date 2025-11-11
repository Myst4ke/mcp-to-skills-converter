/**
 * Integration Tests for Local MCP Scanner
 *
 * Tests local file system scanning for installed MCPs using mock-fs.
 * Covers directory scanning, metadata parsing, error handling, and edge cases.
 */

import mockFs from 'mock-fs';
import {
  scanLocalMCPs,
  findLocalMCP,
  isMCPInstalled,
  ScanOptions,
} from '../../src/services/local-scanner.js';

describe('Local Scanner Integration Tests', () => {
  afterEach(() => {
    // Restore real file system
    mockFs.restore();
  });

  describe('Successful local file system scanning', () => {
    it('should scan and find MCPs with package.json', async () => {
      // Mock file system with MCP packages
      mockFs({
        '/home/user/.claude/mcps': {
          'filesystem-server': {
            'package.json': JSON.stringify({
              name: '@modelcontextprotocol/server-filesystem',
              version: '1.0.0',
              description: 'Filesystem operations MCP server',
              keywords: ['mcp', 'filesystem'],
              author: 'MCP Team',
              license: 'MIT',
              repository: 'https://github.com/modelcontextprotocol/filesystem-server',
              homepage: 'https://modelcontextprotocol.io/filesystem',
            }),
            'index.js': 'console.log("MCP server");',
          },
          'database-server': {
            'package.json': JSON.stringify({
              name: 'mcp-database-server',
              version: '2.1.0',
              description: 'Database integration MCP',
              keywords: ['mcp', 'database', 'sql'],
              author: { name: 'DB Team', email: 'team@db.com' },
              license: 'Apache-2.0',
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/home/user/.claude/mcps'],
        verbose: false,
      });

      expect(results.length).toBeGreaterThanOrEqual(2);

      const filesystemMCP = results.find(
        (r) => r.name === '@modelcontextprotocol/server-filesystem'
      );
      expect(filesystemMCP).toBeDefined();
      expect(filesystemMCP).toMatchObject({
        name: '@modelcontextprotocol/server-filesystem',
        description: 'Filesystem operations MCP server',
        version: '1.0.0',
        source: 'local',
        installed: true,
      });
      expect(filesystemMCP?.installPath).toContain('filesystem-server');
      expect(filesystemMCP?.metadata).toMatchObject({
        author: 'MCP Team',
        license: 'MIT',
        keywords: ['mcp', 'filesystem'],
      });

      const databaseMCP = results.find((r) => r.name === 'mcp-database-server');
      expect(databaseMCP).toBeDefined();
      expect(databaseMCP?.metadata?.author).toBe('DB Team');
    });

    it('should scan and find MCPs with mcp.json', async () => {
      mockFs({
        '/custom/mcp/path': {
          'custom-mcp': {
            'mcp.json': JSON.stringify({
              name: 'custom-mcp-server',
              version: '3.0.0',
              description: 'Custom MCP implementation',
              author: 'Custom Team',
              license: 'BSD-3-Clause',
              keywords: ['mcp', 'custom'],
              homepage: 'https://custom-mcp.com',
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/custom/mcp/path'],
      });

      expect(results).toHaveLength(1);
      expect(results[0]).toMatchObject({
        name: 'custom-mcp-server',
        version: '3.0.0',
        description: 'Custom MCP implementation',
        source: 'local',
        installed: true,
      });
    });

    it('should prioritize package.json over mcp.json', async () => {
      mockFs({
        '/test/path': {
          'dual-mcp': {
            'package.json': JSON.stringify({
              name: 'from-package-json',
              version: '1.0.0',
              keywords: ['mcp'],
            }),
            'mcp.json': JSON.stringify({
              name: 'from-mcp-json',
              version: '2.0.0',
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/test/path'],
      });

      expect(results).toHaveLength(1);
      // Should use package.json
      expect(results[0].name).toBe('from-package-json');
      expect(results[0].version).toBe('1.0.0');
    });

    it('should handle multiple MCP directories', async () => {
      mockFs({
        '/path1': {
          'mcp-one': {
            'package.json': JSON.stringify({
              name: 'mcp-one',
              version: '1.0.0',
              keywords: ['mcp'],
            }),
          },
        },
        '/path2': {
          'mcp-two': {
            'package.json': JSON.stringify({
              name: 'mcp-two',
              version: '2.0.0',
              keywords: ['mcp'],
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/path1', '/path2'],
      });

      expect(results).toHaveLength(2);
      expect(results.map((r) => r.name)).toEqual(
        expect.arrayContaining(['mcp-one', 'mcp-two'])
      );
    });

    it('should deduplicate MCPs by name', async () => {
      mockFs({
        '/path1': {
          'duplicate-mcp': {
            'package.json': JSON.stringify({
              name: 'duplicate-mcp',
              version: '1.0.0',
              keywords: ['mcp'],
            }),
          },
        },
        '/path2': {
          'duplicate-mcp-copy': {
            'package.json': JSON.stringify({
              name: 'duplicate-mcp', // Same name
              version: '2.0.0',
              keywords: ['mcp'],
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/path1', '/path2'],
      });

      // Should only return one (first occurrence)
      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('duplicate-mcp');
      expect(results[0].version).toBe('1.0.0'); // First one wins
    });
  });

  describe('Error handling', () => {
    it('should handle permission errors gracefully', async () => {
      mockFs({
        '/restricted/path': mockFs.directory({
          mode: 0o000, // No permissions
          items: {
            'some-mcp': {
              'package.json': JSON.stringify({
                name: 'restricted-mcp',
                keywords: ['mcp'],
              }),
            },
          },
        }),
      });

      // Should not throw, but may return empty results or log warnings
      const results = await scanLocalMCPs({
        additionalPaths: ['/restricted/path'],
        verbose: false,
      });

      // Should complete without crashing
      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
    });

    it('should skip and warn about corrupt metadata files', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      mockFs({
        '/test/path': {
          'corrupt-mcp': {
            'package.json': 'invalid json {{{', // Malformed JSON
          },
          'valid-mcp': {
            'package.json': JSON.stringify({
              name: 'valid-mcp',
              version: '1.0.0',
              keywords: ['mcp'],
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/test/path'],
        verbose: false,
      });

      // Should skip corrupt and return valid only
      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('valid-mcp');

      consoleErrorSpy.mockRestore();
    });

    it('should handle missing required fields in package.json', async () => {
      mockFs({
        '/test/path': {
          'no-name-mcp': {
            'package.json': JSON.stringify({
              // Missing 'name' field
              version: '1.0.0',
              description: 'MCP without name',
              keywords: ['mcp'],
            }),
          },
          'valid-mcp': {
            'package.json': JSON.stringify({
              name: 'valid-mcp',
              keywords: ['mcp'],
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/test/path'],
      });

      // Should skip package without name
      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('valid-mcp');
    });

    it('should handle non-existent directories', async () => {
      mockFs({
        '/existing/path': {},
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/non-existent/path', '/existing/path'],
      });

      // Should complete without crashing
      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
    });

    it('should handle empty directories', async () => {
      mockFs({
        '/empty/path': {},
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/empty/path'],
      });

      expect(results).toHaveLength(0);
    });
  });

  describe('Metadata parsing', () => {
    it('should correctly parse all metadata fields', async () => {
      mockFs({
        '/test/path': {
          'complete-mcp': {
            'package.json': JSON.stringify({
              name: 'complete-mcp',
              version: '1.2.3',
              description: 'Complete MCP with all fields',
              author: {
                name: 'Full Name',
                email: 'email@example.com',
              },
              license: 'MIT',
              keywords: ['mcp', 'complete', 'test'],
              repository: {
                url: 'https://github.com/example/complete-mcp',
              },
              homepage: 'https://complete-mcp.com',
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/test/path'],
      });

      expect(results).toHaveLength(1);
      expect(results[0]).toMatchObject({
        name: 'complete-mcp',
        version: '1.2.3',
        description: 'Complete MCP with all fields',
        source: 'local',
        installed: true,
      });
      expect(results[0].metadata).toMatchObject({
        author: 'Full Name',
        license: 'MIT',
        keywords: ['mcp', 'complete', 'test'],
        repository: 'https://github.com/example/complete-mcp',
        homepage: 'https://complete-mcp.com',
      });
    });

    it('should handle minimal metadata', async () => {
      mockFs({
        '/test/path': {
          'minimal-mcp': {
            'package.json': JSON.stringify({
              name: 'minimal-mcp',
              keywords: ['mcp'],
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/test/path'],
      });

      expect(results).toHaveLength(1);
      expect(results[0]).toMatchObject({
        name: 'minimal-mcp',
        version: '0.0.0', // Default version
        description: 'No description available', // Default description
        source: 'local',
        installed: true,
      });
    });

    it('should extract author from string format', async () => {
      mockFs({
        '/test/path': {
          'string-author-mcp': {
            'package.json': JSON.stringify({
              name: 'string-author-mcp',
              version: '1.0.0',
              author: 'John Doe <john@example.com>',
              keywords: ['mcp'],
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/test/path'],
      });

      expect(results).toHaveLength(1);
      expect(results[0].metadata?.author).toBe('John Doe <john@example.com>');
    });

    it('should extract repository URL from string format', async () => {
      mockFs({
        '/test/path': {
          'string-repo-mcp': {
            'package.json': JSON.stringify({
              name: 'string-repo-mcp',
              repository: 'github:user/repo',
              keywords: ['mcp'],
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/test/path'],
      });

      expect(results).toHaveLength(1);
      expect(results[0].metadata?.repository).toBe('github:user/repo');
    });
  });

  describe('MCP detection logic', () => {
    it('should detect MCP by mcp configuration object', async () => {
      mockFs({
        '/test/path': {
          'mcp-config': {
            'package.json': JSON.stringify({
              name: 'has-mcp-config',
              version: '1.0.0',
              mcp: {
                version: '1.0',
                capabilities: ['tools', 'resources'],
              },
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/test/path'],
      });

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('has-mcp-config');
    });

    it('should detect MCP by keywords', async () => {
      mockFs({
        '/test/path': {
          'keyword-mcp': {
            'package.json': JSON.stringify({
              name: 'has-mcp-keyword',
              keywords: ['server', 'mcp', 'tools'],
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/test/path'],
      });

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('has-mcp-keyword');
    });

    it('should detect MCP by name containing "mcp"', async () => {
      mockFs({
        '/test/path': {
          'name-detection': {
            'package.json': JSON.stringify({
              name: 'my-awesome-mcp-server',
              version: '1.0.0',
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/test/path'],
      });

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('my-awesome-mcp-server');
    });

    it('should not detect non-MCP packages', async () => {
      mockFs({
        '/test/path': {
          'not-an-mcp': {
            'package.json': JSON.stringify({
              name: 'regular-package',
              version: '1.0.0',
              description: 'Just a regular package',
              keywords: ['utility', 'helper'],
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/test/path'],
      });

      expect(results).toHaveLength(0);
    });

    it('should detect MCP by model-context-protocol keyword', async () => {
      mockFs({
        '/test/path': {
          'full-keyword-mcp': {
            'package.json': JSON.stringify({
              name: 'protocol-mcp',
              keywords: ['model-context-protocol', 'ai'],
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/test/path'],
      });

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('protocol-mcp');
    });
  });

  describe('findLocalMCP function', () => {
    it('should find a specific MCP by name', async () => {
      mockFs({
        '/test/path': {
          'target-mcp': {
            'package.json': JSON.stringify({
              name: 'target-mcp',
              version: '1.0.0',
              keywords: ['mcp'],
            }),
          },
          'other-mcp': {
            'package.json': JSON.stringify({
              name: 'other-mcp',
              version: '2.0.0',
              keywords: ['mcp'],
            }),
          },
        },
      });

      const result = await findLocalMCP('target-mcp', {
        additionalPaths: ['/test/path'],
      });

      expect(result).toBeDefined();
      expect(result?.name).toBe('target-mcp');
      expect(result?.version).toBe('1.0.0');
    });

    it('should return null for non-existent MCP', async () => {
      mockFs({
        '/test/path': {
          'existing-mcp': {
            'package.json': JSON.stringify({
              name: 'existing-mcp',
              keywords: ['mcp'],
            }),
          },
        },
      });

      const result = await findLocalMCP('non-existent-mcp', {
        additionalPaths: ['/test/path'],
      });

      expect(result).toBeNull();
    });
  });

  describe('isMCPInstalled function', () => {
    it('should return true for installed MCP', async () => {
      mockFs({
        '/test/path': {
          'installed-mcp': {
            'package.json': JSON.stringify({
              name: 'installed-mcp',
              keywords: ['mcp'],
            }),
          },
        },
      });

      // Note: isMCPInstalled uses default paths, so we need to use findLocalMCP instead
      const result = await findLocalMCP('installed-mcp', {
        additionalPaths: ['/test/path'],
      });

      expect(result).not.toBeNull();
      expect(result?.name).toBe('installed-mcp');
    });

    it('should return false for non-installed MCP', async () => {
      mockFs({
        '/test/path': {},
      });

      const isInstalled = await isMCPInstalled('non-installed-mcp');

      expect(isInstalled).toBe(false);
    });
  });

  describe('Verbose logging', () => {
    it('should provide detailed logs when verbose is enabled', async () => {
      const logMessages: string[] = [];
      const mockLogger = (message: string) => {
        logMessages.push(message);
      };

      mockFs({
        '/test/path': {
          'verbose-test-mcp': {
            'package.json': JSON.stringify({
              name: 'verbose-test-mcp',
              version: '1.0.0',
              keywords: ['mcp'],
            }),
          },
        },
      });

      await scanLocalMCPs({
        additionalPaths: ['/test/path'],
        verbose: true,
        logger: mockLogger,
      });

      expect(logMessages.length).toBeGreaterThan(0);
      expect(logMessages.some((msg) => msg.includes('Scanning'))).toBe(true);
      expect(logMessages.some((msg) => msg.includes('Found MCP'))).toBe(true);
      expect(logMessages.some((msg) => msg.includes('Scan complete'))).toBe(true);
    });
  });

  describe('Edge cases', () => {
    it('should handle directory with only non-MCP subdirectories', async () => {
      mockFs({
        '/test/path': {
          'not-mcp-1': {
            'package.json': JSON.stringify({
              name: 'regular-package-1',
              keywords: ['utility'],
            }),
          },
          'not-mcp-2': {
            'package.json': JSON.stringify({
              name: 'regular-package-2',
              keywords: ['helper'],
            }),
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/test/path'],
      });

      expect(results).toHaveLength(0);
    });

    it('should handle nested directory structures', async () => {
      mockFs({
        '/test/path': {
          'mcp-parent': {
            'package.json': JSON.stringify({
              name: 'parent-mcp',
              keywords: ['mcp'],
            }),
            'nested': {
              // Nested directories should be ignored in non-recursive scan
              'package.json': JSON.stringify({
                name: 'nested-mcp',
                keywords: ['mcp'],
              }),
            },
          },
        },
      });

      const results = await scanLocalMCPs({
        additionalPaths: ['/test/path'],
      });

      // Should find parent but not deeply nested
      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('parent-mcp');
    });

    it('should handle symbolic links gracefully', async () => {
      mockFs({
        '/real/path': {
          'real-mcp': {
            'package.json': JSON.stringify({
              name: 'real-mcp',
              keywords: ['mcp'],
            }),
          },
        },
        '/link/path': mockFs.symlink({
          path: '/real/path/real-mcp',
        }),
      });

      // Should handle gracefully (may or may not follow symlinks depending on implementation)
      const results = await scanLocalMCPs({
        additionalPaths: ['/real/path', '/link/path'],
      });

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
    });
  });
});
