import '@testing-library/jest-dom';
import { describe, it, expect } from '@jest/globals';
import { render, screen, fireEvent } from '@testing-library/react';
import { ResilientImage } from '@/components/ResilientImage';

describe('ResilientImage', () => {
  it('renders an img element with the given src and alt', () => {
    render(
      <ResilientImage
        src="/image.jpg"
        alt="Uma imagem de teste"
        className="w-full"
      />
    );
    const img = screen.getByAltText('Uma imagem de teste');
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('src', '/image.jpg');
    expect(img).toHaveAttribute('class', 'w-full');
  });

  it('applies default props when not provided', () => {
    render(<ResilientImage src="/image.jpg" alt="Test" />);
    const img = screen.getByAltText('Test');
    expect(img).toHaveAttribute('loading', 'eager');
    expect(img).toHaveAttribute('decoding', 'async');
    expect(img).toHaveAttribute('fetchPriority', 'auto');
    expect(img).toHaveAttribute('referrerpolicy', 'no-referrer');
  });

  it('shows fallback when image errors', () => {
    render(
      <ResilientImage
        src="/broken.jpg"
        alt="Imagem quebrada"
        fallbackTitle="Título de fallback"
      />
    );
    const img = screen.getByAltText('Imagem quebrada');
    fireEvent.error(img);
    expect(img).not.toBeInTheDocument();
    expect(screen.getByText('Título de fallback')).toBeInTheDocument();
  });

  it('uses alt as fallback title when fallbackTitle is not provided', () => {
    render(<ResilientImage src="/broken.jpg" alt="Meu Alt" />);
    const img = screen.getByAltText('Meu Alt');
    fireEvent.error(img);
    expect(screen.getByText('Meu Alt')).toBeInTheDocument();
  });
});
