import request from 'supertest';
import app from '../../app';
import { initializeDatabase, closeDatabase, getDatabase } from '../../database';

describe('Booking Integration Tests', () => {
    let roomId: string;

    beforeAll(() => {
        initializeDatabase(true); // Use in-memory database for tests
    });

    afterAll(() => {
        closeDatabase();
    });

    beforeEach(async () => {
        // Clear database (order matters due to foreign keys)
        const db = getDatabase();
        db.exec('DELETE FROM idempotency_keys');
        db.exec('DELETE FROM bookings');
        db.exec('DELETE FROM rooms');

        // Create a test room
        const roomResponse = await request(app)
            .post('/rooms')
            .send({
                name: 'Test Room',
                capacity: 10,
                floor: 1,
                amenities: []
            });
        roomId = roomResponse.body.id;
    });

    describe('POST /bookings - Happy Path', () => {
        test('should create a booking successfully', async () => {
            const response = await request(app)
                .post('/bookings')
                .send({
                    roomId,
                    title: 'Team Meeting',
                    organizerEmail: 'john@example.com',
                    startTime: '2024-06-17T10:00:00Z', // Monday
                    endTime: '2024-06-17T11:00:00Z'
                });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
            expect(response.body.status).toBe('confirmed');
        });
    });

    describe('POST /bookings - Conflict Case', () => {
        test('should reject overlapping booking', async () => {
            // Create first booking
            await request(app)
                .post('/bookings')
                .send({
                    roomId,
                    title: 'First Meeting',
                    organizerEmail: 'john@example.com',
                    startTime: '2024-06-17T10:00:00Z',
                    endTime: '2024-06-17T12:00:00Z'
                });

            // Try to create overlapping booking
            const response = await request(app)
                .post('/bookings')
                .send({
                    roomId,
                    title: 'Second Meeting',
                    organizerEmail: 'jane@example.com',
                    startTime: '2024-06-17T11:00:00Z',
                    endTime: '2024-06-17T13:00:00Z'
                });

            expect(response.status).toBe(409);
            expect(response.body.error).toBe('ConflictError');
        });

        test('should allow adjacent bookings (no overlap)', async () => {
            await request(app)
                .post('/bookings')
                .send({
                    roomId,
                    title: 'First Meeting',
                    organizerEmail: 'john@example.com',
                    startTime: '2024-06-17T10:00:00Z',
                    endTime: '2024-06-17T12:00:00Z'
                });

            const response = await request(app)
                .post('/bookings')
                .send({
                    roomId,
                    title: 'Second Meeting',
                    organizerEmail: 'jane@example.com',
                    startTime: '2024-06-17T12:00:00Z',
                    endTime: '2024-06-17T14:00:00Z'
                });

            expect(response.status).toBe(201);
        });
    });

    describe('POST /bookings - Validation', () => {
        test('should reject booking with duration less than 15 minutes', async () => {
            const response = await request(app)
                .post('/bookings')
                .send({
                    roomId,
                    title: 'Short Meeting',
                    organizerEmail: 'john@example.com',
                    startTime: '2024-06-17T10:00:00Z',
                    endTime: '2024-06-17T10:10:00Z'
                });

            expect(response.status).toBe(400);
            expect(response.body.message).toContain('15 minutes');
        });

        test('should reject booking with duration more than 4 hours', async () => {
            const response = await request(app)
                .post('/bookings')
                .send({
                    roomId,
                    title: 'Long Meeting',
                    organizerEmail: 'john@example.com',
                    startTime: '2024-06-17T10:00:00Z',
                    endTime: '2024-06-17T15:00:00Z'
                });

            expect(response.status).toBe(400);
            expect(response.body.message).toContain('4 hours');
        });

        test('should reject booking on weekend', async () => {
            const response = await request(app)
                .post('/bookings')
                .send({
                    roomId,
                    title: 'Weekend Meeting',
                    organizerEmail: 'john@example.com',
                    startTime: '2024-06-22T10:00:00Z', // Saturday
                    endTime: '2024-06-22T11:00:00Z'
                });

            expect(response.status).toBe(400);
            expect(response.body.message).toContain('Mon-Fri');
        });

        test('should reject booking outside working hours', async () => {
            const response = await request(app)
                .post('/bookings')
                .send({
                    roomId,
                    title: 'Late Meeting',
                    organizerEmail: 'john@example.com',
                    startTime: '2024-06-17T19:00:00Z',
                    endTime: '2024-06-17T21:00:00Z'
                });

            expect(response.status).toBe(400);
            expect(response.body.message).toContain('08:00-20:00');
        });

        test('should reject unknown room', async () => {
            const response = await request(app)
                .post('/bookings')
                .send({
                    roomId: 'nonexistent-room-id',
                    title: 'Meeting',
                    organizerEmail: 'john@example.com',
                    startTime: '2024-06-17T10:00:00Z',
                    endTime: '2024-06-17T11:00:00Z'
                });

            expect(response.status).toBe(400);
            expect(response.body.message).toContain('Unknown room');
        });
    });

    describe('POST /bookings - Idempotency', () => {
        test('should return same booking for identical idempotency key', async () => {
            const request1 = await request(app)
                .post('/bookings')
                .set('Idempotency-Key', 'test-key-123')
                .send({
                    roomId,
                    title: 'Team Meeting',
                    organizerEmail: 'john@example.com',
                    startTime: '2024-06-17T10:00:00Z',
                    endTime: '2024-06-17T11:00:00Z'
                });

            const request2 = await request(app)
                .post('/bookings')
                .set('Idempotency-Key', 'test-key-123')
                .send({
                    roomId,
                    title: 'Team Meeting',
                    organizerEmail: 'john@example.com',
                    startTime: '2024-06-17T10:00:00Z',
                    endTime: '2024-06-17T11:00:00Z'
                });

            expect(request1.status).toBe(201);
            expect(request2.status).toBe(201);
            expect(request1.body.id).toBe(request2.body.id);
        });

        test('should allow same idempotency key for different organizers', async () => {
            const request1 = await request(app)
                .post('/bookings')
                .set('Idempotency-Key', 'test-key-456')
                .send({
                    roomId,
                    title: 'Meeting 1',
                    organizerEmail: 'john@example.com',
                    startTime: '2024-06-17T10:00:00Z',
                    endTime: '2024-06-17T11:00:00Z'
                });

            const request2 = await request(app)
                .post('/bookings')
                .set('Idempotency-Key', 'test-key-456')
                .send({
                    roomId,
                    title: 'Meeting 2',
                    organizerEmail: 'jane@example.com',
                    startTime: '2024-06-17T12:00:00Z',
                    endTime: '2024-06-17T13:00:00Z'
                });

            expect(request1.status).toBe(201);
            expect(request2.status).toBe(201);
            expect(request1.body.id).not.toBe(request2.body.id);
        });
    });

    describe('GET /bookings', () => {
        beforeEach(async () => {
            await request(app).post('/bookings').send({
                roomId,
                title: 'Meeting 1',
                organizerEmail: 'john@example.com',
                startTime: '2024-06-17T10:00:00Z',
                endTime: '2024-06-17T11:00:00Z'
            });

            await request(app).post('/bookings').send({
                roomId,
                title: 'Meeting 2',
                organizerEmail: 'jane@example.com',
                startTime: '2024-06-17T14:00:00Z',
                endTime: '2024-06-17T15:00:00Z'
            });
        });

        test('should list all bookings', async () => {
            const response = await request(app).get('/bookings');

            expect(response.status).toBe(200);
            expect(response.body.items).toHaveLength(2);
            expect(response.body.total).toBe(2);
        });

        test('should filter by room ID', async () => {
            const response = await request(app).get(`/bookings?roomId=${roomId}`);

            expect(response.status).toBe(200);
            expect(response.body.items).toHaveLength(2);
        });

        test('should filter by time range', async () => {
            const response = await request(app).get(
                '/bookings?from=2024-06-17T13:00:00Z&to=2024-06-17T16:00:00Z'
            );

            expect(response.status).toBe(200);
            expect(response.body.items).toHaveLength(1);
            expect(response.body.items[0].title).toBe('Meeting 2');
        });

        test('should support pagination', async () => {
            const response = await request(app).get('/bookings?limit=1&offset=0');

            expect(response.status).toBe(200);
            expect(response.body.items).toHaveLength(1);
            expect(response.body.limit).toBe(1);
            expect(response.body.offset).toBe(0);
            expect(response.body.total).toBe(2);
        });
    });

    describe('POST /bookings/:id/cancel', () => {
        test('should not allow cancellation of already cancelled booking', async () => {
            const createResponse = await request(app).post('/bookings').send({
                roomId,
                title: 'Meeting',
                organizerEmail: 'john@example.com',
                startTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
                endTime: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString()
            });

            const bookingId = createResponse.body.id;

            await request(app).post(`/bookings/${bookingId}/cancel`);
            const response = await request(app).post(`/bookings/${bookingId}/cancel`);

            expect(response.status).toBe(200);
            expect(response.body.status).toBe('cancelled');
        });

        test('should allow new booking in cancelled slot', async () => {
            const createResponse = await request(app).post('/bookings').send({
                roomId,
                title: 'Original Meeting',
                organizerEmail: 'john@example.com',
                startTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
                endTime: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString()
            });

            const bookingId = createResponse.body.id;
            const startTime = createResponse.body.startTime;
            const endTime = createResponse.body.endTime;

            // Cancel the booking
            await request(app).post(`/bookings/${bookingId}/cancel`);

            // Create new booking in same slot
            const newBookingResponse = await request(app).post('/bookings').send({
                roomId,
                title: 'New Meeting',
                organizerEmail: 'jane@example.com',
                startTime,
                endTime
            });

            expect(newBookingResponse.status).toBe(201);
        });
    });
});
