import { getDurationInMinutes, isWorkingDay, isWithinWorkingHours, doTimesOverlap } from '../../utils/dateUtils';

describe('Booking Rules - Duration Validation', () => {
    test('should validate minimum duration (15 minutes)', () => {
        const start = new Date('2024-01-15T10:00:00Z');
        const end = new Date('2024-01-15T10:15:00Z');
        const duration = getDurationInMinutes(start, end);
        expect(duration).toBe(15);
    });

    test('should validate maximum duration (4 hours)', () => {
        const start = new Date('2024-01-15T10:00:00Z');
        const end = new Date('2024-01-15T14:00:00Z');
        const duration = getDurationInMinutes(start, end);
        expect(duration).toBe(240);
    });

    test('should reject duration less than 15 minutes', () => {
        const start = new Date('2024-01-15T10:00:00Z');
        const end = new Date('2024-01-15T10:14:00Z');
        const duration = getDurationInMinutes(start, end);
        expect(duration).toBeLessThan(15);
    });

    test('should reject duration more than 4 hours', () => {
        const start = new Date('2024-01-15T10:00:00Z');
        const end = new Date('2024-01-15T14:01:00Z');
        const duration = getDurationInMinutes(start, end);
        expect(duration).toBeGreaterThan(240);
    });
});

describe('Booking Rules - Working Days', () => {
    test('should accept Monday', () => {
        const monday = new Date('2024-01-15T10:00:00Z'); // Monday
        expect(isWorkingDay(monday)).toBe(true);
    });

    test('should accept Friday', () => {
        const friday = new Date('2024-01-19T10:00:00Z'); // Friday
        expect(isWorkingDay(friday)).toBe(true);
    });

    test('should reject Saturday', () => {
        const saturday = new Date('2024-01-20T10:00:00Z'); // Saturday
        expect(isWorkingDay(saturday)).toBe(false);
    });

    test('should reject Sunday', () => {
        const sunday = new Date('2024-01-21T10:00:00Z'); // Sunday
        expect(isWorkingDay(sunday)).toBe(false);
    });
});

describe('Booking Rules - Working Hours', () => {
    test('should accept booking from 08:00 to 12:00', () => {
        const start = new Date('2024-01-15T08:00:00Z');
        const end = new Date('2024-01-15T12:00:00Z');
        expect(isWithinWorkingHours(start, end)).toBe(true);
    });

    test('should accept booking ending at 20:00', () => {
        const start = new Date('2024-01-15T19:00:00Z');
        const end = new Date('2024-01-15T20:00:00Z');
        expect(isWithinWorkingHours(start, end)).toBe(true);
    });

    test('should reject booking before 08:00', () => {
        const start = new Date('2024-01-15T07:00:00Z');
        const end = new Date('2024-01-15T09:00:00Z');
        expect(isWithinWorkingHours(start, end)).toBe(false);
    });

    test('should reject booking after 20:00', () => {
        const start = new Date('2024-01-15T19:00:00Z');
        const end = new Date('2024-01-15T21:00:00Z');
        expect(isWithinWorkingHours(start, end)).toBe(false);
    });
});

describe('Booking Rules - Overlap Detection', () => {
    test('should detect overlapping bookings', () => {
        const start1 = new Date('2024-01-15T10:00:00Z');
        const end1 = new Date('2024-01-15T12:00:00Z');
        const start2 = new Date('2024-01-15T11:00:00Z');
        const end2 = new Date('2024-01-15T13:00:00Z');
        expect(doTimesOverlap(start1, end1, start2, end2)).toBe(true);
    });

    test('should not detect non-overlapping bookings', () => {
        const start1 = new Date('2024-01-15T10:00:00Z');
        const end1 = new Date('2024-01-15T12:00:00Z');
        const start2 = new Date('2024-01-15T12:00:00Z');
        const end2 = new Date('2024-01-15T14:00:00Z');
        expect(doTimesOverlap(start1, end1, start2, end2)).toBe(false);
    });

    test('should detect complete overlap', () => {
        const start1 = new Date('2024-01-15T10:00:00Z');
        const end1 = new Date('2024-01-15T14:00:00Z');
        const start2 = new Date('2024-01-15T11:00:00Z');
        const end2 = new Date('2024-01-15T13:00:00Z');
        expect(doTimesOverlap(start1, end1, start2, end2)).toBe(true);
    });
});
