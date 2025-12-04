export enum BookingStatus {
    CONFIRMED = 'confirmed',
    CANCELLED = 'cancelled'
}

export interface Booking {
    id: string;
    roomId: string;
    title: string;
    organizerEmail: string;
    startTime: string; // ISO 8601
    endTime: string;   // ISO 8601
    status: BookingStatus;
    createdAt: string;
    cancelledAt?: string;
}

export interface CreateBookingRequest {
    roomId: string;
    title: string;
    organizerEmail: string;
    startTime: string;
    endTime: string;
}

export interface BookingFilters {
    roomId?: string;
    from?: string;
    to?: string;
    limit?: number;
    offset?: number;
}

export interface BookingListResponse {
    items: Booking[];
    total: number;
    limit: number;
    offset: number;
}
