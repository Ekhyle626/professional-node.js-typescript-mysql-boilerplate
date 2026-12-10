import { Repository } from 'typeorm';
import bcrypt from 'bcryptjs';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import {
  NotFoundError,
  ConflictError,
  ValidationError,
} from '../utils/errors';
import { createLogger } from '../utils/logger';

const logger = createLogger('UserService');

export interface CreateUserInput {
  email: string;
  password: string;
  name?: string;
  firstName?: string;
  lastName?: string;
}

export interface UpdateUserInput {
  email?: string;
  name?: string;
  firstName?: string;
  lastName?: string;
}

function parseUserId(id: string): number {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new ValidationError('Invalid user ID');
  }
  return numericId;
}

function resolveFullName(input: {
  name?: string;
  firstName?: string;
  lastName?: string;
}): string {
  if (input.name?.trim()) {
    return input.name.trim();
  }
  const combined = [input.firstName?.trim(), input.lastName?.trim()]
    .filter(Boolean)
    .join(' ')
    .trim();
  return combined;
}

export class UserService {
  private userRepository: Repository<User>;

  constructor() {
    this.userRepository = AppDataSource.getRepository(User);
  }

  async createUser(input: CreateUserInput): Promise<Omit<User, 'password'>> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existingUser = await this.userRepository.findOne({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      logger.warn(`Attempt to create user with existing email: ${input.email}`);
      throw new ConflictError('Email already registered');
    }

    const fullName = resolveFullName(input);
    if (!fullName) {
      throw new ValidationError(
        'Provide a name or both firstName and lastName'
      );
    }

    const hashedPassword = await bcrypt.hash(input.password, 12);

    const user = this.userRepository.create({
      email: normalizedEmail,
      password: hashedPassword,
      name: fullName,
    } as Partial<User>);

    const savedUser = await this.userRepository.save(user);
    logger.info(`User created successfully: ${savedUser.id}`);

    const { password: _, ...userWithoutPassword } = savedUser;
    return userWithoutPassword;
  }

  async getUserById(id: string): Promise<Omit<User, 'password'>> {
    const numericId = parseUserId(id);

    const user = await this.userRepository.findOne({
      where: { id: numericId },
    });

    if (!user) {
      throw new NotFoundError('User', id);
    }

    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async getAllUsers(
    page = 1,
    limit = 10
  ): Promise<{
    users: Omit<User, 'password'>[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const skip = (safePage - 1) * safeLimit;

    const [users, total] = await this.userRepository.findAndCount({
      skip,
      take: safeLimit,
      order: { createdAt: 'DESC' },
    });

    const sanitizedUsers = users.map(({ password: _, ...rest }) => rest);

    return {
      users: sanitizedUsers,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    };
  }

  async updateUser(
    id: string,
    input: UpdateUserInput
  ): Promise<Omit<User, 'password'>> {
    const numericId = parseUserId(id);
    const user = await this.userRepository.findOne({ where: { id: numericId } });

    if (!user) {
      throw new NotFoundError('User', id);
    }

    if (input.email && input.email.trim().toLowerCase() !== user.email) {
      const normalizedEmail = input.email.trim().toLowerCase();
      const existingEmail = await this.userRepository.findOne({
        where: { email: normalizedEmail },
      });

      if (existingEmail) {
        throw new ConflictError('Email already in use');
      }
      user.email = normalizedEmail;
    }

    const updatedName = resolveFullName(input);
    if (updatedName) {
      (user as User & { name?: string }).name = updatedName;
    }

    const updatedUser = await this.userRepository.save(user);
    logger.info(`User updated successfully: ${updatedUser.id}`);

    const { password: _, ...userWithoutPassword } = updatedUser;
    return userWithoutPassword;
  }

  async deleteUser(id: string): Promise<void> {
    const numericId = parseUserId(id);
    const user = await this.userRepository.findOne({ where: { id: numericId } });

    if (!user) {
      throw new NotFoundError('User', id);
    }

    await this.userRepository.softDelete(numericId);
    logger.info(`User soft deleted: ${id}`);
  }
}