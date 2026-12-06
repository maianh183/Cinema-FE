import { Link } from 'react-router-dom';
import { todayVN } from '../../lib/business.js';
import { SafeImage } from './UI.jsx';
export default function MoviesCard({ movie }) {
  const status = movie.releaseDate <= todayVN() ? 'NOW_SHOWING' : 'COMING_SOON';
  return (
    <article className="movie-card">
      <Link
        className="movie-card-poster"
        to={`/movie/${movie.slug}`}
        aria-label={`Chi tiết ${movie.mName}`}
      >
        <SafeImage
          loading="lazy"
          alt={movie.mName}
          src={movie.posterUrl}
          fallback="/placeholder-movie.svg"
        />
        <span className="age-badge">{movie.ageRating}</span>
      </Link>

      <div className="movie-card-content">
        <h3>
          <Link to={`/movie/${movie.slug}`}>{movie.mName}</Link>
        </h3>
        <p className="movie-card-meta">{movie.genres?.map((g) => g.genre || g).join(', ')}</p>
        <Link
          className="btn"
          to={`/movie/${movie.slug}${status === 'NOW_SHOWING' ? '#booking' : ''}`}
        >
          <span>{status === 'NOW_SHOWING' ? 'MUA VÉ' : 'SẮP CHIẾU'}</span>
        </Link>
      </div>
    </article>
  );
}
