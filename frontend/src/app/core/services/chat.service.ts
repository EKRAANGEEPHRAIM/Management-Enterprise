import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { Conversation, Message } from '../models/chat.models';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly apiUrl = `${environment.apiUrl}/ai`;

  constructor(private readonly http: HttpClient) {}

  findConversations(): Observable<Conversation[]> {
    return this.http.get<Conversation[]>(`${this.apiUrl}/conversations`);
  }

  findConversation(id: string): Observable<Conversation> {
    return this.http.get<Conversation>(`${this.apiUrl}/conversations/${id}`);
  }

  removeConversation(id: string): Observable<{ ok: boolean }> {
    return this.http.delete<{ ok: boolean }>(`${this.apiUrl}/conversations/${id}`);
  }

  /**
   * Envoie un message à l'assistant et reçoit sa réponse en flux (SSE).
   * Avec workspaceId, l'assistant connaît les projets et tâches de l'espace.
   */
  streamChat(
    content: string,
    conversationId?: string,
    workspaceId?: string,
  ): Observable<MessageEvent> {
    const params = new URLSearchParams({ content });
    if (conversationId) {
      params.set('conversationId', conversationId);
    }
    if (workspaceId) {
      params.set('workspaceId', workspaceId);
    }

    return new Observable<MessageEvent>((subscriber) => {
      const token = localStorage.getItem('access_token');
      const abortController = new AbortController();

      fetch(`${this.apiUrl}/chat/stream?${params.toString()}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : '',
        },
        signal: abortController.signal,
      })
        .then(async (response) => {
          // Quota atteint, IA non configurée, accès refusé… : l'API répond en JSON
          if (!response.ok) {
            const body = (await response.json().catch(() => null)) as { message?: string } | null;
            throw new Error(body?.message ?? "L'assistant est indisponible pour le moment.");
          }
          if (!response.body) {
            throw new Error('No response body');
          }

          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              subscriber.complete();
              break;
            }

            buffer += decoder.decode(value, { stream: true });
            const events = buffer.split('\n\n');
            buffer = events.pop() ?? '';

            for (const eventText of events) {
              const event = this.parseSseEvent(eventText);
              if (event) {
                subscriber.next(event);
                if (event.type === 'done') {
                  subscriber.complete();
                }
              }
            }
          }
        })
        .catch((error) => {
          subscriber.error(error);
        });

      return () => {
        abortController.abort();
      };
    });
  }

  private parseSseEvent(text: string): MessageEvent | null {
    const lines = text.split('\n');
    let eventType = 'message';
    let data = '';

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventType = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        data = line.slice(5).trim();
      }
    }

    if (!data) return null;

    return new MessageEvent(eventType, { data });
  }
}
