/* Select the correct runtime without changing browser security settings. */
(() => {
    const script = document.createElement('script');
    if (location.protocol === 'file:') {
        script.src = 'src/generated/offline.bundle.js';
    }
    else {
        script.type = 'module';
        script.src = 'src/controllers/game-controller.js';
    }
    script.onerror = () => {
        const nav = document.getElementById('menu-buttons');
        nav.textContent = 'Não foi possível carregar a engine. Extraia todos os arquivos do ZIP e tente novamente via http://localhost:8080.';
    };
    document.body.appendChild(script);
})();
