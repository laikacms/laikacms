/**
 * Type definitions for @laikacms/server/ai
 */

import type { LanguageModel, ToolSet } from 'ai';
import type { Scope } from 'contentia/auth';
import type { Translation } from './i18n/types.js';

/**
 * Default user interface with required fields.
 * Consumers can extend this by declaring the module:
 *
 * @example
 * ```typescript
 * declare module '@laikacms/server/ai' {
 *   interface User {
 *     role: 'admin' | 'editor';
 *     organizationId: string;
 *   }
 * }
 * ```
 */
export interface User {
  id: string;
  email: string;
  name?: string;
  /**
   * Scopes granted to the credential that authenticated this request, in the
   * `resolveBearer` shape from `contentia/auth` (`{ user, scopes }`): a
   * session token yields its full/granted scopes, a PAT yields its granted
   * subset. `authenticateAccessToken` should spread its `resolveBearer`
   * result as `{ ...ctx.user, scopes: ctx.scopes }` rather than treating
   * "authenticated" as "full admin". Omitted (matching a `resolveBearer`
   * session with no `scopes`) is treated as full access, for backwards
   * compatibility with consumers that do not scope AI access yet.
   */
  scopes?: Scope[];
}

/**
 * AI Message - stores the raw UIMessage from Vercel AI SDK v3
 * We store the entire UIMessage object as-is for full fidelity restoration
 */
export interface AiMessage {
  /** The raw UIMessage object from @ai-sdk/react v3 */
  id: string;
  role: 'user' | 'assistant';
  /** v3 format: array of message parts (text, tool calls, etc.) */
  parts: unknown[];
  /** Timestamp when the message was created */
  createdAt?: number;
}

/**
 * AI Chat Session
 * Stores conversation history for a specific document
 */
export interface AiSession {
  id: string;
  /** Document slug/path this session is associated with */
  documentSlug: string;
  /** User ID who owns this session */
  userId: string;
  /** Session title (auto-generated from first message or user-defined) */
  title?: string;
  /** Conversation messages */
  messages: AiMessage[];
  /** Session creation timestamp */
  createdAt: number;
  /** Last update timestamp */
  updatedAt: number;
}

/**
 * Callbacks for session storage
 * Consumer implements these to persist sessions to their storage (KV, D1, etc.)
 */
export interface AiSessionCallbacks {
  /**
   * Create a new session
   */
  createSession(session: AiSession): Promise<void>;

  /**
   * Get a session by ID
   */
  getSession(sessionId: string): Promise<AiSession | null>;

  /**
   * Get all sessions for a document and user
   * Used to show session history in the widget
   */
  getSessionsByDocument(documentSlug: string, userId: string): Promise<AiSession[]>;

  /**
   * Update session messages
   */
  updateSession(
    sessionId: string,
    updates: Partial<Pick<AiSession, 'messages' | 'title' | 'updatedAt'>>,
  ): Promise<void>;

  /**
   * Delete a session
   */
  deleteSession(sessionId: string): Promise<void>;
}

/**
 * Document context passed to tools
 */
export interface DocumentContext {
  /** Current document data */
  data: Record<string, unknown>;
  /** Document slug/path */
  slug: string;
  /** Document collection name */
  collection?: string | undefined;
  /** Document schema (field definitions) */
  schema?: Record<string, unknown>;
}

/**
 * Logger interface - only `error` is called by the implementation.
 */
export interface Logger {
  error(...args: unknown[]): void;
}

/**
 * Configuration for decapAi
 */
export interface DecapAiConfig {
  /**
   * Authenticate a Bearer access token and return the user.
   * This should be the same callback used in `@contentia/server/api`, backed
   * by the same `resolveBearer` seam from `contentia/auth`:
   * `{ ...ctx.user, scopes: ctx.scopes }`. Returning `scopes` lets `decapAi`
   * enforce `requiredScope` instead of granting every authenticated user
   * full AI/document access.
   */
  authenticateAccessToken: (rawToken: string) => Promise<User>;

  /**
   * Scope required to use the AI endpoints (chat + sessions), checked via
   * `hasScope` against `user.scopes` when `authenticateAccessToken` returns
   * one. Users with no `scopes` (legacy/full-admin sessions per the
   * `resolveBearer` convention) are always allowed. Defaults to
   * `'content:write'` since the AI can edit documents via `updateDocument`.
   */
  requiredScope?: Scope;

  /**
   * LLM model to use (from Vercel AI SDK)
   * Example: openai('gpt-4o'), anthropic('claude-3-5-sonnet-20241022')
   */
  model: LanguageModel;

  /**
   * Session storage callbacks
   */
  callbacks: AiSessionCallbacks;

  /**
   * System prompt for the AI assistant.
   * **Replaces** the default prompt entirely — the built-in `getDocumentData`/`updateDocument`
   * tool guidance is discarded when this is set.
   * To extend the default rather than replace it, use the `messages` option instead:
   * `import en from '@laikacms/server/ai/i18n/en';`
   * `messages: { ...en, systemPrompt: 'Your prefix.\n\n' + en.systemPrompt }`
   */
  systemPrompt?: string;

  /**
   * Tools to provide to the AI.
   * Use the standard Vercel AI SDK tool() function to create tools.
   *
   * Client-side tools (getDocumentData, updateDocument) are executed by the
   * CMS client (see the Dulla transport in laikacms/decap-cms), which is why
   * they carry no `execute`. Server-side tools should have one.
   *
   * @example
   * ```typescript
   * import { jsonSchema, tool } from '@laikacms/server/ai';
   *
   * tools: {
   *   getCmsConfig: tool({
   *     description: 'Get the CMS configuration',
   *     inputSchema: jsonSchema({
   *       type: 'object',
   *       properties: {},
   *       additionalProperties: false,
   *     }),
   *     execute: async () => ({ configYaml: myConfigYaml }),
   *   }),
   * }
   * ```
   */
  tools?: ToolSet;

  /**
   * Base path for the AI endpoints (default: '/api/ai')
   */
  basePath?: string;

  /**
   * Maximum output tokens for response (default: 4096)
   */
  maxOutputTokens?: number;

  /**
   * Temperature for response generation (default: 0.7)
   */
  temperature?: number;

  /**
   * Logger instance
   */
  logger?: Logger;

  /**
   * Localized messages for error responses and system prompts.
   * If not provided, defaults to English messages.
   */
  messages?: Translation;
}

/**
 * DecapAi instance returned by decapAi()
 */
export interface DecapAi {
  /**
   * Handle incoming requests
   * Routes to appropriate endpoint based on path
   */
  fetch(request: Request): Promise<Response>;
}

/**
 * Chat request body - matches the actual POST /chat wire format (Vercel AI SDK).
 *
 * `messages` is the full conversation history as Vercel AI SDK UIMessage objects
 * (v3 format: `{ id, role, parts[] }`). The server reads the last user message
 * from this array; do NOT use the legacy `message: string` field.
 *
 * @example
 * ```typescript
 * const body: ChatRequest = {
 *   messages: [{ id: '1', role: 'user', parts: [{ type: 'text', text: 'Hello' }] }],
 *   document: { slug: 'posts/my-post' },
 * };
 * ```
 */
export interface ChatRequest {
  /** Session ID (optional - creates new session if not provided) */
  sessionId?: string;
  /** Full conversation history as Vercel AI SDK UIMessage objects */
  messages: unknown[];
  /** Document context - only the slug is required on the wire */
  document: { slug: string };
}

/**
 * Session list response
 */
export interface SessionListResponse {
  sessions: Array<{
    id: string,
    title?: string | undefined,
    documentSlug: string,
    messageCount: number,
    createdAt: number,
    updatedAt: number,
  }>;
}

/**
 * Session detail response
 */
export interface SessionDetailResponse {
  session: AiSession;
}
