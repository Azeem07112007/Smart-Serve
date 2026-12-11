import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists.');
    }

    const user = await User.create({
      name,
      email,
      password,
      phone,
      role: 'customer',
    });

    const token = signToken(user);

    res.status(201).json(
      new ApiResponse(
        201,
        {
          token,
          user,
        },
        'Registration successful'
      )
    );
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    if (!user.isActive) {
      throw new ApiError(403, 'Your account has been deactivated.');
    }

    const token = signToken(user);
    const safeUser = user.toJSON();

    res.status(200).json(
      new ApiResponse(
        200,
        {
          token,
          user: safeUser,
        },
        'Login successful'
      )
    );
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res) {
  res.status(200).json(new ApiResponse(200, { user: req.user }, 'Authenticated user fetched'));
}
