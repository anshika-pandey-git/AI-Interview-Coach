import "./Hero.css";

function Hero() {
  function handleClick() {
    alert("Welcome to AI Interview Coach!");
  }

  return (
    <section className="hero">
      <div className="hero-content">
        <p className="hero-badge">AI-POWERED INTERVIEW PRACTICE</p>

        <h1>AI Interview Coach</h1>

        <p className="hero-subtitle">
          Ace Your Next Interview with AI
        </p>

        <p className="hero-description">
          Practice Technical, HR, and Behavioural Interviews
          with intelligent AI-powered feedback.
        </p>

        <button className="hero-button" onClick={handleClick}>
          Start Interview
        </button>
      </div>
    </section>
  );
}

export default Hero;