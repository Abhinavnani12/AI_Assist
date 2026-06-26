require('dotenv').config();

let GoogleGenerativeAI = null;
let OpenAIClient = null;

// Conditionally require SDKs to prevent crashes if packages fail to load or are missing
try {
  const { GoogleGenerativeAI: GenAI } = require('@google/generative-ai');
  GoogleGenerativeAI = GenAI;
} catch (e) {
  console.warn('Google Generative AI SDK not loaded. Gemini mode will be unavailable.');
}

try {
  const OpenAI = require('openai');
  OpenAIClient = OpenAI;
} catch (e) {
  console.warn('OpenAI SDK not loaded. OpenAI mode will be unavailable.');
}

// Module variables for clients and provider
let provider = process.env.AI_PROVIDER || 'mock';
let geminiClient = null;
let openaiClient = null;

/**
 * Initializes or recreates the AI client instances based on current process.env configuration.
 */
function initializeClients() {
  provider = process.env.AI_PROVIDER || 'mock';
  geminiClient = null;
  openaiClient = null;

  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiApiKey = process.env.OPENAI_API_KEY?.trim();

  // Initialize every configured provider so users can choose an engine per question.
  if (geminiApiKey && GoogleGenerativeAI) {
    geminiClient = new GoogleGenerativeAI(geminiApiKey);
  }
  if (openaiApiKey && OpenAIClient) {
    openaiClient = new OpenAIClient({ apiKey: openaiApiKey });
  }

  console.log(
    `AI Service: default=${provider}; OpenAI=${openaiClient ? 'ready' : 'not configured'}; ` +
    `Gemini=${geminiClient ? 'ready' : 'not configured'}.`
  );
}

// Initial initialization on server startup
initializeClients();

/**
 * Re-reads .env variables from disk and updates clients in memory dynamically
 */
function reinitialize() {
  console.log('AI Service: Re-reading environment configurations from disk...');
  const dotenv = require('dotenv');
  dotenv.config({ override: true }); // Force override process.env variables
  initializeClients();
}

/**
 * Deterministic hash-based float generator for mock embeddings.
 * Ensures the same text always yields the same vector.
 */
function getDeterministicMockEmbedding(text, dimensions = 1536) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = text.charCodeAt(i) + ((hash << 5) - hash);
  }
  const vec = [];
  for (let i = 0; i < dimensions; i++) {
    // Deterministic pseudo-random numbers
    const rawVal = Math.sin(hash + i) * 10000;
    vec.push(rawVal - Math.floor(rawVal));
  }
  // Normalize vector to unit length
  const magnitude = Math.sqrt(vec.reduce((sum, val) => sum + val * val, 0));
  return vec.map(val => val / (magnitude || 1));
}

/**
 * Generates vector embedding for the given text.
 * Uses embedding-001 for maximum compatibility across Google API key tiers.
 */
async function getEmbedding(text) {
  const currentProvider = (!geminiClient && !openaiClient) ? 'mock' : provider;

  if (currentProvider === 'gemini' && geminiClient) {
    try {
      // Use universally compatible embedding-001 model
      const model = geminiClient.getGenerativeModel({ model: 'gemini-embedding-001' });
      const result = await model.embedContent(text);
      return result.embedding.values; // Returns array of floats
    } catch (err) {
      console.error('Gemini embedding failed, using mock fallback:', err.message);
      return getDeterministicMockEmbedding(text);
    }
  }

  if (currentProvider === 'openai' && openaiClient) {
    try {
      const response = await openaiClient.embeddings.create({
        model: 'text-embedding-3-small',
        input: text
      });
      return response.data[0].embedding;
    } catch (err) {
      console.error('OpenAI embedding failed, using mock fallback:', err.message);
      return getDeterministicMockEmbedding(text);
    }
  }

  // Fallback / Mock Mode
  return getDeterministicMockEmbedding(text);
}

/**
 * Generates an LLM answer using retrieved context chunks.
 * Uses stable gemini-2.5-flash for maximum availability and high rate limits.
 */
async function generateAnswer(systemPrompt, userPrompt, retrievedChunks = [], providerOverride = provider) {
  const requestedProvider = ['mock', 'openai', 'gemini'].includes(providerOverride)
    ? providerOverride
    : provider;
  const currentProvider = requestedProvider;
  let fallbackReason = null;

  // Perform full prompt assembly
  const fullPrompt = `${systemPrompt}\n\nUser Question: ${userPrompt}`;

  if (currentProvider === 'gemini' && geminiClient) {
    try {
      // Use production-stable gemini-2.5-flash to prevent service demand spikes (503)
      const model = geminiClient.getGenerativeModel({ model: 'gemini-2.5-flash' });
      const response = await model.generateContent(fullPrompt);
      const answerText = response.response.text().trim();
      return {
        answer: answerText,
        confidence: determineConfidence(retrievedChunks),
        requestedProvider,
        providerUsed: 'gemini',
        fallbackReason: null
      };
    } catch (err) {
      console.error('Gemini answer generation failed, using mock fallback:', err.message);
      fallbackReason = `Gemini unavailable: ${err.message}`;
    }
  } else if (currentProvider === 'gemini') {
    fallbackReason = 'Gemini is not configured on the server.';
  }

  if (currentProvider === 'openai' && openaiClient) {
    try {
      const response = await openaiClient.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.1 // Keep it focused and grounded
      });
      return {
        answer: response.choices[0].message.content.trim(),
        confidence: determineConfidence(retrievedChunks),
        requestedProvider,
        providerUsed: 'openai',
        fallbackReason: null
      };
    } catch (err) {
      console.error('OpenAI answer generation failed, using mock fallback:', err.message);
      fallbackReason = `OpenAI unavailable: ${err.message}`;
    }
  } else if (currentProvider === 'openai') {
    fallbackReason = 'OpenAI is not configured on the server.';
  }

  // Developer Mock Mode / Fallback Answer Generator
  return {
    ...runMockRAG(userPrompt, retrievedChunks),
    requestedProvider,
    providerUsed: 'mock',
    fallbackReason
  };
}

/**
 * Helper to determine confidence level based on retrieval similarity scores
 */
function determineConfidence(chunks) {
  if (!chunks || chunks.length === 0) return 'Low';
  const topScore = chunks[0].score || 0;
  if (topScore > 0.75) return 'High';
  if (topScore > 0.45) return 'Medium';
  return 'Low';
}

/**
 * Simulates a RAG answer when offline or no API keys are present.
 * Uses text matches and returns the uncertainty fallback if relevance is low.
 */
const MOCK_STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'about', 'for', 'from', 'how', 'in', 'is', 'it',
  'of', 'on', 'or', 'the', 'to', 'what', 'when', 'where', 'which', 'who',
  'why', 'with', 'your', 'summarize', 'explain', 'describe', 'please'
]);

function mockTerms(text) {
  return [...new Set(
    text.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 2 && !MOCK_STOP_WORDS.has(word))
  )];
}

function answerTitle(question) {
  const cleaned = question
    .replace(/[?!.]+$/g, '')
    .replace(/^(please\s+)?(summarize|explain|describe|tell me about)\s+/i, '')
    .trim();
  if (!cleaned) return 'Answer';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function selectGroundedStatements(question, chunks, maximum = 5) {
  const terms = mockTerms(question);
  const candidates = [];

  chunks.forEach((chunk, chunkPosition) => {
    const segments = chunk.chunkText
      .replace(/\r/g, '')
      .split(/\n+|(?<=[.!?])\s+/)
      .map(segment => segment.replace(/\s+/g, ' ').trim())
      .filter(segment => segment.length >= 35 && segment.length <= 420);

    segments.forEach((segment, segmentPosition) => {
      const lower = segment.toLowerCase();
      const matches = terms.filter(term => lower.includes(term)).length;
      candidates.push({
        text: segment,
        documentName: chunk.documentName,
        score: (matches * 5) + ((chunk.score || 0) * 2) -
          (chunkPosition * 0.1) - (segmentPosition * 0.01)
      });
    });
  });

  const seen = new Set();
  return candidates
    .sort((a, b) => b.score - a.score)
    .filter(candidate => {
      const key = candidate.text.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, maximum);
}

function runMockRAG(question, chunks) {
  const fallbackResponse = "I could not find enough information in the uploaded documents to answer this question.";

  if (!chunks || chunks.length === 0) {
    return { answer: fallbackResponse, confidence: 'Low' };
  }

  const topScore = chunks[0].score || 0;

  if (topScore < 0.15) {
    return { answer: fallbackResponse, confidence: 'Low' };
  }

  const statements = selectGroundedStatements(question, chunks);
  if (!statements.length) {
    return { answer: fallbackResponse, confidence: 'Low' };
  }

  const docNames = [...new Set(statements.map(item => item.documentName))];
  const title = answerTitle(question);
  const bullets = statements
    .map(item => `- ${item.text}  \n  *Source: \`${item.documentName}\`*`)
    .join('\n');
  const sourceList = docNames.map(name => `- \`${name}\``).join('\n');

  const confidence = determineConfidence(chunks);
  const answer = `## ${title}

Here is a concise answer based on the most relevant information in your enterprise knowledge base.

### Key points

${bullets}

### Sources consulted

${sourceList}

> This response was generated by the offline Mock AI engine using retrieved document evidence only.`;

  return {
    answer,
    confidence
  };
}

module.exports = {
  getEmbedding,
  generateAnswer,
  reinitialize
};
