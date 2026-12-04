import { describe, expect, it } from 'vitest';
import { colors, cssVariables, gradientBrand, gradientCss, tailwindTheme, text } from '../src';

describe('design tokens', () => {
  it('matches the Design System palette', () => {
    expect(colors.brand).toBe('#E85002');
    expect(colors.bg).toBe('#0A0A0A');
    expect(colors.white).toBe('#F9F9F9');
    expect(colors.gray100).toBe('#A7A7A7');
    expect(colors.gray500).toBe('#646464');
    expect(colors.gray700).toBe('#333333');
  });

  it('uses only valid 6-digit hex colors', () => {
    for (const value of [...Object.values(colors), ...gradientBrand]) {
      expect(value).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('matches the typography table', () => {
    expect(text.pageTitle).toEqual({ size: 24, weight: 600, lineHeight: 1.25 });
    expect(text.body).toEqual({ size: 14, weight: 400, lineHeight: 1.5 });
    expect(text.kpi).toEqual({ size: 32, weight: 700, lineHeight: 1.1 });
  });

  it('keeps the brand gradient order as seen in the design system image', () => {
    expect(gradientBrand).toEqual(['#D9C3AB', '#F16001', '#C10801', '#000000']);
    expect(gradientCss()).toBe(
      'linear-gradient(90deg, #D9C3AB 0%, #F16001 33%, #C10801 67%, #000000 100%)',
    );
  });

  it('generates CSS variables and a Tailwind theme', () => {
    const css = cssVariables();
    expect(css).toContain('--color-brand: #E85002;');
    expect(css).toContain('--color-surface-raised: #1C1C1C;');
    expect(css).toContain('--text-page-title-size: 24px;');
    expect(css).toContain('color-scheme: dark;');
    expect(tailwindTheme()).toContain('@theme {');
    expect(tailwindTheme()).toContain('--color-gray-700: #333333;');
  });
});
