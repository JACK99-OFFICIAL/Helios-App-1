export function HeliosLogo({ className = '', alt = 'HELIOS logo' }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${className}`}>
      <img
        src="/helios-official-logo.png"
        alt={alt}
        className="h-full w-full object-contain"
        draggable="false"
      />
    </span>
  );
}
