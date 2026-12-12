import React, { Component, lazy, Suspense, useState, useEffect, useSyncExternalStore, useRef } from 'react'
import { ArrowLeft, ArrowRight, VolumeX, Volume2, Play, Menu, X, RotateCcw } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { config } from '../config'
import { parseRoute, project, floors, story, steps, read, save, initialMode } from './journey'
import { controller } from './controller'
import './tower.css'

const Renderer = lazy(() => import('./Renderer'))
class Boundary extends Component {
  state = { error: false }
  static getDerivedStateFromError() {
    return { error: true }
  }
  componentDidCatch() {
    this.props.onFail()
  }
  render() {
    return this.state.error ? null : this.props.children
  }
}
function directory(c, go, active) {
  return (
    <div className="gc-directory">
      {[...floors].reverse().map((f) => (
        <a
          key={f.id}
          href={'#' + f.slug}
          onClick={(e) => go(e, f.id)}
          aria-current={active === f.id ? 'location' : undefined}
          data-selected={c.view.selected === f.id}
          onFocus={() => c.select(f.id)}
          onMouseEnter={() => c.select(f.id)}
        >
          <span>{f.number}</span>
          {f.name}
          <ArrowRight size={18} />
        </a>
      ))}
    </div>
  )
}

function Content({ c, v, go }) {
  const { page, beat } = v
  if (page === -1)
    return (
      <>
        <p className="gc-kicker">{config.brand.heroLabel}</p>
        <h1>
          {config.brand.heroHeadline.part1}
          <br />
          {config.brand.heroHeadline.part2}
        </h1>
        <a className="gc-primary" href="#lobby" onClick={(e) => go(e, 0)}>
          {config.brand.buttonText}
          <ArrowRight />
        </a>
      </>
    )
  if (page === 0)
    return (
      <>
        <h1>Choose a floor.</h1>
        {directory(c, go, v.level)}
      </>
    )
  if (page === 1)
    return (
      <>
        <p className="gc-kicker">01　/　Our story</p>
        <h1>
          Where’s
          <br />
          your team?
        </h1>
        <div className="gc-story" aria-live="polite">
          {beat > 0 && <p key={beat}>{story[beat]}</p>}
        </div>
        <div className="gc-step">
          <button disabled={!beat} aria-label="Previous beat" onClick={() => c.step(beat - 1)}>
            <ArrowLeft />
          </button>
          <span>0{beat + 1}　/　04</span>
          <button
            aria-label={beat === 3 ? 'Restart story' : 'Next beat'}
            onClick={() => c.step((beat + 1) % 4)}
          >
            {beat === 3 ? <RotateCcw /> : <ArrowRight />}
          </button>
        </div>
      </>
    )
  if (page === 2)
    return (
      <>
        <p className="gc-kicker">02　/　The Engine</p>
        <h1>How we build.</h1>
        <div className="gc-method">
          {steps.map(([name], i) => (
            <button key={name} aria-pressed={beat === i} onClick={() => c.step(i)}>
              {name}
            </button>
          ))}
        </div>
        <p className="gc-desc" aria-live="polite" key={beat}>
          {steps[beat][1]}
        </p>
      </>
    )
  if (page === 3)
    return (
      <>
        <p className="gc-kicker">03　/　{project.label}</p>
        <h1>{project.title}</h1>
        <p className="gc-kicker gc-status">
          <i />
          {project.status}
        </p>
        {!v.lite && (
          <button
            className="gc-replay"
            aria-label="Replay Chatty Bird taking a bite"
            aria-disabled={v.eating}
            onClick={c.react}
          >
            <Play size={19} fill="currentColor" />
          </button>
        )}
      </>
    )
  return (
    <>
      <p className="gc-kicker">04　/　The Horizon</p>
      <h1>Build with us.</h1>
      <p className="gc-desc">Students, builders, founders and mentors. Everyone is welcome.</p>
      <a className="gc-primary" href={config.socials.linkedin} target="_blank" rel="noopener noreferrer">
        Join us on LinkedIn <ArrowRight />
      </a>
      <a className="gc-instagram" href={config.socials.instagram} target="_blank" rel="noopener noreferrer">
        Instagram @gothamcollage
      </a>
    </>
  )
}
export default function GothamTowerExperience() {
  const { openMemberLogin, openAdminLogin } = useAuth()
  const [c] = useState(() => {
    const page = parseRoute(location.hash) ?? -1
    const lite =
      initialMode({
        reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
        webgl: !!window.WebGL2RenderingContext,
        lite: read('lite'),
      }) === 'lite'
    return controller(page, !lite && page === -1 && !location.hash && !read('visit'), lite)
  })
  const v = useSyncExternalStore(c.subscribe, c.snapshot)
  const [menu, setMenu] = useState('')
  const [sound, setSound] = useState(() => read('sound', 'localStorage'))
  const header = useRef(),
    lastButton = useRef()
  const busy = v.phase !== 'still'
  function go(e, page) {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey)) return
    e?.preventDefault()
    setMenu('')
    const hash = '#' + (floors[page]?.slug || 'home')
    if (location.hash !== hash) history.pushState(null, '', hash)
    if (sound && !v.lite) c.audio.start()
    c.go(page)
  }
  useEffect(() => {
    save('visit', true)
    const route = () => {
      setMenu('')
      c.jump(parseRoute(location.hash))
    }
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const onMotion = () => {
      if (mq.matches) c.lite()
    }
    const outside = (e) => {
      if (!header.current?.contains(e.target)) setMenu('')
    }
    addEventListener('hashchange', route)
    addEventListener('pointerdown', outside)
    mq.addEventListener('change', onMotion)
    return () => {
      removeEventListener('hashchange', route)
      removeEventListener('pointerdown', outside)
      mq.removeEventListener('change', onMotion)
      c.audio.close()
    }
  }, [c])
  useEffect(() => {
    const key = (e) => {
      if (
        !(e.target instanceof Element) ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.repeat ||
        e.target.closest('input,textarea,select,dialog,[contenteditable]')
      )
        return
      if (e.key === 'Escape') {
        if (menu) {
          setMenu('')
          lastButton.current?.focus()
        } else if (busy) c.skip()
        else if (v.page >= 0) go(null, v.page === 0 ? -1 : 0)
        return
      }
      if (
        menu ||
        busy ||
        (e.target.closest('a,button') && !e.target.closest('.gc-directory,.gc-step,.gc-method'))
      )
        return
      if (/^[0-4]$/.test(e.key)) {
        go(null, Number(e.key))
        return
      }
      if (v.page === 0 && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault()
        const next = (v.selected + (e.key === 'ArrowUp' ? 1 : 4)) % 5
        c.select(next)
        document.querySelector('.gc-copy a[href="#' + floors[next].slug + '"]')?.focus()
      } else if (e.key === 'Enter' && !e.target.closest('a,button'))
        go(null, v.page === 0 ? v.selected : v.page === -1 ? 0 : v.page)
      else if ([1, 2].includes(v.page) && ['ArrowRight', 'ArrowLeft'].includes(e.key))
        c.step(Math.min(v.page === 1 ? 3 : 2, Math.max(0, v.beat + (e.key === 'ArrowRight' ? 1 : -1))))
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  function toggle(e, id) {
    if (!e.currentTarget.closest('.gc-pop')) lastButton.current = e.currentTarget
    setMenu(menu === id ? '' : id)
  }
  useEffect(() => {
    if (menu) header.current.querySelector('.gc-pop a,.gc-pop button')?.focus({ preventScroll: true })
  }, [menu])
  const links = (
    <>
      <button aria-expanded={menu === 'studio'} onClick={(e) => toggle(e, 'studio')}>
        Studio
      </button>
      <a href="#projects" onClick={(e) => go(e, 3)}>
        Projects
      </a>
      <a href="#story" onClick={(e) => go(e, 1)}>
        Story
      </a>
    </>
  )
  return (
    <div className={'gc-tower ' + (v.lite ? 'gc-lite' : '')} data-scene={v.page} data-phase={v.phase}>
      {!v.lite && (
        <Boundary onFail={c.lite}>
          <Suspense fallback={null}>
            <Renderer controller={c} onFloor={(id) => go(null, id)} />
          </Suspense>
        </Boundary>
      )}
      <div className="gc-shade" />
      <header ref={header}>
        <a className="gc-brand" href="#home" onClick={(e) => go(e, -1)}>
          <img src={config.brand.logoPath} alt="" />
          Gotham Collage
        </a>
        {menu !== 'mobile' && <nav>{links}</nav>}
        <button className="gc-sign" aria-expanded={menu === 'login'} onClick={(e) => toggle(e, 'login')}>
          Sign in
        </button>
        <button
          aria-label="Navigation"
          aria-expanded={!!menu}
          className="gc-toggle"
          onClick={(e) => (menu ? setMenu('') : toggle(e, 'mobile'))}
        >
          {menu ? <X /> : <Menu />}
        </button>
        {menu && (
          <div className="gc-pop">
            {menu === 'mobile' && links}
            {menu === 'studio' && directory(c, go, v.page)}
            {menu === 'login' && (
              <>
                <button onClick={openMemberLogin}>Member portal</button>
                <button onClick={openAdminLogin}>Admin console</button>
              </>
            )}
            {menu !== 'login' && (
              <>
                <a href="#home" onClick={(e) => go(e, -1)}>
                  Home
                </a>
                <button
                  onClick={() => {
                    save('lite', !v.lite)
                    if (v.lite) location.reload()
                    else c.lite()
                    setMenu('')
                  }}
                >
                  {v.lite ? 'Try 3D' : 'Lightweight version'}
                </button>
              </>
            )}
          </div>
        )}
      </header>
      {!busy && (
        <main inert={menu ? '' : undefined} key={v.page} className="gc-copy">
          <Content {...{ c, v, go }} />
        </main>
      )}
      {busy && (
        <div className="gc-transit" aria-live="polite">
          {v.phase === 'intro'
            ? 'Gotham Tower'
            : v.phase === 'enter'
              ? 'Lobby'
              : v.phase === 'back'
                ? 'Back to lift'
                : floors[v.level].number + '　/　' + floors[v.level].name}
        </div>
      )}
      <footer inert={menu ? '' : undefined}>
        {!v.lite ? (
          <button
            className="gc-sound"
            aria-pressed={sound}
            onClick={() => {
              save('sound', !sound, 'localStorage')
              if (sound) c.audio.close()
              else c.audio.start()
              setSound(!sound)
            }}
          >
            {sound ? <Volume2 size={19} /> : <VolumeX size={19} />}Sound {sound ? 'on' : 'off'}
          </button>
        ) : (
          <span />
        )}
        {busy ? (
          <button className="gc-back" onClick={c.skip}>
            Skip <ArrowRight size={18} />
          </button>
        ) : (
          v.page >= 0 && (
            <a href={v.page ? '#lobby' : '#home'} className="gc-back" onClick={(e) => go(e, v.page ? 0 : -1)}>
              <ArrowLeft size={18} />
              {v.page ? 'Back to lift' : 'Home'}
            </a>
          )
        )}
      </footer>
    </div>
  )
}
