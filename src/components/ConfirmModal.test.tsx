import '@testing-library/jest-dom';
import { describe, it, expect } from '@jest/globals';
import { render, screen, fireEvent } from '@testing-library/react';
import { ConfirmModal } from '@/components/ConfirmModal';

describe('ConfirmModal', () => {
  it('renders nothing when open is false', () => {
    const { container } = render(
      <ConfirmModal
        open={false}
        title="Título"
        description="Descrição"
        onConfirm={jest.fn()}
        onCancel={jest.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders title, description and buttons when open is true', () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    render(
      <ConfirmModal
        open
        title="Confirmar ação"
        description="Tem certeza?"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );
    expect(screen.getByRole('dialog', { 'aria-modal': 'true' })).toBeInTheDocument();
    expect(screen.getByText('Confirmar ação')).toBeInTheDocument();
    expect(screen.getByText('Tem certeza?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /confirmar atualização/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancelar/i })).toBeInTheDocument();
  });

  it('calls onConfirm when confirm button is clicked', () => {
    const onConfirm = jest.fn();
    render(
      <ConfirmModal
        open
        title="Confirmar"
        description="Descrição"
        onConfirm={onConfirm}
        onCancel={jest.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /confirmar atualização/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('calls onCancel when cancel button is clicked', () => {
    const onCancel = jest.fn();
    render(
      <ConfirmModal
        open
        title="Confirmar"
        description="Descrição"
        onConfirm={jest.fn()}
        onCancel={onCancel}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /cancelar/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('shows loading state on buttons when isLoading is true', () => {
    render(
      <ConfirmModal
        open
        title="Confirmar"
        description="Descrição"
        isLoading
        onConfirm={jest.fn()}
        onCancel={jest.fn()}
      />
    );
    const confirmBtn = screen.getByRole('button', { name: /atualizando\.\.\./i });
    const cancelBtn = screen.getByRole('button', { name: /cancelar/i });
    expect(confirmBtn).toBeDisabled();
    expect(cancelBtn).toBeDisabled();
  });

  it('renders affectedSummary when provided', () => {
    render(
      <ConfirmModal
        open
        title="Confirmar"
        description="Descrição"
        affectedSummary="Resumo do impacto"
        onConfirm={jest.fn()}
        onCancel={jest.fn()}
      />
    );
    expect(screen.getByText('Resumo do impacto')).toBeInTheDocument();
  });

  it('accepts custom confirm and cancel labels', () => {
    render(
      <ConfirmModal
        open
        title="Confirmar"
        description="Descrição"
        confirmLabel="Sim, excluir"
        cancelLabel="Não, manter"
        onConfirm={jest.fn()}
        onCancel={jest.fn()}
      />
    );
    expect(screen.getByRole('button', { name: /sim, excluir/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /não, manter/i })).toBeInTheDocument();
  });
});
