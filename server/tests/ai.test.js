import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import * as aiService from '../src/services/ai.service.js';
import { createCustomerAndToken, createSampleService } from './helpers.js';

describe('Advanced Hybrid RAG & AI Requests API', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates LLM JSON and filters out non-existent serviceIds', async () => {
    const acService = await createSampleService({
      name: 'AC Repair',
      category: 'Home Appliance Repair',
    });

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
      { modelCaller: mockCaller, embedder: vi.fn().mockResolvedValue(null) }
    );

    expect(result.aiAvailable).toBe(true);
    expect(result.category).toBe('Home Appliance Repair');
    expect(result.priority).toBe('medium');
    expect(result.suggestedServices).toHaveLength(1);
    expect(result.suggestedServices[0].serviceId).toBe(acService._id.toString());
    expect(result.suggestedServices[0].serviceName).toBe('AC Repair');
  });

  it('uses Advanced Hybrid RAG cosine similarity + keyword boost to rank services', async () => {
    const acService = await createSampleService({
      name: 'AC Repair',
      category: 'Home Appliance Repair',
      description: 'Cooling and refrigerant repair.',
    });
    await createSampleService({
      name: 'Pipe Leak Fix',
      category: 'Plumbing',
      description: 'Fix leaking bathroom pipes.',
    });

    const mockEmbedder = vi.fn(async (text) => {
      if (text.includes('AC Repair') || text.toLowerCase().includes('cooling')) {
        return [1, 0, 0];
      }
      return [0, 1, 0];
    });

    const { retrievalMethod, candidates } = await aiService.retrieveRelevantServices(
      'My unit is not cooling',
      { topK: 1, embedder: mockEmbedder }
    );

    expect(retrievalMethod).toBe('advanced-hybrid-rag');
    expect(candidates).toHaveLength(1);
    expect(candidates[0]._id.toString()).toBe(acService._id.toString());
  });

  it('returns graceful fallback when AI fails or returns invalid JSON', async () => {
    await createSampleService({ name: 'AC Repair' });

    const failingCaller = vi.fn().mockResolvedValue('not valid json at all');

    const result = await aiService.analyzeCustomerRequest(
      'My air conditioner is not cooling properly.',
      { modelCaller: failingCaller, embedder: vi.fn().mockResolvedValue(null) }
    );

    expect(result.aiAvailable).toBe(false);
    expect(result.rawStatus).toBe('fallback');
    expect(result.suggestedServices).toEqual([]);
    expect(result.warning).toBeTruthy();
  });

  it('creates a customer request even when AI is unavailable', async () => {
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
