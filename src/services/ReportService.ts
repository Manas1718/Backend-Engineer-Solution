import { BookingRepository } from '../repositories/BookingRepository';
import { RoomRepository } from '../repositories/RoomRepository';
import { ValidationError } from '../utils/errors';
import { validateISO8601 } from '../utils/validation';
import { getBusinessHoursInRange, doTimesOverlap } from '../utils/dateUtils';

export interface RoomUtilization {
    roomId: string;
    roomName: string;
    totalBookingHours: number;
    utilizationPercent: number;
}

export class ReportService {
    private bookingRepository: BookingRepository;
    private roomRepository: RoomRepository;

    constructor() {
        this.bookingRepository = new BookingRepository();
        this.roomRepository = new RoomRepository();
    }

    getRoomUtilization(fromStr: string, toStr: string): RoomUtilization[] {
        validateISO8601(fromStr);
        validateISO8601(toStr);

        const from = new Date(fromStr);
        const to = new Date(toStr);

        if (from >= to) {
            throw new ValidationError('from must be before to');
        }

        const rooms = this.roomRepository.findAll();
        const utilizations: RoomUtilization[] = [];

        for (const room of rooms) {
            const bookings = this.bookingRepository.findByRoomAndTimeRange(
                room.id,
                fromStr,
                toStr
            );

            let totalBookingHours = 0;

            for (const booking of bookings) {
                const bookingStart = new Date(booking.startTime);
                const bookingEnd = new Date(booking.endTime);

                // Calculate overlap with the report range
                const overlapStart = new Date(Math.max(bookingStart.getTime(), from.getTime()));
                const overlapEnd = new Date(Math.min(bookingEnd.getTime(), to.getTime()));

                if (overlapStart < overlapEnd) {
                    const overlapHours = getBusinessHoursInRange(overlapStart, overlapEnd);
                    totalBookingHours += overlapHours;
                }
            }

            const totalBusinessHours = getBusinessHoursInRange(from, to);
            const utilizationPercent = totalBusinessHours > 0
                ? (totalBookingHours / totalBusinessHours)
                : 0;

            utilizations.push({
                roomId: room.id,
                roomName: room.name,
                totalBookingHours: parseFloat(totalBookingHours.toFixed(2)),
                utilizationPercent: parseFloat(utilizationPercent.toFixed(4))
            });
        }

        return utilizations;
    }
}
