import { Pinecone } from '@pinecone-database/pinecone';
import env from '../config/env.js';

let cachedClient = null;

/**
 * Splits text into overlapping chunks on word boundaries for RAG indexing.
 */
export function chunkText(text, { chunkSize = 350, overlap = 60 } = {}) {
  const normalized = (text || '').replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  if (normalized.length <= chunkSize) return [normalized];

  const chunks = [];
  let start = 0;

  while (start < normalized.length) {
    let end = Math.min(start + chunkSize, normalized.length);

    // Prefer breaking at the last whitespace before `end` when not at the end of text
    if (end < normalized.length) {
      const lastSpace = normalized.lastIndexOf(' ', end);
      if (lastSpace > start + Math.floor(chunkSize / 2)) {
        end = lastSpace;
      }
    }

    const slice = normalized.slice(start, end).trim();
    if (slice) chunks.push(slice);

    if (end >= normalized.length) break;
    start = Math.max(end - overlap, start + 1);
  }

  return chunks;
}

/**
 * Builds chunk records for a MongoDB Service document.
 */
export function buildServiceChunks(service) {
  const serviceId = service._id.toString();
  const baseText = `${service.name}. Category: ${service.category}. ${service.description}`;
  const rawChunks = chunkText(baseText);

  return rawChunks.map((chunk, idx) => ({
    id: `${serviceId}_chunk_${idx}`,
    text: `Service: ${service.name} (${service.category}) — ${chunk}`,
    metadata: {
      serviceId,
      serviceName: service.name,
      category: service.category,
      chunkIndex: idx,
      chunkText: chunk,
    },
  }));
}

export function getPineconeNamespaceIndex() {
  if (!env.pineconeApiKey || !env.pineconeIndex) {
    throw new Error(
      'Pinecone is not configured. Please set PINECONE_API_KEY and PINECONE_INDEX in server/.env.'
    );
  }

  if (!cachedClient) {
    cachedClient = new Pinecone({ apiKey: env.pineconeApiKey });
  }

  const index = cachedClient.index(env.pineconeIndex);
  return env.pineconeNamespace ? index.namespace(env.pineconeNamespace) : index;
}

/**
 * Chunks, embeds, and upserts a service into Pinecone.
 */
export async function upsertServiceToPinecone(
  service,
  { embedder, indexClient } = {}
) {
  const ns = indexClient || getPineconeNamespaceIndex();
  const chunks = buildServiceChunks(service);
  if (chunks.length === 0) return { upserted: 0 };

  const records = [];
  for (const chunk of chunks) {
    const values = await embedder(chunk.text);
    if (!values) {
      throw new Error('Failed to generate embedding for Pinecone upsert.');
    }
    records.push({
      id: chunk.id,
      values,
      metadata: chunk.metadata,
    });
  }

  await ns.upsert({ records });
  return { upserted: records.length };
}

/**
 * Removes all chunk vectors for a service from Pinecone.
 */
export async function deleteServiceFromPinecone(serviceId, { indexClient } = {}) {
  const ns = indexClient || getPineconeNamespaceIndex();
  const idStr = serviceId.toString();

  // Delete by metadata filter if supported, or delete standard chunk IDs
  try {
    await ns.deleteMany({ serviceId: { $eq: idStr } });
  } catch {
    const candidateIds = Array.from({ length: 20 }, (_, i) => `${idStr}_chunk_${i}`);
    await ns.deleteMany(candidateIds);
  }
}

/**
 * Queries Pinecone for the top-K matching chunks and deduplicates by serviceId.
 * Fails loudly if Pinecone is unavailable or unconfigured.
 */
export async function queryPineconeChunks(
  queryText,
  { topK = 8, embedder, indexClient } = {}
) {
  const ns = indexClient || getPineconeNamespaceIndex();
  const queryVector = await embedder(queryText);

  if (!queryVector) {
    throw new Error('Failed to generate query embedding for Pinecone search.');
  }

  const response = await ns.query({
    vector: queryVector,
    topK,
    includeMetadata: true,
  });

  const matches = response?.matches || [];
  const bestByService = new Map();

  for (const match of matches) {
    const serviceId = match?.metadata?.serviceId;
    if (!serviceId) continue;

    const existing = bestByService.get(serviceId);
    if (!existing || match.score > existing.score) {
      bestByService.set(serviceId, {
        serviceId,
        score: match.score,
        matchedChunk: match.metadata.chunkText || '',
      });
    }
  }

  return Array.from(bestByService.values()).sort((a, b) => b.score - a.score);
}
