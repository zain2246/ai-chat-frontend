import { Component, OnInit, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { chatMessage, ChatMessage } from './components/chat-message/chat-message';
import { ChatInput } from './components/chat-input/chat-input';
import { Socket, io } from 'socket.io-client';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  imports: [ChatMessage, ChatInput],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {

  ngOnInit(): void {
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

  protected readonly title = signal('ai-chat-frontend');

  messages = signal<chatMessage[]>([]);

  isLoading = signal(false);

  socket!:Socket;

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
    this.messages.set([]);
  }


}
