(function () {
    const deleteForms = document.querySelectorAll('form[data-confirm-delete]');
    deleteForms.forEach(function (form) {
        form.addEventListener('submit', function (e) {
            const name = form.getAttribute('data-game-name') || 'эту игру';
            if (!confirm('Удалить «' + name + '» из библиотеки?')) {
                e.preventDefault();
            }
        });
    });

    const toast = document.getElementById('glm-toast');
    if (toast) {
        setTimeout(function () {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.4s';
            setTimeout(function () { toast.remove(); }, 400);
        }, 3500);
    }
})();
