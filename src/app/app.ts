import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
declare global {
  interface Window {
    electronAPI: {
      sendMessage: (message: string) => void;
    };
  }
}

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('noteeditor');
  sendMessage() {
    window.electronAPI.sendMessage('Hello from Angular!');
  }
}
