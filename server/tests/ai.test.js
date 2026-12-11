import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import * as aiService from '../src/services/ai.service.js';
import { chunkText, queryPineconeChunks } from '../src/services/pinecone.service.js';
import { createCustomerAndToken, createSampleService } from './helpers.js';

describe('Pinecone Chunking & AI Classification API', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('splits long descriptions into overlapping chunks on word boundaries', () => {
    const longText =
      'Complete air conditioner diagnostics including compressor check, refrigerant top-up, ' +
      'drain line cleaning, thermostat calibration, and indoor coil sanitization for split and window units. ' +
      'Includes a 30-day workmanship warranty and airflow performance test.';

    const chunks = chunkText(longText, { chunkSize: 120, overlap: 30 });
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0].length).toBeLessThanOrEqual(120);
  });

  it('deduplicates Pinecone chunk matches by serviceId keeping highest score', async () => {
    const mockIndex = {
      query: vi.fn().mockResolvedValue({
        matches: [
          { score: 0.72, metadata: { serviceId: 'svc-1', chunkText: 'chunk A' } },
          { score: 0.91, metadata: { serviceId: 'svc-1', chunkText: 'chunk B' } },
          { score: 0.84, metadata: { serviceId: 'svc-2', chunkText: 'chunk C' } },
        ],
      }),
    };
    const mockEmbedder = vi.fn().mockResolvedValue([0.1, 0.2, 0.3]);

    const ranked = await queryPineconeChunks('ac repair', {
      embedder: mockEmbedder,
      indexClient: mockIndex,
    });

    expect(ranked).toHaveLength(2);
    expect(ranked[0]).toEqual({ serviceId: 'svc-1', score: 0.91, matchedChunk: 'chunk B' });
    expect(ranked[1]).toEqual({ serviceId: 'svc-2', score: 0.84, matchedChunk: 'chunk C' });
  });

  it('validates LLM JSON and filters out non-existent serviceIds from Pinecone results', async () => {
    const acService = await createSampleService({
      name: 'AC Repair',
      category: 'Home Appliance Repair',
    });

    const mockPineconeQuerier = vi.fn().mockResolvedValue([
      { serviceId: acService._id.toString(), score: 0.93, matchedChunk: 'AC cooling repair' },
    ]);

    const mockCaller = vi.fn().mockResolvedValue(
      JSON.stringify({
        category: 'Home Appliance Repair',
        priority: 'medium',
        summary: 'Customer reports air conditioner cooling issue.',
        suggestedServices: [
          {
            serviceId: acService._id.toString(),
            serviceName: 'AC Repair',
            reason: 'Matches AC cooling problem.',
          },
          {
            serviceId: '507f1f77bcf86cd799439011',
            serviceName: 'Fake Service',
            reason: 'Should be stripped out.',
          },
        ],
      })
    );

    const result = await aiService.analyzeCustomerRequest(
      'I need someone to repair my air conditioner because it is not cooling properly.',
      { modelCaller: mockCaller, pineconeQuerier: mockPineconeQuerier }
    );

    expect(result.aiAvailable).toBe(true);
    expect(result.retrievalMethod).toBe('pinecone-chunk-rag');
    expect(result.suggestedServices).toHaveLength(1);
    expect(result.suggestedServices[0].serviceId).toBe(acService._id.toString());
  });

  it('fails loudly with 503 on strict Pinecone search when Pinecone is unavailable', async () => {
    await expect(
      aiService.analyzeCustomerRequest('My air conditioner is not cooling.', {
        strictPinecone: true,
        pineconeQuerier: vi.fn().mockRejectedValue(new Error('Pinecone down')),
      })
    ).rejects.toThrow(/Pinecone vector retrieval unavailable/i);
  });

  it('still creates a customer request gracefully when Pinecone/AI is unavailable', async () => {
    await createSampleService({ name: 'AC Repair' });
    const { token } = await createCustomerAndToken();

    const res = await request(app)
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${token}`)
      .send({
        description: 'My air conditioner is making noise and not cooling properly.',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.request.description).toContain('air conditioner');
    expect(res.body.data.request.aiRecommendation).toBeTruthy();
  });
});
