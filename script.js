class MovieReviewPlatform {
    constructor() {
        this.API_KEY = 'b5743ac0'; // Your OMDb API key
        this.BASE_URL = 'https://www.omdbapi.com/';
        this.userReviews = JSON.parse(localStorage.getItem('movieReviews')) || {};
        this.currentMovies = [];
        this.init();
    }

    init() {
        console.log('🎬 Initializing MovieReview Platform with OMDb API...');
        this.setupEventListeners();
        this.loadPopularMovies();
        this.displayReviews();
    }

    setupEventListeners() {
        // Search functionality
        document.getElementById('searchBtn').addEventListener('click', () => this.searchMovies());
        document.getElementById('searchInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.searchMovies();
        });

        // Modal close
        document.querySelector('.close-btn').addEventListener('click', () => this.closeModal());
        window.addEventListener('click', (e) => {
            if (e.target === document.getElementById('movieModal')) {
                this.closeModal();
            }
        });
    }

    async loadPopularMovies() {
        const loading = document.getElementById('loading');
        const container = document.getElementById('moviesContainer');
        
        loading.classList.remove('hidden');
        container.innerHTML = '';

        try {
            console.log('🔍 Fetching popular movies from OMDb API...');
            // Search for popular movies using OMDb API
            const searchTerms = ['avengers', 'inception', 'the dark knight', 'interstellar', 'pulp fiction'];
            const randomTerm = searchTerms[Math.floor(Math.random() * searchTerms.length)];
            
            const response = await fetch(`${this.BASE_URL}?s=${randomTerm}&apikey=${this.API_KEY}`);
            
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            
            const data = await response.json();
            console.log('📡 OMDb API Response:', data);
            
            if (data.Response === 'True') {
                // Get detailed information for each movie
                const movieDetails = await Promise.all(
                    data.Search.slice(0, 6).map(movie => this.getMovieDetails(movie.imdbID))
                );
                
                this.currentMovies = movieDetails.filter(movie => movie !== null);
                console.log(`✅ Successfully loaded ${this.currentMovies.length} movies from OMDb API`);
                this.displayMovies(this.currentMovies);
            } else {
                this.showError('No movies found from OMDb API. Please try again.');
            }
        } catch (error) {
            console.error('❌ Error loading movies from OMDb API:', error);
            this.showError('Failed to load movies from OMDb API. Check your internet connection.');
        }
        
        loading.classList.add('hidden');
    }

    async getMovieDetails(imdbID) {
        try {
            console.log(`📖 Fetching details for: ${imdbID}`);
            const response = await fetch(`${this.BASE_URL}?i=${imdbID}&apikey=${this.API_KEY}`);
            
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            
            const data = await response.json();
            
            if (data.Response === 'True') {
                return {
                    id: data.imdbID,
                    title: data.Title,
                    poster: data.Poster !== 'N/A' ? data.Poster : this.getPlaceholderImage(data.Title),
                    year: data.Year,
                    rating: data.imdbRating !== 'N/A' ? parseFloat(data.imdbRating) : (7 + Math.random()).toFixed(1),
                    genre: data.Genre || 'Action, Drama',
                    runtime: data.Runtime || '120 min',
                    director: data.Director || 'Unknown Director',
                    actors: data.Actors || 'Unknown Cast',
                    plot: data.Plot || 'An incredible cinematic experience that will keep you engaged from start to finish.',
                    language: data.Language || 'English'
                };
            }
            return null;
        } catch (error) {
            console.error('Error fetching movie details from OMDb:', error);
            return null;
        }
    }

    getPlaceholderImage(title) {
        return `https://via.placeholder.com/300x450/1a1a1a/ffffff?text=${encodeURIComponent(title)}`;
    }

    displayMovies(movies) {
        const container = document.getElementById('moviesContainer');
        
        if (!movies || movies.length === 0) {
            container.innerHTML = `
                <div class="loading" style="grid-column: 1/-1;">
                    <i class="fas fa-film" style="font-size: 3rem; color: #b3b3b3; margin-bottom: 1rem;"></i>
                    <h3 style="color: #b3b3b3;">No movies found</h3>
                    <p style="color: #b3b3b3;">Try searching for different movies</p>
                </div>
            `;
            return;
        }

        container.innerHTML = movies.map((movie, index) => `
            <div class="movie-card" onclick="moviePlatform.openMovieModal('${movie.id}')">
                <img src="${movie.poster}" alt="${movie.title}" class="movie-poster"
                     onerror="this.src='${this.getPlaceholderImage(movie.title)}'">
                <div class="movie-info">
                    <h3 class="movie-title">${movie.title}</h3>
                    <div class="movie-meta">
                        <div class="movie-rating">
                            <i class="fas fa-star"></i>
                            <span>${movie.rating}/10</span>
                        </div>
                        <div class="movie-year">${movie.year}</div>
                    </div>
                    <p class="movie-genre">${movie.genre.split(',')[0]}</p>
                    <p class="movie-plot">${movie.plot.substring(0, 120)}...</p>
                    <div class="movie-actions">
                        <button class="btn btn-primary" onclick="event.stopPropagation(); moviePlatform.openMovieModal('${movie.id}')">
                            <i class="fas fa-eye"></i> View & Review
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    displayReviews() {
        const container = document.getElementById('reviewsContainer');
        const reviews = Object.values(this.userReviews);
        
        if (reviews.length === 0) {
            container.innerHTML = `
                <div class="review-card" style="grid-column: 1/-1; text-align: center;">
                    <i class="fas fa-comments" style="font-size: 3rem; color: #b3b3b3; margin-bottom: 1rem;"></i>
                    <h3 style="color: #b3b3b3;">No reviews yet</h3>
                    <p style="color: #b3b3b3;">Be the first to review a movie!</p>
                </div>
            `;
            return;
        }

        // Sort by most recent
        reviews.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        container.innerHTML = reviews.slice(0, 4).map(review => {
            const movie = this.currentMovies.find(m => m.id === review.movieId);
            const movieTitle = movie ? movie.title : `Movie #${review.movieId}`;
            
            return `
                <div class="review-card">
                    <div class="review-header">
                        <div class="review-movie">${movieTitle}</div>
                        <div class="review-rating">⭐ ${review.rating}/5</div>
                    </div>
                    <p class="review-text">"${review.review}"</p>
                    <div class="review-date">Reviewed on ${new Date(review.date).toLocaleDateString()}</div>
                </div>
            `;
        }).join('');
    }

    async openMovieModal(movieId) {
        let movie = this.currentMovies.find(m => m.id === movieId);
        
        // If movie not in current list, fetch it from OMDb API
        if (!movie) {
            movie = await this.getMovieDetails(movieId);
        }
        
        if (!movie) {
            alert('Movie details not available from OMDb API. Please try another movie.');
            return;
        }

        const modal = document.getElementById('movieModal');
        const modalBody = document.getElementById('modalBody');
        const userReview = this.userReviews[movieId] || { rating: 0, review: '' };

        document.getElementById('modalTitle').textContent = movie.title;
        
        modalBody.innerHTML = `
            <div style="display: grid; grid-template-columns: 200px 1fr; gap: 2rem; margin-bottom: 2rem;">
                <img src="${movie.poster}" alt="${movie.title}" 
                     style="width: 100%; border-radius: 10px; box-shadow: 0 10px 20px rgba(0,0,0,0.3);"
                     onerror="this.src='${this.getPlaceholderImage(movie.title)}'">
                <div>
                    <h2 style="color: var(--text-primary); margin-bottom: 1rem;">${movie.title} (${movie.year})</h2>
                    <div style="display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 1rem;">
                        <div><strong style="color: var(--primary);">Rating:</strong> ⭐ ${movie.rating}/10</div>
                        <div><strong style="color: var(--primary);">Runtime:</strong> ${movie.runtime}</div>
                        <div><strong style="color: var(--primary);">Genre:</strong> ${movie.genre}</div>
                        <div><strong style="color: var(--primary);">Director:</strong> ${movie.director}</div>
                        <div><strong style="color: var(--primary);">Cast:</strong> ${movie.actors}</div>
                    </div>
                </div>
            </div>
            
            <div style="margin-bottom: 2rem;">
                <h3 style="color: var(--primary); margin-bottom: 0.5rem;">Plot Summary</h3>
                <p style="line-height: 1.6; color: var(--text-secondary);">${movie.plot}</p>
            </div>

            <div class="review-section-modal">
                <h3 style="color: var(--text-primary); margin-bottom: 1.5rem;">Share Your Review</h3>
                
                <div style="margin-bottom: 1.5rem;">
                    <label style="display: block; margin-bottom: 0.5rem; color: var(--text-primary);">Your Rating:</label>
                    <div class="star-rating">
                        ${[1,2,3,4,5].map(star => `
                            <span class="star ${star <= userReview.rating ? 'active' : ''}" 
                                  data-rating="${star}">⭐</span>
                        `).join('')}
                    </div>
                    <span id="ratingValue" style="font-weight: bold; color: var(--accent); margin-left: 1rem;">
                        ${userReview.rating || 0}/5
                    </span>
                </div>

                <div style="margin-bottom: 1.5rem;">
                    <label style="display: block; margin-bottom: 0.5rem; color: var(--text-primary);">Your Review:</label>
                    <textarea id="reviewText" placeholder="What did you think of this movie? Share your thoughts with the community...">${userReview.review || ''}</textarea>
                </div>
                
                <button class="submit-review" onclick="moviePlatform.saveReview('${movie.id}')">
                    <i class="fas fa-paper-plane"></i> Submit Review
                </button>
            </div>
        `;

        this.setupStarRating(movie.id);
        modal.style.display = 'block';
    }

    setupStarRating(movieId) {
        const stars = document.querySelectorAll('.star-rating .star');
        stars.forEach(star => {
            star.addEventListener('click', () => {
                const rating = parseInt(star.dataset.rating);
                this.setRating(movieId, rating);
            });
        });
    }

    setRating(movieId, rating) {
        const stars = document.querySelectorAll('.star-rating .star');
        stars.forEach(star => {
            const starRating = parseInt(star.dataset.rating);
            star.classList.toggle('active', starRating <= rating);
        });
        document.getElementById('ratingValue').textContent = `${rating}/5`;
    }

    saveReview(movieId) {
        const activeStars = document.querySelectorAll('.star-rating .star.active');
        const rating = activeStars.length > 0 ? parseInt(activeStars[activeStars.length - 1].dataset.rating) : 0;
        const reviewText = document.getElementById('reviewText').value;
        
        if (!reviewText.trim()) {
            alert('Please write a review before submitting.');
            return;
        }
        
        if (rating === 0) {
            alert('Please rate the movie before submitting.');
            return;
        }
        
        this.userReviews[movieId] = {
            rating: rating,
            review: reviewText,
            date: new Date().toISOString(),
            movieId: movieId
        };
        
        localStorage.setItem('movieReviews', JSON.stringify(this.userReviews));
        alert('🎉 Review submitted successfully! Thank you for sharing your thoughts.');
        this.closeModal();
        this.displayReviews();
    }

    closeModal() {
        document.getElementById('movieModal').style.display = 'none';
    }

    async searchMovies() {
        const query = document.getElementById('searchInput').value.trim();
        
        if (!query) {
            this.loadPopularMovies();
            return;
        }

        const loading = document.getElementById('loading');
        const container = document.getElementById('moviesContainer');
        
        loading.classList.remove('hidden');
        container.innerHTML = '';

        try {
            console.log(`🔍 Searching OMDb API for: "${query}"`);
            const response = await fetch(`${this.BASE_URL}?s=${encodeURIComponent(query)}&apikey=${this.API_KEY}`);
            
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            
            const data = await response.json();
            
            if (data.Response === 'True') {
                const movieDetails = await Promise.all(
                    data.Search.slice(0, 8).map(movie => this.getMovieDetails(movie.imdbID))
                );
                
                this.currentMovies = movieDetails.filter(movie => movie !== null);
                console.log(`✅ Found ${this.currentMovies.length} movies for "${query}"`);
                this.displayMovies(this.currentMovies);
            } else {
                this.showError(`No movies found for "${query}". Try different keywords like "action", "comedy", or specific movie titles.`);
            }
        } catch (error) {
            console.error('Search error with OMDb API:', error);
            this.showError('Search failed with OMDb API. Please check your connection and try again.');
        }
        
        loading.classList.add('hidden');
    }

    showError(message) {
        const container = document.getElementById('moviesContainer');
        container.innerHTML = `
            <div class="loading" style="grid-column: 1/-1;">
                <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: var(--primary); margin-bottom: 1rem;"></i>
                <h3 style="color: var(--primary);">${message}</h3>
            </div>
        `;
    }
}

// Initialize the platform when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.moviePlatform = new MovieReviewPlatform();
});