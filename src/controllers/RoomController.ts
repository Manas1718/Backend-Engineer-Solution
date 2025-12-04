import { Request, Response, NextFunction } from 'express';
import { RoomService } from '../services/RoomService';

export class RoomController {
    private roomService: RoomService;

    constructor() {
        this.roomService = new RoomService();
    }

    createRoom = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const room = this.roomService.createRoom(req.body);
            res.status(201).json(room);
        } catch (error) {
            next(error);
        }
    };

    listRooms = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const filters: any = {};

            if (req.query.minCapacity) {
                filters.minCapacity = parseInt(req.query.minCapacity as string, 10);
            }

            if (req.query.amenity) {
                filters.amenity = req.query.amenity as string;
            }

            const rooms = this.roomService.listRooms(filters);
            res.json(rooms);
        } catch (error) {
            next(error);
        }
    };
}
