import { Component, computed, input } from '@angular/core';

const colors = ['rose', 'amber', 'teal', 'blue', 'violet', 'orange'];

@Component({
  selector: 'app-tag-pill',
  templateUrl: './tag-pill.html',
  styleUrl: './tag-pill.css',
  host: { '[attr.data-color]': 'color()' },
})
export class TagPill {
  readonly name = input.required<string>();
  protected readonly color = computed(() => tagColor(this.name()));
}

export function tagColor(name: string) {
  let hash = 0;
  for (const character of name.normalize('NFC').trim().toLowerCase()) {
    hash = (Math.imul(hash, 31) + (character.codePointAt(0) ?? 0)) >>> 0;
  }
  return colors[hash % colors.length];
}
