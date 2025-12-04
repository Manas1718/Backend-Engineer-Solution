import { RoomRepository } from '../repositories/RoomRepository';
import { Room, CreateRoomRequest, RoomFilters } from '../models/Room';
import { ValidationError, ConflictError } from '../utils/errors';
import { validatePositiveInteger, validateNonEmptyString } from '../utils/validation';

export class RoomService {
    private roomRepository: RoomRepository;

    constructor() {
        this.roomRepository = new RoomRepository();
    }

    createRoom(request: CreateRoomRequest): Room {
        // Validate input
        validateNonEmptyString(request.name, 'name');
        validatePositiveInteger(request.capacity, 'capacity');

        if (!Number.isInteger(request.floor)) {
            throw new ValidationError('floor must be an integer');
        }

        if (!Array.isArray(request.amenities)) {
            throw new ValidationError('amenities must be an array');
        }

        // Check for duplicate name (case-insensitive)
        const existing = this.roomRepository.findByName(request.name);
        if (existing) {
            throw new ConflictError(`Room with name '${request.name}' already exists`);
        }

        return this.roomRepository.create(request);
    }

    listRooms(filters?: RoomFilters): Room[] {
        if (filters?.minCapacity !== undefined) {
            validatePositiveInteger(filters.minCapacity, 'minCapacity');
        }

        return this.roomRepository.findAll(filters);
    }

    getRoomById(id: string): Room {
        const room = this.roomRepository.findById(id);
        if (!room) {
            throw new ValidationError('Unknown room');
        }
        return room;
    }
}
