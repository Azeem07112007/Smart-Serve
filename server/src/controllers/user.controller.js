import User from '../models/User.js';
import ApiResponse from '../utils/ApiResponse.js';

export async function getProfile(req, res) {
  res.status(200).json(new ApiResponse(200, { user: req.user }, 'Profile fetched'));
}

export async function updateProfile(req, res, next) {
  try {
    const updates = {};
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.phone !== undefined) updates.phone = req.body.phone;

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.status(200).json(new ApiResponse(200, { user }, 'Profile updated successfully'));
  } catch (err) {
    next(err);
  }
}
