import { Request, Response, NextFunction } from 'express';
import { BookingService } from '../services/BookingService';

export class BookingController {
    private bookingService: BookingService;

    constructor() {
        this.bookingService = new BookingService();
    }

    createBooking = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const idempotencyKey = req.headers['idempotency-key'] as string | undefined;
            const booking = this.bookingService.createBooking(req.body, idempotencyKey);
            res.status(201).json(booking);
        } catch (error) {
            next(error);
        }
    };

    listBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const filters: any = {
                roomId: req.query.roomId as string | undefined,
                from: req.query.from as string | undefined,
                to: req.query.to as string | undefined,
                limit: req.query.limit ? parseInt(req.query.limit as string, 10) : undefined,
                offset: req.query.offset ? parseInt(req.query.offset as string, 10) : undefined
            };

            const result = this.bookingService.listBookings(filters);
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    cancelBooking = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const booking = this.bookingService.cancelBooking(req.params.id);
            res.json(booking);
        } catch (error) {
            next(error);
        }
    };
}
