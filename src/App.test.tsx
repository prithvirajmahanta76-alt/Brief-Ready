import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { App } from './App';

describe('BriefReady App UI', () => {
  it('renders the header, default bakery analysis, and supports click-to-source tracing', () => {
    render(<App />);

    expect(screen.getByText('BriefReady')).toBeInTheDocument();
    expect(screen.getByText(/100% Browser Analysis/i)).toBeInTheDocument();
    expect(screen.getByText('Menu page')).toBeInTheDocument();

    const traceButtons = screen.getAllByRole('button', { name: /Client request:/i });
    expect(traceButtons.length).toBeGreaterThan(0);
    fireEvent.click(traceButtons[0]);

    expect(screen.getByTestId('source-highlight')).toBeInTheDocument();
  });

  it('switches to Minimal Request sample and allows recording a client reply', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Minimal Request/i }));
    expect(screen.getAllByText(/Unclear term:/i).length).toBeGreaterThan(0);

    const answerInput = screen.getByLabelText('Client answer for question 1');
    fireEvent.change(answerInput, { target: { value: 'Home, Services, and Contact pages' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Apply Reply/i })[0]);

    expect(screen.getByText(/Recorded client reply:/i)).toBeInTheDocument();
  });
});
