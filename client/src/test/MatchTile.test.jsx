import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MatchTile } from '../components/common/MatchTile';

describe('MatchTile', () => {
  it('renders three blocks with fill heights from breakdown and accessible label', () => {
    const breakdown = {
      skills: { score: 75, applicable: true },
      github: { score: 50, applicable: true },
      availability: { score: 100, applicable: true },
    };

    const { container } = render(<MatchTile score={74} breakdown={breakdown} size={160} />);

    const img = screen.getByRole('img', {
      name: /skills 75%, github languages 50%, availability 100%/i,
    });
    expect(img).toBeInTheDocument();

    const blocks = container.querySelectorAll('[data-part]');
    expect(blocks).toHaveLength(3);

    const fills = container.querySelectorAll('.tm-fill');
    expect(fills).toHaveLength(3);
    expect(fills[0].style.height).toBe('75%');
    expect(fills[1].style.height).toBe('50%');
    expect(fills[2].style.height).toBe('100%');
  });

  it('renders hatched block labelled "Not counted" when applicable is false', () => {
    const breakdown = {
      skills: { score: 50, applicable: true },
      github: { score: 0, applicable: false },
      availability: { score: 100, applicable: true },
    };

    const { container } = render(<MatchTile score={60} breakdown={breakdown} size={180} />);

    const img = screen.getByRole('img', {
      name: /skills 50%, github languages not counted, availability 100%/i,
    });
    expect(img).toBeInTheDocument();

    const githubBlock = container.querySelector('[data-part="github"]');
    expect(githubBlock).toHaveAttribute('data-applicable', 'false');
    expect(githubBlock).toHaveAttribute('title', 'Not counted');
    expect(githubBlock.className).toContain('tm-block-na');
    expect(githubBlock.textContent).toContain('Not counted');

    // Hatched block has no liquid fill
    expect(githubBlock.querySelector('.tm-fill')).toBeNull();
  });

  it('renders a single block filled to score when breakdown is not provided', () => {
    const { container } = render(<MatchTile score={82} size={64} />);

    const img = screen.getByRole('img', { name: /match score 82%/i });
    expect(img).toBeInTheDocument();

    const blocks = container.querySelectorAll('[data-part]');
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toHaveAttribute('data-part', 'score');

    const fill = blocks[0].querySelector('.tm-fill');
    expect(fill).not.toBeNull();
    expect(fill.style.height).toBe('82%');
  });

  it('clamps out-of-range scores and handles missing fields safely', () => {
    const { container, rerender } = render(<MatchTile score={150} />);
    expect(screen.getByRole('img', { name: /match score 100%/i })).toBeInTheDocument();
    expect(container.querySelector('.tm-fill').style.height).toBe('100%');

    rerender(<MatchTile score={-20} />);
    expect(screen.getByRole('img', { name: /match score 0%/i })).toBeInTheDocument();
    expect(container.querySelector('.tm-fill').style.height).toBe('0%');

    rerender(
      <MatchTile
        breakdown={{
          skills: { applicable: true },
          github: { applicable: false },
        }}
        size={44}
      />
    );
    expect(
      screen.getByRole('img', {
        name: /skills 0%, github languages not counted, availability not counted/i,
      })
    ).toBeInTheDocument();
  });
});
