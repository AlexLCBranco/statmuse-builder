import { useEffect, useMemo, useRef } from 'react'

import { isLeaders } from '../domain/availability'
import { applyFactory, startQuery } from '../domain/defaults'
import { HISTORY_TITLE } from '../domain/history'
import { pageTitle } from '../domain/nav'
import { buildQuestion, applySwap, clearAll, isReady, setMode, type QueryState } from '../domain/query'
import { DefaultsMenu } from '../features/defaults/DefaultsMenu'
import { useDefaults } from '../features/defaults/useDefaults'
import { Filters } from '../features/filters/Filters'
import { HistoryPage } from '../features/history/HistoryPage'
import { Header } from '../features/nav/Header'
import { AskBar } from '../features/question/AskBar'
import { QuestionCard } from '../features/question/QuestionCard'
import { RecentList } from '../features/recent/RecentList'
import { useSaved } from '../features/recent/useSaved'
import { SiteVersion } from '../features/version/SiteVersion'
import { focusQuietly, MOUSE_QUERY } from '../lib/quietFocus'
import { PHONE_QUERY, useMediaQuery } from '../lib/useMediaQuery'
import { useTyping } from '../lib/useTyping'
import styles from './App.module.css'
import { useHistoryPage } from './useHistoryPage'
import { useUrlQuery } from './useUrlQuery'

/**
 * The whole page. All state lives in one `query` object; every control
 * reads from it and sends back changes, and the question is recomputed from
 * it on each render. The query is mirrored in the address bar (useUrlQuery),
 * so a reload or a shared link shows the same screen. That's small enough
 * that no state library is needed.
 */
export function App() {
  const { defaults, save: saveDefaults, reset: resetDefaults } = useDefaults()
  // The plain address starts from the saved default selections, if any.
  const start = useMemo(() => startQuery(defaults), [defaults])
  const { query, go } = useUrlQuery(start)
  const { saved, add, removeRecent, removeQuestion, pin, unpin } = useSaved()
  // SM-34: the History page, in place of the builder and Recent.
  const history = useHistoryPage()
  const askRef = useRef<HTMLAnchorElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const question = buildQuestion(query)
  const phone = useMediaQuery(PHONE_QUERY)
  const typing = useTyping()
  // SM-13: on a phone, Ask stays on screen in a bar at the bottom, once there
  // is something to ask; it steps aside while the keyboard is up.
  const showBar = phone && isReady(query) && !typing && !history.open

  const update = (changes: Partial<QueryState>) => go({ ...query, ...changes })
  // The first box: the player, or the team in leaders mode.
  const firstBox = (of: QueryState = query) => document.getElementById(isLeaders(of) ? 'team' : 'player')
  const focusFirst = () => firstBox()?.focus()
  // "Clicks" the Ask link, so every keyboard path opens the tab and saves to
  // Recent exactly like a click.
  const ask = () => askRef.current?.click()

  // SM-35: on a computer the page opens with the cursor in the first box, so
  // typing works right away. Once, on load; its list waits for a click or a key.
  const focusOnLoad = useRef(() => {
    if (!phone && window.matchMedia(MOUSE_QUERY).matches) focusQuietly(firstBox())
  })
  useEffect(() => focusOnLoad.current(), [])

  // Ctrl+Enter (Cmd+Enter on Mac) anywhere on the page presses Ask.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return
      event.preventDefault()
      askRef.current?.click()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // The browser tab (and its history list) names the screen.
  useEffect(() => {
    document.title = history.open ? HISTORY_TITLE : pageTitle(query, question)
  }, [query, question, history.open])

  function clear() {
    go(clearAll(query, defaults))
    focusFirst()
  }

  // Forgets the saved defaults and shows the factory ones right away.
  function factoryReset() {
    resetDefaults()
    go(applyFactory(query))
  }

  // A jump (a saved search, a place, a search hit) opens a new page in the history.
  function jump(next: QueryState) {
    go(next, 'push')
    history.leave()
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // The page never scrolls; the builder does (or the whole layout, in one column).
    for (const scroller of [mainRef.current, mainRef.current?.parentElement]) {
      scroller?.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
    }
  }

  const card = (
    <QuestionCard
      query={query}
      askRef={askRef}
      onAsk={() => add({ question, query })}
      onMissingSubject={focusFirst}
      onClear={clear}
      onSwap={(kind) => go(applySwap(query, kind))}
      onPickTeam={(team) => jump({ ...setMode(query, 'leaders'), team })}
    />
  )
  const filters = <Filters query={query} onChange={update} onReplace={go} onSubmit={ask} saved={saved} />

  // SM-18: on a phone, Recent sits under the whole builder; the header's
  // Recent button jumps to it (shown once something is saved).
  const hasSaved = saved.recent.length > 0 || saved.pinned.length > 0
  function goRecent() {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById('recent-heading')?.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  return (
    <div className={showBar ? `${styles.page} ${styles.withBar}` : styles.page}>
      <Header
        query={query}
        onGo={jump}
        end={<DefaultsMenu onSave={() => saveDefaults(query)} onReset={factoryReset} />}
        onRecent={phone && hasSaved && !history.open ? goRecent : undefined}
        away={history.open}
      />

      <div className={styles.body}>
        {history.open ? (
          <HistoryPage saved={saved} onBack={history.back} onEdit={jump} onRemove={removeQuestion} onPin={pin} onUnpin={unpin} />
        ) : (
        <div className={styles.layout}>
          <main ref={mainRef} className={styles.main}>
            {/* SM-13: on a phone the Player box and filters come first. */}
            {phone ? filters : card}
            {phone ? card : filters}
          </main>
          <RecentList saved={saved} onEdit={jump} onRemove={removeRecent} onPin={pin} onUnpin={unpin} onViewMore={history.show} />
        </div>
        )}
        {/* Fixed in the corner, over this box's bottom padding. */}
        <SiteVersion />
      </div>
      {showBar && <AskBar query={query} onAsk={() => add({ question, query })} />}
    </div>
  )
}
