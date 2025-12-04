# Meeting Room Booking Service - Design Document

## Data Model

### Tables

#### rooms
- `id` (TEXT, PRIMARY KEY): Unique room identifier (UUID)
- `name` (TEXT, UNIQUE COLLATE NOCASE): Room name (case-insensitive unique)
- `capacity` (INTEGER, CHECK > 0): Number of people the room can hold
- `floor` (INTEGER): Floor number
- `amenities` (TEXT): JSON array of amenities
- `created_at` (TEXT): ISO-8601 timestamp

#### bookings
- `id` (TEXT, PRIMARY KEY): Unique booking identifier (UUID)
- `room_id` (TEXT, FOREIGN KEY): Reference to rooms table
- `title` (TEXT): Meeting title
- `organizer_email` (TEXT): Organizer's email
- `start_time` (TEXT): ISO-8601 timestamp
- `end_time` (TEXT): ISO-8601 timestamp
- `status` (TEXT, CHECK IN ('confirmed', 'cancelled')): Booking status
- `created_at` (TEXT): ISO-8601 timestamp
- `cancelled_at` (TEXT, nullable): ISO-8601 timestamp when cancelled

**Indexes:**
- `idx_bookings_room_time` on (room_id, start_time, end_time, status) for efficient overlap queries

#### idempotency_keys
- `idempotency_key` (TEXT): Client-provided idempotency key
- `organizer_email` (TEXT): Organizer's email
- `booking_id` (TEXT, FOREIGN KEY): Reference to created booking
- `created_at` (TEXT): ISO-8601 timestamp

**Primary Key:** (idempotency_key, organizer_email) - allows different organizers to use same key

## How Overlap Prevention Works

### Database Transactions
We use SQLite transactions to prevent race conditions when creating bookings:

```typescript
const transaction = db.transaction(() => {
  // 1. Check for overlapping confirmed bookings
  const overlapping = findOverlapping(roomId, startTime, endTime);
  if (overlapping.length > 0) {
    throw new ConflictError('Overlapping booking exists');
  }
  
  // 2. Create the booking
  booking = create(request);
  
  // 3. Save idempotency key if provided
  if (idempotencyKey) {
    saveIdempotencyKey(idempotencyKey, organizerEmail, booking.id);
  }
});

transaction(); // Execute atomically
```

### Overlap Detection Logic
Two bookings overlap if: `start1 < end2 AND start2 < end1`

Query for overlapping bookings:
```sql
SELECT * FROM bookings
WHERE room_id = ?
  AND status = 'confirmed'
  AND start_time < ?  -- new end time
  AND end_time > ?    -- new start time
```

Cancelled bookings are excluded by filtering `status = 'confirmed'`.

## Error Handling Strategy

### Custom Error Classes
- `ValidationError` (400): Invalid input or business rule violation
- `NotFoundError` (404): Resource not found
- `ConflictError` (409): Overlapping booking or duplicate resource

### Consistent Error Format
```json
{
  "error": "ValidationError",
  "message": "startTime must be before endTime"
}
```

### Error Handling Flow
1. Controllers catch errors from services
2. Pass errors to `next()` middleware
3. `errorHandler` middleware formats and sends response

## Idempotency Implementation

### Purpose
Prevent duplicate bookings when clients retry failed requests due to network issues.

### Mechanism
1. Client sends `Idempotency-Key` header with unique value per organizer
2. Server checks if key exists for this organizer in `idempotency_keys` table
3. If exists, return the previously created booking
4. If not, create booking and save key atomically in transaction

### Unique Constraint
Primary key is `(idempotency_key, organizer_email)`, allowing:
- Same organizer can't create duplicate bookings with same key
- Different organizers can use the same idempotency key

### Concurrent Request Handling
If two identical requests arrive simultaneously:
1. Both enter transaction
2. First one succeeds and commits
3. Second one detects unique constraint violation on idempotency key
4. Catches exception and fetches the existing booking created by first request
5. Returns same booking to both clients

## Concurrency Handling

### Transaction Isolation
SQLite uses serializable transaction isolation by default, ensuring:
- No lost updates
- No dirty reads
- No phantom reads

### Race Condition Prevention
1. **Overlapping Bookings**: Transaction ensures overlap check and insert are atomic
2. **Idempotent Creation**: Unique constraint on (idempotency_key, organizer_email) prevents duplicates
3. **Cancellation**: Uses WHERE clause to only cancel confirmed bookings

## Utilization Calculation

### Formula
```
utilizationPercent = totalBookedHours / totalBusinessHours
```

### Business Hours
- Monday to Friday
- 08:00 to 20:00 (12 hours per day)
- 60 hours per week

### Edge Cases Handled

#### 1. Partial Day Overlaps
If booking is 10:00-14:00 but report range is 12:00-16:00:
- Only count 12:00-14:00 (2 hours)

#### 2. Booking Outside Business Hours
If booking is 06:00-22:00:
- Only count 08:00-20:00 (12 hours)

#### 3. Weekend Overlaps
If report range includes Saturday/Sunday:
- Exclude weekend days from business hours calculation
- Exclude weekend portions from booking hours

#### 4. Cancelled Bookings
Only `status = 'confirmed'` bookings count toward utilization.

### Calculation Steps
1. For each room, find all confirmed bookings in date range
2. For each booking:
   - Calculate overlap with report range
   - Count only business hours (Mon-Fri, 08:00-20:00) within overlap
3. Sum all booking hours
4. Calculate total business hours in report range
5. Return percentage: `(bookedHours / businessHours)`

### Assumptions
- All times are in UTC
- Business hours are consistent across all rooms
- No holidays or special closures
- Partial hour bookings are counted accurately (no rounding)
