import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { App } from './App';

describe('BriefReady App UI', () => {
  it('renders the slim top bar, default bakery analysis, and supports click-to-source tracing', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'BriefReady' })).toBeInTheDocument();
    expect(screen.getByText('Menu page')).toBeInTheDocument();

    const traceButtons = screen.getAllByRole('button', { name: /Client request:/i });
    expect(traceButtons.length).toBeGreaterThan(0);
    fireEvent.click(traceButtons[0]);

    expect(screen.getByTestId('source-highlight')).toBeInTheDocument();
  });

  it('switches to Minimal Request sample, opens Questions tab, and records a client reply', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Load sample request'), {
      target: { value: 'minimal' },
    });
    expect(screen.getAllByText(/Unclear term:/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('tab', { name: /Questions/i }));

    const answerInput = screen.getByLabelText('Client answer for question 1');
    fireEvent.change(answerInput, { target: { value: 'Home, Services, and Contact pages' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Apply reply/i })[0]);

    expect(screen.getByText(/Recorded client reply:/i)).toBeInTheDocument();
  });

  it('shows the clean start screen when cleared and analyses pasted text', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    const textarea = screen.getByLabelText('Client project request input');
    expect(textarea).toBeInTheDocument();

    fireEvent.change(textarea, {
      target: { value: 'We need a landing page and contact form.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Analyse request' }));

    expect(screen.getByText('Landing page')).toBeInTheDocument();
  });
});
