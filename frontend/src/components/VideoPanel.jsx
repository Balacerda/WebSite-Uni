function isYouTube(url) {
  return /youtube\.com\/embed|youtu\.be/.test(url);
}

export default function VideoPanel({ videoUrl }) {
  if (!videoUrl) {
    return (
      <div className="video-panel">
        <div className="video-panel-placeholder">
          <div className="icon">📡</div>
          <p>
            No live feed configured for this match. Real broadcast video is
            FIFA/broadcaster-licensed content — add an embeddable URL you have
            rights to (highlights, licensed stream) in{' '}
            <code>backend/src/data/videoLinks.js</code> to fill this panel.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="video-panel">
      {isYouTube(videoUrl) ? (
        <iframe
          src={videoUrl}
          title="Match video"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <video src={videoUrl} controls />
      )}
    </div>
  );
}
