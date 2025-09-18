import { useLocation } from "react-router-dom";


function HomePage() {

  const location = useLocation();
  const {provider,username,email} = location.state || {}
  return (
    <div style={{ textAlign: "center", marginTop: "100px" }}>
      <h1>Welcome, {username || "Guest"}</h1>
      <p>Email: {email || "N/A"}</p>
      <p>Logged in via: {provider || "unknown"}</p>
    </div>
  );
}

export default HomePage;
