import { Component } from '@angular/core';

/** The app's mascot, redrawn from the 2016 home page picture. */
@Component({
  selector: 'app-penguin',
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 200 190">
      <path fill="#2b2d33" d="M14 190V116c0-13 5-24 14-31V80C28 34 58 4 100 4s72 30 72 76v5c9 7 14 18 14 31v74z" />
      <path fill="#fff" d="M50 190V84c0-32 18-52 50-52s50 20 50 52v106z" />
      <path fill="#2b2d33" d="M66 40c12 3 22 1 30-6-1 7-5 11-10 13 11 1 21-3 28-10 1 6 4 10 10 12l10-12-24-16-36 4z" />
      <g class="eyes" fill="#2b2d33">
        <circle cx="76" cy="80" r="10" />
        <circle cx="124" cy="80" r="10" />
      </g>
      <g class="eyes" fill="#fff">
        <circle cx="79" cy="84" r="3.4" />
        <circle cx="127" cy="84" r="3.4" />
      </g>
      <path fill="#f2644b" d="M87 97c0-9 26-9 26 0 0 6-8 20-13 26-5-6-13-20-13-26z" />
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class Penguin {}
