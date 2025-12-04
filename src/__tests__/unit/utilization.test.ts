import { getBusinessHoursInRange } from '../../utils/dateUtils';

describe('Utilization Calculations', () => {
    test('should calculate business hours for a single day', () => {
        const from = new Date('2024-01-15T08:00:00Z'); // Monday
        const to = new Date('2024-01-15T20:00:00Z');
        const hours = getBusinessHoursInRange(from, to);
        expect(hours).toBe(12);
    });

    test('should calculate business hours for a full week', () => {
        const from = new Date('2024-01-15T08:00:00Z'); // Monday
        const to = new Date('2024-01-19T20:00:00Z');   // Friday
        const hours = getBusinessHoursInRange(from, to);
        expect(hours).toBe(60); // 5 days * 12 hours
    });

    test('should exclude weekends', () => {
        const from = new Date('2024-01-15T08:00:00Z'); // Monday
        const to = new Date('2024-01-21T20:00:00Z');   // Sunday
        const hours = getBusinessHoursInRange(from, to);
        expect(hours).toBe(60); // Only 5 weekdays
    });

    test('should handle partial day overlap', () => {
        const from = new Date('2024-01-15T10:00:00Z'); // Monday 10:00
        const to = new Date('2024-01-15T14:00:00Z');   // Monday 14:00
        const hours = getBusinessHoursInRange(from, to);
        expect(hours).toBe(4);
    });

    test('should handle booking starting before business hours', () => {
        const from = new Date('2024-01-15T06:00:00Z'); // Before 08:00
        const to = new Date('2024-01-15T10:00:00Z');
        const hours = getBusinessHoursInRange(from, to);
        expect(hours).toBe(2); // Only 08:00-10:00
    });

    test('should handle booking ending after business hours', () => {
        const from = new Date('2024-01-15T18:00:00Z');
        const to = new Date('2024-01-15T22:00:00Z'); // After 20:00
        const hours = getBusinessHoursInRange(from, to);
        expect(hours).toBe(2); // Only 18:00-20:00
    });

    test('should return 0 for weekend-only range', () => {
        const from = new Date('2024-01-20T08:00:00Z'); // Saturday
        const to = new Date('2024-01-21T20:00:00Z');   // Sunday
        const hours = getBusinessHoursInRange(from, to);
        expect(hours).toBe(0);
    });
});
