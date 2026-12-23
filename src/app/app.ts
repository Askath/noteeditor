import { AfterViewInit, Component, ElementRef, OnDestroy, viewChild } from '@angular/core';
import { markdown } from '@codemirror/lang-markdown';
import { EditorView } from '@codemirror/view';
import { basicSetup } from 'codemirror';

@Component({
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App implements AfterViewInit, OnDestroy {
  private readonly editorHost = viewChild.required<ElementRef<HTMLElement>>('editorHost');
  private editor?: EditorView;

  ngAfterViewInit(): void {
    this.editor = new EditorView({
      parent: this.editorHost().nativeElement,
      extensions: [
        basicSetup,
        markdown(),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': 'Markdown editor' }),
      ],
    });
  }

  ngOnDestroy(): void {
    this.editor?.destroy();
  }
}
