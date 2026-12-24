import { Component, ElementRef, output, signal, viewChild } from '@angular/core';
import type { Project } from '../../../../notes.types';
import { Dialog } from '../dialog';

@Component({
  selector: 'app-import-dialog',
  imports: [Dialog],
  templateUrl: './import-dialog.html',
})
export class ImportDialog {
  private readonly dialog = viewChild.required(Dialog);
  private readonly projectSelect = viewChild.required<ElementRef<HTMLSelectElement>>('project');
  protected readonly filename = signal('');
  protected readonly projects = signal<Project[]>([]);
  protected readonly defaultProjectId = signal('');
  readonly confirmed = output<string>();
  readonly canceled = output();

  get open(): boolean {
    return this.dialog().open;
  }

  show(filename: string, projects: Project[], defaultProjectId: string): void {
    this.filename.set(filename);
    this.projects.set(projects);
    this.defaultProjectId.set(defaultProjectId);
    const select = this.projectSelect().nativeElement;
    select.form?.reset();
    this.dialog().show();
    select.focus();
  }

  protected confirm(event: Event, projectId: string): void {
    event.preventDefault();
    if (!projectId) return;
    this.dialog().close();
    this.confirmed.emit(projectId);
  }

  protected cancel(): void {
    this.dialog().close();
    this.canceled.emit();
  }
}
