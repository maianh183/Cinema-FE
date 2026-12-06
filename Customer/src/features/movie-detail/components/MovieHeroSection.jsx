import { Ticket } from 'lucide-react';
import React, { useState } from 'react';
import { Modal, SafeImage } from '../../../components/shared/UI.jsx';
import { formatDate } from '../../../lib/business.js';
export default function MovieHeroSection({ movie, hasShowtimes = true }) {
  const [showTrailer, setShowTrailer] = useState(false);
  const getEmbedUrl = (url) => {
    try {
      const u = new URL(url);
      if (!['www.youtube.com', 'youtube.com', 'youtu.be'].includes(u.hostname)) return '';
      const id = u.hostname === 'youtu.be' ? u.pathname.slice(1) : u.searchParams.get('v');
      return /^[a-zA-Z0-9_-]{11}$/.test(id || '')
        ? `https://www.youtube-nocookie.com/embed/${id}`
        : '';
    } catch {
      return '';
    }
  };
  return (
    <section className="movie-hero">
      <div className="movie-hero-art">
        <SafeImage
          alt={movie.mName}
          className="hero-backdrop"
          src={movie.posterUrl}
          fallback="/placeholder-movie.svg"
        />
        <div className="hero-wash" />
      </div>

      <div className="movie-hero-content">
        <div className="movie-hero-grid">
          <div className="movie-hero-poster">
            <div className="poster-frame">
              <SafeImage
                alt={movie.mName}
                className="w-full h-full object-cover"
                src={movie.posterUrl}
                fallback="/placeholder-movie.svg"
              />
            </div>
          </div>

          <div className="movie-hero-details">
            <div className="space-y-2">
              <div className="hero-meta">
                {movie.genres?.slice(0, 2).map((g, idx) => (
                  <React.Fragment key={idx}>
                    <span>{g.genre || g}</span>
                    {idx === 0 && movie.genres.length > 1 && <span aria-hidden="true">·</span>}
                  </React.Fragment>
                ))}
                {movie.genres?.length > 0 && <span aria-hidden="true">·</span>}
                <span>{movie.runTime} phút</span>
                <span className="age-badge">{movie.ageRating}</span>
              </div>
              <h1 className="hero-title">{movie.mName}</h1>
            </div>

            <div className="movie-facts">
              <div className="space-y-1">
                <p className="fact-label">Khởi chiếu</p>
                <p className="fact-value">{formatDate(movie.releaseDate)}</p>
              </div>
              <div className="space-y-1">
                <p className="fact-label">Diễn viên</p>
                <p className="fact-value">
                  {movie.actors?.map((a) => a.fullName || a).join(', ') || 'Đang cập nhật'}
                </p>
              </div>
              <div className="space-y-1">
                <p className="fact-label">Phiên bản</p>
                <p className="fact-value">
                  {[movie.isDub && 'Lồng tiếng', movie.isSub && 'Phụ đề']
                    .filter(Boolean)
                    .join(' | ') || 'Đang cập nhật'}
                </p>
              </div>
            </div>

            <div className="max-w-2xl">
              <p className="hero-description">{movie.descript || 'Đang cập nhật mô tả phim...'}</p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-4">
              {hasShowtimes ? (
                <a href="#booking" className="btn">
                  <Ticket size={20} aria-hidden="true" />
                  Mua Vé
                </a>
              ) : (
                <button type="button" className="btn" disabled>
                  <Ticket size={20} aria-hidden="true" />
                  Chưa có suất chiếu
                </button>
              )}
              {getEmbedUrl(movie.trailerUrl) && (
                <button onClick={() => setShowTrailer(true)} className="btn secondary">
                  Trailer
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {showTrailer && getEmbedUrl(movie.trailerUrl) && (
        <Modal title="Trailer phim" onClose={() => setShowTrailer(false)}>
          <iframe
            className="trailer"
            src={getEmbedUrl(movie.trailerUrl)}
            title={`Trailer ${movie.mName}`}
            allow="fullscreen; encrypted-media"
            allowFullScreen
          />
        </Modal>
      )}
    </section>
  );
}
