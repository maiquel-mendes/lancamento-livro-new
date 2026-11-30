import '@testing-library/jest-dom';
import { describe, it, expect } from '@jest/globals';
import { render, screen, fireEvent } from '@testing-library/react';
import { FaqSection } from '@/components/FaqSection';
import { FAQ_ITEMS } from '@/data/bookContent';

describe('FaqSection', () => {
  it('renders FAQ heading and items', () => {
    const onReserveClick = jest.fn();
    render(<FaqSection onReserveClick={onReserveClick} />);
    expect(screen.getByText('Perguntas Frequentes')).toBeInTheDocument();
    expect(screen.getByText('Dúvidas sobre o envio e o lançamento')).toBeInTheDocument();
    FAQ_ITEMS.forEach((item) => {
      expect(screen.getByText(item.question)).toBeInTheDocument();
    });
  });

  it('renders reserve button that calls onReserveClick', () => {
    const onReserveClick = jest.fn();
    render(<FaqSection onReserveClick={onReserveClick} />);
    const button = screen.getByRole('button', { name: /ir para o formulário de reserva/i });
    expect(button).toBeInTheDocument();
    fireEvent.click(button);
    expect(onReserveClick).toHaveBeenCalledTimes(1);
  });

  it('opens first FAQ item by default', () => {
    const firstItem = FAQ_ITEMS[0];
    render(<FaqSection onReserveClick={jest.fn()} />);
    expect(screen.getByText(firstItem.answer)).toBeInTheDocument();
  });

  it('toggles FAQ item open/close on click', () => {
    const firstItem = FAQ_ITEMS[0];
    const secondItem = FAQ_ITEMS[1];
    render(<FaqSection onReserveClick={jest.fn()} />);

    // First item is open by default
    expect(screen.getByText(firstItem.answer)).toBeInTheDocument();
    // Second item is closed
    expect(screen.queryByText(secondItem.answer)).not.toBeInTheDocument();

    // Click second item to open it
    fireEvent.click(screen.getByText(secondItem.question));
    expect(screen.getByText(secondItem.answer)).toBeInTheDocument();

    // First item should now be closed
    expect(screen.queryByText(firstItem.answer)).not.toBeInTheDocument();
  });

  it('has correct ARIA attributes on FAQ buttons', () => {
    const firstItem = FAQ_ITEMS[0];
    render(<FaqSection onReserveClick={jest.fn()} />);
    const button = screen.getByRole('button', { name: firstItem.question });
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveAttribute('aria-controls', `faq-panel-${firstItem.id}`);
  });
});
