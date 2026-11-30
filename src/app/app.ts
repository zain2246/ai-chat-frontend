import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { chatMessage, ChatMessage } from './components/chat-message/chat-message';
import { ChatInput } from './components/chat-input/chat-input';
import { Socket, io } from 'socket.io-client';
import { environment } from '../environments/environment';
import { HttpClient } from '@angular/common/http';

interface ChatHistoryResponse {
  success: boolean;
  messages: chatMessage[];
}

@Component({
  selector: 'app-root',
  imports: [ChatMessage, ChatInput],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {

  
  protected readonly title = signal('ai-chat-frontend');

  messages = signal<chatMessage[]>([]);

  isLoading = signal(false);

  socket!:Socket;

  private http = inject(HttpClient);

  ngOnInit(): void {
    this.fetchChatHistory();
    this.socket = io(environment.socketUrl);

    this.socket.on('connect',()=>{
      console.log('connected to backend: ', this.socket.id)
    });

    this.socket.on('disconnect',()=>{
      console.log('disconnected from backend')
    });

    this.socket.on('connect_error',(error)=>{
      console.log('connection error: ',error.message)
    });
// listen for gemini response
    this.socket.on('ai-response-chunk',(data:{chunk:string})=>{
      this.messages.update(messages => {
        const updatedMessages = [...messages];

        const lastMessage = updatedMessages[updatedMessages.length -1];
        if(lastMessage?.sender === 'ai') {
          updatedMessages[updatedMessages.length - 1] = {
            ...lastMessage,
            content: lastMessage.content + data.chunk
          }
        }
        return updatedMessages;
      })

    })

    this.socket.on('ai-response-complete',()=>{
       this.isLoading.set(false);
    })

    // listen for backend errors
    this.socket.on('chat-error',(data:{message: string})=>{
      this.messages.update(messages => {
        const updatedMessages = [...messages];
        const lastMessage = updatedMessages[updatedMessages.length - 1];

        if(lastMessage?.sender ==='ai') {
          updatedMessages[updatedMessages.length - 1] = {
            ...lastMessage,
            content: lastMessage.content ? `${lastMessage.content}\n\n${data.message}`: data.message
          }
        }
        return updatedMessages;
      })
      this.isLoading.set(false);
    })

  }

  onSendMessage(message: string): void {

      // Allow only one active request at a time
    if (this.isLoading()) return;
  
        this.messages.update(messages => [
          ...messages,
          {
            sender:'user',
            content:message
          },
          {
            sender:'ai',
            content:''
          }
        ])
        this.isLoading.set(true);

        //send message to node.js
        this.socket.emit('send-message',{
          message
        })


  }

  clearChat(): void {
    this.http.delete(`${environment.apiUrl}/api/chat`).subscribe({
      next: () => {
        this.messages.set([]);
      },
      error: (error) => {
        console.log('Failed to clear chat history:',error)
      }
    })

  }

  fetchChatHistory(): void {
    this.http.get<ChatHistoryResponse>(`${environment.apiUrl}/api/chat`).subscribe({
      next: (response)=>{
          this.messages.set(response.messages);
      },
      error:(error)=>{
        console.error('Failed to fetch chat history', error);

      }
    })
  }


}
