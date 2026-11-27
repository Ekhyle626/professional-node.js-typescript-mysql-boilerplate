import { Request, Response } from 'express';
import { AuthService } from '../services/authService';
import { UnauthorizedError } from '../utils/errors';
import { createLogger } from '../utils/logger';

const logger = createLogger('AuthController');

export class AuthController {
  /**
   * POST /api/auth/login
   */
  static async login(req: Request, res: Response) {
    const { email, password } = req.body;

    const authResponse = await AuthService.login({ email, password });

    logger.info('Login successful', { userId: authResponse.user.id });
    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: authResponse,
    });
  }

  /**
   * GET /api/auth/me - Get current user from token
   */
  static async getMe(req: Request, res: Response) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('No token provided');
    }

    const token = authHeader.split(' ')[1];
    const user = await AuthService.getUserFromToken(token);

    res.status(200).json({
      success: true,
      data: user,
    });
  }

  /**
   * POST /api/auth/send-verification - Send verification email to authenticated user
   */
  static async sendVerificationEmail(req: Request, res: Response) {
    const userId = Number(req.user?.userId);

    if (!userId || Number.isNaN(userId)) {
      throw new UnauthorizedError('Invalid or missing user in token');
    }

    await AuthService.sendVerificationEmail(userId);

    res.status(200).json({
      success: true,
      message: 'Verification email sent',
    });
  }

  /**
   * GET /api/auth/verify-email?token=... - Verify email address using token
   */
  static async verifyEmail(req: Request, res: Response) {
    const token = String(req.query.token ?? '');

    if (!token) {
      throw new UnauthorizedError('Verification token is required');
    }

    await AuthService.verifyEmail(token);

    res.status(200).json({
      success: true,
      message: 'Email verified successfully',
    });
  }

  /**
   * POST /api/auth/forgot-password - Request password reset email
   */
  static async forgotPassword(req: Request, res: Response) {
    const email = String(req.body?.email ?? '');

    if (!email) {
      throw new UnauthorizedError('Email is required');
    }

    await AuthService.forgotPassword(email);

    res.status(200).json({
      success: true,
      message:
        'If an account with that email exists, a password reset link has been sent',
    });
  }

  /**
   * POST /api/auth/reset-password - Reset password using token
   */
  static async resetPassword(req: Request, res: Response) {
    const token = String(req.body?.token ?? '');
    const newPassword = String(
      req.body?.newPassword ?? req.body?.password ?? ''
    );

    if (!token || !newPassword) {
      throw new UnauthorizedError('Token and new password are required');
    }

    await AuthService.resetPassword(token, newPassword);

    res.status(200).json({
      success: true,
      message: 'Password reset successfully',
    });
  }
}