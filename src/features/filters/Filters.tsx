import { useState, type ReactNode } from 'react'

import { isLeaders, offersFilter, offersLastN, periodOptions, statOptions, type FilterKey } from '../../domain/availability'
import { PLAYERS_SEASON } from '../../domain/data/players'
import {
  COURT_OPTIONS,
  LEAGUE,
  LEAGUE_OPTION,
  MAX_LAST_N,
  QUARTER_OPTIONS,
  REST_OPTIONS,
  RESULT_OPTIONS,
  VIEW_OPTIONS,
} from '../../domain/options'
import {
  effectivePeriod,
  effectiveStat,
  isRowDefault,
  parseLastN,
  resetRow,
  type QueryState,
  type View,
} from '../../domain/query'
import { boxRecents, type Saved } from '../../domain/recent'
import { TapTip } from '../tip/TapTip'
import { ChipGroup } from './ChipGroup'
import styles from './Filters.module.css'
import { NameBox, type NameInput } from './NameBox'
import { PlayerCombobox } from './PlayerCombobox'
import { TeamCombobox } from './TeamCombobox'

/** The "?" help of the boxes that take several names (SM-23), with an example each. */
const HELP = {
  opponent: 'Pick up to 3 teams. You get the games against any of them. Example: vs Celtics and Knicks = every game against the Celtics, and every game against the Knicks.',
  withPlayer: 'Pick up to 3 teammates. You get only the games where all of them played. Example: with Luka Doncic and Austin Reaves = games where both played.',
  without: 'Pick up to 3 teammates. You get only the games where none of them played. Example: without Luka Doncic and Kyrie Irving = games where both sat out.',
} as const

/** The same two in Team leaders (SM-36): the list is the team's, so is the example. */
const LEADERS_HELP = {
  withPlayer: 'Pick up to 3 players of the team. You get only the games where all of them played. Example: Lakers points leaders with Austin Reaves = who scored the most in the games he played.',
  without: 'Pick up to 3 players of the team. You get only the games where none of them played. Example: Grizzlies points leaders without Ty Jerome = who scored the most in the games he missed.',
} as const

interface Props {
  query: QueryState
  /** Changes some fields. */
  onChange: (changes: Partial<QueryState>) => void
  /** Swaps in a whole query (a row reset, a recent search). */
  onReplace: (query: QueryState) => void
  onSubmit: () => void
  /** Recent and Pinned, for the empty player/team box. */
  saved: Saved
}

/**
 * All the controls under the question: the player (or team) with the view
 * switch beside it, then the filters this mode offers. Short filters share a
 * row so everything fits one desktop screen.
 */
export function Filters({ query, onChange, onReplace, onSubmit, saved }: Props) {
  const leaders = isLeaders(query)
  const offers = (key: FilterKey) => offersFilter(query, key)
  const box = boxRecents(saved, query.mode)

  // One filter: label, control, and a ✕ that shows only off the default.
  const filter = (key: FilterKey, label: string, control: ReactNode, htmlFor?: string, help?: string) => (
    <div className={styles.field}>
      {help ? (
        <div className={styles.rowLabel}>
          <label htmlFor={htmlFor}>{label}</label>
          <TapTip text={help} placement="below">
            {(toggle, tipId) => (
              <button
                type="button"
                className={styles.help}
                aria-label={`What ${label} does`}
                title={help}
                aria-describedby={tipId}
                onClick={toggle}
              >
                <span className={styles.helpDot} aria-hidden="true">
                  ?
                </span>
              </button>
            )}
          </TapTip>
        </div>
      ) : htmlFor ? (
        <label className={styles.rowLabel} htmlFor={htmlFor}>
          {label}
        </label>
      ) : (
        <div className={styles.rowLabel}>{label}</div>
      )}
      <div className={styles.control}>{control}</div>
      <div className={styles.resetSlot}>
        {!isRowDefault(query, key) && (
          <button
            type="button"
            className={styles.reset}
            aria-label={`Reset ${label}`}
            title={`Reset ${label}`}
            onClick={() => onReplace(resetRow(query, key))}
          >
            ✕
          </button>
        )}
      </div>
    </div>
  )

  return (
    // A form for semantics only; submitting is always cancelled.
    <form className={styles.controls} autoComplete="off" onSubmit={(event) => event.preventDefault()}>
      {/* The page rows (NAV_PATTERN.md): What is the player or team box, How the view switch. */}
      <div className={`${styles.row} ${styles.pageRows}`} data-testid="page-rows">
        {leaders ? (
          <div className={styles.field}>
            <label className={styles.rowLabel} htmlFor="team">
              Team
            </label>
            <div className={styles.control}>
              <TeamCombobox
                id="team"
                large
                value={query.team}
                onChange={(team) => onChange({ team })}
                onSubmit={onSubmit}
                first={LEAGUE_OPTION}
                placeholder="Pick a team…"
                listLabel="Leader teams"
                toggleLabel="Show the team list"
                recents={{
                  namesLabel: 'Recent teams',
                  names: box.names,
                  nameLabel: (team) => (team === LEAGUE ? LEAGUE_OPTION.label : team),
                  pinned: box.pinned,
                  searches: box.searches,
                  onPickSearch: onReplace,
                }}
              />
            </div>
            <div className={styles.resetSlot} />
          </div>
        ) : (
          <div className={styles.field}>
            <label className={styles.rowLabel} htmlFor="player">
              Player
            </label>
            <div className={styles.control}>
              <PlayerCombobox
                id="player"
                large
                withTeams
                value={query.player}
                onChange={(player) => onChange({ player })}
                onSubmit={onSubmit}
                placeholder="Type any player or team…"
                listLabel="Players and teams"
                hint={`Players (${PLAYERS_SEASON} rosters) or a team for team stats; any name you type works.`}
                recents={{
                  namesLabel: 'Recent players',
                  names: box.names,
                  pinned: box.pinned,
                  searches: box.searches,
                  onPickSearch: onReplace,
                }}
              />
            </div>
            <div className={styles.resetSlot} />
          </div>
        )}
        {!leaders && (
          <div className={`${styles.field} ${styles.how}`}>
            <div className={styles.rowLabel}>How</div>
            <div className={styles.control}>
              <ChipGroup
                label="How"
                variant="switch"
                options={VIEW_OPTIONS}
                value={query.view}
                onChange={(view) => onChange({ view: view as View })}
              />
            </div>
          </div>
        )}
      </div>

      {offers('stat') && (
        <Row>
          {filter(
            'stat',
            'Stat',
            <ChipGroup label="Stat" options={statOptions(query)} value={effectiveStat(query)} onChange={(stat) => onChange({ stat })} />,
          )}
        </Row>
      )}

      <Row>
        {filter(
          'quarter',
          'Quarter',
          <ChipGroup label="Quarter" options={QUARTER_OPTIONS} value={query.quarter} onChange={(quarter) => onChange({ quarter })} />,
        )}
      </Row>

      <Row>
        {offers('court') &&
          filter(
            'court',
            'Court',
            <ChipGroup label="Court" options={COURT_OPTIONS} value={query.court} onChange={(court) => onChange({ court })} />,
          )}
        {filter(
          'result',
          'Result',
          <ChipGroup label="Result" options={RESULT_OPTIONS} value={query.result} onChange={(result) => onChange({ result })} />,
        )}
        {filter(
          'rest',
          'Back-to-back',
          <ChipGroup label="Back-to-back" options={REST_OPTIONS} value={query.rest} onChange={(rest) => onChange({ rest })} />,
        )}
      </Row>

      <Row boxes>
        {filter(
          'opponent',
          'Opponent',
          <NameBox label="Opponent" names={query.opponent} onChange={(opponent) => onChange({ opponent })}>
            {(input) => (
              <TeamCombobox id="opponent" value="" onChange={() => {}} onSubmit={onSubmit} placeholder="Any team" {...input} />
            )}
          </NameBox>,
          'opponent',
          HELP.opponent,
        )}
        {/* The two "vs" filters share a row; Without and With get the next
            one, so three boxes never squeeze into one line (SM-20). Without is
            first: it is used more (SM-37). */}
        {offers('vsPlayer') &&
          filter(
            'vsPlayer',
            'Vs player',
            <PlayerCombobox
              id="vs-player"
              value={query.vsPlayer}
              onChange={(vsPlayer) => onChange({ vsPlayer })}
              onSubmit={onSubmit}
              placeholder="A matchup"
              listLabel="Opponent players"
            />,
            'vs-player',
          )}
      </Row>

      {offers('withPlayer') && offers('without') && (
        <Row boxes>
          {filter(
            'without',
            'Without',
            <NameBox label="Without" names={query.without} onChange={(without) => onChange({ without })}>
              {(input) => <TypedName id="without" onSubmit={onSubmit} placeholder="Who sat out" listLabel="Teammates" input={input} />}
            </NameBox>,
            'without',
            (leaders ? LEADERS_HELP : HELP).without,
          )}
          {filter(
            'withPlayer',
            'With',
            <NameBox label="With" names={query.withPlayer} onChange={(withPlayer) => onChange({ withPlayer })}>
              {(input) => (
                <TypedName id="with-player" onSubmit={onSubmit} placeholder="Who played" listLabel="Teammates who played" input={input} />
              )}
            </NameBox>,
            'with-player',
            (leaders ? LEADERS_HELP : HELP).withPlayer,
          )}
        </Row>
      )}

      <Row>
        {filter(
          'period',
          'Period',
          <div className={styles.inline}>
            <ChipGroup
              label="Period"
              options={periodOptions(query)}
              // While "last N" is filled in, it wins, so no chip shows as on.
              value={query.lastN && offersLastN(query) ? null : effectivePeriod(query)}
              // Picking a chip clears "last N" so the chip takes effect.
              onChange={(period) => onChange({ period, lastN: '' })}
            />
            {offersLastN(query) && (
              <div className={styles.lastN}>
                <span className={styles.hint}>or last</span>
                <input
                  type="number"
                  inputMode="numeric"
                  className={`${styles.input} ${styles.number}`}
                  min={1}
                  max={MAX_LAST_N}
                  placeholder="N"
                  aria-label="Last N games"
                  value={query.lastN}
                  onChange={(event) => onChange({ lastN: parseLastN(event.target.value) })}
                />
                <span className={styles.hint}>games</span>
              </div>
            )}
          </div>,
        )}
      </Row>
    </form>
  )
}

/** A player box inside a NameBox: it keeps what is being typed until a name is picked. */
function TypedName({ input, ...props }: { id: string; onSubmit: () => void; placeholder: string; listLabel: string; input: NameInput }) {
  const [typed, setTyped] = useState('')
  return <PlayerCombobox {...props} {...input} value={typed} onChange={setTyped} />
}

/** One line of filters: a single filter, or two short ones side by side. `boxes`: a row of text boxes, whose second box lines up with the one above. */
function Row({ children, boxes = false }: { children: ReactNode; boxes?: boolean }) {
  return (
    <div className={boxes ? `${styles.row} ${styles.boxPair}` : styles.row} data-testid="filter-row">
      {children}
    </div>
  )
}
