[![MseeP.ai Security Assessment Badge](https://mseep.net/pr/suhail-ak-s-mcp-typesense-server-badge.png)](https://mseep.ai/app/suhail-ak-s-mcp-typesense-server)

# Typesense MCP Server
---
[![npm version](https://badge.fury.io/js/typesense-mcp-server.svg)](https://badge.fury.io/js/typesense-mcp-server)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/node/v/typesense-mcp-server)](https://nodejs.org/)

A [Model Context Protocol (MCP)](https://github.com/modelcontextprotocol/mcp) server implementation that provides AI models with access to [Typesense](https://typesense.org/) search capabilities. This server enables LLMs to discover, search, and analyze data stored in Typesense collections.

## Demo

[![Typesense MCP Server Demo | Claude Desktop](https://img.youtube.com/vi/your-video-id/0.jpg)](https://www.youtube.com/watch?v=your-video-id)

## Features

### Resources
- List and access collections via `typesense://` URIs
- Each collection has a name, description, and document count
- JSON mime type for schema access

### Tools
- **typesense_query**
  - Search for documents in Typesense collections with powerful filtering
  - Input: Query text, collection name, search fields, filters, sort options, limit
  - Returns matching documents with relevance scores

- **typesense_get_document**
  - Retrieve specific documents by ID from collections
  - Input: Collection name, document ID
  - Returns complete document data

- **typesense_collection_stats**
  - Get statistics about a Typesense collection
  - Input: Collection name
  - Returns collection metadata, document count, and schema information

### Prompts
- **analyze_collection**
  - Analyze collection structure and contents
  - Input: Collection name
  - Output: Insights about schema, data types, and statistics

- **search_suggestions**
  - Get suggestions for effective search queries for a collection
  - Input: Collection name
  - Output: Recommended search strategies based on collection schema

## Installation

### Via npm

```bash
# Global installation
npm install -g typesense-mcp-server

# Local installation
npm install typesense-mcp-server
```

### Via mcp-get

```bash
npx @michaellatman/mcp-get@latest install typesense-mcp-server
```

## Development

Install dependencies:
```bash
npm install
```

Build the server:
```bash
npm run build
```

For development with auto-rebuild:
```bash
npm run watch
```

## Installation for Development

### Using Claude Desktop

To use with Claude Desktop, add the server config:

On MacOS: `~/Library/Application Support/Claude/claude_desktop_config.json`

On Windows: `%APPDATA%/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "typesense": {
      "command": "node",
      "args": [
        "~/typesense-mcp-server/dist/index.js",
        "--host", "your-typesense-host",
        "--port", "8108",
        "--protocol", "http",
        "--api-key", "your-api-key"
      ]
    }
  }
}
```

### Debugging

Since MCP servers communicate over stdio, debugging can be challenging. We recommend using the [MCP Inspector](https://github.com/modelcontextprotocol/inspector), which is available as a package script:

```bash
npm run inspector
```

The Inspector will provide a URL to access debugging tools in your browser.

## Components

### Resources

The server provides information about Typesense collections:

- **Collection Schemas** (`typesense://collections/<collection>`)
  - JSON schema information for each collection
  - Includes field names and data types
  - Sample documents for understanding data structure

### Tools

The server provides the following tools for interacting with Typesense:

- **typesense_list_collections** - List all available collections with their schemas
  - Enables zero-conf discovery and routing
  - LLM can enumerate collections at runtime and pick the right one(s) before searching
  - Useful when collections vary by environment, tenant, or version
  - Returns field definitions for schema inference (searchable, facetable, numeric fields)
  - Supports `include_fields` parameter to control detail level

- **typesense_query** - Search for documents in a collection
  - Full-text search with customizable parameters
  - Supports filtering, sorting, and pagination

- **typesense_get_document** - Retrieve a specific document by ID

- **typesense_collection_stats** - Get detailed statistics about a specific collection

### Resource Templates

The server provides templates for:

- **typesense_search** - Template for constructing Typesense search queries
- **typesense_collection** - Template for viewing Typesense collection details

## Prerequisites and Server/Indexing Requirements

This MCP server forwards queries to your Typesense cluster but does not manage collection schemas or indexing. For hybrid/semantic features to work as shown in examples, ensure the following:

- **Embedding field for hybrid search**
  - If you use `query_by: "...,embedding"` or `rerank_hybrid_matches: true`, your collection schema must include a vector field (for example, `embedding: float[]`) populated at index time. If you do not maintain such a field, remove `embedding` from `query_by`.

- **Server-side embeddings (index-time)**
  - If you rely on Typesense to compute embeddings during indexing, configure the server with embeddings enabled and a compatible model. Example field snippet (illustrative only):
  ```json
  {
    "name": "embedding",
    "type": "float[]",
    "embed": {
      "from": ["content"],
      "model_config": {
        "model_name": "ts/all-MiniLM-L12-v2",
        "model_path": "/path/to/models/all-MiniLM-L12-v2"
      }
    }
  }
  ```
  - Ensure the vector dimension matches the model and that the server process can read the model files.

- **Vector query (optional)**
  - The placeholder form `vector_query: "embedding:([], alpha: 0.5)"` requires server-side query-time embedding support. If not enabled, pass an explicit vector array (same dimensionality as the field) or stick to hybrid via `query_by: "...,embedding"`.

- **Collection and fields in examples**
  - Examples use `collection: "documents"` and `query_by: "file_name,content,embedding"`. Adjust to match your schema if your field names differ.

- **Default field projection**
  - This server defaults to `exclude_fields: "embedding"` to reduce payload size. Override with `exclude_fields`/`include_fields` when you need vectors or specific fields returned.

- **Indexing is external**
  - This server does not index documents. Create and populate collections outside of the MCP server using your preferred pipeline.

- **API credentials**
  - Provide your Typesense API key via `--api-key` or environment variables. Avoid committing secrets.

## Querying and Hybrid Search

The `typesense_query` tool accepts common Typesense parameters (snake_case) for keyword, semantic, and hybrid search.

- Required: `query`, `collection`, `query_by`
- Common options: `query_by_weights`, `filter_by`, `sort_by`, `page`, `per_page` (or `limit`), `include_fields`, `exclude_fields`, `highlight_fields`, `highlight_full_fields`, `highlight_affix_num_tokens`, `prioritize_exact_match`, `prefix`, `query_operator`, `num_typos`, `drop_tokens_threshold`, `drop_tokens_mode`, `split_join_tokens`, `facet_by`, `max_facet_values`, `group_by`, `group_limit`, `exhaustive_search`, `search_cutoff_ms`, `validate_field_names`
- Hybrid options: `vector_query` (e.g., `embedding:([], alpha: 0.5)`), `rerank_hybrid_matches`

Notes
- If `exclude_fields` is not provided, the server defaults it to `embedding` to reduce payload size. Override by explicitly setting `exclude_fields`.
- Use `include_fields` to allowlist fields you want returned.

Example: keyword search with field allowlisting
```json
{
  "name": "typesense_query",
  "arguments": {
    "collection": "documents",
    "query": "logger",
    "query_by": "file_name,content",
    "include_fields": "title,headings,file_name,content,product,short_summary,section_title,section_level,section_index,headings_path,anchor,version,module,doc_source",
    "exclude_fields": "embedding",
    "limit": 10
  }
}
```

Hybrid option 1: auto‑embedding (simplest)
```json
{
  "name": "typesense_query",
  "arguments": {
    "collection": "documents",
    "query": "lorem ipsum logging",
    "query_by": "file_name,content,embedding",
    "query_by_weights": "3,1,1",
    "rerank_hybrid_matches": true,
    "drop_tokens_threshold": 0,
    "include_fields": "title,headings,file_name,content,product,short_summary,section_title,section_level,section_index,headings_path,anchor,version,module,doc_source",
    "exclude_fields": "embedding",
    "limit": 20
  }
}
```

Hybrid option 2: vector_query with alpha control
```json
{
  "name": "typesense_query",
  "arguments": {
    "collection": "documents",
    "query": "lorem ipsum logging",
    "query_by": "file_name,content",
    "query_by_weights": "3,1",
    "vector_query": "embedding:([], alpha: 0.5)",
    "rerank_hybrid_matches": true,
    "drop_tokens_threshold": 0,
    "include_fields": "title,headings,file_name,content,product,short_summary,section_title,section_level,section_index,headings_path,anchor,version,module,doc_source",
    "exclude_fields": "embedding",
    "limit": 20
  }
}
```

## Usage with Claude Desktop

To use this server with the Claude Desktop app, add the following configuration to the "mcpServers" section of your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "typesense": {
      "command": "npx",
      "args": [
        "-y",
        "typesense-mcp-server",
        "--host", "your-typesense-host",
        "--port", "8108",
        "--protocol", "http",
        "--api-key", "your-api-key"
      ]
    }
  }
}
```

## Logging

The server writes logs to a file. You can configure the path:

- CLI flag (highest precedence): `--log-file <path>`
- Environment variable: `TYPESENSE_MCP_LOG_FILE=<path>`
- Default: `<os.tmpdir()>/typesense-mcp.log` (on macOS this is typically under `/var/folders/.../T/`)

Examples
- CLI:
  ```bash
  npx typesense-mcp-server --host 0.0.0.0 --port 8108 --protocol http --api-key 12345 \
    --log-file /tmp/typesense-mcp.log
  ```
- Env var:
  ```bash
  TYPESENSE_MCP_LOG_FILE=/tmp/typesense-mcp.log npx typesense-mcp-server --host 0.0.0.0 --port 8108 --protocol http --api-key 12345
  ```
- Claude Desktop (optional arg):
  ```json
  {
    "mcpServers": {
      "typesense": {
        "command": "npx",
        "args": [
          "-y",
          "typesense-mcp-server",
          "--host", "your-typesense-host",
          "--port", "8108",
          "--protocol", "http",
          "--api-key", "your-api-key",
          "--log-file", "/tmp/typesense-mcp.log"
        ]
      }
    }
  }
  ```

The log contains server startup messages, tool requests, and errors. The first line also prints the absolute path to the log file being used.

## License

This MCP server is licensed under the MIT License. This means you are free to use, modify, and distribute the software, subject to the terms and conditions of the MIT License. For more details, please see the LICENSE file in the project repository. 
