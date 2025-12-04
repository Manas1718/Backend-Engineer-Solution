import { BookingRepository } from '../repositories/BookingRepository';
import { RoomRepository } from '../repositories/RoomRepository';
import { Booking, CreateBookingRequest, BookingFilters, BookingListResponse, BookingStatus } from '../models/Booking';
import { ValidationError, ConflictError, NotFoundError } from '../utils/errors';
import { validateEmail, validateISO8601, validateNonEmptyString } from '../utils/validation';
import { isWorkingDay, isWithinWorkingHours, getDurationInMinutes } from '../utils/dateUtils';
import { getDatabase } from '../database';

export class BookingService {
    private bookingRepository: BookingRepository;
    private roomRepository: RoomRepository;

    constructor() {
        this.bookingRepository = new BookingRepository();
        this.roomRepository = new RoomRepository();
    }

    createBooking(request: CreateBookingRequest, idempotencyKey?: string): Booking {
        // Check for idempotent request
        if (idempotencyKey && request.organizerEmail) {
            const existing = this.bookingRepository.findByIdempotencyKey(
                idempotencyKey,
                request.organizerEmail
            );
            if (existing) {
                return existing;
            }
        }

        // Validate input
        this.validateBookingRequest(request);

        const startTime = new Date(request.startTime);
        const endTime = new Date(request.endTime);

        // Validate business rules
        this.validateBookingRules(startTime, endTime);

        // Check room exists
        const room = this.roomRepository.findById(request.roomId);
        if (!room) {
            throw new ValidationError('Unknown room');
        }

        // Use transaction to prevent race conditions
        const db = getDatabase();
        let booking: Booking;

        const transaction = db.transaction(() => {
            // Check for overlapping bookings
            const overlapping = this.bookingRepository.findOverlapping(
                request.roomId,
                request.startTime,
                request.endTime
            );

            if (overlapping.length > 0) {
                throw new ConflictError('Overlapping booking exists for this room');
            }

            // Create booking
            booking = this.bookingRepository.create(request);

            // Save idempotency key if provided
            if (idempotencyKey && request.organizerEmail) {
                try {
                    this.bookingRepository.saveIdempotencyKey(
                        idempotencyKey,
                        request.organizerEmail,
                        booking.id
                    );
                } catch (error: any) {
                    // If unique constraint fails, fetch the existing booking
                    if (error.message.includes('UNIQUE constraint failed')) {
                        const existing = this.bookingRepository.findByIdempotencyKey(
                            idempotencyKey,
                            request.organizerEmail
                        );
                        if (existing) {
                            booking = existing;
                        }
                    } else {
                        throw error;
                    }
                }
            }
        });

        transaction();
        return booking!;
    }

    cancelBooking(id: string): Booking {
        const existing = this.bookingRepository.findById(id);
        if (!existing) {
            throw new NotFoundError('Booking not found');
        }

        if (existing.status === BookingStatus.CANCELLED) {
            return existing;
        }

        // Validate grace period (1 hour before startTime)
        const now = new Date();
        const startTime = new Date(existing.startTime);
        const oneHourBeforeStart = new Date(startTime.getTime() - 60 * 60 * 1000);

        if (now > oneHourBeforeStart) {
            throw new ValidationError('Cannot cancel booking less than 1 hour before start time');
        }

        const cancelled = this.bookingRepository.cancel(id);
        if (!cancelled) {
            throw new ConflictError('Booking cannot be cancelled');
        }

        return cancelled;
    }

    listBookings(filters: BookingFilters): BookingListResponse {
        if (filters.from) {
            validateISO8601(filters.from);
        }
        if (filters.to) {
            validateISO8601(filters.to);
        }

        return this.bookingRepository.list(filters);
    }

    getBookingById(id: string): Booking {
        const booking = this.bookingRepository.findById(id);
        if (!booking) {
            throw new NotFoundError('Booking not found');
        }
        return booking;
    }

    private validateBookingRequest(request: CreateBookingRequest): void {
        validateNonEmptyString(request.roomId, 'roomId');
        validateNonEmptyString(request.title, 'title');
        validateNonEmptyString(request.organizerEmail, 'organizerEmail');
        validateEmail(request.organizerEmail);
        validateISO8601(request.startTime);
        validateISO8601(request.endTime);
    }

    private validateBookingRules(startTime: Date, endTime: Date): void {
        // Validate startTime < endTime
        if (startTime >= endTime) {
            throw new ValidationError('startTime must be before endTime');
        }

        // Validate duration (15 minutes to 4 hours)
        const durationMinutes = getDurationInMinutes(startTime, endTime);
        if (durationMinutes < 15) {
            throw new ValidationError('Booking duration must be at least 15 minutes');
        }
        if (durationMinutes > 240) {
            throw new ValidationError('Booking duration must be at most 4 hours');
        }

        // Validate working days
        if (!isWorkingDay(startTime) || !isWorkingDay(endTime)) {
            throw new ValidationError('Bookings only allowed Mon-Fri');
        }

        // Validate working hours (08:00-20:00)
        if (!isWithinWorkingHours(startTime, endTime)) {
            throw new ValidationError('Bookings only allowed between 08:00-20:00');
        }
    }
}
