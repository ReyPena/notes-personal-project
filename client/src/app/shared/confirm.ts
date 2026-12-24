import {
  Component,
  effect,
  type ElementRef,
  inject,
  Service,
  signal,
  viewChild,
} from '@angular/core';

export interface Question {
  title: string;
  message: string;
  /** Label of the button that goes ahead. */
  action: string;
}

@Service()
export class Confirm {
  readonly question = signal<Question | null>(null);
  private resolve?: (answer: boolean) => void;

  ask(question: Question): Promise<boolean> {
    this.answer(false);
    this.question.set(question);
    return new Promise((resolve) => (this.resolve = resolve));
  }

  answer(answer: boolean) {
    this.question.set(null);
    this.resolve?.(answer);
    this.resolve = undefined;
  }
}

@Component({
  selector: 'app-confirm-dialog',
  template: `
    <dialog #dialog (close)="confirm.answer(false)" aria-labelledby="confirm-title">
      @if (confirm.question(); as question) {
        <h2 id="confirm-title">{{ question.title }}</h2>
        <p>{{ question.message }}</p>
        <div class="actions">
          <button type="button" class="button quiet" (click)="confirm.answer(false)">Cancel</button>
          <button type="button" class="button danger" (click)="confirm.answer(true)">
            {{ question.action }}
          </button>
        </div>
      }
    </dialog>
  `,
})
export class ConfirmDialog {
  protected readonly confirm = inject(Confirm);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.confirm.question()) {
        if (!dialog.open) dialog.showModal();
      } else if (dialog.open) {
        dialog.close();
      }
    });
  }
}
