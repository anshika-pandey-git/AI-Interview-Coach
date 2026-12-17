import { useState } from "react";
import "./Counter.css";

function Counter() {
  const [count, setCount] = useState(0);

  return (
    <section className="counter-section">
      <h2>Practice Progress</h2>

      <div className="counter-card">
        <p className="counter-label">Questions Practiced</p>

        <div className="counter-value">{count}</div>

        <div className="counter-buttons">
          <button onClick={() => setCount(count + 1)}>
            Increase
          </button>

          <button onClick={() => setCount(count - 1)}>
            Decrease
          </button>

          <button onClick={() => setCount(0)}>
            Reset
          </button>
        </div>
      </div>
    </section>
  );
}

export default Counter;