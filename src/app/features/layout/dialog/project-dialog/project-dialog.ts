import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { Project, ProjectAction, ProjectCommand } from '../../../../notes.types';
import { Dialog } from '../dialog';

@Component({
  selector: 'app-project-dialog',
  imports: [Dialog, NgTemplateOutlet],
  templateUrl: './project-dialog.html',
})
export class ProjectDialog {
  private readonly injector = inject(Injector);
  private readonly dialog = viewChild.required(Dialog);
  private readonly projectField = viewChild<ElementRef<HTMLElement>>('projectField');
  readonly projects = input<Project[]>([]);
  readonly currentProjectId = input<string>();
  readonly submitted = output<ProjectAction>();
  readonly canceled = output();
  protected readonly mode = signal<ProjectCommand | undefined>(undefined);
  protected readonly error = signal('');

  get open(): boolean {
    return this.mode() !== undefined;
  }

  show(mode: ProjectCommand): void {
    this.error.set('');
    this.mode.set(mode);
    afterNextRender(
      () => {
        this.dialog().show();
        this.projectField()?.nativeElement.focus();
      },
      { injector: this.injector },
    );
  }

  protected submit(event: Event, value: string): void {
    event.preventDefault();
    let action: ProjectAction;
    if (this.mode() === 'new') {
      const name = value.trim().normalize('NFC');
      if (!name) {
        this.error.set('Enter a project name.');
        return;
      }
      if (
        this.projects().some(
          (project) => project.name.normalize('NFC').toLowerCase() === name.toLowerCase(),
        )
      ) {
        this.error.set('A project with that name already exists.');
        return;
      }
      action = { kind: 'create-project', name };
    } else {
      if (!this.projects().some((project) => project.id === value)) return;
      action = { kind: 'open-project', projectId: value };
    }
    this.dialog().close();
    this.mode.set(undefined);
    this.submitted.emit(action);
  }

  protected cancel(): void {
    this.dialog().close();
    this.clear();
  }

  protected clear(): void {
    this.mode.set(undefined);
    this.canceled.emit();
  }
}
