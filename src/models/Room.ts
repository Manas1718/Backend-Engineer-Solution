export interface Room {
    id: string;
    name: string;
    capacity: number;
    floor: number;
    amenities: string[];
    createdAt: string;
}

export interface CreateRoomRequest {
    name: string;
    capacity: number;
    floor: number;
    amenities: string[];
}

export interface RoomFilters {
    minCapacity?: number;
    amenity?: string;
}
