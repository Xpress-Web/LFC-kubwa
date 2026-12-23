import "./LoadingScreen.css";

export default function LoadingScreen({ text = "Loading Data..." }) {
  return (
    <div className="loading-screen">
      <div className="loading-cross">✝</div>

      <div className="loading-spinner"></div>

      <h2>{text}</h2>
      <p>Please wait a moment...</p>
    </div>
  );
}