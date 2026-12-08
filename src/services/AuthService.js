import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { ConflictError, NotFoundError, UnauthorizedError } from "../core/errors/AppError.js";
import { generateNextId } from "../core/utils/idGenerator.js";

export class AuthService {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async login({ email, password }) {
    const userDoc = await this.userRepository.findByEmailWithPassword(email);
    if (!userDoc) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const isMatch = await bcrypt.compare(password, userDoc.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const user = userDoc.toJSON();
    const token = jwt.sign(
      {
        sub: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        propertyId: user.propertyId,
      },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    return { token, user };
  }

  async getCurrentUser(userId) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError("User account not found");
    }
    return user;
  }

  async register({ name, email, password, role }) {
    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError("An account with this email already exists");
    }

    const id = await generateNextId(this.userRepository, "USR-", 0, 3);
    const passwordHash = await bcrypt.hash(password, 10);
    const initials = name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");

    const created = await this.userRepository.create({
      id,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: role || "Front Desk",
      initials: initials || "ST",
      propertyId: "PROP-01",
    });

    return created;
  }

  async requestPasswordReset({ email }) {
    const user = await this.userRepository.findByEmail(email);
    if (user) {
      await this.userRepository.updateById(user.id, {
        lastResetRequestedAt: new Date(),
      });
    }
    return {
      accepted: true,
      message:
        "If an account matches this email, password reset instructions have been issued.",
    };
  }
}
