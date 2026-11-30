import { Scribble } from "./Art";

export function Hero() {
  return (
    <section className="hero">
      <div className="hero__copy">
        <h1 className="hero__title">
          Santaclaude: Secret Santa,{" "}
          <span className="hero__sorted">
            <em>sorted.</em>
            <Scribble className="hero__scribble" />
          </span>
        </h1>
        <p className="hero__sub">Plan, draw, and gift with your people — all in one place.</p>
      </div>
      <picture className="hero__art">
        <source media="(max-width: 959px)" srcSet="/hero-gift-sm.webp" />
        <img src="/hero-gift.webp" width={720} height={620} alt="A kraft paper gift box tied with a red satin bow and a Santaclaude gift tag" />
      </picture>
    </section>
  );
}
