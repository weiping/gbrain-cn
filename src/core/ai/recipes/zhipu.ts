import type { Recipe } from '../types.ts';

/**
 * Zhipu AI (智谱AI) BigModel Open Platform. OpenAI-compatible /embeddings and
 * /chat/completions endpoints at open.bigmodel.cn. Hosts embedding-2 (1024d),
 * embedding-3 (Matryoshka up to 2048d), and the GLM chat family (glm-5.1 etc.)
 * with native tool calling — usable for models.tier.subagent (#1157).
 *
 * embedding-3 at 2048 dims exceeds pgvector's HNSW cap of 2000 — those
 * brains fall back to exact vector scans. Default is 1536 for compatibility
 * with existing OpenAI text-embedding-3-large brains.
 *
 * Chat models: glm-4.7 is the latest flagship with strong CJK understanding.
 *
 * API docs: https://open.bigmodel.cn/dev/api
 */

/**
 * GLM-4.5+ and the GLM-5.x series reason by default and bill that reasoning
 * as output tokens (gbrain#4727). Shared with the ollama / openrouter recipes,
 * which host the same models under their own prefixes, so the version cutoff
 * lives in exactly one place. Pre-4.5 ids (glm-4, glm-4-plus, glm-3-turbo)
 * do not match and keep the conservative output caps.
 */
export const GLM_THINKING_BY_DEFAULT_RE = /glm-(?:4\.[5-9]|[5-9])/i;

export const zhipu: Recipe = {
  id: 'zhipu',
  name: 'Zhipu AI (智谱AI BigModel)',
  tier: 'openai-compat',
  implementation: 'openai-compatible',
  // No shipped rate for these yet: they warn and run under a default cap; a
  // user cap refuses them until `gbrain pricing set` registers one (X1 guard).
  unpriced_models: [
    'glm-5.3',
    'glm-5.3-flash',
    'glm-5.1',
    'glm-4.6',
    'glm-4.5',
    'glm-4-flash',
    'glm-4.7',
    'embedding-3',
    'embedding-2',
  ],
  base_url_default: 'https://open.bigmodel.cn/api/paas/v4',
  auth_env: {
    required: ['ZHIPUAI_API_KEY'],
    setup_url: 'https://open.bigmodel.cn/usercenter/apikeys',
  },
  touchpoints: {
    chat: {
      // Informational list (openai-compat tier: assertTouchpoint doesn't
      // enforce it), so newer GLM ids pass without a recipe edit.
      models: ['glm-5.3', 'glm-5.3-flash', 'glm-5.1', 'glm-4.6', 'glm-4.5'],
      supports_tools: true,
      // The exact semantic thinking_by_default documents (see deepseek.ts);
      // predicate + rationale on GLM_THINKING_BY_DEFAULT_RE above.
      thinking_by_default: (modelId) => GLM_THINKING_BY_DEFAULT_RE.test(modelId),
      // gbrain-side stable tool ids (v0.38 D11) decoupled the loop from
      // Anthropic response formats; GLM tool calling is stable through the
      // OpenAI-compat path, same as deepseek/groq.
      supports_subagent_loop: true,
      // Anthropic-style cache_control markers are not honored on the
      // OpenAI-compat path — the loop runs hot (degraded:no_caching warn).
      supports_prompt_cache: false,
      max_context_tokens: 128000,
    },
    embedding: {
      models: ['embedding-3', 'embedding-2'],
      // [R13] audit: BigModel's documented per-INPUT caps (text-embedding API
      // reference, read 2026-10-11): embedding-2 takes 512 tokens per string,
      // embedding-3 takes 3,072.
      max_input_tokens: { 'embedding-3': 3072, 'embedding-2': 512 },
      default_dims: 1024,
      dims_options: [512, 1024, 1536, 2048],
      cost_per_1m_tokens_usd: 0.02,
      price_last_verified: '2026-04-22',
      max_batch_tokens: 8000,
      chars_per_token: 1.5,
      safety_factor: 0.7,
    },
    expansion: {
      models: ['glm-4-flash', 'glm-4.6', 'glm-4.7'],
      cost_per_1m_tokens_usd: 0.5,
      price_last_verified: '2026-04-22',
    },
  },
  setup_hint:
    'Get an API key at https://open.bigmodel.cn/usercenter/apikeys, then `export ZHIPUAI_API_KEY=...`. Chat/subagent: use `zhipu:glm-5.1`.',
};
