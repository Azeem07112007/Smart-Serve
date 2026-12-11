import Booking from '../models/Booking.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import * as bookingService from '../services/booking.service.js';

export async function getBookingSlots(req, res, next) {
  try {
    const { serviceId, date } = req.query;
    if (!serviceId || !date) {
      throw new ApiError(400, 'Both serviceId and date query parameters are required.');
    }
    const result = await bookingService.getAvailableSlotsForDate(serviceId, date);
    res.status(200).json(new ApiResponse(200, result, 'Available slots fetched'));
  } catch (err) {
    next(err);
  }
}

export async function createBooking(req, res, next) {
  try {
    const booking = await bookingService.createBooking({
      customerId: req.user._id,
      ...req.body,
    });
    res.status(201).json(new ApiResponse(201, { booking }, 'Booking created successfully'));
  } catch (err) {
    next(err);
  }
}

export async function getMyBookings(req, res, next) {
  try {
    const bookings = await Booking.find({ customer: req.user._id })
      .populate('service', 'name category price durationMinutes')
      .populate('request', 'description category priority')
      .sort({ createdAt: -1 });

    res.status(200).json(new ApiResponse(200, { bookings }, 'Your bookings fetched successfully'));
  } catch (err) {
    next(err);
  }
}

export async function getBookingById(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('service', 'name category price durationMinutes description')
      .populate('customer', 'name email phone')
      .populate('request', 'description category priority status');

    if (!booking) {
      throw new ApiError(404, 'Booking not found.');
    }

    if (
      req.user.role !== 'admin' &&
      booking.customer._id.toString() !== req.user._id.toString()
    ) {
      throw new ApiError(403, 'You are not authorized to view this booking.');
    }

    res.status(200).json(new ApiResponse(200, { booking }, 'Booking fetched successfully'));
  } catch (err) {
    next(err);
  }
}

export async function cancelBooking(req, res, next) {
  try {
    const booking = await bookingService.cancelCustomerBooking(
      req.params.id,
      req.user,
      req.body?.note
    );
    res.status(200).json(new ApiResponse(200, { booking }, 'Booking cancelled successfully'));
  } catch (err) {
    next(err);
  }
}

export async function updateBookingStatus(req, res, next) {
  try {
    const booking = await bookingService.updateBookingStatusByAdmin(
      req.params.id,
      req.user,
      req.body.status,
      req.body.note
    );
    res.status(200).json(new ApiResponse(200, { booking }, 'Booking status updated successfully'));
  } catch (err) {
    next(err);
  }
}
