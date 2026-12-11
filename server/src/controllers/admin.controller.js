import User from '../models/User.js';
import Service from '../models/Service.js';
import Booking from '../models/Booking.js';
import Request from '../models/Request.js';
import ApiResponse from '../utils/ApiResponse.js';

export async function getDashboard(_req, res, next) {
  try {
    const [
      totalCustomers,
      totalServices,
      totalBookings,
      pendingBookings,
      completedBookings,
      totalRequests,
      recentBookings,
    ] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      Service.countDocuments(),
      Booking.countDocuments(),
      Booking.countDocuments({ status: 'Pending' }),
      Booking.countDocuments({ status: 'Completed' }),
      Request.countDocuments(),
      Booking.find()
        .populate('customer', 'name email')
        .populate('service', 'name category price')
        .sort({ createdAt: -1 })
        .limit(8),
    ]);

    res.status(200).json(
      new ApiResponse(
        200,
        {
          stats: {
            totalCustomers,
            totalServices,
            totalBookings,
            pendingBookings,
            completedBookings,
            totalRequests,
          },
          recentBookings,
        },
        'Admin dashboard data fetched'
      )
    );
  } catch (err) {
    next(err);
  }
}

export async function getAdminBookings(req, res, next) {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status;
    }

    const bookings = await Booking.find(filter)
      .populate('customer', 'name email phone')
      .populate('service', 'name category price durationMinutes')
      .populate('request', 'description category priority')
      .sort({ createdAt: -1 });

    res.status(200).json(new ApiResponse(200, { bookings }, 'Admin bookings fetched'));
  } catch (err) {
    next(err);
  }
}

export async function getAdminCustomers(_req, res, next) {
  try {
    const customers = await User.find({ role: 'customer' }).sort({ createdAt: -1 });
    res.status(200).json(new ApiResponse(200, { customers }, 'Customers fetched'));
  } catch (err) {
    next(err);
  }
}

export async function getAdminRequests(_req, res, next) {
  try {
    const requests = await Request.find()
      .populate('customer', 'name email phone')
      .populate('aiRecommendation')
      .sort({ createdAt: -1 });

    res.status(200).json(new ApiResponse(200, { requests }, 'Requests fetched'));
  } catch (err) {
    next(err);
  }
}
