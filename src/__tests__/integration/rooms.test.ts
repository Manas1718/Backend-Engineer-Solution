import request from 'supertest';
import app from '../../app';
import { initializeDatabase, closeDatabase, getDatabase } from '../../database';

describe('Room Integration Tests', () => {
    beforeAll(() => {
        initializeDatabase(true); // Use in-memory database for tests
    });

    afterAll(() => {
        closeDatabase();
    });

    beforeEach(() => {
        // Clear database (order matters due to foreign keys)
        const db = getDatabase();
        db.exec('DELETE FROM idempotency_keys');
        db.exec('DELETE FROM bookings');
        db.exec('DELETE FROM rooms');
    });

    describe('POST /rooms', () => {
        test('should create a room successfully', async () => {
            const response = await request(app)
                .post('/rooms')
                .send({
                    name: 'Conference Room A',
                    capacity: 10,
                    floor: 1,
                    amenities: ['projector', 'whiteboard']
                });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
            expect(response.body.name).toBe('Conference Room A');
            expect(response.body.capacity).toBe(10);
        });

        test('should reject duplicate room names (case-insensitive)', async () => {
            await request(app)
                .post('/rooms')
                .send({
                    name: 'Conference Room A',
                    capacity: 10,
                    floor: 1,
                    amenities: []
                });

            const response = await request(app)
                .post('/rooms')
                .send({
                    name: 'conference room a',
                    capacity: 8,
                    floor: 2,
                    amenities: []
                });

            expect(response.status).toBe(409);
            expect(response.body.error).toBe('ConflictError');
        });

        test('should reject negative capacity', async () => {
            const response = await request(app)
                .post('/rooms')
                .send({
                    name: 'Bad Room',
                    capacity: -5,
                    floor: 1,
                    amenities: []
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toBe('ValidationError');
        });
    });

    describe('GET /rooms', () => {
        beforeEach(async () => {
            await request(app).post('/rooms').send({
                name: 'Small Room',
                capacity: 5,
                floor: 1,
                amenities: ['whiteboard']
            });

            await request(app).post('/rooms').send({
                name: 'Large Room',
                capacity: 20,
                floor: 2,
                amenities: ['projector', 'whiteboard']
            });
        });

        test('should list all rooms', async () => {
            const response = await request(app).get('/rooms');

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(2);
        });

        test('should filter by minimum capacity', async () => {
            const response = await request(app).get('/rooms?minCapacity=10');

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(1);
            expect(response.body[0].name).toBe('Large Room');
        });

        test('should filter by amenity', async () => {
            const response = await request(app).get('/rooms?amenity=projector');

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(1);
            expect(response.body[0].name).toBe('Large Room');
        });
    });
});
