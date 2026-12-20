export default function Art() {
  return (
    <>
      <div aria-hidden className="decor">
        <i className="ball">
          <b>8</b>
        </i>
        <i className="ring" />
        <i className="die">
          {[1, 2, 3, 4, 5].map((n) => (
            <b key={n} />
          ))}
        </i>
        <i className="bubble" />
        <i className="bubble second" />
        <i className="gold">★</i>
      </div>
      <div className="brand">
        <svg aria-hidden viewBox="0 0 100 100">
          <defs>
            <radialGradient id="blue" cx=".35" cy=".25" r=".75">
              <stop stopColor="#92ffff" />
              <stop offset=".54" stopColor="#1cbaff" />
              <stop offset=".88" stopColor="#1954ee" />
              <stop offset="1" stopColor="#73d9ff" />
            </radialGradient>
          </defs>
          <path
            fill="url(#blue)"
            stroke="#abedff"
            strokeWidth="2"
            d="M43 9 Q50 -4 57 9 Q65 33 90 42 Q105 50 90 58 Q65 66 57 91 Q50 104 43 91 Q35 66 10 58 Q-5 50 10 42 Q35 33 43 9Z"
          />
          <path
            stroke="#091137"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
            d="M37 45v5m26-5v5M44 56q6 8 12 0"
          />
          <path
            d="M43 24l5-10"
            stroke="white"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </svg>
        lumo
      </div>
    </>
  );
}
