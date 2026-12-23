import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-sidebar',
  host: { class: 'w-64 shrink-0 bg-gray-900' },
  template: `
    <aside class="h-full overflow-auto p-4 font-sans text-gray-300" [class.pt-16]="isMac()">
      <div class="mb-2 px-4 py-3">
        <h1 class="m-0 text-xl font-semibold leading-snug text-gray-100">Noteeditor</h1>
      </div>
      <button
        type="button"
        (click)="newNote.emit()"
        class="mx-4 mt-2 flex items-center gap-2 rounded-lg bg-gray-700 px-3 py-2 text-sm font-semibold text-white hover:bg-gray-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <span aria-hidden="true" class="text-lg leading-none">+</span> New note
      </button>
      <section class="mt-6" aria-labelledby="recent-files-heading">
        <h2
          id="recent-files-heading"
          class="px-4 text-xs font-semibold uppercase tracking-wide text-gray-400"
        >
          Recent files
        </h2>
        <ul class="mt-2 flex flex-col gap-1 text-sm">
          @for (file of recentFiles; track file) {
            <li class="flex items-center gap-3 rounded-lg px-4 py-3">
              <svg
                aria-hidden="true"
                class="h-5 w-5 shrink-0 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="1.5"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M19.5 21h-15a.75.75 0 0 1-.75-.75V3.75A.75.75 0 0 1 4.5 3h10.19a.75.75 0 0 1 .53.22l4.81 4.81a.75.75 0 0 1 .22.53v11.69a.75.75 0 0 1-.75.75ZM14.25 3v5.25h5.25M8 12h8M8 16h8"
                />
              </svg>
              <span class="min-w-0 break-words">{{ file }}</span>
            </li>
          }
        </ul>
      </section>
      <section class="mt-5 border-t border-gray-800 pt-6" aria-labelledby="common-tags-heading">
        <h2
          id="common-tags-heading"
          class="px-4 text-xs font-semibold uppercase tracking-wide text-gray-400"
        >
          Most common tags
        </h2>
        <ul class="mt-4 flex flex-wrap gap-2 px-4 text-xs font-semibold">
          @for (tag of commonTags; track tag) {
            <li class="rounded-md bg-gray-800 px-2.5 py-1.5 text-gray-300">{{ tag }}</li>
          }
        </ul>
      </section>
    </aside>
  `,
})
export class Sidebar {
  readonly isMac = input(false);
  readonly newNote = output();
  protected readonly recentFiles = ['Meeting notes', 'Project plan'];
  protected readonly commonTags = ['Ideas', 'Work'];
}
