import { Router } from 'express';
import { RoomController } from '../controllers/RoomController';
import { BookingController } from '../controllers/BookingController';
import { ReportController } from '../controllers/ReportController';

const router = Router();

const roomController = new RoomController();
const bookingController = new BookingController();
const reportController = new ReportController();

// Room routes
router.post('/rooms', roomController.createRoom);
router.get('/rooms', roomController.listRooms);

// Booking routes
router.post('/bookings', bookingController.createBooking);
router.get('/bookings', bookingController.listBookings);
router.post('/bookings/:id/cancel', bookingController.cancelBooking);

// Report routes
router.get('/reports/room-utilization', reportController.getRoomUtilization);

export default router;
