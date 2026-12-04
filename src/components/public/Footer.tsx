export default function Footer() {
  return (
    <footer className="bot">
      <div className="wrap">
        <div className="meta mono">
          <span>© {new Date().getFullYear()} LES CHAMPIONS</span>
          <span>Terrain synthétique 5x5 · Lomé, Togo</span>
        </div>
      </div>
      <div className="giant" aria-hidden="true">
        LES CHAMPIONS
      </div>
    </footer>
  );
}
