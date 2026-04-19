import React from "react";
import { useNavigate } from "react-router-dom";

function Home() {
  const navigate = useNavigate();

  return (
    <div className="home-hero">
      <div className="home-hero-content">
        <h1>Welcome to Retail Store</h1>
        <p>Browse products, manage orders, and shop easily!</p>
        <button
          onClick={() => navigate("/products")}
          className="home-hero-button"
        >
          Start Shopping
        </button>
      </div>
    </div>
  );
}

export default Home;
