import { fireEvent, render, screen } from '@testing-library/react-native';
import { colors } from '@tapdeck/design-tokens';
import { BRAND_ICONS } from '../src/components/brand-icons';
import { labelColorFor } from '../src/components/label-color';
import { DeckPage } from '../src/features/panel/deck-page';
import { gridMetrics } from '../src/features/panel/grid';
import { makeButton, makePage } from './support';
import type { Page } from '@tapdeck/shared';

const renderPage = async (page: Page, disabled = false, activeToggles: string[] = []) => {
  const onPressButton = jest.fn();
  await render(
    <DeckPage
      page={page}
      width={712}
      height={240}
      disabled={disabled}
      activeToggles={activeToggles}
      getImageSource={() => 1}
      onPressButton={onPressButton}
    />,
  );
  return onPressButton;
};

describe('DeckPage', () => {
  it.each([
    [4, 3],
    [2, 3],
  ])('renders every button of a %i×%i grid', async (cols, rows) => {
    await renderPage(makePage(cols, rows));

    expect(screen.getAllByRole('button')).toHaveLength(cols * rows);
    expect(screen.getByText(`Botão ${cols * rows}`)).toBeTruthy();
    expect(screen.getByText(String(cols * rows).padStart(2, '0'))).toBeTruthy();
  });

  it('renders the icon of the button and falls back when the key is unknown', async () => {
    const known = makeButton();
    const unknown = makeButton({ id: 'x', col: 1, icon: { kind: 'builtin', key: 'nope' } });
    await renderPage(makePage(4, 3, { buttons: [known, unknown] }));

    expect(screen.getByTestId('icon-volume-mute')).toBeTruthy();
    expect(screen.getByTestId('icon-app-window')).toBeTruthy();
  });

  it('renders the official logo on the background of the button', async () => {
    const button = makeButton({ icon: { kind: 'builtin', key: 'spotify' }, color: '#191919' });
    await renderPage(makePage(4, 3, { buttons: [button] }));

    expect(screen.getByTestId('icon-spotify').props.source).toBe(BRAND_ICONS.spotify);
    expect(screen.queryByTestId('button-gradient')).toBeNull();
  });

  it('uses the label color chosen in the web, or the most readable one', async () => {
    const buttons = [
      makeButton({ label: 'Escolhida', labelColor: 'black' }),
      makeButton({ id: 'auto', col: 1, label: 'Automática' }),
    ];
    await renderPage(makePage(4, 3, { buttons }));

    expect(screen.getByText('Escolhida')).toHaveStyle({ color: colors.bg });
    expect(screen.getByText('Automática')).toHaveStyle({ color: colors.white });
  });

  it('renders an image instead of the icon', async () => {
    const button = makeButton({ icon: { kind: 'image', assetId: 'cover' } });
    await renderPage(makePage(4, 3, { buttons: [button] }));

    expect(screen.queryByTestId(/^icon-/)).toBeNull();
    expect(screen.getByText('Mudo')).toBeTruthy();
  });

  it('uses the gradient only when the button asks for it', async () => {
    const buttons = [makeButton({ gradient: true }), makeButton({ id: 'plain', col: 1 })];
    await renderPage(makePage(4, 3, { buttons }));

    expect(screen.getAllByTestId('button-gradient')).toHaveLength(1);
  });

  it('outlines only the buttons of what is on', async () => {
    const hotkey = { type: 'hotkey' as const, keys: ['F22' as const] };
    const buttons = [
      makeButton({ label: 'Som' }),
      makeButton({ id: 'a', col: 1, label: 'Mic', action: hotkey, libraryKey: 'discord_mute' }),
      makeButton({ id: 'b', col: 2, label: 'Copiar', action: hotkey, libraryKey: 'copy' }),
    ];
    await renderPage(makePage(4, 3, { buttons }), false, ['discord_mute']);

    expect(screen.getAllByTestId('active-ring')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Mic' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Som' })).not.toBeSelected();
    expect(screen.getByRole('button', { name: 'Copiar' })).not.toBeSelected();
  });

  it('reports only the button id when pressed', async () => {
    const onPressButton = await renderPage(makePage(4, 3));

    await fireEvent.press(screen.getByRole('button', { name: 'Botão 5' }));

    expect(onPressButton.mock.calls).toEqual([['button-5']]);
  });

  it('does nothing when disabled', async () => {
    const onPressButton = await renderPage(makePage(4, 3), true);
    const button = screen.getByRole('button', { name: 'Botão 1' });

    await fireEvent.press(button);

    expect(button).toBeDisabled();
    expect(onPressButton).not.toHaveBeenCalled();
  });

  it('shows a message when the page has no buttons', async () => {
    await renderPage(makePage(4, 3, { buttons: [] }));

    expect(screen.getByText(/Nenhum botão aqui ainda/)).toBeTruthy();
  });
});

describe('gridMetrics', () => {
  it('fills the available space', () => {
    const { cellWidth, cellHeight, gap, contentHeight } = gridMetrics(
      { cols: 4, rows: 3 },
      712,
      240,
    );

    expect(cellWidth * 4 + gap * 3).toBe(712);
    expect(cellHeight * 3 + gap * 2).toBe(240);
    expect(contentHeight).toBe(240);
  });

  it('keeps cells touchable and scrolls when the rows do not fit', () => {
    const { cellHeight, contentHeight } = gridMetrics({ cols: 8, rows: 12 }, 712, 240);

    expect(cellHeight).toBe(48);
    expect(contentHeight).toBeGreaterThan(240);
  });
});

describe('labelColorFor', () => {
  it('picks the most readable color', () => {
    expect(labelColorFor(colors.gray700)).toBe(colors.white);
    expect(labelColorFor(colors.brand)).toBe(colors.bg);
    expect(labelColorFor(colors.white)).toBe(colors.bg);
  });
});
