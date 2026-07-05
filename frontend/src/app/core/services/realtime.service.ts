import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private socket: Socket | null = null;

  connect(userId: string) {
    if (this.socket) return;

    this.socket = io(environment.wsUrl, {
      auth: { userId },
    });

    this.socket.on('connect', () => {
      console.log('Realtime connected');
    });
  }

  joinWorkspace(workspaceId: string) {
    this.socket?.emit('join', { workspaceId });
  }

  on(event: string, callback: (payload: unknown) => void) {
    this.socket?.on(event, callback);
  }

  off(event: string) {
    this.socket?.off(event);
  }

  disconnect() {
    this.socket?.disconnect();
    this.socket = null;
  }
}
