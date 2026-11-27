import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import { UnauthorizedError } from '../utils/errors';
import { config } from '../config/env';
import { createLogger } from '../utils/logger';
import { EmailService } from './emailService';

const logger = createLogger('AuthService');
const userRepository = AppDataSource.getRepository(User);

interface LoginInput {
  email: string;
  password: string;
}

interface TokenPayload {
  userId: number;
  email: string;
}

interface AuthResponse {
  token: string;
  user: {
    id: number;
    email: string;
    isVerified: boolean;
  };
}

export class AuthService {
  static async login(input: LoginInput): Promise<AuthResponse> {
    const { email, password } = input;

    const user = await userRepository.findOne({
      where: { email },
      select: {
        id: true,
        email: true,
        password: true,
        isActive: true,
        isVerified: true,
      },
    });

    if (!user) {
      logger.warn('Login attempt with non-existent email', { email });
      throw new UnauthorizedError('Invalid email or password');
    }

    // Check if email is verified
    if (!user.isVerified) {
      logger.warn('Login attempt for unverified account', { email });
      throw new UnauthorizedError(
        'Please verify your email address before logging in. Check your inbox for the verification link.'
      );
    }

    if (!user.isActive) {
      logger.warn('Login attempt for inactive account', { email });
      throw new UnauthorizedError('Account is deactivated');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      logger.warn('Login attempt with wrong password', { email });
      throw new UnauthorizedError('Invalid email or password');
    }

    const tokenPayload: TokenPayload = {
      userId: user.id,
      email: user.email,
    };

    const token = jwt.sign(tokenPayload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
    });

    logger.info('User logged in successfully', { userId: user.id, email });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        isVerified: user.isVerified,
      },
    };
  }

  static async verifyToken(token: string): Promise<TokenPayload> {
    try {
      const decoded = jwt.verify(token, config.jwt.secret, {
        algorithms: ['HS256'],
      }) as TokenPayload;
      return decoded;
    } catch (error) {
      const err = error as { name?: string };
      if (err.name === 'TokenExpiredError') {
        throw new UnauthorizedError('Token has expired');
      }
      if (err.name === 'JsonWebTokenError') {
        throw new UnauthorizedError('Invalid token');
      }
      throw new UnauthorizedError('Authentication failed');
    }
  }

  static async getUserFromToken(token: string): Promise<User> {
    const decoded = await this.verifyToken(token);

    const user = await userRepository.findOne({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        isActive: true,
        isVerified: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    if (!user.isActive) {
      throw new UnauthorizedError('Account is deactivated');
    }

    return user;
  }

  static async sendVerificationEmail(userId: number): Promise<void> {
    const user = await userRepository.findOne({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        isVerified: true,
      },
    });

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    if (user.isVerified) {
      throw new UnauthorizedError('Email is already verified');
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await userRepository.update(user.id, {
      verificationToken: token,
      verificationTokenExpiry: expiresAt,
    } as Partial<User>);

    await EmailService.sendVerificationEmail(user.email, token);
  }

  static async verifyEmail(token: string): Promise<void> {
    const user = await userRepository.findOne({
      where: { verificationToken: token } as Record<string, unknown>,
      select: {
        id: true,
        verificationTokenExpiry: true,
      } as Record<string, boolean>,
    });

    const expiry = (user as { verificationTokenExpiry?: Date | null } | null)
      ?.verificationTokenExpiry;

    if (!user || !expiry || expiry < new Date()) {
      throw new UnauthorizedError('Invalid or expired verification token');
    }

    await userRepository.update(user.id, {
      isVerified: true,
      verificationToken: null,
      verificationTokenExpiry: null,
    } as Partial<User>);
  }

  static async forgotPassword(email: string): Promise<void> {
    const user = await userRepository.findOne({
      where: { email },
      select: {
        id: true,
        email: true,
      },
    });

    if (!user) {
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await userRepository.update(user.id, {
      resetPasswordToken: token,
      resetPasswordExpiry: expiresAt,
    } as Partial<User>);

    await EmailService.sendPasswordResetEmail(user.email, token);
  }

  static async resetPassword(token: string, newPassword: string): Promise<void> {
    const user = await userRepository.findOne({
      where: { resetPasswordToken: token } as Record<string, unknown>,
      select: {
        id: true,
        resetPasswordExpiry: true,
      } as Record<string, boolean>,
    });

    const expiry = (user as { resetPasswordExpiry?: Date | null } | null)
      ?.resetPasswordExpiry;

    if (!user || !expiry || expiry < new Date()) {
      throw new UnauthorizedError('Invalid or expired reset token');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await userRepository.update(user.id, {
      password: hashedPassword,
      resetPasswordToken: null,
      resetPasswordExpiry: null,
    } as Partial<User>);
  }
}