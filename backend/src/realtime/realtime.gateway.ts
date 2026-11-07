import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { DatabaseService } from '../database/database.service';

@WebSocketGateway({
  namespace: 'realtime',
  cors: {
    origin: process.env.FRONTEND_URL ?? 'http://localhost:4200',
    credentials: true,
  },
})
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly database: DatabaseService,
  ) {}

  /**
   * Le client envoie son jeton d'accès (handshake.auth.token) et, s'il le souhaite,
   * l'espace de travail à suivre. L'identité vient du jeton vérifié, jamais d'un
   * identifiant fourni par le client, et l'espace n'est rejoint que par ses membres.
   */
  async handleConnection(client: Socket) {
    const token = client.handshake.auth.token as string | undefined;
    const workspaceId = client.handshake.auth.workspaceId as string | undefined;

    let userId: string;
    try {
      const payload = await this.jwtService.verifyAsync<{ sub: string }>(token ?? '', {
        secret: process.env.JWT_SECRET,
      });
      userId = payload.sub;
    } catch {
      client.disconnect(true);
      return;
    }

    await client.join(`user:${userId}`);

    if (workspaceId) {
      const membership = await this.database.workspaceMember.findUnique({
        where: { workspaceId_userId: { workspaceId, userId } },
      });
      if (membership) await client.join(`workspace:${workspaceId}`);
    }
  }

  handleDisconnect(client: Socket) {
    client.rooms.forEach((room) => client.leave(room));
  }

  emitToWorkspace(workspaceId: string, event: string, payload: unknown) {
    this.server.to(`workspace:${workspaceId}`).emit(event, payload);
  }

  emitToUser(userId: string, event: string, payload: unknown) {
    this.server.to(`user:${userId}`).emit(event, payload);
  }
}
