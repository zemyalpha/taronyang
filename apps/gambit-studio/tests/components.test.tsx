import { describe, expect, it } from 'vitest'
import type { ReactElement } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Home from '../src/pages/Home'
import Solver from '../src/pages/Solver'
import Generator from '../src/pages/Generator'

function wrap(node: ReactElement): ReactElement {
  return <MemoryRouter>{node}</MemoryRouter>
}

describe('Home page', () => {
  it('renders hero and links to both tools', () => {
    render(wrap(<Home />))
    expect(screen.getByRole('heading', { name: /gambit studio/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /open chess puzzle solver/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /open gradient lab/i })).toBeTruthy()
  })
})

describe('Solver page', () => {
  it('renders the board editor with the starting position', () => {
    render(wrap(<Solver />))
    expect(screen.getByRole('heading', { name: /chess puzzle solver/i })).toBeTruthy()
    expect(screen.getByText(/White to move$/)).toBeTruthy()
    expect(screen.getByText(/Valid position/)).toBeTruthy()
    expect(screen.getByLabelText(/FEN string/i)).toBeTruthy()
  })

  it('loads a preset and steps to the mate', async () => {
    render(wrap(<Solver />))
    fireEvent.click(screen.getByRole('button', { name: /rook ladder/i }))
    // Preset load jumps to the Solution tab with the full line listed.
    await waitFor(() => {
      expect(screen.getByText(/Rb8#/)).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Last' }))
    await waitFor(() => {
      expect(screen.getByText(/Checkmate/)).toBeTruthy()
    })
  })

  it('adds a legal move through the text input and flags illegal ones', async () => {
    render(wrap(<Solver />))
    fireEvent.click(screen.getByRole('tab', { name: /solution/i }))
    const input = screen.getByLabelText(/add move/i)
    fireEvent.change(input, { target: { value: 'e4' } })
    fireEvent.submit(input.closest('form')!)
    await waitFor(() => {
      expect(screen.getByText(/1\. e4/)).toBeTruthy()
    })
    fireEvent.change(input, { target: { value: 'banana' } })
    fireEvent.submit(input.closest('form')!)
    await waitFor(() => {
      expect(screen.getByText(/banana/)).toBeTruthy()
    })
  })

  it('clears the board from the Position tab', async () => {
    render(wrap(<Solver />))
    fireEvent.click(screen.getByRole('button', { name: /clear board/i }))
    await waitFor(() => {
      expect(screen.getAllByText(/must have exactly one king/i).length).toBeGreaterThan(0)
    })
  })
})

describe('Generator page', () => {
  it('shows live CSS output and switches gradient types', async () => {
    render(wrap(<Generator />))
    const output = screen.getByTestId('gradient-css')
    expect(output.textContent).toMatch(/linear-gradient\(/)
    fireEvent.click(screen.getByRole('button', { name: /^Radial$/i }))
    await waitFor(() => {
      expect(output.textContent).toMatch(/radial-gradient\(/)
    })
    fireEvent.click(screen.getByRole('button', { name: /^Conic$/i }))
    await waitFor(() => {
      expect(output.textContent).toMatch(/conic-gradient\(/)
    })
  })

  it('randomize keeps producing valid CSS', async () => {
    render(wrap(<Generator />))
    const output = screen.getByTestId('gradient-css')
    for (let i = 0; i < 5; i++) {
      fireEvent.click(screen.getByRole('button', { name: /randomize/i }))
      await waitFor(() => {
        expect(output.textContent).toMatch(/^(linear|radial|conic)-gradient\(/)
      })
    }
  })

  it('toggles the themed page background', async () => {
    render(wrap(<Generator />))
    const toggle = screen.getByRole('checkbox', {
      name: /use as themed page background/i,
    }) as HTMLInputElement
    expect(toggle.checked).toBe(false)
    fireEvent.click(toggle)
    await waitFor(() => {
      expect(window.localStorage.getItem('gambit-studio:page-background')).toMatch(
        /gradient\(/,
      )
    })
  })
})
