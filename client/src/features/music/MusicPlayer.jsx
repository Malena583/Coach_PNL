function MusicPlayer({ provider, embedUrl, title }) {
  if (!embedUrl) return null;
  if (provider === 'UPLOAD') {
    return (
      <audio
        className="w-full"
        controls
        preload="none"
        src={embedUrl}
        aria-label={`Audio: ${title}`}
      />
    );
  }

  return (
    <iframe
      className="aspect-video w-full rounded-lg border-0"
      src={embedUrl}
      title={`Reproductor: ${title}`}
      loading="lazy"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      allowFullScreen
    />
  );
}

export default MusicPlayer;
