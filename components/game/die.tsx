const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}

export function Die({ value, rollId }: { value: number; rollId: number }) {
  return (
    <div
      key={rollId}
      className={`grid size-16 shrink-0 grid-cols-3 grid-rows-3 rounded-xl bg-foreground p-2.5 ${rollId ? 'die-shake' : ''}`}
      role="img"
      aria-label={`Die showing ${value}`}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <span
          key={i}
          className={`size-2.5 self-center justify-self-center rounded-full bg-background ${
            PIPS[value]?.includes(i) ? 'visible' : 'invisible'
          }`}
        />
      ))}
    </div>
  )
}
