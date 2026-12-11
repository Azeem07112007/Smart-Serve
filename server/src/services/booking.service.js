import Booking, { ACTIVE_BOOKING_STATUSES } from '../models/Booking.js';
import Service from '../models/Service.js';
import Request from '../models/Request.js';
import ApiError from '../utils/ApiError.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const ADMIN_TRANSITIONS = {
  Pending: ['Confirmed', 'Rejected', 'Cancelled'],
  Confirmed: ['In Progress', 'Completed', 'Cancelled'],
  'In Progress': ['Completed', 'Cancelled'],
  Rejected: [],
  Completed: [],
  Cancelled: [],
};

const CUSTOMER_CANCELLABLE_STATUSES = ['Pending', 'Confirmed'];

function getWeekdayShort(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(dt.getTime())) {
    throw new ApiError(400, 'Invalid appointment date.');
  }
  return WEEKDAYS[dt.getUTCDay()];
}

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

export async function getAvailableSlotsForDate(serviceId, appointmentDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) {
    throw new ApiError(400, 'Date must be in YYYY-MM-DD format.');
  }

  const service = await Service.findById(serviceId);
  if (!service) {
    throw new ApiError(404, 'Service not found.');
  }

  if (!service.isAvailable) {
    return { available: false, slots: [], bookedSlots: [], reason: 'Service is currently unavailable.' };
  }

  const weekday = getWeekdayShort(appointmentDate);
  if (!service.availableDays.includes(weekday)) {
    return {
      available: false,
      slots: [],
      bookedSlots: [],
      reason: `Service is not available on ${weekday}.`,
    };
  }

  const activeBookings = await Booking.find({
    service: serviceId,
    appointmentDate,
    status: { $in: ACTIVE_BOOKING_STATUSES },
  }).select('timeSlot');

  const bookedSlots = activeBookings.map((b) => b.timeSlot);
  const availableSlots = service.timeSlots.filter((slot) => !bookedSlots.includes(slot));

  return {
    available: availableSlots.length > 0,
    slots: availableSlots,
    allSlots: service.timeSlots,
    bookedSlots,
  };
}

export async function createBooking({
  customerId,
  serviceId,
  requestId,
  appointmentDate,
  timeSlot,
  notes,
}) {
  if (appointmentDate < getTodayDateString()) {
    throw new ApiError(400, 'Appointment date cannot be in the past.');
  }

  const service = await Service.findById(serviceId);
  if (!service) {
    throw new ApiError(404, 'Selected service not found.');
  }
  if (!service.isAvailable) {
    throw new ApiError(400, 'Selected service is currently unavailable.');
  }

  const weekday = getWeekdayShort(appointmentDate);
  if (!service.availableDays.includes(weekday)) {
    throw new ApiError(400, `${service.name} is not available on ${weekday}.`);
  }

  if (!service.timeSlots.includes(timeSlot)) {
    throw new ApiError(400, `Time slot ${timeSlot} is not valid for this service.`);
  }

  const existingConflict = await Booking.findOne({
    service: serviceId,
    appointmentDate,
    timeSlot,
    status: { $in: ACTIVE_BOOKING_STATUSES },
  });

  if (existingConflict) {
    throw new ApiError(409, 'This service time slot is already booked. Please choose another slot.');
  }

  let linkedRequest = null;
  if (requestId) {
    linkedRequest = await Request.findById(requestId);
    if (!linkedRequest) {
      throw new ApiError(404, 'Referenced service request not found.');
    }
    if (linkedRequest.customer.toString() !== customerId.toString()) {
      throw new ApiError(403, 'You cannot link another user’s service request.');
    }
  }

  const booking = await Booking.create({
    customer: customerId,
    service: serviceId,
    request: linkedRequest ? linkedRequest._id : null,
    appointmentDate,
    timeSlot,
    notes: notes || '',
    status: 'Pending',
    statusHistory: [
      {
        status: 'Pending',
        changedBy: customerId,
        note: 'Booking created',
      },
    ],
  });

  if (linkedRequest) {
    linkedRequest.status = 'booked';
    await linkedRequest.save();
  }

  return Booking.findById(booking._id)
    .populate('service', 'name category price durationMinutes')
    .populate('customer', 'name email phone')
    .populate('request', 'description category priority');
}

export async function cancelCustomerBooking(bookingId, user, note = 'Cancelled by customer') {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  if (user.role !== 'admin' && booking.customer.toString() !== user._id.toString()) {
    throw new ApiError(403, 'You are not authorized to cancel this booking.');
  }

  if (!CUSTOMER_CANCELLABLE_STATUSES.includes(booking.status)) {
    throw new ApiError(
      400,
      `Cannot cancel a booking with status "${booking.status}".`
    );
  }

  booking.status = 'Cancelled';
  booking.statusHistory.push({
    status: 'Cancelled',
    changedBy: user._id,
    note,
  });

  await booking.save();

  return Booking.findById(booking._id)
    .populate('service', 'name category price durationMinutes')
    .populate('customer', 'name email phone');
}

export async function updateBookingStatusByAdmin(bookingId, adminUser, nextStatus, note = '') {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  const allowedNext = ADMIN_TRANSITIONS[booking.status] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw new ApiError(
      400,
      `Invalid status transition from "${booking.status}" to "${nextStatus}".`
    );
  }

  booking.status = nextStatus;
  booking.statusHistory.push({
    status: nextStatus,
    changedBy: adminUser._id,
    note: note || `Status updated to ${nextStatus}`,
  });

  await booking.save();

  return Booking.findById(booking._id)
    .populate('service', 'name category price durationMinutes')
    .populate('customer', 'name email phone');
}
