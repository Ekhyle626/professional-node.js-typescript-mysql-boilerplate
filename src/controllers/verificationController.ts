import { Request, Response } from 'express';
import { VerificationService } from '../services/verificationService';
import { createLogger } from '../utils/logger';

const logger = createLogger('VerificationController');

export class VerificationController {
  /**
   * POST /api/auth/register
   */
  static async register(req: Request, res: Response) {
    const result = await VerificationService.register(req.body);

    logger.info('User registered', { email: req.body.email });
    res.status(201).json({
      success: true,
      message: result.message,
      data: result,
    });
  }

  /**
   * GET /api/auth/verify-email?token=abc123
   */
  static async verifyEmail(req: Request, res: Response) {
    const { token } = req.query;

    if (!token || typeof token !== 'string') {
      throw new Error('Invalid verification token');
    }

    const result = await VerificationService.verifyEmail(token);

    res.status(200).json({
      success: true,
      message: result.message,
      data: null,
    });
  }

  /**
   * POST /api/auth/resend-verification
   */
  static async resendVerification(req: Request, res: Response) {
    const { email } = req.body;

    const result = await VerificationService.resendVerification(email);

    res.status(200).json({
      success: true,
      message: result.message,
      data: null,
    });
  }

  /**
   * POST /api/auth/forgot-password
   */
  static async forgotPassword(req: Request, res: Response) {
    const { email } = req.body;

    // Always return success (security!)
    const result = await VerificationService.forgotPassword(email);

    res.status(200).json({
      success: true,
      message: result.message,
      data: null,
    });
  }

  /**
   * POST /api/auth/reset-password
   */
  static async resetPassword(req: Request, res: Response) {
    const { token, newPassword } = req.body;

    const result = await VerificationService.resetPassword(token, newPassword);

    res.status(200).json({
      success: true,
      message: result.message,
      data: null,
    });
  }
}