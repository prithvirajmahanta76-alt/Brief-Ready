import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { App } from './App';

describe('BriefReady App UI', () => {
  it('renders the editor-style header, inline highlights, and "Not in request" gaps without offsets', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'BriefReady' })).toBeInTheDocument();
    expect(screen.getByText('Menu page')).toBeInTheDocument();
    expect(screen.getAllByText('Not in request').length).toBeGreaterThan(0);
    expect(screen.queryByText(/Evidence lock:/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/\[\d+:\d+\]/)).not.toBeInTheDocument();

    // Clicking an inline highlight inside the request selects its finding
    const hl = screen.getByRole('button', { name: 'menu page' });
    fireEvent.click(hl);
    expect(screen.getByTestId('source-highlight')).toHaveTextContent('menu page');
  });

  it('offers "Analyse anyway" for non-project text and supports Minimal request sample + Questions reply', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    const textarea = screen.getByLabelText('Client project request input');
    fireEvent.change(textarea, { target: { value: 'I want to eat a ice cream' } });
    expect(screen.getByRole('button', { name: 'Analyse anyway' })).toBeInTheDocument();

    // Load minimal sample
    fireEvent.click(screen.getByRole('button', { name: 'Minimal request' }));
    expect(screen.getAllByText(/Unclear term:/i).length).toBeGreaterThan(0);

    // Switch to Questions tab and record client reply
    fireEvent.click(screen.getByRole('tab', { name: /Questions/i }));
    const answerInput = screen.getByLabelText('Client answer for question 1');
    fireEvent.change(answerInput, { target: { value: 'Home, Services, and Contact pages' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Apply reply/i })[0]);

    expect(screen.getByText(/Recorded client reply:/i)).toBeInTheDocument();
  });
});
