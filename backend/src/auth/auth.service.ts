import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly database: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {

    //1: Check if user already exists
    const existing = await this.database.user.findUnique({
      where: { email: dto.email },
    });

    if (existing) {
      throw new ConflictException('Email already in use');
    }

    //2: Hash password
    const hashed = await bcrypt.hash(dto.password, 10);

    //3: Create user
    const user = await this.database.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        password: hashed,
      },
    });

    //4: Generate tokens
    const tokens = await this.generateTokens(user.id, user.email);

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      ...tokens,
    };
  }

  //2: Login user
  async login(dto: LoginDto) {
    const user = await this.database.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    //3: Compare password
    const match = await bcrypt.compare(dto.password, user.password);

    if (!match) {
      throw new UnauthorizedException('Invalid credentials');
    }

    //4: Generate tokens
    const tokens = await this.generateTokens(user.id, user.email);

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      ...tokens,
    };
  }

  /** Échange un refresh token valide (7 jours) contre une nouvelle paire de jetons */
  async refresh(refreshToken: string) {
    let payload: { sub: string };
    try {
      payload = await this.jwtService.verifyAsync<{ sub: string }>(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET,
      });
    } catch {
      throw new UnauthorizedException('Session expirée, reconnectez-vous');
    }

    const user = await this.database.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new UnauthorizedException('Session expirée, reconnectez-vous');

    const tokens = await this.generateTokens(user.id, user.email);
    return { id: user.id, email: user.email, name: user.name, ...tokens };
  }

  //3: Generate tokens
  private async generateTokens(userId: string, email: string) {
    const payload = { sub: userId, email };

    //1: Generate access token
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_SECRET,
      expiresIn: '15m',
    });

    //2: Generate refresh tokens
    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_REFRESH_SECRET,
      expiresIn: '7d',
    });

    return { accessToken, refreshToken };
  }
}
