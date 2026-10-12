import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../src/server.js';
import jwt from 'jsonwebtoken';
import { env } from '../../src/config/env.js';

describe('Admin Account, User Overview & Privacy-Preserving Help Desk', () => {
  const adminToken = jwt.sign(
    { userId: 'admin-user-id', role: 'ADMIN', type: 'access' },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '15m' }
  );

  const regularUserToken = jwt.sign(
    { userId: 'test-user-uuid', role: 'USER', type: 'access' },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '15m' }
  );

  it('1. should allow logging in as admin@nutrifit.io with ADMIN role', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@nutrifit.io', password: 'Password123!' });

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('ADMIN');
    expect(res.body.token).toBeDefined();
  });

  it('2. should reject regular users from accessing admin user directory (403 Forbidden)', async () => {
    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${regularUserToken}`);

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('3. should allow admin to view total user count and user directory without leaking private biometric metrics', async () => {
    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.totalUsers).toBeGreaterThan(0);
    expect(res.body.users).toBeDefined();
    expect(Array.isArray(res.body.users)).toBe(true);

    // Verify privacy preservation: NO private health metrics exposed in user directory
    for (const u of res.body.users) {
      expect(u).toHaveProperty('id');
      expect(u).toHaveProperty('email');
      expect(u).toHaveProperty('role');
      expect(u).toHaveProperty('createdAt');
      expect(u).not.toHaveProperty('weightKg');
      expect(u).not.toHaveProperty('heightCm');
      expect(u).not.toHaveProperty('caloriesTarget');
      expect(u).not.toHaveProperty('mealLogs');
    }
  });

  it('4. should allow regular user to submit a Help Desk ticket with strict privacy mode (no telemetry)', async () => {
    const res = await request(app)
      .post('/api/helpdesk/tickets')
      .set('Authorization', `Bearer ${regularUserToken}`)
      .send({
        subject: 'Inquiry regarding recovery time',
        category: 'WORKOUT',
        message: 'How much rest do I need between heavy chest workouts?',
        allowTelemetryShare: false, // User explicitly keeps telemetry private
      });

    expect(res.status).toBe(201);
    expect(res.body.ticket).toBeDefined();
    expect(res.body.ticket.allowTelemetryShare).toBe(false);
    expect(res.body.ticket.disclosedTelemetry).toBeNull();
  });

  it('5. should allow regular user to submit a Help Desk ticket with consented high-level context', async () => {
    const res = await request(app)
      .post('/api/helpdesk/tickets')
      .set('Authorization', `Bearer ${regularUserToken}`)
      .send({
        subject: 'Need help adjusting vegan macros',
        category: 'NUTRITION',
        message: 'Could an expert review if my high-level split is balanced for plant-based nutrition?',
        allowTelemetryShare: true, // User consented to disclose basic fitness goal & activity summary
      });

    expect(res.status).toBe(201);
    expect(res.body.ticket).toBeDefined();
    expect(res.body.ticket.allowTelemetryShare).toBe(true);
    expect(res.body.ticket.disclosedTelemetry).toBeDefined();
    expect(res.body.ticket.disclosedTelemetry).toHaveProperty('goal');
  });

  it('6. should allow admin to view Help Desk tickets and respect individual privacy preferences', async () => {
    const res = await request(app)
      .get('/api/admin/helpdesk/tickets')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.tickets.length).toBeGreaterThan(0);

    // Verify privacy: tickets with allowTelemetryShare: false must have null disclosedTelemetry
    const privateTickets = res.body.tickets.filter((t: any) => !t.allowTelemetryShare);
    expect(privateTickets.length).toBeGreaterThan(0);
    for (const t of privateTickets) {
      expect(t.disclosedTelemetry).toBeNull();
    }
  });

  it('7. should allow admin to reply to a Help Desk ticket and update its status', async () => {
    // Fetch tickets to find an open one
    const ticketsRes = await request(app)
      .get('/api/admin/helpdesk/tickets')
      .set('Authorization', `Bearer ${adminToken}`);

    const targetTicket = ticketsRes.body.tickets[0];
    expect(targetTicket).toBeDefined();

    const replyRes = await request(app)
      .patch(`/api/admin/helpdesk/tickets/${targetTicket.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        reply: 'Thank you for reaching out! For plant-based protein, we recommend tempeh, hemp seeds, and edamame.',
        status: 'RESOLVED',
      });

    expect(replyRes.status).toBe(200);
    expect(replyRes.body.ticket.adminReply).toContain('tempeh');
    expect(replyRes.body.ticket.status).toBe('RESOLVED');
  });
});
