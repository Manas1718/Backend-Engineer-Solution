import { getDatabase } from '../database';
import { Room, CreateRoomRequest, RoomFilters } from '../models/Room';
import { randomUUID } from 'crypto';

export class RoomRepository {
    create(request: CreateRoomRequest): Room {
        const db = getDatabase();
        const id = randomUUID();
        const createdAt = new Date().toISOString();
        const amenitiesJson = JSON.stringify(request.amenities);

        const stmt = db.prepare(`
      INSERT INTO rooms (id, name, capacity, floor, amenities, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

        stmt.run(id, request.name, request.capacity, request.floor, amenitiesJson, createdAt);

        return {
            id,
            name: request.name,
            capacity: request.capacity,
            floor: request.floor,
            amenities: request.amenities,
            createdAt
        };
    }

    findById(id: string): Room | null {
        const db = getDatabase();
        const stmt = db.prepare('SELECT * FROM rooms WHERE id = ?');
        const row = stmt.get(id) as any;

        if (!row) return null;

        return this.mapRowToRoom(row);
    }

    findByName(name: string): Room | null {
        const db = getDatabase();
        const stmt = db.prepare('SELECT * FROM rooms WHERE LOWER(name) = LOWER(?)');
        const row = stmt.get(name) as any;

        if (!row) return null;

        return this.mapRowToRoom(row);
    }

    findAll(filters?: RoomFilters): Room[] {
        const db = getDatabase();
        let query = 'SELECT * FROM rooms WHERE 1=1';
        const params: any[] = [];

        if (filters?.minCapacity) {
            query += ' AND capacity >= ?';
            params.push(filters.minCapacity);
        }

        const stmt = db.prepare(query);
        const rows = stmt.all(...params) as any[];

        let rooms = rows.map(row => this.mapRowToRoom(row));

        // Filter by amenity in memory (since amenities are stored as JSON)
        if (filters?.amenity) {
            rooms = rooms.filter(room =>
                room.amenities.some(a => a.toLowerCase() === filters.amenity!.toLowerCase())
            );
        }

        return rooms;
    }

    private mapRowToRoom(row: any): Room {
        return {
            id: row.id,
            name: row.name,
            capacity: row.capacity,
            floor: row.floor,
            amenities: JSON.parse(row.amenities),
            createdAt: row.created_at
        };
    }
}
