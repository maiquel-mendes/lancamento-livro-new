import '@testing-library/jest-dom';
import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { PreLaunchForm } from '@/components/PreLaunchForm';

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

const mockResponse = (status: number, body: unknown) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

beforeEach(() => {
  mockFetch.mockClear();
});

afterEach(() => {
  mockFetch.mockReset();
});

describe('PreLaunchForm', () => {
  it('renders the reservation form with all required fields', () => {
    render(<PreLaunchForm />);
    expect(screen.getByLabelText(/nome completo \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/e-mail principal \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/whatsapp \(com ddd\) \*/i)).toBeInTheDocument();
    expect(screen.getByText(/como você deseja adquirir o livro\? \*/i)).toBeInTheDocument();
    expect(screen.getByText(/deseja participar do lançamento presencial/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /confirmar minha reserva no pré-lançamento/i })
    ).toBeInTheDocument();
  });

  it('shows validation error when name is shorter than 3 characters', () => {
    render(<PreLaunchForm />);
    fireEvent.change(screen.getByLabelText(/nome completo \*/i), { target: { value: 'Jo' } });
    fireEvent.change(screen.getByLabelText(/e-mail principal \*/i), { target: { value: 'test@test.com' } });
    fireEvent.change(screen.getByLabelText(/whatsapp \(com ddd\) \*/i), { target: { value: '(61) 99999-9999' } });
    fireEvent.click(screen.getByRole('button', { name: /confirmar minha reserva no pré-lançamento/i }));
    expect(screen.getByText(/por favor, informe seu nome completo/i)).toBeInTheDocument();
  });

  it('shows validation error when email is invalid', () => {
    render(<PreLaunchForm />);
    fireEvent.change(screen.getByLabelText(/nome completo \*/i), { target: { value: 'João Silva' } });
    fireEvent.change(screen.getByLabelText(/e-mail principal \*/i), { target: { value: 'email-invalido' } });
    fireEvent.change(screen.getByLabelText(/whatsapp \(com ddd\) \*/i), { target: { value: '(61) 99999-9999' } });
    fireEvent.click(screen.getByRole('button', { name: /confirmar minha reserva no pré-lançamento/i }));
    expect(screen.getByText(/por favor, informe um e-mail válido/i)).toBeInTheDocument();
  });

  it('shows validation error when WhatsApp is too short', () => {
    render(<PreLaunchForm />);
    fireEvent.change(screen.getByLabelText(/nome completo \*/i), { target: { value: 'João Silva' } });
    fireEvent.change(screen.getByLabelText(/e-mail principal \*/i), { target: { value: 'test@test.com' } });
    fireEvent.change(screen.getByLabelText(/whatsapp \(com ddd\) \*/i), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: /confirmar minha reserva no pré-lançamento/i }));
    expect(screen.getByText(/por favor, informe um whatsapp válido com ddd/i)).toBeInTheDocument();
  });

  it('submits successfully with valid data', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse(200, { id: 'res-123' }));
    const onSubmitted = jest.fn();
    render(<PreLaunchForm onSubmitted={onSubmitted} />);
    fireEvent.change(screen.getByLabelText(/nome completo \*/i), { target: { value: 'João Silva' } });
    fireEvent.change(screen.getByLabelText(/e-mail principal \*/i), { target: { value: 'joao@test.com' } });
    fireEvent.change(screen.getByLabelText(/whatsapp \(com ddd\) \*/i), { target: { value: '(61) 99999-9999' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /confirmar minha reserva no pré-lançamento/i }));
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(onSubmitted).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.getByText(/reserva confirmada/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/muito obrigado, joão!/i)).toBeInTheDocument();
  });

  it('shows error message when submission fails', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse(500, { error: 'Erro do servidor' }));
    render(<PreLaunchForm />);
    fireEvent.change(screen.getByLabelText(/nome completo \*/i), { target: { value: 'João Silva' } });
    fireEvent.change(screen.getByLabelText(/e-mail principal \*/i), { target: { value: 'joao@test.com' } });
    fireEvent.change(screen.getByLabelText(/whatsapp \(com ddd\) \*/i), { target: { value: '(61) 99999-9999' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /confirmar minha reserva no pré-lançamento/i }));
    });

    await waitFor(() => {
      expect(screen.getByText(/erro do servidor/i)).toBeInTheDocument();
    });
  });

  it('toggles format preference radio buttons', () => {
    render(<PreLaunchForm />);
    const brasiliaRadio = screen.getByRole('radio', { name: /receber o livro físico em brasília-df/i });
    expect(brasiliaRadio).toBeChecked();
    const outroRadio = screen.getByRole('radio', { name: /receber o link com desconto da editora/i });
    fireEvent.click(outroRadio);
    expect(outroRadio).toBeChecked();
  });

  it('toggles in-person launch radio buttons', () => {
    render(<PreLaunchForm />);
    const simRadio = screen.getByRole('radio', { name: /sim, quero participar/i });
    expect(simRadio).toBeChecked();
    const naoRadio = screen.getByRole('radio', { name: /não poderei ir/i });
    fireEvent.click(naoRadio);
    expect(naoRadio).toBeChecked();
  });
});
