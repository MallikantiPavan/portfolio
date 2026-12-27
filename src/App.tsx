import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, ArrowUpRight, Download, Menu, Pause, Play, X } from 'lucide-react'
import { automations, education, experience, profile, projects, skillGroups } from './data'
import { BrainScan, ProjectShot, ScoreScale } from './components/Figures'
import SkyScene from './components/SkyScene'
import type { Weather } from './components/SkyScene'
import './App.css'

const NAV = [
  ['about', 'About'],
  ['experience', 'Research'],
  ['projects', 'Projects'],
  ['automation', 'Automations'],
  ['skills', 'Skills'],
  ['education', 'Education'],
]

const WEATHER: [Weather, string][] = [['clear', 'Clear'], ['fog', 'Fog'], ['rain', 'Rain'], ['snow', 'Snow']]

// Months counted from January 2023, across five full calendar years. Bars include their last month.
// July 2026 is shared: the IIT Madras internship ends and the exchange begins, so they meet mid-month.
const YEARS = [2023, 2024, 2025, 2026, 2027]
const TIMELINE = [
  { label: 'B.Tech, IIIT Manipur', dates: 'July 2023 – June 2027', from: 6, to: 54 },
  { label: 'Research intern, IIIT Tiruchirappalli', dates: 'Oct 2025 – Jan 2026', from: 33, to: 37, research: true },
  { label: 'Research intern, IIT Madras', dates: 'May 2026 – July 2026', from: 40, to: 42.5, research: true },
  { label: 'Exchange year, IIT Madras', dates: 'July 2026 – June 2027', from: 42.5, to: 54 },
]

function Header() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(entry.target.id)
      }),
      { rootMargin: '-35% 0px -55%' },
    )
    document.querySelectorAll('main section[id]').forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const onPointer = (event: PointerEvent) => {
      if (event.target instanceof Element && !event.target.closest('.header')) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <header className="header">
      <div className="wrap header-row">
        <a className="brand" href="#home" onClick={() => setOpen(false)}>{profile.name}</a>
        <nav id="site-nav" className={open ? 'nav open' : 'nav'} aria-label="Primary navigation">
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? 'location' : undefined} onClick={() => setOpen(false)}>{label}</a>
          ))}
        </nav>
        <a className="button small" href="#contact" onClick={() => setOpen(false)}>Contact</a>
        <button className="menu" type="button" aria-expanded={open} aria-controls="site-nav" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  )
}

function Hero() {
  const [weather, setWeather] = useState<Weather>('clear')
  const [paused, setPaused] = useState(false)

  return (
    <section className="hero" id="home">
      <SkyScene weather={weather} paused={paused} />
      <div className="wrap hero-body">
        <div className="hero-copy">
          <h1>{profile.name}</h1>
          <p className="hero-role">{profile.title}, open to opportunities</p>
          <p className="hero-line">I train models to find what is hard to see: drones in bad weather, lesions in brain MRI, disease in chest X-rays.</p>
          <div className="actions">
            <a className="button" href="#projects">See my projects <ArrowRight size={18} /></a>
            <a className="button outline" href={profile.resume} download>Resume <Download size={17} /></a>
          </div>
        </div>
        <div className="weather">
          <div className="weather-buttons" role="group" aria-label="Change the weather in the scene">
            {WEATHER.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={weather === id} onClick={() => setWeather(id)}>{label}</button>
            ))}
            <button type="button" aria-label={paused ? 'Play animation' : 'Pause animation'} onClick={() => setPaused(!paused)}>
              {paused ? <Play size={17} /> : <Pause size={17} />}
            </button>
          </div>
          <p>Change the weather. This is an animation, not my model running.</p>
        </div>
      </div>
    </section>
  )
}

function About() {
  return (
    <section id="about" className="section">
      <div className="wrap about">
        <h2>I like taking a research idea all the way to something that runs.</h2>
        <div>
          <p>My work spans structural MRI analysis, graph transformers, UAV detection, medical image classification, and retrieval-augmented AI systems. I care about careful evaluation and experiments that other people can reproduce.</p>
          <p>I am spending my final year on exchange at IIT Madras, with an ongoing interest in explainable, efficient, and domain-aware machine learning.</p>
          <p className="links">
            <a href={profile.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={16} /></a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight size={16} /></a>
          </p>
        </div>
      </div>
    </section>
  )
}

function Research() {
  return (
    <section id="experience" className="section mist">
      <div className="wrap">
        <h2>Two research internships: one on brains, one on drones</h2>
        {experience.map((item, index) => (
          <article className="study" key={item.role}>
            <figure className={index === 0 ? 'dark' : 'light'}>
              {index === 0 ? <BrainScan /> : <ScoreScale />}
              <figcaption>
                {index === 0
                  ? (
                    <>
                      Move over the scan to compare a region with its mirror on the other side. This is a stock MRI, not study data or model output.{' '}
                      <a href="https://commons.wikimedia.org/wiki/File:MRI_Brain_T1_Axial_(12).jpg" target="_blank" rel="noreferrer">Scan by 511KeV</a>, cropped and brightened,{' '}
                      <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.
                    </>
                  )
                  : 'Detection accuracy in adverse weather, before and after architectural and anchor changes. Scale starts at 64.'}
              </figcaption>
            </figure>
            <div>
              <h3>{item.role.replace('Research Intern — ', '')}</h3>
              <p className="where">Research intern, {item.company}</p>
              <p className="when">{item.period}, {item.location}</p>
              <ul>{item.points.map((point) => <li key={point}>{point}</li>)}</ul>
            </div>
          </article>
        ))}
        <aside className="paper">
          <p>First-author paper, ICICV Conference 2026</p>
          <h3>CA-YOLONet: Enhanced System for Drone Detection in Adverse Weather</h3>
          <p>M. Pavan et al.</p>
        </aside>
      </div>
    </section>
  )
}

function Projects() {
  return (
    <section id="projects" className="section">
      <div className="wrap">
        <h2>Projects you can open and read</h2>
        <div className="projects">
          {projects.map((project) => (
            <article className="project" key={project.title}>
              <div className="art"><ProjectShot name={project.art} /></div>
              <h3>
                <a href={project.githubUrl} target="_blank" rel="noopener noreferrer">{project.title}</a>
              </h3>
              <p className="where">{project.subtitle}</p>
              <p>{project.description}</p>
              <ul>{project.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
              <p className="tech">{project.tech.join(', ')}</p>
              <p className="source" aria-hidden="true">View on GitHub <ArrowUpRight size={17} /></p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function Automations() {
  return (
    <section id="automation" className="section ink">
      <div className="wrap">
        <h2>Chores I handed to n8n</h2>
        {automations.map((flow) => (
          <article className="flow" key={flow.title}>
            <div>
              <h3>{flow.title}</h3>
              <p>{flow.description}</p>
            </div>
            <div>
              <ol className="nodes" aria-label="Workflow steps">
                {flow.nodes.map((node) => <li key={node}><span>{node}</span></li>)}
              </ol>
              <ul>{flow.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
              <p className="tech">{flow.tech.join(', ')}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function Skills() {
  return (
    <section id="skills" className="section">
      <div className="wrap">
        <h2>What I work with</h2>
        <dl className="skills">
          {skillGroups.map((group) => (
            <div key={group.title}>
              <dt>{group.title}</dt>
              <dd>{group.skills.map((skill) => <span key={skill}>{skill}</span>)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function Education() {
  return (
    <section id="education" className="section mist">
      <div className="wrap">
        <h2>Education</h2>
        <div className="schools">
          {education.map((item) => (
            <article key={item.institution}>
              <h3>{item.institution}</h3>
              <p className="where">{item.degree}</p>
              <p className="when">{item.period}, {item.location}</p>
              <p className="grade">{item.detail}</p>
            </article>
          ))}
        </div>
        <div className="timeline" role="img" aria-label="Timeline from 2023 to 2027 showing how the degree, internships and exchange year overlap">
          {TIMELINE.map((bar) => (
            <div className="track" key={bar.label}>
              <span>{bar.label}<small>{bar.dates}</small></span>
              <div><i className={bar.research ? 'research' : ''} style={{ left: `${(bar.from / 60) * 100}%`, width: `${((bar.to - bar.from) / 60) * 100}%` }} /></div>
            </div>
          ))}
          <div className="track years">
            <span />
            <div>{YEARS.map((year) => <b key={year}>{year}</b>)}</div>
          </div>
        </div>
        <p className="note">Selected for the Final-Year Exchange Program at IIT Madras.</p>
      </div>
    </section>
  )
}

function Contact() {
  const [status, setStatus] = useState('')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.checkValidity()) {
      setStatus('Please complete all fields with valid information.')
      form.reportValidity()
      return
    }
    const data = new FormData(form)
    const subject = encodeURIComponent(String(data.get('subject')))
    const body = encodeURIComponent(`Name: ${data.get('name')}\nEmail: ${data.get('email')}\n\n${data.get('message')}`)
    setStatus('Opening your email app. Send the draft to complete your message.')
    window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`
  }

  return (
    <section id="contact" className="section contact">
      <div className="wrap contact-grid">
        <div>
          <h2>Have something hard to detect?</h2>
          <p>Machine learning research, an AI product, or a collaboration: write to me and let’s talk.</p>
          <a className="email" href={`mailto:${profile.email}`}>{profile.email}</a>
          <p className="links">
            <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight size={16} /></a>
            <a href={profile.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={16} /></a>
          </p>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <label>Name<input name="name" type="text" autoComplete="name" required /></label>
          <label>Email<input name="email" type="email" autoComplete="email" required /></label>
          <label className="full">Subject<input name="subject" type="text" required /></label>
          <label className="full">Message<textarea name="message" rows={5} required /></label>
          <button className="button" type="submit">Write the email <ArrowRight size={18} /></button>
          <p className="full" role="status">{status || 'This opens a draft in your email app. Nothing is stored here.'}</p>
        </form>
      </div>
    </section>
  )
}

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <About />
        <Research />
        <Projects />
        <Automations />
        <Skills />
        <Education />
        <Contact />
      </main>
      <footer>
        <div className="wrap">
          <p>© 2026 {profile.name}</p>
          <a href="#home">Back to top</a>
        </div>
      </footer>
    </>
  )
}
