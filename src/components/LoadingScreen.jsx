export default function LoadingScreen({ label = 'Preparing exhibition' }) {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="loading-screen__line" aria-hidden="true" />
      <p className="loading-screen__label">{label}</p>
    </div>
  );
}
