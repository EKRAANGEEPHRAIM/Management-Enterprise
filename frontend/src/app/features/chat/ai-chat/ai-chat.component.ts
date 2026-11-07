import {
  Component,
  effect,
  inject,
  OnInit,
  signal,
  ViewChild,
  ElementRef,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { LucidePlus, LucideSend, LucideTrash2 } from '@lucide/angular';
import { ChatService } from '../../../core/services/chat.service';
import type { Conversation, Message, ChatStreamDone } from '../../../core/models/chat.models';

@Component({
  selector: 'app-ai-chat',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucidePlus, LucideSend, LucideTrash2],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="h-full flex overflow-hidden">
      <aside class="w-64 border-r border-border-subtle bg-bg-surface flex flex-col">
        <div class="p-4 border-b border-border-subtle">
          <button
            (click)="startNewConversation()"
            class="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition"
          >
            <svg lucidePlus class="w-4 h-4"></svg>
            Nouvelle conversation
          </button>
        </div>
        <div class="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
          @for (conv of conversations(); track conv.id) {
            <div
              class="group flex items-center justify-between rounded-lg px-2 py-2 text-sm transition"
              [class.bg-bg-card]="selectedConversation()?.id === conv.id"
              [class.text-white]="selectedConversation()?.id === conv.id"
              [class.text-zinc-400]="selectedConversation()?.id !== conv.id"
              [class.hover:bg-bg-card]="selectedConversation()?.id !== conv.id"
            >
              <button (click)="selectConversation(conv)" class="flex-1 text-left truncate">
                {{ conv.title }}
              </button>
              <button
                (click)="deleteConversation(conv.id); $event.stopPropagation()"
                class="opacity-0 group-hover:opacity-100 p-1 rounded text-zinc-500 hover:text-red-400 transition"
                title="Supprimer"
              >
                <svg lucideTrash2 class="w-3.5 h-3.5"></svg>
              </button>
            </div>
          }
        </div>
      </aside>

      <div class="flex-1 flex flex-col bg-bg-base">
        <header class="px-6 py-4 border-b border-border-subtle">
          <h2 class="text-lg font-medium text-white">
            {{ selectedConversation()?.title ?? 'Nouvelle conversation' }}
          </h2>
        </header>

        <div #scrollContainer class="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-4">
          @if (messages().length === 0 && !streamingContent()) {
            <div class="mx-auto max-w-2xl pt-8 text-center">
              <p class="text-sm font-medium text-indigo-400">Assistant de l'agence</p>
              <h3 class="mt-2 text-xl font-semibold text-white">Il connaît vos projets, tâches et échéances.</h3>
              <p class="mt-2 text-sm text-zinc-400">Demandez un compte-rendu, une mise à jour pour le client ou un point sur les retards.</p>
              <div class="mt-6 grid gap-2 sm:grid-cols-2">
                @for (prompt of suggestions; track prompt) {
                  <button
                    type="button"
                    class="rounded-xl border border-border-subtle bg-bg-surface px-4 py-3 text-left text-sm text-zinc-300 transition hover:border-indigo-500/60 hover:text-white"
                    (click)="useSuggestion(prompt)"
                  >
                    {{ prompt }}
                  </button>
                }
              </div>
            </div>
          }
          @for (message of messages(); track message.id ?? message.content + message.role) {
            <div class="flex" [class.justify-end]="message.role === 'user'">
              <div
                class="max-w-3xl rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap"
                [class.bg-indigo-600]="message.role === 'user'"
                [class.text-white]="message.role === 'user'"
                [class.bg-bg-surface]="message.role !== 'user'"
                [class.text-zinc-200]="message.role !== 'user'"
                [class.border]="message.role !== 'user'"
                [class.border-border-subtle]="message.role !== 'user'"
              >
                {{ message.content }}
              </div>
            </div>
          }

          @if (streamingContent()) {
            <div class="flex">
              <div
                class="max-w-3xl rounded-2xl border border-border-subtle bg-bg-surface px-4 py-3 text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap"
              >
                {{ streamingContent() }}
              </div>
            </div>
          }
        </div>

        <form
          [formGroup]="form"
          (ngSubmit)="sendMessage()"
          class="border-t border-border-subtle bg-bg-surface p-4"
        >
          @if (error()) {
            <p class="mx-auto mb-3 max-w-4xl rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-400">{{ error() }}</p>
          }
          <div class="flex items-end gap-2 max-w-4xl mx-auto">
            <textarea
              formControlName="content"
              rows="1"
              placeholder="Écris un message..."
              class="flex-1 resize-none rounded-xl bg-bg-card border border-border-subtle px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 max-h-32"
              (keydown.enter)="onEnter($event)"
            ></textarea>
            <button
              type="submit"
              [disabled]="form.invalid || streaming()"
              class="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 transition inline-flex items-center gap-2"
            >
              <svg lucideSend class="w-4 h-4"></svg>
              Envoyer
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class AiChatComponent implements OnInit {
  @ViewChild('scrollContainer') scrollContainer!: ElementRef<HTMLDivElement>;

  readonly conversations = signal<Conversation[]>([]);
  readonly selectedConversation = signal<Conversation | null>(null);
  readonly messages = signal<Message[]>([]);
  readonly streamingContent = signal<string>('');
  readonly streaming = signal(false);
  readonly error = signal<string | null>(null);
  readonly form: FormGroup;

  /** Espace de travail ouvert (route /w/:workspaceId/chat) : donné en contexte à l'assistant */
  private readonly workspaceId = inject(ActivatedRoute).parent?.snapshot.paramMap.get('workspaceId') ?? undefined;

  readonly suggestions = [
    'Rédige la mise à jour hebdomadaire à envoyer au client Boutique Adjoua',
    'Quelles tâches sont en retard, et qui doit les débloquer ?',
    "Prépare l'ordre du jour de la réunion d'équipe de lundi",
    'Découpe « Paiement Orange Money et Wave » en sous-tâches',
  ];

  useSuggestion(prompt: string): void {
    this.form.setValue({ content: prompt });
    this.sendMessage();
  }

  constructor(
    private readonly fb: FormBuilder,
    private readonly chatService: ChatService,
  ) {
    this.form = this.fb.group({
      content: ['', Validators.required],
    });

    effect(() => {
      if (this.streamingContent() || this.messages()) {
        this.scrollToBottom();
      }
    });
  }

  ngOnInit(): void {
    this.loadConversations();
  }

  loadConversations(): void {
    this.chatService.findConversations().subscribe({
      next: (conversations) => this.conversations.set(conversations),
    });
  }

  selectConversation(conversation: Conversation): void {
    this.selectedConversation.set(conversation);
    this.chatService.findConversation(conversation.id).subscribe({
      next: (conv) => {
        this.selectedConversation.set(conv);
        this.messages.set(conv.messages ?? []);
      },
    });
  }

  deleteConversation(id: string): void {
    if (!confirm('Supprimer cette conversation ?')) return;
    this.chatService.removeConversation(id).subscribe({
      next: () => {
        this.conversations.update((convs) => convs.filter((c) => c.id !== id));
        if (this.selectedConversation()?.id === id) {
          this.startNewConversation();
        }
      },
    });
  }

  startNewConversation(): void {
    this.selectedConversation.set(null);
    this.messages.set([]);
    this.form.reset();
  }

  onEnter(event: Event): void {
    if (!(event instanceof KeyboardEvent) || event.shiftKey) return;
    event.preventDefault();
    this.sendMessage();
  }

  sendMessage(): void {
    if (this.form.invalid || this.streaming()) return;

    const content = this.form.value.content as string;
    const conversationId = this.selectedConversation()?.id;

    this.streaming.set(true);
    this.error.set(null);
    this.form.reset();

    const userMessage: Message = {
      id: `temp-${Date.now()}`,
      conversationId: conversationId ?? '',
      role: 'user',
      content,
      promptTokens: null,
      completionTokens: null,
      createdAt: new Date().toISOString(),
    };
    this.messages.update((m) => [...m, userMessage]);

    this.streamingContent.set('');

    let finalPayload: ChatStreamDone | null = null;

    this.chatService.streamChat(content, conversationId, this.workspaceId).subscribe({
      next: (event) => {
        try {
          const parsed = event.data
            ? (JSON.parse(event.data) as { data?: unknown })
            : { data: undefined };
          if (event.type === 'delta' && typeof parsed.data === 'string') {
            this.streamingContent.update((text) => text + parsed.data);
          } else if (event.type === 'done') {
            finalPayload = parsed.data as ChatStreamDone;
          } else if (event.type === 'error' && typeof parsed.data === 'string') {
            this.error.set(parsed.data);
          }
        } catch {
          // ignore malformed events
        }
      },
      error: (err: unknown) => {
        this.error.set(err instanceof Error ? err.message : "L'assistant est indisponible pour le moment.");
        this.streaming.set(false);
        this.streamingContent.set('');
      },
      complete: () => {
        this.streaming.set(false);
        const fullContent = this.streamingContent();
        this.streamingContent.set('');

        if (fullContent) {
          this.messages.update((m) => [
            ...m,
            {
              id: finalPayload?.messageId ?? `msg-${Date.now()}`,
              conversationId: finalPayload?.conversationId ?? conversationId ?? '',
              role: 'assistant',
              content: fullContent,
              promptTokens: null,
              completionTokens: null,
              createdAt: new Date().toISOString(),
            },
          ]);
        }

        if (finalPayload?.conversationId) {
          this.loadConversations();
          this.chatService.findConversation(finalPayload.conversationId).subscribe({
            next: (conv) => {
              this.selectedConversation.set(conv);
              this.messages.set(conv.messages ?? []);
            },
          });
        }
      },
    });
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const el = this.scrollContainer?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    });
  }
}
