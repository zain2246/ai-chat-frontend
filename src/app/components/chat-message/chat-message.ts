import { Component, input } from '@angular/core';
import { MarkdownPipe } from '../../pipes/markdown-pipe';

export interface chatMessage {
  sender: 'user' | 'ai';
  content: string;
}

@Component({
  selector: 'app-chat-message',
  imports: [MarkdownPipe],
  templateUrl: './chat-message.html',
  styleUrl: './chat-message.scss',
})
export class ChatMessage {
  message = input.required<chatMessage>();

}
