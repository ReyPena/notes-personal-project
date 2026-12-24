import { Component, computed, input } from '@angular/core';
import type { FieldTree } from '@angular/forms/signals';

/** Shows what is wrong with a field once the person has left it. */
@Component({
  selector: 'app-field-error',
  template: `
    @if (message(); as text) {
      <span class="field-error" role="alert">{{ text }}</span>
    }
  `,
})
export class FieldError {
  readonly field = input.required<FieldTree<string>>();
  protected readonly message = computed(() => {
    const state = this.field()();
    return state.touched() ? state.errors()[0]?.message : undefined;
  });
}
