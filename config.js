// Altere para a URL da Vercel/Render onde o seu BACKEND foi hospedado
const API_URL = 'https://backend-copa.vercel.app/api'; 

// Funções utilitárias globais para gerenciar a sessão do usuário nas 3 páginas
const Auth = {
    salvarSessao(token, usuario) {
        localStorage.setItem('user_token', token);
        localStorage.setItem('user_session', JSON.stringify(usuario));
    },
    obterToken() {
        return localStorage.getItem('user_token');
    },
    obterUsuario() {
        return JSON.parse(localStorage.getItem('user_session'));
    },
    logout() {
        localStorage.clear();
        window.location.href = 'login.html';
    },
    verificarProtecaoTela() {
        if (!this.obterToken() || !this.obterUsuario()) {
            window.location.href = 'login.html';
        }
    }
};