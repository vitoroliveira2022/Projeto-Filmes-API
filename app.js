const API_KEY = 'SUA_CHAVE_API';
const API_BASE = 'https://api.themoviedb.org/3';

const searchInput = document.getElementById('tituloFilme');
const searchBtn = document.querySelector('.btn');
const moviesGrid = document.querySelector('.mainContent_filmes');
const paginationDiv = document.querySelector('.pagination');

let currentPage = 1;
let totalPages = 1;
let currentQuery = '';

// Buscar filmes com base na página e no título
async function searchMovies(page = 1) {
  const query = searchInput.value.trim();
  currentQuery = query;
  let url = '';

  if (query) {
    url = `${API_BASE}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}&language=pt-BR&page=${page}`;
  } else {
    url = `${API_BASE}/movie/popular?api_key=${API_KEY}&language=pt-BR&page=${page}`;
  }

  try {
    const res = await fetch(url);
    const data = await res.json();
    totalPages = data.total_pages;
    currentPage = page;
    displayMovies(data.results);
    displayPagination((newPage) => searchMovies(newPage));
  } catch (error) {
    console.error('Erro ao buscar filmes:', error);
  }
}

// Limitar o resumo a até 20 palavras
function limitarPalavras(texto, limite) {
  const palavras = texto.trim().split(/\s+/);
  if (palavras.length <= limite) return texto;
  return palavras.slice(0, limite).join(' ') + '...';
}

// Mostrar filmes no grid (com trailer)
function displayMovies(movies) {
  moviesGrid.innerHTML = '';

  if (!movies.length) {
    moviesGrid.innerHTML = '<p>Nenhum filme encontrado.</p>';
  } else {
    movies.forEach(async (movie) => {
      const card = document.createElement('div');
      card.className = 'mainContent_filmes_card';

      // Buscar o trailer
      const trailerUrl = await getMovieTrailer(movie.id);

      // Limita o resumo a 20 palavras
      const resumo = movie.overview
        ? limitarPalavras(movie.overview, 20)
        : 'Resumo não encontrado';

      card.innerHTML = `
        <div class="mainContent_filmes_card_img">
          <img src="${movie.poster_path ? `https://image.tmdb.org/t/p/w300${movie.poster_path}` : 'placeholder.jpg'}" alt="${movie.title}">
        </div>
        <div class="mainContent_filmes_card_info">
          <h3>${movie.title}</h3>
          <span>${formatDateBR(movie.release_date)}</span>
          <p class="${movie.overview ? '' : 'cardAviso'}">${resumo}</p>
          ${trailerUrl
            ? `<a href="${trailerUrl}" target="_blank" class="trailerBtn">🎬 Ver Trailer</a>`
            : `<p class="cardAviso">Trailer não disponível</p>`}
        </div>
      `;

      moviesGrid.appendChild(card);
    });
  }
}


// Buscar filmes por gênero
async function getMoviesByGenre(genreId, page = 1) {
  const url = `${API_BASE}/discover/movie?api_key=${API_KEY}&with_genres=${genreId}&language=pt-BR&page=${page}`;
  
  try {
    const res = await fetch(url);
    const data = await res.json();
    currentPage = page;
    totalPages = data.total_pages;
    displayMovies(data.results);
    displayPagination((newPage) => getMoviesByGenre(genreId, newPage));
  } catch (error) {
    console.error('Erro ao buscar filmes por gênero:', error);
  }
}

// Criar botões de paginação
function displayPagination(callback = (page) => searchMovies(page)) {
  paginationDiv.innerHTML = '';

  const maxPagesToShow = 5;
  let startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
  let endPage = startPage + maxPagesToShow - 1;

  if (endPage > totalPages) {
    endPage = totalPages;
    startPage = Math.max(1, endPage - maxPagesToShow + 1);
  }

  for (let i = startPage; i <= endPage; i++) {
    const btn = document.createElement('button');
    btn.textContent = i;
    btn.className = i === currentPage ? 'pagAtual' : '';
    btn.addEventListener('click', () => callback(i));
    paginationDiv.appendChild(btn);
  }
}

// Buscar trailer
async function getMovieTrailer(movieId) {
  const url = `${API_BASE}/movie/${movieId}/videos?api_key=${API_KEY}&language=pt-BR`;

  try {
    const res = await fetch(url);
    const data = await res.json();

    const trailer = data.results.find(video =>
      video.type === "Trailer" && video.site === "YouTube"
    );

    return trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null;
  } catch (error) {
    console.error(`Erro ao buscar trailer para o filme ID ${movieId}:`, error);
    return null;
  }
}

// Formatar data para pt-BR
function formatDateBR(dateString) {
  if (!dateString) return 'Data de lançamento não encontrada';

  const date = new Date(dateString);
  const dia = String(date.getDate()).padStart(2, '0');
  const mes = String(date.getMonth() + 1).padStart(2, '0');
  const ano = date.getFullYear();

  return `${dia}/${mes}/${ano}`;
}

// Evento do botão "Buscar"
searchBtn.addEventListener('click', () => searchMovies(1));

// Carregar filmes populares ao abrir a página
searchMovies();

// Filtro por gênero
document.querySelectorAll('.mainNav_generos a').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const genreId = link.getAttribute('data-id');
    if (genreId) {
      getMoviesByGenre(genreId, 1);
    }
  });
});
