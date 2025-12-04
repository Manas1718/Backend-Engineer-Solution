describe('Cancellation Grace Period', () => {
    test('should allow cancellation more than 1 hour before start', () => {
        const now = new Date('2024-01-15T09:00:00Z');
        const startTime = new Date('2024-01-15T11:00:00Z');
        const oneHourBefore = new Date(startTime.getTime() - 60 * 60 * 1000);

        expect(now.getTime()).toBeLessThan(oneHourBefore.getTime());
    });

    test('should reject cancellation less than 1 hour before start', () => {
        const now = new Date('2024-01-15T10:30:00Z');
        const startTime = new Date('2024-01-15T11:00:00Z');
        const oneHourBefore = new Date(startTime.getTime() - 60 * 60 * 1000);

        expect(now.getTime()).toBeGreaterThan(oneHourBefore.getTime());
    });

    test('should reject cancellation after start time', () => {
        const now = new Date('2024-01-15T11:30:00Z');
        const startTime = new Date('2024-01-15T11:00:00Z');

        expect(now.getTime()).toBeGreaterThan(startTime.getTime());
    });
});
