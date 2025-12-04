export function isWorkingDay(date: Date): boolean {
    const dayOfWeek = date.getDay();
    return dayOfWeek >= 1 && dayOfWeek <= 5; // Monday = 1, Friday = 5
}

export function isWithinWorkingHours(startTime: Date, endTime: Date): boolean {
    const startHour = startTime.getHours();
    const startMinute = startTime.getMinutes();
    const endHour = endTime.getHours();
    const endMinute = endTime.getMinutes();

    const startMinutes = startHour * 60 + startMinute;
    const endMinutes = endHour * 60 + endMinute;

    const workStart = 8 * 60; // 08:00
    const workEnd = 20 * 60;  // 20:00

    return startMinutes >= workStart && endMinutes <= workEnd;
}

export function getDurationInMinutes(startTime: Date, endTime: Date): number {
    return (endTime.getTime() - startTime.getTime()) / (1000 * 60);
}

export function doTimesOverlap(
    start1: Date,
    end1: Date,
    start2: Date,
    end2: Date
): boolean {
    return start1 < end2 && start2 < end1;
}

export function getDayStart(date: Date): Date {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
}

export function getDayEnd(date: Date): Date {
    const d = new Date(date);
    d.setHours(23, 59, 59, 999);
    return d;
}

export function getBusinessHoursInRange(from: Date, to: Date): number {
    let totalHours = 0;
    const current = new Date(from);

    while (current < to) {
        if (isWorkingDay(current)) {
            const dayStart = new Date(current);
            dayStart.setHours(8, 0, 0, 0);

            const dayEnd = new Date(current);
            dayEnd.setHours(20, 0, 0, 0);

            const rangeStart = new Date(Math.max(from.getTime(), dayStart.getTime()));
            const rangeEnd = new Date(Math.min(to.getTime(), dayEnd.getTime()));

            if (rangeStart < rangeEnd) {
                totalHours += (rangeEnd.getTime() - rangeStart.getTime()) / (1000 * 60 * 60);
            }
        }

        current.setDate(current.getDate() + 1);
        current.setHours(0, 0, 0, 0);
    }

    return totalHours;
}
