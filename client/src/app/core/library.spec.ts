import { HttpErrorResponse } from '@angular/common/http';
import { errorMessage, parseTags } from './library';

describe('parseTags', () => {
  it('splits on commas, trims, and drops blanks and duplicates', () => {
    expect(parseTags(' css, layout ,, css')).toEqual(['css', 'layout']);
    expect(parseTags('')).toEqual([]);
  });
});

describe('errorMessage', () => {
  it('prefers what the API said', () => {
    const error = new HttpErrorResponse({ status: 409, error: { message: 'Taken.' } });
    expect(errorMessage(error)).toBe('Taken.');
  });

  it('explains when there is no connection', () => {
    expect(errorMessage(new HttpErrorResponse({ status: 0 }))).toMatch(/cannot be reached/);
  });
});
