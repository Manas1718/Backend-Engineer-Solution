import { getDatabase } from '../database';
import { Booking, BookingStatus, CreateBookingRequest, BookingFilters, BookingListResponse } from '../models/Booking';
import { randomUUID } from 'crypto';

export class BookingRepository {
    create(request: CreateBookingRequest): Booking {
        const db = getDatabase();
        const id = randomUUID();
        const createdAt = new Date().toISOString();

        const stmt = db.prepare(`
      INSERT INTO bookings (id, room_id, title, organizer_email, start_time, end_time, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

        stmt.run(
            id,
            request.roomId,
            request.title,
            request.organizerEmail,
            request.startTime,
            request.endTime,
            BookingStatus.CONFIRMED,
            createdAt
        );

        return {
            id,
            roomId: request.roomId,
            title: request.title,
            organizerEmail: request.organizerEmail,
            startTime: request.startTime,
            endTime: request.endTime,
            status: BookingStatus.CONFIRMED,
            createdAt
        };
    }

    findById(id: string): Booking | null {
        const db = getDatabase();
        const stmt = db.prepare('SELECT * FROM bookings WHERE id = ?');
        const row = stmt.get(id) as any;

        if (!row) return null;

        return this.mapRowToBooking(row);
    }

    findOverlapping(roomId: string, startTime: string, endTime: string, excludeBookingId?: string): Booking[] {
        const db = getDatabase();
        let query = `
      SELECT * FROM bookings
      WHERE room_id = ?
        AND status = ?
        AND start_time < ?
        AND end_time > ?
    `;
        const params: any[] = [roomId, BookingStatus.CONFIRMED, endTime, startTime];

        if (excludeBookingId) {
            query += ' AND id != ?';
            params.push(excludeBookingId);
        }

        const stmt = db.prepare(query);
        const rows = stmt.all(...params) as any[];

        return rows.map(row => this.mapRowToBooking(row));
    }

    findByIdempotencyKey(idempotencyKey: string, organizerEmail: string): Booking | null {
        const db = getDatabase();
        const stmt = db.prepare(`
      SELECT b.* FROM bookings b
      JOIN idempotency_keys ik ON b.id = ik.booking_id
      WHERE ik.idempotency_key = ? AND ik.organizer_email = ?
    `);
        const row = stmt.get(idempotencyKey, organizerEmail) as any;

        if (!row) return null;

        return this.mapRowToBooking(row);
    }

    saveIdempotencyKey(idempotencyKey: string, organizerEmail: string, bookingId: string): void {
        const db = getDatabase();
        const createdAt = new Date().toISOString();

        const stmt = db.prepare(`
     INSERT INTO idempotency_keys (idempotency_key, organizer_email, booking_id, created_at)
      VALUES (?, ?, ?, ?)
    `);

        stmt.run(idempotencyKey, organizerEmail, bookingId, createdAt);
    }

    cancel(id: string): Booking | null {
        const db = getDatabase();
        const cancelledAt = new Date().toISOString();

        const stmt = db.prepare(`
      UPDATE bookings
      SET status = ?, cancelled_at = ?
      WHERE id = ? AND status = ?
    `);

        const result = stmt.run(BookingStatus.CANCELLED, cancelledAt, id, BookingStatus.CONFIRMED);

        if (result.changes === 0) {
            return null;
        }

        return this.findById(id);
    }

    list(filters: BookingFilters): BookingListResponse {
        const db = getDatabase();
        let query = 'SELECT * FROM bookings WHERE 1=1';
        const params: any[] = [];

        if (filters.roomId) {
            query += ' AND room_id = ?';
            params.push(filters.roomId);
        }

        if (filters.from) {
            query += ' AND end_time > ?';
            params.push(filters.from);
        }

        if (filters.to) {
            query += ' AND start_time < ?';
            params.push(filters.to);
        }

        // Count total
        const countStmt = db.prepare(query.replace('SELECT *', 'SELECT COUNT(*) as count'));
        const countResult = countStmt.get(...params) as any;
        const total = countResult.count;

        // Apply pagination
        query += ' ORDER BY start_time ASC';
        const limit = filters.limit || 50;
        const offset = filters.offset || 0;
        query += ' LIMIT ? OFFSET ?';
        params.push(limit, offset);

        const stmt = db.prepare(query);
        const rows = stmt.all(...params) as any[];

        return {
            items: rows.map(row => this.mapRowToBooking(row)),
            total,
            limit,
            offset
        };
    }

    findByRoomAndTimeRange(roomId: string, from: string, to: string): Booking[] {
        const db = getDatabase();
        const stmt = db.prepare(`
      SELECT * FROM bookings
      WHERE room_id = ?
        AND status = ?
        AND start_time < ?
        AND end_time > ?
      ORDER BY start_time ASC
    `);

        const rows = stmt.all(roomId, BookingStatus.CONFIRMED, to, from) as any[];
        return rows.map(row => this.mapRowToBooking(row));
    }

    private mapRowToBooking(row: any): Booking {
        return {
            id: row.id,
            roomId: row.room_id,
            title: row.title,
            organizerEmail: row.organizer_email,
            startTime: row.start_time,
            endTime: row.end_time,
            status: row.status as BookingStatus,
            createdAt: row.created_at,
            cancelledAt: row.cancelled_at || undefined
        };
    }
}
