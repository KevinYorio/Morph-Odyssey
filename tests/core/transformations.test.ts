import { describe, expect, it } from 'vitest';
import { TransformationController } from '../../src/forms/transformations';

describe('transiciones de forma', () => {
  it('no cancela ni apila una transición y conserva la forma hasta confirmar', () => {
    const forms = new TransformationController(['normal', 'spring']);
    expect(forms.request('next')).toBe('started');
    expect(forms.request('normal')).toBe('busy');
    expect(forms.current).toBe('normal');
    expect(forms.update(179)).toBe(false);
    expect(forms.current).toBe('normal');
    expect(forms.update(1)).toBe(true);
    expect(forms.current).toBe('spring');
  });

  it('mantiene la forma actual durante la recarga de la forma abandonada', () => {
    const forms = new TransformationController(['normal', 'spring']);
    forms.request('next');
    forms.update(180);
    forms.update(351);
    expect(forms.request('normal')).toBe('started');
    forms.update(180);
    expect(forms.current).toBe('normal');
    expect(forms.request('next')).toBe('rejected-cooldown');
    expect(forms.current).toBe('normal');
    forms.update(350);
    expect(forms.request('next')).toBe('started');
  });
});
