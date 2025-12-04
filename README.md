# Meeting Room Booking Service

A REST API for managing meeting room bookings with comprehensive validation, concurrency handling, and utilization reporting.

## Features

- ✅ Room management (create, list with filtering)
- ✅ Booking creation with business rule validation
- ✅ Overlap prevention with transaction-based concurrency control
- ✅ Idempotent booking creation
- ✅ Booking cancellation with grace period
- ✅ Room utilization reports
- ✅ Comprehensive test coverage

## Prerequisites

- Node.js 18 or higher
- npm

## Setup

1. **Install dependencies:**
```bash
npm install
```

2. **Initialize the database:**
Database will be automatically created on first run at `booking.db`

## Running the Application

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm run build
npm start
```

Server runs on `http://localhost:3000` by default.

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## API Documentation

### Create Room
**POST** `/rooms`

```json
{
  "name": "Conference Room A",
  "capacity": 10,
  "floor": 1,
  "amenities": ["projector", "whiteboard"]
}
```

**Response:** 201 Created
```json
{
  "id": "uuid",
  "name": "Conference Room A",
  "capacity": 10,
  "floor": 1,
  "amenities": ["projector", "whiteboard"],
  "createdAt": "2024-01-15T10:00:00.000Z"
}
```

**Constraints:**
- `name` must be unique (case-insensitive)
- `capacity` must be positive

---

### List Rooms
**GET** `/rooms`

**Query Parameters:**
- `minCapacity` (optional): Filter rooms with capacity >= value
- `amenity` (optional): Filter rooms that include this amenity

**Response:** 200 OK
```json
[
  {
    "id": "uuid",
    "name": "Conference Room A",
    "capacity": 10,
    "floor": 1,
    "amenities": ["projector"],
    "createdAt": "2024-01-15T10:00:00.000Z"
  }
]
```

---

### Create Booking
**POST** `/bookings`

**Headers:**
- `Idempotency-Key` (optional): Unique key to prevent duplicate bookings

```json
{
  "roomId": "uuid",
  "title": "Team Meeting",
  "organizerEmail": "john@example.com",
  "startTime": "2024-01-15T10:00:00Z",
  "endTime": "2024-01-15T11:00:00Z"
}
```

**Response:** 201 Created
```json
{
  "id": "uuid",
  "roomId": "uuid",
  "title": "Team Meeting",
  "organizerEmail": "john@example.com",
  "startTime": "2024-01-15T10:00:00Z",
  "endTime": "2024-01-15T11:00:00Z",
  "status": "confirmed",
  "createdAt": "2024-01-15T09:00:00.000Z"
}
```

**Business Rules:**
- Bookings only allowed Mon-Fri, 08:00-20:00
- Duration must be 15 minutes to 4 hours
- No overlapping confirmed bookings for same room
- `startTime` must be before `endTime`

**Error Responses:**
- `400 ValidationError`: Invalid input or business rule violation
- `404 NotFoundError`: Unknown room
- `409 ConflictError`: Overlapping booking exists

---

### List Bookings
**GET** `/bookings`

**Query Parameters:**
- `roomId` (optional): Filter by room
- `from` (optional): Filter bookings ending after this time (ISO-8601)
- `to` (optional): Filter bookings starting before this time (ISO-8601)
- `limit` (optional): Page size (default: 50)
- `offset` (optional): Offset for pagination (default: 0)

**Response:** 200 OK
```json
{
  "items": [...bookings],
  "total": 100,
  "limit": 50,
  "offset": 0
}
```

---

### Cancel Booking
**POST** `/bookings/:id/cancel`

**Response:** 200 OK
```json
{
  "id": "uuid",
  "status": "cancelled",
  "cancelledAt": "2024-01-15T09:30:00.000Z",
  ...
}
```

**Business Rules:**
- Can only cancel up to 1 hour before `startTime`
- Returns 400 if attempting to cancel within grace period
- Cancelling already cancelled booking returns existing booking

---

### Room Utilization Report
**GET** `/reports/room-utilization`

**Query Parameters:** (required)
- `from`: Start of report range (ISO-8601)
- `to`: End of report range (ISO-8601)

**Response:** 200 OK
```json
[
  {
    "roomId": "uuid",
    "roomName": "Conference Room A",
    "totalBookingHours": 12.5,
    "utilizationPercent": 0.45
  }
]
```

**Calculation:**
- `totalBookingHours`: Sum of confirmed booking hours in business hours (Mon-Fri, 08:00-20:00)
- `utilizationPercent`: `totalBookingHours / totalBusinessHours` in range
- Handles partial overlaps and edge cases

---

## Error Format

All errors return consistent JSON:
```json
{
  "error": "ValidationError",
  "message": "startTime must be before endTime"
}
```

## Architecture

The application follows a layered architecture:

```
src/
├── models/          # TypeScript interfaces
├── repositories/    # Database operations
├── services/        # Business logic
├── controllers/     # HTTP request handlers
├── routes/          # Route definitions
├── middleware/      # Error handling
├── utils/           # Validation & date utilities
└── __tests__/       # Unit & integration tests
```

## Design Decisions

See [DESIGN.md](DESIGN.md) for detailed explanations of:
- Data model and schema
- Overlap prevention strategy
- Idempotency implementation
- Concurrency handling
- Utilization calculation formula

## License

ISC
