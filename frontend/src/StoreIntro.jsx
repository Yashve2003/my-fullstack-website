
import { useEffect, useState } from "react";
import "./StoreIntro.css";

function StoreIntro({ onFinish }) {
  const [isClosing, setIsClosing] = useState(false);

  

  useEffect(() => {
    const closeTimer = setTimeout(() => {
      setIsClosing(true);
    }, 3500);

    const finishTimer = setTimeout(() => {
      onFinish();
    }, 4500);

    return () => {
      clearTimeout(closeTimer);
      clearTimeout(finishTimer);
    };
  }, [onFinish]);

  return (
    <div className={`store-intro ${isClosing ? "intro-closing" : ""}`}>
      <div className="intro-content">
        <div className="intro-monogram">M</div>
        <p className="intro-label">THE ART OF EVERYDAY LUXURY</p>
        <h1 className="intro-logo">
          MY <span>STORE</span>
        </h1>
        <div className="intro-divider"></div>
        <h2 className="intro-quote">Style That Defines You.</h2>
        <p className="intro-subtitle">
          Discover the art of dressing well.
        </p>
        <div className="intro-loader">
          <span></span>
        </div>
      </div>
    </div>
  );
}

export default StoreIntro;
