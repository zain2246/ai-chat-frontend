import { Component, output } from '@angular/core';

@Component({
  selector: 'app-chat-input',
  imports: [],
  templateUrl: './chat-input.html',
  styleUrl: './chat-input.scss',
})
export class ChatInput {

  messageText = '';
  sendMessage = output<string>();

  onSendMessage(): void {
    const message = this.messageText.trim();

    if(!message) {
      return;
    }

    this.sendMessage.emit(message);
    
    this.messageText = '';
  }

}
