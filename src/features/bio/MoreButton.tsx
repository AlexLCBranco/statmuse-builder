import styles from './BioLine.module.css'

interface Props {
  /** What it opens, for screen readers. */
  label: string
  open: boolean
  onClick: () => void
}

/** The "i" button at the end of a player's or a team's line: phones have no hover. */
export function MoreButton({ label, open, onClick }: Props) {
  return (
    <button type="button" className={styles.more} aria-label={label} title="Show the full details" aria-expanded={open} onClick={onClick}>
      <svg className={styles.icon} viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8 7.2v4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="8" cy="4.8" r="1" fill="currentColor" />
      </svg>
    </button>
  )
}
