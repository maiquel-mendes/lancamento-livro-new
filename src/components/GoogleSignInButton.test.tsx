import '@testing-library/jest-dom';
import { describe, it, expect } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';

describe('GoogleSignInButton', () => {
  it('renders the Google icon and label', () => {
    render(<GoogleSignInButton onClick={jest.fn()} />);
    const button = screen.getByRole('button', { name: /entrar com google/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('type', 'button');
    expect(button).not.toBeDisabled();
  });

  it('accepts a custom label', () => {
    render(<GoogleSignInButton onClick={jest.fn()} label="Log in" />);
    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const onClick = jest.fn();
    render(<GoogleSignInButton onClick={onClick} />);
    const button = screen.getByRole('button', { name: /entrar com google/i });
    button.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders disabled state when disabled prop is true', () => {
    render(<GoogleSignInButton onClick={jest.fn()} disabled />);
    const button = screen.getByRole('button', { name: /entrar com google/i });
    expect(button).toBeDisabled();
  });
});
