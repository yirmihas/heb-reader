import './HomeScreen.css'

// Standalone games served from /public — each is its own static site
const ADVENTURES = [
  { href: '/atlas/', img: '/atlas/thumb.jpg', he: 'הָאַטְלָס הַקָּטָן', en: 'The Little Atlas', desc: 'Countries, capitals & the world map' },
  { href: '/animals/', img: '/animals/img/animals/snow-leopard.jpg', he: 'סֵפֶר הַחַיּוֹת', en: 'The Book of Animals', desc: 'A field guide in real photographs' },
  { href: '/hanukkah/', img: '/hanukkah/img/alexander.jpg', he: 'סִפּוּר הַמַּכַּבִּים', en: 'The Maccabees', desc: 'The true story of Hanukkah' },
]

// USER SYSTEM STUB: ProfilePicker goes here

export default function HomeScreen({ onStart }) {
  return (
    <div className="home-screen screen-pad">
      <div className="home-hero">
        <div className="home-logo">📚</div>
        <h1 className="home-title">
          <span lang="he" className="hebrew-text">קרא עברית</span>
        </h1>
        <p className="home-subtitle">Hebrew Reading for Kids</p>
      </div>

      {/* USER SYSTEM STUB: ProfilePicker goes here */}

      <div className="home-actions">
        <button className="btn btn-primary home-start-btn" onClick={onStart}>
          Let's Play! 🎮
        </button>
      </div>

      <div className="home-adventures">
        <p className="home-adventures-label">More adventures</p>
        {ADVENTURES.map(a => (
          <a key={a.href} className="adventure-card" href={a.href}>
            <img src={a.img} alt="" />
            <span className="adventure-text">
              <span lang="he" className="hebrew-text adventure-he">{a.he}</span>
              <span className="adventure-en">{a.en}</span>
              <span className="adventure-desc">{a.desc}</span>
            </span>
          </a>
        ))}
      </div>

      <div className="home-stars">
        <span>⭐</span><span>⭐</span><span>⭐</span>
      </div>
    </div>
  )
}
