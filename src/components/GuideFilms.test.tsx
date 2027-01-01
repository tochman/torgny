import { act, fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import { renderWithProviders } from '../test/render';
import { GuideFilms } from './GuideFilms';

// jsdom cannot play video.
const pause = vi.fn();
const GUIDE = '/guide/skriva-for-torgny.pdf';
const film = (name: string) => screen.getByLabelText<HTMLVideoElement>(name);
const open = (language: 'sv' | 'en') => {
  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  renderWithProviders(<GuideFilms />, { path: '/skribenter' });
};

describe('the films for contributors (US-0214)', () => {
  beforeEach(() => {
    pause.mockReset();
    window.HTMLMediaElement.prototype.pause = pause;
  });

  it.each([
    ['sv', ['Så kommer du med', 'Så skriver du', 'Så skickar du in', 'Efter beslutet']],
    ['en', ['How to join', 'How to write', 'How to submit', 'After the decision']],
  ] as const)('loads nothing before play, and has subtitles in %s', (language, titles) => {
    open(language);
    titles.forEach((title, index) => {
      const player = film(`Film ${index + 1}: ${title}`);
      expect(player).toHaveAttribute('src', `/guide/film-${index + 1}.mp4`);
      expect(player).toHaveAttribute('poster', `/guide/film-${index + 1}.webp`);
      expect(player).toHaveAttribute('preload', 'none');
      expect(player).toHaveAttribute('controls');
      expect(player).not.toHaveAttribute('autoplay');
      const tracks = [...player.querySelectorAll('track')];
      expect(tracks.map((track) => track.getAttribute('src'))).toEqual([
        `/guide/film-${index + 1}.sv.vtt`,
        `/guide/film-${index + 1}.en.vtt`,
      ]);
      expect(tracks.filter((track) => track.default).map((track) => track.srclang)).toEqual([
        language,
      ]);
    });
  });

  it('pauses the others when one is started', () => {
    open('sv');
    fireEvent.play(film('Film 2: Så skriver du'));
    expect(pause.mock.contexts).toEqual(
      ['Film 1: Så kommer du med', 'Film 3: Så skickar du in', 'Film 4: Efter beslutet'].map(film),
    );
  });

  it.each([
    ['sv', 'Film 3: Så skickar du in', 'Filmen kan inte spelas här. Allt finns också i guiden.'],
    [
      'en',
      'Film 3: How to submit',
      'The film cannot be played here. Everything is also in the guide.',
    ],
  ] as const)('offers the guidebook when a film cannot be played: %s', (language, name, words) => {
    open(language);
    const player = film(name);
    // As somebody who pressed play with the keyboard.
    player.tabIndex = 0;
    act(() => player.focus());
    fireEvent.error(player);
    expect(screen.queryByLabelText(name)).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(words);
    const link = screen.getByTestId('film-3-guide');
    expect(link).toHaveAttribute('href', GUIDE);
    expect(link).toHaveFocus();
    // The other films are still there.
    expect(document.querySelectorAll('video')).toHaveLength(3);
  });
});
